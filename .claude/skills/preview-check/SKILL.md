---
name: preview-check
description: Перевірка UsBudget у локальному перегляді (без CDN і живої бази) — знімки вкладок і тем, помилки сторінки, українська й англійська. Використовувати після будь-якої зміни public/ (index.html, i18n.js, sw.js, tw.css) перед тим, як здавати роботу.
---

# Перевірка в перегляді

1. Зібрати: `tools/preview/build.sh` (залежності ставить хук старту; якщо ні — `cd tools/preview && npm i`).
2. Сервер у фоні: `cd tools/preview/out && python3 -m http.server 8766` (`run_in_background`). Якщо впав — перезапустити.
3. Прогін без знімків уваги — головне `pageerror`:
   - `node tools/preview/syntax.cjs` — синтаксис усіх `<script>` (спільна глобальна область: дубль назви валить увесь скрипт)
   - `node tools/preview/shot.cjs dashboard expenses fixed goals p1 settlement settings`
   - те саме з `LANG=en`
   - `node tools/preview/smoke.cjs` — усі вкладки й головні вікна (uk, en) без помилок сторінки; обов'язково, бо вікна на знімках не відкриваються
   - змінено вигляд, тему, тексти → `node tools/preview/audit.cjs` (і `W=360`, `W=1280`): вихід за край, шрифт <12px, кнопки <24px, NaN, неперекладене в en, усі 32 теми світлі й темні. Очікується `ok: огляд чистий`.
   - знімок теми: `SKIN=sk-bunny|sk-cat|sk-candy|sk-hamster|sk-mochi|h-newyear|…`, `DARK=1`.
   Очікується `ok, no page errors`. Будь-яка помилка — не здавати.
4. Знімки (`tools/preview/out/shots/*.png`) дивитися вибірково — лише вкладку, яку змінювали (дорого).
5. Свої сценарії Playwright: контекст `serviceWorkers:'block'`, `localStorage usbudget_intro=1`, дата — `page.clock.install`, xlsx — через `page.route`. Текст читати після паузи (i18n асинхронний); прихований блок — `textContent`, не `innerText`.
6. Зміни в синхронізації/«Нові з картки»/слухачах бази → `node tools/preview/inbox-accept.cjs` (жива заглушка `livefb.js`, що будить слухачів як справжній Firebase). Слухачі після входу — перевіряти сценарієм із затримкою входу.
7. Великі чистки й перенесення коду між файлами — `node tools/preview/same.cjs` (еталон `save` — до змін) і порівняти `innerText` усіх вкладок до/після; новий файл у `js/` — перевірити ще без інтернету (кеш `SHELL` у sw.js).
8. Числа звірити вручну з формулами з `CLAUDE.md` («Підрахунки»).
