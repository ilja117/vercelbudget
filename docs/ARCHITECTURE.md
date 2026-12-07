# UsBudget — карта проєкту (щоб не перечитувати код)

Версія на момент запису: v6.19.0 (точна — у `<title>` index.html і `CACHE` у sw.js). Номери рядків `public/index.html` змінюються — перед правкою шукати `grep -n "назва"` і читати `sed -n 'A,Bp'`.
Правила роботи й підрахунки — у `CLAUDE.md`; дизайн — `DESIGN.md`; для кого — `PRODUCT.md`.

## 1. Що це
PWA «бюджет для двох» (пара). Один файл `public/index.html` (~6300 рядків, Chart.js і Firebase з CDN; стилі Tailwind зібрані заздалегідь у `public/tw.css`), англійська поверх нього — `public/i18n.js`, офлайн — `public/sw.js`. Дані — Firebase Realtime DB, функції — Vercel (`api/`, `lib/`). Сайт: usbudget-groshi.vercel.app. Репозиторій: ilja117/vercelbudget.

## 2. Файли
| Файл | Для чого |
|---|---|
| `public/index.html` | весь застосунок (HTML + CSS + 8 inline-скриптів + головний скрипт) |
| `public/i18n.js` | переклад en: словник `D`, шаблони `P` (регулярки, замінник може бути функцією), масиви місяців `MONTHS/M_NOM/M_LOC/M_GEN/M_SHORT` |
| `public/tw.css`, `tailwind.config.cjs`, `tailwind.in.css` | готові стилі Tailwind (з v6.15.1 замість CDN): `npm run css` після нових класів у index.html; `tests/css.test.mjs` перевіряє, що файл свіжий |
| `public/sw.js` | кеш `CACHE='usbudget-vX.Y.Z'`; сторінка — спершу мережа; Firebase/API завжди з мережі; share-target для виписок |
| `public/manifest.webmanifest`, `public/icons/` | PWA |
| `api/inbox.js` | прийом платежів з телефона (`POST ?k=ключ`, `&dry=1` — лише розбір) |
| `api/reminders.js` | cron 06:00 UTC: push-нагадування + нічна копія (`makeBackup`) |
| `api/backup.js` | копії на сервері (лише учасники): GET список / GET `?id=b…` / POST `{reason}` |
| `api/push-test.js` | тестовий push |
| `api/rates.js` | курси (НБУ, CoinGecko, Yahoo) для конвертера |
| `lib/firebase-server.mjs` | `adminToken` (сервісний акаунт → OAuth), `dbUrl(path)`, `verifyMember(request)` (ID-токен + `members/`) |
| `lib/inbox.mjs` | розбір сповіщень банків: `normalize`, `merchantFrom`, `isDuplicate`, `whoByKey`, `itemId` |
| `lib/backup.mjs` | `makeBackup`, `toPrune`, `countRecords`; 30 днів / макс. 60 |
| `lib/schedule.mjs` | регулярні платежі `fxOccurrences`, `messageFor` (текст ранкового push) |
| `lib/rates.mjs` | `parseNbu/parseGecko/parseYahoo`, `convert`, `loadRates` |
| `tests/*.test.mjs` | `npm test` (30 тестів: balance, inbox, backup, rates, server, css) |
| `database.rules.json` | правила Firebase: усе закрито; `shared_budget_data`, `inbox` і `push_subs` — лише `members` |
| `vercel.json` | cron, заголовки sw/manifest, `outputDirectory: public` |
| `tools/preview/` | перегляд без CDN і живої бази (`build.sh`, `fakefb.js`, `shot.cjs`; «жива» заглушка `livefb.js` + сценарій `inbox-accept.cjs` — перевірка синхронізації) |

## 3. Дані (Firebase `shared_budget_data`)
Масиви-колекції (`COLL`): `incomes, expenses, fixedExpenses, goals, personalIncomes, personalExpenses, settlements, contributions`.
По власниках (`OWNER_COLL`): `personalGoals, personalFixed`. Об'єкти (`BLOB_OWNER`): `personalCategories, personalCategoryLimits, personalModes`. Окремо: `settings` (там `inboxKeys{p1,p2}`, `modelStart`, `monthStartDay`, `personalRange`, `importRules`, `showPersonalRec`, імена/кольори партнерів), `inbox/<id>` — з v6.15 у корені бази, поза `shared_budget_data` (платежі з телефона), `backups/<id>` + `backup_meta/<id>` (копії), `push_subs`, `members/<uid>=true`.
Клієнт: `state` (≈1223), `fromRemote` ↔ `toTree`, зміни — `flattenState` + `diffFlat` → `saveToCloud` (≈1877). Ключі Firebase кодуються `encKey/decKey`. Локальний кеш `usbudget_state`.
Записи мають `id`, `date`, `amount`; витрата: `title, category, payer, split, scope` (`shared|p1|p2`), `bank` (захист від дублів імпорту: `inbox:<id>` або id із виписки).

## 4. Скрипти в index.html (порядок = шари)
| Скрипт / місце | Що там |
|---|---|
| головний `<script>` (≈1220–4470) | стан, синк, вхід, копії, модалки, усі вкладки, `renderAll` (≈2628), `switchTab` (≈2074), особисті вкладки, приватність/PIN, регулярні, експорт, `renderGraphicHero` (≈4303), аналітика |
| `#usbudget-theme-engine-js` (≈474) | теми: `SKINS`, `mascotSvg`, `setThemePref`, `THEMES`, `PLAIN`, `current()`, `apply()`; сховище `usbudget_theme` (`off`/`auto`/місяць/`sk-<id>`) |
| `#usbudget-nav-v5` (≈4842) | навігація (v6.16: Головна · Записи · «+» · Моє · Ще; `NAV_GROUPS`: `me` = p1/p2, «Моє» відкриває вкладку власника телефона `usbudget_push_owner`; `more` = Борги, Регулярні, Цілі, Аналітика, Налаштування), `renderAllV5`, `switchTabV5`, інсайти |
| `#usbudget-import` (≈4964) | імпорт виписок (CSV/XLSX), `impClassify`, правила |
| `#usbudget-fold` (≈5264) | автозгортання карток; нову картку з полями позначати `data-fold="0"` |
| `#usbudget-simple` (≈5326) | «+» → «Що сталося?», «Звідки це число?», розкладка головної, `openIntro` |
| `#usbudget-inbox` (≈5536) | «Нові з картки»: `render`, `accept`, `skip`, власник телефона `me()`; «Інший телефон» |
| `#usbudget-msum` (≈5756) | картка «Підсумок місяця» (1–5 числа) |
| `#usbudget-convert` (≈5800) | конвертер валют/крипти/акцій |
| `#usbudget-tidy` | v6.19: «Видалити запис» у вікні редагування з підтвердженням (`DEL` за видом запису; з рядків списків кнопку прибрано); вибір місяця прихований у налаштуваннях; довгі списки (історія витрат, мої витрати/доходи) — 5 записів + «Показати всі (N)» (`clipLists`, `CLIP_IDS`, обгортки `renderAll`/`renderPersonalTabs`) |
| `#usbudget-settings-order` | v6.18: групи налаштувань (Пара і бюджет · Телефон і сповіщення · Вигляд · Безпека і копії); картки за id `set-*`, `app-card`, `ib-setup`, `g-lang`, `g-account-card`; обгортка `switchTab` + DOMContentLoaded |
| `#usbudget-desk` + `#usbudget-desk-css` (останній) | v6.22: комп'ютер ≥1024px — бічна панель `#g-side` (усі розділи, «Додати запис», партнери, налаштування; верхнє меню, підменю й «+» сховані), вміст до 1120px, головна у дві колонки (`#g-hero` | `#g-recent`), вибір місяця `#g-period` компактний; клавіша N — «Що сталося?»; клік по рядку таблиці (`tr.g-row-edit`) — редагування; у `clipLists` на комп'ютері 20 рядків замість 5 |
Стилі: `#usbudget-graphic` (токени `--g-*`), `#usbudget-skins` (рожеві теми), `#usbudget-clay` (форма «Глина»).

## 5. Ключі localStorage
`usbudget_state` (кеш даних), `usbudget_backups` (копії на пристрої), `usbudget_theme`, `usbudget_push_owner` (чий це телефон: p1/p2), `usbudget_push_key`, `usbudget_local_remind`, `usbudget_msum` (місяць, де «Зрозуміло»), `usbudget_rates`, `usbudget_motion`, `usbudget_intro`, `usbudget_lang`, `usbudget_qa_cat/qa_who`, `usbudget_home_more`, `usbudget_banner_dismissed`, `usbudget_base`, `usbudget_calview` (`'1'` — дивитись календарний місяць замість «від зарплати»).

## 6. Змінні Vercel (лише там, не в репозиторії)
`FIREBASE_SERVICE_ACCOUNT` (JSON), `FIREBASE_DB_URL`, `FIREBASE_API_KEY`, `REQUIRE_AUTH`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CONTACT`, `CRON_SECRET`. Публічний VAPID у `index.html` (`VAPID_PUBLIC`) — пара з приватним. Змінні діють після Redeploy.

## 7. Потоки
- **Вхід:** `AUTH_REQUIRED=true`, Firebase Auth e-mail/пароль → `members/<uid>`.
- **Платіж з телефона:** MacroDroid/Shortcuts → `api/inbox` → `normalize` (суму, магазин; зарахування → `kind:'in'`; промокоди, коди, баланс — ігнор) → `inbox/<id>` з `who` за ключем → картка «Нові з картки» власника → «Додати» (витрата) / «Додати як дохід» / «Пропустити».
- **Нічний cron:** `api/reminders` → push (`messageFor`) + `makeBackup`.
- **Копія/відновлення:** локальні (`pushBackup`, `restoreBackup`, `protectLocked`) і серверні (`srvBk*`); відновлення зберігає PIN-секції й `inboxKeys`.
- **Реліз:** підняти версію в `<title>` index.html і `CACHE` у sw.js, додати переклади в i18n, нові класи Tailwind → `npm run css`, `npm test`, прогін у перегляді (uk і en), коміт у робочу гілку, питання «так/ні», злиття в `main` → Vercel деплоїть сам.

## 8. Перевірка
`cd tools/preview && ./build.sh`, сервер `cd out && python3 -m http.server 8766` (інколи падає — перезапустити), Playwright-скрипти: `serviceWorkers:'block'`, `usbudget_intro=1`, `page.clock.install` для дати; перевіряти `pageerror`. Тести сервера: `npm test`.

## 9. Пастки
- `\b` у JS-регулярках не бачить кирилиці.
- Анімація `g-rise` перебиває `-translate-x-1/2`: центрувати через `left:0;right:0;margin:auto`.
- i18n накладається асинхронно; текст із ` · ` перекладається частинами.
- Приховані блоки: у тестах `textContent`, не `innerText`.
- Не переписувати ключі Firebase/VAPID з пам'яті — лише копіювати.
- Картку не прибирати, якщо в ній єдина кнопка повернення (помилка v6.14.0 з «Інший телефон»).

## 10. Функції за версіями (перенесено з CLAUDE.md)
- Конвертер (v6.7): кнопка в шапці → `openConverter()`, скрипт `#usbudget-convert`; ціни з `api/rates.js` + `lib/rates.mjs` (НБУ, CoinGecko, Yahoo; все через долар), останні курси в `usbudget_rates`. Тест: `tests/rates.test.mjs`.
- «Нові з картки» (v6.8): телефон шле платіж на `api/inbox.js` (`lib/inbox.mjs`, ключ із `settings.inboxKeys[p1|p2]`) → `inbox/<id>` (з v6.15 окрема гілка бази; старе `shared_budget_data/inbox` застосунок переносить сам); скрипт `#usbudget-inbox` показує їх на головній над «Останні записи», «Додати» створює запис із `bank: 'inbox:<id>'` (імпорт виписок такі вимикає як дублі). Налаштування — картка `#ib-setup` у «Налаштуваннях» (кнопка «Перевірити», інструкції iPhone і Android/MacroDroid, перевірка тексту через `&dry=1`). Android шле сирий `title`/`text` у параметрах посилання; розбір — `normalize`/`merchantFrom` (сума поруч із валютою, баланс і картка відкидаються, коди й промокоди пропускаються, дубль за 2 хв). Надходження (v6.10): `kind: 'in'` → рядок «Надходження», «Додати як дохід» → `personalIncomes` з `bank: 'inbox:<id>'`. Тест: `tests/inbox.test.mjs`.
- Анімації (v6.21): `<style id="usbudget-fx-css">` + `<script id="usbudget-fx">` в кінці body. Заставка `#g-splash` («Половинки усмішки», v6.21.1: кадри через requestAnimationFrame ≈1,85 с, раз на 5 хв, `localStorage usbudget_splash_at`, у автотестах лише з `?splash=1`; v6.21.2 — половинки талісмана поточної теми з `--g-hero-mascot`, колір кільця й зірок — `--g-nav`, у «Без сезонності» — жовта монетка); обгортка `renderAll` → `after()`: настрій талісмана на `.g-hero` (`g-mood-sad|sleep`, підморгування на нову витрату; для монетки змінює `--g-hero-mascot` на елементі), лічильник головного числа, дощ монеток (новий внесок), «Ви квити» (новий переказ), конфеті (ціль досягнута) — лише після дії людини за 8 с, не від синхронізації; ліміти-термометри (`.g-ltag-fill`, `--fill` з `limitTagsHtml`); пружний свайп рядків `#g-recent`, `#expenses-mobile-list`. Усе під `g-motion` і `prefers-reduced-motion`. Для перевірок — `window.__fx`.
- Особисте за партнера (v6.20): `personalExpenses[].paidBy` (p1|p2 ≠ owner) — `v4Lent` перетворює на віртуальні перекази платник → власник для `v4Balance`, `personalOf`, `personalForMonth`; запис створює `persRec` (форма «+», `addExpense`, «Нові з картки» — варіант «Особисте · партнер (оплата: …)»). Головна при перевитраті — кораловий значок `.g-over`, число з «−».
- «Чиє» в «Нові з картки» (v6.19.1): новий магазин — «Особисте»; «Додати» записує правило в `settings.importRules` (`{k: impKey(магазин), cat, for: 'shared'|p1|p2, pay: 'card'|p1|p2}`, спільне з імпортом), і наступного разу `guess` ставить той самий вибір.
- Копії на сервері (v6.11): `lib/backup.mjs` `makeBackup` → `backups/<id>` (дерево `shared_budget_data` без `inbox`) + `backup_meta/<id>` {ts,count,reason}; 30 днів / макс. 60. Щоночі з `api/reminders.js`; `api/backup.js` (лише учасники: GET список, GET ?id, POST копія). У застосунку — блок «На сервері» в картці «Автокопії» (`renderServerBackups`, `srvBkRestore` → `fromRemote` + `protectLocked`, що зберігає `inboxKeys`). Тест: `tests/backup.test.mjs`. Ранкове сповіщення (v6.12): `messageFor` у `lib/schedule.mjs` додає рядок про `inbox` цієї людини, що чекає з учора (тест там же).
- «Підсумок місяця» (v6.13): скрипт `#usbudget-msum`, картка `#g-msum` на головній 1–5 числа (минулий місяць через `monthlySummary`), «Зрозуміло» → `localStorage usbudget_msum`. «Нові з картки» (v6.14.1) показують лише платежі власника телефона (`usbudget_push_owner`, той самий вибір, що для нагадувань), чужі — за кнопкою «Інший телефон».
- Нова навігація (v6.16): нижнє меню Головна · Записи · «+» · Моє · Ще; Борги — у «Ще» (на головній лишилась плашка боргу). «Витрати»: спершу «Історія витрат» з кнопкою «Виписка» (імпорт), далі ліміти; форма «Додати витрату» прихована (`data-dup-form`, поля лишаються для `addExpense`), додавання — через «+».
- Вкладка «Моє» (v6.17): порядок — шапка (ім'я, «Заблокувати» якщо є PIN, «Налаштувати»), «Вільний залишок», Мої витрати, Мої доходи, Цілі, Регулярні, форми додавання, структура (лише коли є витрати, `pp-<k>-struct`). Службове — у `pp-<k>-setup` (`data-fold="0"`): «Свій період» (`pp-<k>-range`), PIN (`pp-<k>-pin`), категорії й ліміти (`pp-<k>-cats-card`); відкривається кнопкою (`togglePersonalSetup`, стан `ppSetupOpen`, `applyPersonalSetup`). Увімкнений «Свій період» видно завжди.
- Налаштування (v6.18): групи з заголовками, стара шапка `set-couple` прихована; «Налаштування» прибрано з кнопок «Ще» (шестерня в шапці тепер і на комп'ютері); кнопку «Аналітика» з налаштувань прибрано (є в «Ще»); «Резервне копіювання» → «Копія у файл», стоїть поруч з «Автокопії».
- Дрібниці (v6.19): дати в списках — `dayLabel(iso)` («20 лис», інший рік — «05.03.2025»); головна без внеску — «Внеску ще немає» і кнопка «Записати внесок» (`openSimple('put')`, тепер `window.openSimple`).
- Місяць від зарплати (v6.23): `settings.monthStartDay` (1–28, без значення — 6; поле в «Фінансових параметрах»). `getPeriodRange` (місяць = D-те … D−1 наступного, назва — за місяцем початку, `periodKey` = `YYYY-MM` початку), `monthKeyOf`/`monthFrom`/`monthEnd` (аналітика, експорт, «Підсумок місяця» — перші 5 днів періоду) — усе через `monthStartDay()`. Кнопка `#period-range` під назвою місяця (`toggleCalView`) — календарний місяць на цьому пристрої (`usbudget_calview`). «Свій період» в особистому має перевагу; борг і картка — накопичувально, не зачіпаються.
- Головне число (v6.24): `heroMoney()` → `{card, carry, month, from}`; `v4CardUntil(st, iso)` — картка на кінець дня. Стилі `.g-hero-split`, `.g-hero-legend`, `.g-hero-lim(-ok|-bad)`.
- Попередження «нових записів немає» (v6.25): `lastRecordOf(st, k)` — найновіша дата запису людини (платник/внесок/переказ/особисте/`by`), `staleNote()` у головному блоці поточного місяця, поріг `STALE_DAYS = 5`. Поле `by` (хто вніс спільну витрату): «Нові з картки» — `it.who`, форми — `byMe()` за `usbudget_push_owner`.
- v6.25.1: суми форм — `formAmount()` (копійки, лише > 0; поля `min=0.01 step=any`); `staleNote` мовчить, якщо за останні 5 днів є витрата з картки без `by`; експорт «Рік» — `monthFrom(y-01)…monthEnd(y-12)`; «Місяць починається з дня» — лише 1–28, інакше підказка.
- v6.25.2: плитку «Лишилось на картці» (`kpi-savings`) прибрано — дублювала головне число. v6.26: особистий «Вільний залишок» переносить мінус/плюс з минулих місяців (`personalCarryOf`, від «Облік з»), розбивка «за цей місяць · з минулих»; переказ залишку в ціль бере менше з `left` і `total`.
- v6.26.2: особисте відкладання зі спільної картки (`fromCard` + `kind:'savings'`) більше не віднімається з особистого бюджету вдруге (`personalOf`, `personalForMonth`); «Звідки це число?» для «Можна ще витратити» рахує ті самі записи, що й картка (від «Облік з»), а сплачене наперед (дата після кінця місяця) — окремим рядком «Записи з пізнішою датою», тож розкладка завжди сходиться з великим числом.
- v6.27.0: «Звірити з карткою» у «Вільному залишку» (`personalAnchorHtml`, `savePersonalAnchor`): `state.personalAnchor[p1|p2] = {date, amount}` — новий ключ у `BLOB_OWNER` і `PERS_KEYS` (синхронізація, PIN). Залишок з минулих при звірці = сума звірки + записи між звіркою і початком періоду (або мінус записи від початку періоду до звірки), тож «Вільний залишок» поточного місяця = сума з банку плюс записи після дати звірки; доходи, витрати й аналітика не змінюються, забута витрата з датою до звірки суму не зсуває.
- v6.28.0: точність чисел (огляд «ради агентів»). `cardDateOf` — старий рахунок (дата до «Облік з», `paidOn` після) рахується на картці за датою оплати (`v4CardUntil`, `monthlySummary.cardEnd`, розкладка «Звідки це число?»). `limitSpentMap` — спільний підрахунок витраченого за лімітами (без відкладань; перенос залишку в ціль пише на запис `cats` і вичерпує ліміти) для цінників, рядка «За лімітами», вкладки «Витрати», особистих лімітів і `limitRemainder`. «Внесено цього місяця» — лише внески партнерів, коригування звірки (`from:'adj'`) окремим рядком. Відкладене зі спільної картки в розкладці «Спільні витрати» — окремо від «Разом». `contributeGoal` списує з особистого лише суму, що лягла в ціль. Тести: `tests/card.test.mjs`.
- v6.29.0: полірування інтерфейсу (огляд «ради агентів»). Форма «+» → «Витратили гроші»: категорія не вибрана наперед («Виберіть категорію»), «Для кого» і «Чим платили» — видимі кнопки-чіпи (`qa-for`, `qa-payer`, радіо) з підказкою `#qa-hint`. Головна: речення про витрати в режимі «від зарплати» — датами (`З 6 лист. по 5 груд.`), порожній стан без внесків пояснює, що робити; плитки партнерів — «у спільне за місяць»; рядок «Лишилось/Витратили більше, ніж внесли» лише за наявності внесків. Ліміти скрізь одними словами й порогами (є запас / мало лишилось ≤ 20% / вичерпано / понад ліміт). Борг: пояснення прикладом, дата «Рахуємо з …» словами, кнопка «Записати повернення боргу», «Боргу немає». Налаштування: «Рахувати з дати», підказки до полів. Регулярні: кнопка «Оплачено» (позначка, а не платіж), «лишилось N платежів». «Відкласти залишок» — не більше, ніж вільно зараз, запис у вибраному періоді. Нейтральні форми замість «(ла)». Безбар'єрність: `<script id="usbudget-a11y">` — роль dialog, фокус усередину, Tab по колу, повернення фокусу, Esc для повідомлень; прив'язка підписів до полів (`linkLabels`), назва з підказки; тост «Відмінити» — `role=status`, 10 с і пауза під фокусом; вікно повідомлень `z-[80]` (над формами); контраст активної вкладки в темній темі; шапка вміщується на 320 px. Виправлено падіння форм «Скинули на картку / Повернули борг / Отримали гроші» (v6.27, `vD`). Перевірки: `tools/preview/smoke.cjs`, `tests/i18n.test.mjs`.
- v6.30.0 («Запитай про бюджет», ШІ) — злито й відкочено (583be6e); номер не використовувати. v6.31.0: перевитрата поза лімітами — `outsideLimits()` (категорії без ліміту, перевищення лімітів, відкладене без `cats`, особисте зі спільної картки; `within` + `total` = усі витрати місяця). Червоний рядок під великим числом дописує «Поза лімітами витрачено …»; цінник «Без ліміту» в «Ліміти» (червоний і першим, якщо на ліміти бракує грошей на картці); «Звідки це число?» — «З них у межах лімітів / поза лімітами» з розкладом. Тест: `tests/card.test.mjs`.

- v6.32.0: «Гроші на день» — `dailyPlan(st, today)` (поточний бюджетний місяць `curBudgetMonth`, витрати з картки `cardOutOn`): сума на день = картка ÷ днів до кінця; темп = витрачене з картки з початку місяця ÷ днів; прогноз з 3-го дня; серія — завершені дні, коли з картки пішло ≤ (залишок кінця дня + витрачене) ÷ днів, що лишались. Рядки під великим числом (`.g-hero-day`, `.g-hero-fc-bad`, `.g-hero-streak`), підказка `#qa-day` у формі витрати (лише «Спільна картка»), рядки в «Звідки це число?», святкування серії 3/7/14/21/30 (`usbudget_streak_fx`). Тест — `tests/card.test.mjs`.