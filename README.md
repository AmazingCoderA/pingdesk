<div align="center">

<img src="icons/icon-192.png" width="88" height="88" alt="PingDesk icon">

# PingDesk — Delta Chat network pulse

**Мини-приложение для Delta Chat (webxdc) + веб-версия/PWA.**
Пульс до Delta Chat relay, Google и любых ваших сайтов: пять замеров, честные метрики HTTP round-trip, ноль бэкенда.

[![Web app](https://img.shields.io/badge/open-web_app-2dd4bf?style=flat-square)](https://amazingcodera.github.io/pingdesk/)
[![PWA](https://img.shields.io/badge/PWA-installable-60a5fa?style=flat-square)](https://amazingcodera.github.io/pingdesk/)
[![webxdc](https://img.shields.io/badge/Delta_Chat-.xdc-34d399?style=flat-square)](https://github.com/AmazingCoderA/pingdesk/releases/latest)
[![license](https://img.shields.io/github/license/AmazingCoderA/pingdesk?style=flat-square)](LICENSE)

</div>

![PingDesk — главный экран](docs/screenshot.png)

> На скриншоте `nine.testrun.org` недоступен из сети, где снимался кадр — именно так выглядит честная метрика. Приложение не прячет проблемные цели и не рисует фейковые графики.

## Что это

Открываете PingDesk — он сразу пингует:

| Цель | Адрес | Зачем |
| --- | --- | --- |
| **Delta Chat relay** | `nine.testrun.org` | Пульс официального chatmail-релея, который Delta Chat использует по умолчанию |
| **Google** | `www.google.com/generate_204` | Классическая точка проверки «интернет вообще жив?» |
| **GitHub** | `github.com` | Ещё один независимый ориентир |
| **Ваш сайт** | любой `http(s)://…` | Добавляется в один клик, до 12 целей |

Для каждой цели видно:

- **median** — типичная задержка по пяти замерам;
- **min / avg** — лучший и средний результат;
- **jitter** — среднее изменение задержки между соседними пробами;
- **loss** — доля провалов и таймаутов;
- **sparkline** — последние 60 отдельных замеров;
- статус **Online / Fair / Slow / Flaky / Down** и историю по каждой пробе в «Details».

Плюс: автообновление (off / 15 с / 30 с / 1 мин / 5 мин), тёмная и светлая темы, установка как PWA, экспорт JSON, копирование отчёта и шаринг ссылки.

## Быстрый старт

### Вариант 1 — просто открыть

**https://amazingcodera.github.io/pingdesk/**

Ничего не нужно устанавливать. На телефоне можно «Добавить на главный экран» — приложение откроется в standalone-режиме и будет работать офлайн (сами пинги, конечно, требуют сети).

### Вариант 2 — отправить в Delta Chat

Скачайте `pingdesk.xdc` из [Releases](https://github.com/AmazingCoderA/pingdesk/releases/latest), отправьте файл в любой чат и нажмите **Start**.

> ⚠️ **Важно про webxdc.** Спецификация webxdc требует, чтобы мессенджер полностью блокировал интернет для мини-приложений — это гарантия приватности, а не баг. Поэтому внутри Delta Chat PingDesk показывает дашборд в песочнице и кнопку **Share web link**, а живые замеры выполняет браузерная версия. Так работает любое сетевое мини-приложение в Delta Chat: без доступа в сеть по определению.

## Метрики без магии

Замер — это `fetch()` в режиме `no-cors` с `cache: 'no-store'`, `credentials: 'omit'`, `referrerPolicy: 'no-referrer'` и таймаутом **4 секунды**:

- время считается от старта запроса до получения ответа (DNS + TCP + TLS + запрос + первый байт);
- **это HTTP round-trip, а не ICMP** — браузер не умеет ping;
- 5 проб на цель с паузой 120 мс; после двух провалов цель помечается недоступной, чтобы не ждать 20 секунд;
- `jitter` = среднее `|x[i] − x[i−1]|` по успешным пробам;
- цели проверяются параллельно, пробы внутри цели — последовательно;
- статусы: Online < 200 мс, Fair < 500 мс, Slow ≥ 500 мс, Flaky — потеряно ≥ 40% проб, Down — ни один ответ не пришёл.

Всё выполняется на вашем устройстве. Нет сервера, аккаунтов, аналитики и внешних библиотек — только один HTML-файл, системные шрифты и инлайн-SVG. Настройки и история лежат в `localStorage`.

## Добавить свой сайт

1. Введите `example.com` или полный URL в поле **Add a site**.
2. Нажмите **Add site** (или Enter).
3. Карточка сразу начнёт пинг; крестик удаляет цель, а тост даёт **Undo**.
4. Дубликаты и не-http(s) ссылки отсекаются.

Есть быстрые чипы: `delta.chat`, `chatmail.at`, `cloudflare.com`, `wikipedia.org`, `example.com`.

## Горячие клавиши

| Клавиша | Действие |
| --- | --- |
| `R` | Ping all |
| `A` | Фокус в поле добавления сайта |
| `T` | Переключить тему |
| `Esc` | Снять фокус с поля |

## Сборка `.xdc`

Нужен только Node.js 20+:

```bash
node scripts/build-xdc.mjs
```

Скрипт собирает `dist/pingdesk.xdc` вручную (ZIP + Deflate, `index.html` в корне, `manifest.toml` и `icon.png`), без системного `zip`, поэтому одинаково работает на Windows, macOS и Linux. CI проверяет архив и прикрепляет его к GitHub Release по тегу `v*`.

Структура контейнера:

```text
pingdesk.xdc
├── index.html
├── manifest.toml
└── icon.png
```

Иконки пересобираются скриптом:

```bash
python scripts/make-icons.py
```

## Деплой

Сайт — это статический `index.html` в корне репозитория, GitHub Pages отдаёт его с ветки `main` (`.nojekyll` уже на месте). Service worker кеширует оболочку и работает только по `http(s)`, поэтому в webxdc он не регистрируется.

## Структура

```text
index.html                 всё приложение: разметка, стили, логика
manifest.webmanifest       PWA-манифест
sw.js                      офлайн-кеш оболочки
webxdc.js                  пустая заглушка для браузера (Delta Chat подставляет свою)
webxdc/manifest.toml       манифест мини-приложения
webxdc/icon.png            иконка для .xdc
icons/                     PNG/SVG/ICO иконки
scripts/build-xdc.mjs      сборка .xdc
scripts/make-icons.py      генерация иконок
docs/screenshot.png        скриншот для README
```

## Ограничения

- Браузер не отдаёт статус-код или тело `no-cors`-ответа. Успешный ответ означает «хост ответил», а не «страница здорова».
- На HTTPS-странице браузер блокирует `http://`-цели как mixed content — используйте `https://`.
- Некоторые страны и провайдеры блокируют `nine.testrun.org`. Красная карточка в этом случае — правильный результат, а не ошибка приложения.
- Пинг с чужого сервера невозможен: все замеры идут с вашего устройства.
- Если сеть за прокси с обязательным TLS-инспектированием, цифры будут включать этот путь.

## Приватность

Нет бэкенда, нет трекинга и внешних CDN. Приложение отправляет запросы только на те хосты, которые вы видите в списке целей; эти хосты, как и при обычном открытии сайта, видят ваш IP. В режиме webxdc сетевых запросов нет вовсе.

## Лицензия

[MIT](LICENSE) © 2026 AmazingCoderA

PingDesk — независимый проект, не связанный с Delta Chat / Chatmail.
