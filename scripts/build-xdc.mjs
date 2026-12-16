#!/usr/bin/env node
/**
 * Build `dist/pingdesk.xdc` — a Webxdc container (ZIP with index.html at the root).
 *
 *   node scripts/build-xdc.mjs
 *
 * The .xdc is a regular ZIP archive with Deflate compression, so it is written
 * here with Node's zlib to avoid platform-specific `zip` quirks.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(ROOT, 'dist', 'pingdesk.xdc');

/** [source file, name inside the archive] */
const FILES = [
  ['index.html', 'index.html'],
  ['webxdc/manifest.toml', 'manifest.toml'],
  ['webxdc/icon.png', 'icon.png'],
];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | (date.getSeconds() >> 1);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

const { time, day } = dosDateTime(new Date());
const localParts = [];
const centralParts = [];
let offset = 0;

for (const [source, name] of FILES) {
  const fullPath = join(ROOT, source);
  const raw = readFileSync(fullPath);
  if (!raw.length) throw new Error(`${source} is empty`);
  const compressed = deflateRawSync(raw, { level: 9 });
  const crc = crc32(raw);
  const nameBytes = Buffer.from(name, 'utf8');
  const flags = 0x0800; // UTF-8 file names

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);            // version needed
  local.writeUInt16LE(flags, 6);
  local.writeUInt16LE(8, 8);             // deflate
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(day, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(raw.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  local.writeUInt16LE(0, 28);
  localParts.push(local, nameBytes, compressed);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);          // version made by
  central.writeUInt16LE(20, 6);          // version needed
  central.writeUInt16LE(flags, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(time, 12);
  central.writeUInt16LE(day, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(raw.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  central.writeUInt16LE(0, 30);          // extra
  central.writeUInt16LE(0, 32);          // comment
  central.writeUInt16LE(0, 34);          // disk
  central.writeUInt16LE(0, 36);          // internal attrs
  central.writeUInt32LE(0, 38);          // external attrs
  central.writeUInt32LE(offset, 42);
  centralParts.push(central, nameBytes);

  offset += local.length + nameBytes.length + compressed.length;
}

const centralDirectorySize = centralParts.reduce((sum, part) => sum + part.length, 0);
const entryCount = FILES.length;
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(0, 4);
end.writeUInt16LE(0, 6);
end.writeUInt16LE(entryCount, 8);
end.writeUInt16LE(entryCount, 10);
end.writeUInt32LE(centralDirectorySize, 12);
end.writeUInt32LE(offset, 16);
end.writeUInt16LE(0, 20);

const archive = Buffer.concat([...localParts, ...centralParts, end]);
mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, archive);

const sha = createHash('sha256').update(archive).digest('hex').slice(0, 12);
console.log(`✓ ${relative(ROOT, OUTPUT)}  ${(statSync(OUTPUT).size / 1024).toFixed(1)} kB  sha256:${sha}…`);
for (const [source] of FILES) console.log(`  · ${source}`);
