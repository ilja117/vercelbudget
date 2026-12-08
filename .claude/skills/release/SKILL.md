---
name: release
description: Випуск нової версії UsBudget і злиття в main — підняти версію, зібрати стилі, тести, перегляд, коміт, питання «так/ні», злиття. Використовувати, коли робота на гілці завершена або користувач каже «випускай», «зливай», «реліз».
---

# Реліз

1. Свіже: `git fetch -q origin && git log --oneline HEAD..origin/main`. Є нове → `git merge origin/main`, конфлікти зазвичай лише у версіях — брати наступну.
2. Версія: поточна в `<title>` (`grep -n "<title>" public/index.html`) і `CACHE` у `public/sw.js` — підняти однаково в обох (латка — Z, нова функція — Y). Потім `npm run stamp`: кожному файлу `css/`, `js/`, `js/addons/` у index.html і `SHELL` sw.js ставить `?v=<хеш вмісту>` (v6.46.0; незмінені файли телефон не качає знову; забули — `npm test` впаде). Новий файл — спершу додати його з `?v=0` в index.html і `SHELL`, тоді `npm run stamp`.
3. Новий текст інтерфейсу → переклад у `public/i18n.js` (див. скіл `new-ui`).
4. Нові класи Tailwind → `npm run css`.
5. Перевірки (усе має пройти):
   - `node --check` для змінених `.js/.mjs`; inline-скрипти — `node tools/preview/syntax.cjs`;
   - `npm test`;
   - скіл `preview-check` (uk і en, без помилок сторінки; `smoke.cjs`, для вигляду — `audit.cjs`);
   - ручна звірка чисел, якщо чіпали підрахунки.
6. Документи: змінилась структура/ключі/потоки → `docs/ARCHITECTURE.md`; нова функція для людей → коротко в `README.md`; урок із помилки → рядок у «Досвід» `CLAUDE.md`.
7. Коміт у робочу гілку, `git push -u origin <гілка>`.
8. Спитати кнопками (`AskUserQuestion`) «зливати в main?» з коротким списком змін простими словами (без коду, з прикладом, якщо змінились числа).
9. Після «так»: `git checkout main && git pull --ff-only && git merge --no-ff <гілка> -m "Злиття vX.Y.Z: … (відкат: git revert -m 1 цього коміту)"`, `npm test`, `git push origin main`; повернутися на гілку й `git merge --ff-only main && git push`. Vercel розгорне сам; телефон оновиться при наступному відкритті.
10. Запропонувати `/compact`.
