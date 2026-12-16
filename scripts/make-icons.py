#!/usr/bin/env python3
"""Generate PingDesk icons (PNG + ICO) with Pillow.

Run from the repo root:
    python scripts/make-icons.py
"""

from __future__ import annotations

import os
from PIL import Image, ImageDraw, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, "icons")

TOP = (110, 245, 220)       # #6ef5dc
MID = (52, 211, 153)        # #34d399
BOTTOM = (34, 211, 238)     # #22d3ee
INK = (4, 17, 14)           # #04110e

SS = 4  # supersampling factor


def gradient(size: int) -> Image.Image:
    """Diagonal emerald → cyan gradient."""
    base = Image.linear_gradient("L").resize((size, size), Image.BICUBIC)
    ramp = ImageOps.colorize(base, black=TOP, mid=MID, white=BOTTOM)
    return ramp.rotate(-45, resample=Image.BICUBIC, expand=False)


def pulse_points(size: int, scale: float = 1.0) -> list[tuple[float, float]]:
    cx = cy = size / 2
    points = [
        (0.14, 0.52),
        (0.32, 0.52),
        (0.41, 0.30),
        (0.53, 0.72),
        (0.63, 0.42),
        (0.71, 0.52),
        (0.86, 0.52),
    ]
    result = []
    for x, y in points:
        result.append((cx + (x - 0.5) * size * scale, cy + (y - 0.5) * size * scale))
    return result


def draw_pulse(draw: ImageDraw.ImageDraw, size: int, scale: float, color=INK, width_factor: float = 0.048) -> None:
    points = pulse_points(size, scale)
    width = max(1, round(size * width_factor))
    draw.line(points, fill=color, width=width, joint="curve")
    radius = width / 2
    for point in (points[0], points[-1]):
        draw.ellipse(
            [point[0] - radius, point[1] - radius, point[0] + radius, point[1] + radius],
            fill=color,
        )


def make_icon(size: int, *, maskable: bool = False) -> Image.Image:
    big = size * SS
    background = gradient(big)

    if not maskable:
        mask = Image.new("L", (big, big), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, big - 1, big - 1], radius=round(big * 0.225), fill=255)
    else:
        mask = Image.new("L", (big, big), 255)

    icon = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    icon.paste(background, (0, 0), mask)

    # soft top highlight for depth
    highlight = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    hd = ImageDraw.Draw(highlight)
    hd.rounded_rectangle(
        [round(big * 0.03), round(big * 0.03), big - round(big * 0.03), round(big * 0.46)],
        radius=round(big * 0.20),
        fill=(255, 255, 255, 34),
    )
    icon = Image.alpha_composite(icon, highlight)

    draw = ImageDraw.Draw(icon)
    draw_pulse(draw, big, 0.72 if maskable else 1.0)

    return icon.resize((size, size), Image.LANCZOS)


def main() -> None:
    os.makedirs(ICONS, exist_ok=True)

    targets = {
        "icon-192.png": make_icon(192),
        "icon-512.png": make_icon(512),
        "icon-1024.png": make_icon(1024),
        "apple-touch-icon.png": make_icon(180, maskable=True),
        "icon-maskable-512.png": make_icon(512, maskable=True),
    }
    for name, image in targets.items():
        image.save(os.path.join(ICONS, name), "PNG", optimize=True)

    # Webxdc icon: full-bleed square, messengers apply their own rounding.
    make_icon(512, maskable=True).save(os.path.join(ROOT, "webxdc", "icon.png"), "PNG", optimize=True)

    ico = make_icon(64)
    ico.save(os.path.join(ICONS, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    make_icon(32).save(os.path.join(ICONS, "icon-32.png"), "PNG", optimize=True)

    print("icons written to", ICONS)


if __name__ == "__main__":
    main()
