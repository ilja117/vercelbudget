// UsBudget · мова інтерфейсу. Українська — основна; англійська накладається поверх сторінки.
// Дані користувачів (імена, назви, власні категорії) не перекладаються: словник містить лише тексти інтерфейсу
// і стандартні категорії, які застосунок створює сам.
(function () {
  'use strict';
  var LANG = 'uk';
  try { LANG = localStorage.getItem('usbudget_lang') === 'en' ? 'en' : 'uk'; } catch (e) {}
  window.USB_LANG = LANG;
  window.USB_LOCALE = LANG === 'en' ? 'en-GB' : 'uk-UA';
  document.documentElement.lang = LANG;
  window.setAppLanguage = function (l) {
    try { localStorage.setItem('usbudget_lang', l === 'en' ? 'en' : 'uk'); } catch (e) {}
    location.reload();
  };
  if (LANG !== 'en') return;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var M_NOM = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
  var M_LOC = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні'];
  var M_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  var M_SHORT = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  var monthOf = function (w, list) { var i = list.indexOf(String(w).toLowerCase()); return i < 0 ? null : i; };

  // v6.32: «5 січ» → «5 Jan»
  var dayEn = function (x) { var p = String(x).match(/^(\d{1,2})\s(\S{3})$/), i = p ? monthOf(p[2], M_SHORT) : null; return i === null ? x : p[1] + ' ' + MONTHS[i].slice(0, 3); };
  var D = {
    'Чому так вийшло': 'Why it turned out this way', 'Грошей вистачило на весь місяць': 'The money lasted the whole month', 'Непередбачене': 'Unexpected', 'Непередбачене (усе без ліміту)': 'Unexpected (everything without a limit)',
    'Покупки в категоріях без ліміту й перевитрата лімітів.': 'Purchases in categories without a limit, plus spending over limits.', 'Сховати підказку': 'Hide this tip', 'З лімітів лишилось': 'Left from limits:',
    '✓ Залишок лімітів за цей місяць уже перенесено в ціль': '✓ This month’s limit remainder has already been moved to a goal',
    'Що буде, якщо купити…': 'What if we buy…', 'Записати покупку': 'Record the purchase', 'Введіть суму — покажу, як зміняться гроші на картці, ліміти й цілі.': 'Enter an amount to see how the card, limits and goals would change.', '. Почати відкладати?': '. Start saving?',
    'Усе': 'All', 'Разом': 'Total', 'Календар витрат': 'Spending calendar', 'Топ-5 витрат': 'Top 5 expenses', 'Категорії за рік': 'Categories over the year', 'Менше': 'Less', 'Більше': 'More', 'Проти минулого місяця': 'Compared with last month',
    'Пн': 'Mo', 'Вт': 'Tu', 'Ср': 'We', 'Чт': 'Th', 'Пт': 'Fr', 'Сб': 'Sa', 'Нд': 'Su', 'У цьому місяці ще немає спільних витрат.': 'No shared spending this month yet.',
    'Дрібних покупок (5 і більше в одній категорії) цього місяця немає.': 'No small purchases (5 or more in one category) this month.', 'Цього дня спільних витрат немає.': 'No shared spending on this day.',
    'Список покупок': 'Shopping list', 'Додати: молоко, хліб…': 'Add: milk, bread…', 'Що купити': 'What to buy', 'Список порожній. Що треба купити?': 'The list is empty. What do we need to buy?',
    'Редагувати повернення боргу': 'Edit debt repayment', 'Хто кому віддав': 'Who paid back whom', 'Повернення — це переказ між вами, а не покупка. Воно входить у «заплачено»: тому, хто віддав, сума додається, тому, хто отримав, — віднімається. Приклад: один із вас заплатив за все 1 000 ₴, другий віддав йому свої 500 ₴ — тепер у кожного «заплачено» 500 ₴, і боргу немає.': 'A repayment is a transfer between you, not a purchase. It counts in “paid”: added for the one who gave it, subtracted for the one who got it. Example: one of you paid 1,000 ₴ for everything, the other paid back their 500 ₴ — now each has “paid” 500 ₴ and there is no debt.',
    'Історія боргу': 'Debt history', 'Як змінювався борг день за днем: яким він був, яким став і через які записи. Позначка «Ім’я +500 ₴» означає, що ця людина заплатила за спільне на 500 ₴ більше за свою частку, тож їй мають повернути на 500 ₴ більше. Натисніть «Що змінило?», щоб побачити записи дня; запис можна відкрити й виправити.': 'How the debt changed day by day: what it was, what it became, and which entries did it. A “Name +500 ₴” tag means that person paid 500 ₴ more than their share of shared costs, so they are owed 500 ₴ more. Tap “What changed it?” to see that day’s entries; an entry can be opened and corrected.', 'Що змінило?': 'What changed it?', 'До цього дня боргу не було': 'No debt before this day', 'не вплинуло': 'no effect', 'зі спільної картки': 'from the shared card', 'Внесок на картку': 'Card contribution', 'Боргу немає': 'No debt', 'Ще немає записів, що впливають на борг': 'No entries affecting the debt yet', 'Згорнути': 'Collapse',
    'сьогодні — змінити': 'today — change', 'Дата:': 'Date:',
    'Гроші, скинуті на спільну картку, борг не змінюють: його змінюють покупки (своїми чи з картки) і повернення боргу.': 'Money put on the shared card does not change the debt: purchases (own money or card) and repayments do.',
    'Цього місяця на картку ще нічого не скидали — запишіть внесок, і мінус зникне.': 'Nothing has been put on the card this month — record a contribution and the minus goes away.', 'Вільно до кінця періоду:': 'Free until the end of the period:',
    'Внесок': 'Contribution', 'Внески на картку (місяць)': 'Card contributions (month)', 'Внесок на спільну картку': 'Contribution to the shared card', 'Внески на картку цього місяця': 'Card contributions this month', 'Внески на картку': 'Card contributions', 'Внесок на картку': 'Card contribution', 'Закрити борг': 'Settle up',
    'рівно в ліміт': 'exactly on the limit', 'Рівно в ліміт': 'Exactly on the limit', 'Не витрачено': 'Not spent',
    'Натисніть на повернення, щоб змінити чи видалити його.': 'Tap a repayment to change or delete it.', 'Яким був борг після кожного дня і що його змінило.': 'What the debt was after each day and what changed it.', 'Як це працює?': 'How does it work?',
    'Редагувати ціль': 'Edit goal',
    'Подобається': 'Like it', 'А це що?': 'What is this?', 'Реакція — хто ви?': 'Reaction — who are you?', 'Ваша реакція': 'Your reaction', 'Пояснили — прибрати': 'Explained — remove', 'Відкрийте запис, розкажіть, що це було, і натисніть «Пояснили — прибрати».': 'Open the entry, tell what it was, and tap “Explained — remove”.',
    'Календар платежів': 'Payment calendar', 'Зараз на картці': 'On the card now', 'Після всіх платежів лишиться': 'After all payments there will be', 'Після всіх платежів забракне': 'After all payments it will be short by', 'Особисте з картки': 'Personal from the card', 'не з картки': 'not from the card', 'після платежів з картки лишиться': 'after card payments there will be', 'після платежів з картки забракне': 'after card payments it will be short by', 'з картки платежів до кінця місяця немає': 'no card payments until the end of the month', 'Ще зі своїх:': 'Still from own money:', 'прострочено': 'overdue', 'У якийсь день грошей на картці забракне — до нього варто скинути внески.': 'On some day the card will run short — add contributions before then.', 'Крапка — день платежу; зелена — надходження на картку, сіра — уже проведено.': 'Dot — payment day; green — money coming to the card, grey — already done.',
    'Підписки': 'Subscriptions', '/міс': '/mo', '/рік': '/yr', 'Сказати голосом': 'Say it out loud', 'Слухаю… Скажіть, наприклад: «кава 85»': 'Listening… Say, for example, “coffee 85”',
    'Не вдалося розпізнати. Спробуйте ще раз або введіть вручну.': 'Could not recognise that. Try again or type it in.', 'Немає доступу до мікрофона — дозвольте його в налаштуваннях браузера.': 'No microphone access — allow it in the browser settings.',
    'Завершити челендж?': 'End the challenge?', 'Челендж зникне з головної.': 'The challenge will disappear from the home screen.', 'Спробувати знову': 'Try again', 'Подивитись': 'Take a look',
    'Найбільше пішло на': 'Most went to', 'Найдорожчий день': 'Most expensive day', 'Найекономніший місяць': 'Thriftiest month', 'Разом у спільне': 'Into the shared budget', 'Відклали в цілі': 'Saved into goals',
    'Дякуємо за рік разом!': 'Thank you for a year together!', 'Наступного року — ще більше спільних цілей.': 'Next year — even more shared goals.', 'Стільки ви разом витратили за рік': 'What you spent together this year',
    'Завершити': 'End', 'Почати': 'Start', 'Сховати': 'Hide', 'Челендж': 'Challenge', 'Кілька днів без однієї категорії. Покажу, скільки це заощадить.': 'A few days without one category. I will show how much it saves.', 'Скільки днів': 'How many days',
    '8 Березня': 'Women’s Day', 'День матері': 'Mother’s Day', 'Вишиванка': 'Vyshyvanka Day', 'Конституція': 'Constitution Day', 'Захисники': 'Defenders Day', 'Миколай': 'St Nicholas Day',
    'Весняного настрою': 'Spring mood', 'Дякуємо за турботу': 'Thank you for caring', 'Носимо свою історію': 'Wearing our history', 'З Днем Конституції!': 'Happy Constitution Day!', 'Дякуємо захисникам і захисницям': 'Thank you, defenders', 'Час подарунків': 'Time for gifts',
    'Свята': 'Holidays', 'Новий рік': 'New Year', 'День закоханих': 'Valentine’s Day', 'Великдень': 'Easter', 'Незалежність': 'Independence', 'Хелловін': 'Halloween', 'День народження': 'Birthday', 'Річниця': 'Anniversary',
    'Святкові дні разом': 'Holidays together', 'Любов без перевитрат': 'Love without overspending', 'Світлого свята': 'Happy Easter', 'Слава Україні!': 'Glory to Ukraine!', 'Солодощі без перевитрат': 'Treats without overspending', 'Святкуємо!': 'Let’s celebrate!', 'Разом — найкраще': 'Better together',
    'Автоматично': 'Automatic', 'Тваринки': 'Animals', 'Місяці': 'Months', 'Темний режим': 'Dark mode', 'Інший колір': 'Other colour',
    'Не сповіщати': 'Do not notify', 'Попереджати при 80% і понад ліміт': 'Warn at 80% and over the limit', 'Не попереджати': 'Do not warn', 'Ліміти:': 'Limits:', 'Що якщо купити?': 'What if I buy?', 'Ліміти: вистачає': 'Limits: enough money', 'з картки витрачено': 'spent from the card', 'з': 'of',
    '+ Список покупок': '+ Shopping list', 'Докладно': 'Details', 'Як рахується?': 'How is it counted?', 'Ще немає даних': 'No data yet', 'На картці': 'On the card',
    'Кожен покриває свою частку спільних витрат — частки задаються в налаштуваннях. Хто покрив менше за свою частку, винен різницю. Гроші, що лежать на картці, боргу не створюють. Кнопку «Записати повернення» натисніть, коли гроші перекажуть партнеру.': 'Each person covers their share of shared spending — shares are set in settings. Whoever covered less than their share owes the difference. Money sitting on the card creates no debt. Tap “Record repayment” once the money is sent to the partner.',
    'На день': 'Per day', 'Можна витрачати на день': 'Can spend per day', 'Зараз іде з картки в середньому': 'Leaving the card on average now',
    // простіші слова (v5.8)
    'Спільний бюджет для двох': 'A shared budget for two', 'Тут видно, скільки ще можна витратити цього місяця і хто кому винен. Усе записується разом, а рахунок за вас веде застосунок.': 'Here you can see how much is still safe to spend this month and who owes whom. You record things together and the app keeps the count.',
    'Як додати запис': 'How to add an entry', 'Натисніть «+» і виберіть, що сталося: витратили гроші, скинули на спільну картку, повернули борг чи отримали гроші. Далі кілька полів, і готово.': 'Tap “+” and choose what happened: we spent money, put money on the shared card, paid a debt back or received money. Then a few fields and you are done.',
    'Що означають числа': 'What the numbers mean', 'Можна ще витратити — гроші на спільній картці разом із залишком з минулих місяців. Хто кому винен — різниця за частками. Під кожним числом є «Звідки це число?».': '“Still available to spend” is the money on the shared card, including what was left from previous months. “Who owes whom” is the difference by shares. Each number has “Where does this number come from?”.',
    'Пропустити': 'Skip', 'Далі': 'Next', 'Показати знайомство ще раз': 'Show the intro again',
    'Ще': 'More', 'Особисте': 'Personal', 'Регулярні платежі': 'Recurring payments', 'Останні записи': 'Latest entries', 'Детальніше': 'More details', '· платежі й порівняння': '· payments and comparison', 'Записів ще немає. Натисніть «+».': 'No entries yet. Tap “+”.', 'Повернули борг': 'Paid a debt back', 'Скинули на картку': 'Put on the card',
    'заплачено': 'paid',
    'і виберіть, що сталося. Два головні числа:': 'and choose what happened. Two main numbers:', '— гроші на спільній картці: залишок з минулих місяців плюс внески цього місяця мінус витрати з картки;': '— the money on the shared card: what was left from previous months plus this month’s contributions minus card spending;', '— різниця між тим, що вклав кожен, і вашими частками. Під кожним числом є «Звідки це число?».': '— the difference between what each of you put in and your shares. Each number has “Where does this number come from?”.',
    'Скинули на спільну картку': 'Put on the shared card',
    'Натисніть': 'Tap', '«+» → «На картку». З цього складається бюджет місяця.': '“+” → “To card”. This makes up the month’s budget.',
    '«+», хто платив: «Спільна картка», для кого: «Для нас». Зменшує бюджет і гроші на картці. Платять за це ті, хто скинув на картку, у пропорції внесків.': '“+”, who paid: “Shared card”, for whom: “For us”. Reduces the budget and the money on the card. It is paid by whoever put money on the card, in proportion to contributions.',
    '«+», хто платив: «Я», для кого: «Для нас». Ділиться за частками — партнер винен вам свою частину.': '“+”, who paid: “Me”, for whom: “For us”. Split by shares: your partner owes you their part.',
    '«+», хто платив: «Спільна картка», для кого: «Для мене». Зменшує бюджет і повністю рахується на вас.': '“+”, who paid: “Shared card”, for whom: “For me”. Reduces the budget and counts fully against you.',
    'Нічого не записувати або записати в розділі «Моє». На спільний бюджет і борг не впливає.': 'Record nothing, or add it under “Mine”. It does not affect the shared budget or the debt.',
    '«+» → «Борг». Не записуйте це як витрату чи внесок.': '“+” → “Debt”. Do not record it as an expense or a contribution.',
    'Отримали зарплату чи аванс': 'Got a salary or advance', '«+» → «Дохід». Це особисте, спільну картку не чіпає. Частину, яку скидаєте на картку, записуйте окремо: «На картку».': '“+” → “Income”. This is personal and does not touch the shared card. Record the part you put on the card separately: “To card”.',
    'Скільки кожен фактично заплатив за спільне: зі своєї картки, а витрати зі спільної — у пропорції внесків на неї. Це порівнюється з вашою часткою витрат. Гроші, що ще лежать на картці, борг не створюють.': 'How much each person actually paid for shared things: from their own card, and shared-card spending in proportion to their top-ups. It is compared with your share of costs. Money still sitting on the card does not create debt.',
    'Додати запис': 'Add an entry',
    'Клавіша N': 'Key N',
    'Що сталося?': 'What happened?', 'Витратили гроші': 'We spent money', 'Покупка або платіж: спільний чи особистий': 'A purchase or payment: shared or personal', 'Переказ із зарплати чи авансу на спільну картку': 'A transfer from salary or advance to the shared card', 'Повернули борг': 'Paid a debt back', 'Один з вас переказав гроші іншому, щоб вирівняти': 'One of you sent money to the other to even things out', 'Отримали гроші': 'We received money', 'Зарплата, аванс чи подарунок на свою картку': 'Salary, advance or a gift onto your own card',
    'Хто скинув': 'Who put it in', 'Хто віддав гроші': 'Who paid it back', 'Хто отримав': 'Who received it', 'Що це': 'What is it', 'Наприклад: зарплата, аванс': 'For example: salary, advance', 'Дата': 'Date', 'Назад': 'Back', 'Записати': 'Save', 'Скасувати': 'Cancel',
    'Дохід записується в «Моє» вибраної людини і не чіпає спільну картку.': 'The income goes to that person’s “Mine” tab and does not touch the shared card.',
    'Звідки це число?': 'Where does this number come from?', 'Зрозуміло': 'Got it', 'Можна ще витратити': 'Still can spend', 'Скинули на картку': 'Put on the card', 'Спільні витрати': 'Shared expenses',
    'Скинули на картку цього місяця': 'Put on the card this month', 'Витратили разом': 'Spent together', 'Зі спільної картки': 'From the shared card', 'Особисте, куплене зі спільної картки': 'Personal, bought with the shared card', 'Коригування (звірка з банком)': 'Adjustment (bank check)', 'Відкладено в цілі': 'Set aside for goals', 'Окремо відкладено в цілі (не входить у витрати)': 'Set aside for goals separately (not counted as spending)', 'Залишилось': 'Left', 'Перевитрата': 'Over budget',
    'Велике число — гроші на спільній картці разом із залишком з минулих місяців. Витрати зі своїх карток гроші з неї не забирають — їх ураховує борг.': 'The big number is the money on the shared card, including what was left from previous months. Spending from your own cards does not take money off it; the debt accounts for it.',
    'Разом за місяць': 'Total for the month', 'Це переказ на спільну картку, не зарплата. Зарплати записуються в «Моє».': 'This is a transfer to the shared card, not a salary. Salaries go into “Mine”.',
    'Особисті покупки сюди не входять. Хто платив своєю карткою, потрапляє в «Хто кому винен».': 'Personal purchases are not included. Whoever paid with their own card ends up in “Who owes whom”.',
    'Було на старті': 'At the start', 'Витратили зі спільної картки': 'Spent from the shared card', 'Записи з пізнішою датою': 'Records with a later date', 'Звірити з карткою': 'Match with my card', 'Скільки зараз на вашій картці?': 'How much is on your card now?', 'Сума з банку': 'Amount from the bank', '«Вільний залишок» стане цією сумою. Доходи й витрати не зміняться — різниця піде в «з минулих».': '“Free balance” will become this amount. Income and spending stay the same — the difference goes into “from previous months”.', 'Прибрати звірку': 'Remove the match', 'Вкажіть суму, яка зараз на картці (можна 0 або з мінусом).': 'Enter the amount on the card now (0 or negative is fine).', 'Особисте, куплене з картки': 'Personal, bought with the card', 'Має бути на картці': 'Should be on the card',
    'Це розрахунок від дати «Облік з». Якщо в банку інакше, звірте суму в «На картку».': 'This is calculated from the “Count from” date. If the bank shows something different, reconcile it under “To the card”.',
    'Борг': 'Debt', 'Результат': 'Result', 'Заплачено = спільне, оплачене зі своєї картки, + ваша доля витрат зі спільної картки (за тим, чиї внески були на картці в момент покупки) − особисте, куплене зі спільної. Витрати діляться за частками, різниця й дає борг. Гроші, що ще лежать на картці, борг не створюють.': 'Paid = shared things paid from own card + your part of shared-card spending (by whose top-ups were on the card at the time of purchase) − personal things bought with the shared card. Costs are split by shares, the difference is the debt. Money still on the card does not create debt.',
    'Скинули на картку (місяць)': 'Put on the card (month)', 'Лишилось на картці': 'Left on the card', 'Хто кому винен': 'Who owes whom', 'Скинути гроші на спільну картку': 'Put money on the shared card', 'Хто скидав цього місяця': 'Who put money in this month',
    'На картку': 'To the card', 'Борги': 'Debts', 'Ви квити': 'You are even', '✓ Ви квити': '✓ You are even', 'Скільки було на картці на старті': 'Card balance at the start', 'Рахувати борги з дати': 'Count debts from', 'Місяць бюджету починається з дня': 'Budget month starts on day', 'Наприклад, 6: «Листопад» — це 6 листопада – 5 грудня. 1 — звичайний календарний місяць.': 'For example, 6: “November” runs from 6 November to 5 December. 1 means a regular calendar month.', 'Показати від дня зарплати': 'Show from payday', 'Показати календарний місяць': 'Show the calendar month',
    // шпаргалка в Балансі (v5.6.1)
    'Як записувати, щоб не плутатись': 'How to record things without getting confused', 'Три різні числа:': 'Three different numbers:', 'Можна ще витратити': 'Still available to spend',
    '— внески місяця мінус усі спільні витрати;': '— this month’s contributions minus all shared spending;', 'На спільній картці': 'On the shared card', '— реальні гроші на картці;': '— the real money on the card;', 'Хто кому доплачує': 'Who owes whom', '— борг за частками.': '— the balance by shares.',
    'Скинули гроші на спільну картку': 'Put money on the shared card', 'Записи → Внески: хто і скільки. З внесків складається бюджет місяця.': 'Records → Contributions: who and how much. Contributions make up the monthly budget.',
    'Заплатили спільною карткою за спільне': 'Paid for something shared with the shared card', 'Витрата, хто платив: «Спільна картка». Зменшує бюджет і гроші на картці, борг не змінює.': 'Expense, who paid: “Shared card”. Lowers the budget and the card money.',
    'Заплатили своєю карткою за спільне': 'Paid for something shared with your own card', 'Витрата, хто платив: ви «зі своїх», для кого: «Спільна». Ділиться за частками — партнер винен вам свою частину.': 'Expense, who paid: you (own money), for whom: “Shared”. Split by shares — your partner owes you their part.',
    'Купили собі спільною карткою': 'Bought something for yourself with the shared card', 'Витрата, хто платив: «Спільна картка», для кого: «Особисте». Зменшує бюджет і повністю рахується на вас.': 'Expense, who paid: “Shared card”, for whom: “Personal”. Lowers the budget and counts fully against you.',
    'Купили собі своєю карткою': 'Bought something for yourself with your own card', 'Лише в розділі «Моє» або взагалі не записувати. На спільний бюджет і борг не впливає.': 'Only under “Mine”, or don’t record it at all. It does not affect the shared budget or the balance.',
    'Віддали партнерові борг': 'Paid your partner back', 'Ми → Баланс → кнопка «Переказ для…». Не записуйте це як витрату чи внесок.': 'Us → Balance → the “Transfer to…” button. Don’t record it as an expense or a contribution.',
    'Переказ між своїми картками, повернення покупки': 'Transfer between your own cards, a refund', 'Не записувати. Імпорт з банку такі операції вимикає сам.': 'Don’t record it. Bank import switches these off by itself.',
    // бюджет місяця (v5.6)
    'Бюджет місяця': 'Monthly budget', 'спільний бюджет для двох': 'a shared budget for two', 'Перевитрата бюджету': 'Over budget by', 'Внесено цього місяця:': 'Put in this month:', 'витрачено:': 'spent:', 'Запишіть внесок на картку — з нього складається бюджет місяця.': 'Record a contribution to the card — it makes up the monthly budget.',
    // імпорт з банку (v5.5)
    'Імпорт з банку': 'Bank import', 'Виписка CSV або XLSX: перевірте й оберіть, що додати в бюджет.': 'A CSV or XLSX statement: review it and pick what goes into the budget.',
    'Завантажити виписку': 'Upload statement', 'Виписка': 'Statement', 'Внеску ще немає': 'No contribution yet', 'Записати внесок': 'Add a contribution', 'Видалити запис': 'Delete entry', 'Точно видалити? Натисніть ще раз': 'Really delete? Tap again', 'Пара і бюджет': 'Couple and budget', 'Телефон і сповіщення': 'Phone and notifications', 'Вигляд': 'Appearance', 'Безпека і копії': 'Security and backups', 'Копія у файл': 'Backup to a file', 'Налаштувати': 'Customize', 'PIN-захист': 'PIN lock', 'Змінити': 'Change', 'Встановити': 'Set up', 'Увімкнено: вкладку можна заблокувати кнопкою вгорі.': 'On: lock this tab with the button at the top.', 'Не встановлено: вкладку бачить кожен, хто відкрив застосунок.': 'Not set: anyone who opens the app can see this tab.', 'Імпорт з банку: виписка CSV або XLSX': 'Bank import: CSV or XLSX statement', 'Закрити': 'Close', 'Чия картка у виписці': 'Whose card is this statement for', 'Файл виписки (CSV або XLSX)': 'Statement file (CSV or XLSX)',
    'Монобанк, ПриватБанк та інші виписки з колонками «Дата» і «Сума». Файл читається на цьому пристрої.': 'Monobank, PrivatBank and other statements with Date and Amount columns. The file is read on this device.',
    'Запамʼятати мої зміни як правила': 'Remember my changes as rules', 'Оберіть файл': 'Choose a file', 'Нічого не вибрано': 'Nothing selected', 'Частини більші за суму покупки': 'Parts exceed the purchase amount',
    'Розділити': 'Split', 'Спільне': 'Shared', 'Моє': 'Mine', '— не враховувати': '— leave out', 'Прибрати частину': 'Remove part', 'Сума частини': 'Part amount', 'Категорія частини': 'Part category',
    'Розділити на дві категорії': 'Split into two categories', 'Частина має бути меншою за суму витрати.': 'The part must be smaller than the expense.',
    'Усі операції з цього файлу вже є в застосунку.': 'Every transaction in this file is already in the app.', 'У файлі не знайшлося операцій.': 'No transactions found in the file.',
    'Забути правила імпорту?': 'Forget import rules?', 'Забути': 'Forget', 'Не знайшов рядок із заголовками (Дата, Сума…).': 'Could not find the header row (Date, Amount…).',
    'У файлі немає стовпців дати або суми.': 'The file has no date or amount columns.', 'Не вдалося прочитати файл. Потрібен інтернет для першого відкриття Excel.': 'Could not read the file. Opening Excel the first time needs internet.',
    // Оболонка, меню, вхід
    'Бюджет для двох': 'Budget for two', 'Головна': 'Home', 'Записи': 'Records', 'План': 'Plan', 'Особисте': 'Personal', 'Ми': 'Us',
    'Розділи': 'Sections', 'Підрозділи': 'Subsections', 'Світла або темна тема': 'Light or dark theme', 'Світла / темна тема': 'Light / dark theme',
    'Налаштування': 'Settings', 'Попередній місяць': 'Previous month', 'Наступний місяць': 'Next month',
    'Онлайн': 'Online', 'Синхронізовано': 'Synced', 'Помилка мережі': 'Network error', 'Підключення...': 'Connecting…', 'Офлайн': 'Offline',
    'Увійдіть, щоб побачити спільний бюджет.': 'Sign in to see your shared budget.', 'Пароль': 'Password', 'Увійти': 'Sign in', 'Забули пароль?': 'Forgot password?',
    'Невірний email або пароль.': 'Wrong email or password.', 'Неправильний формат email.': 'Invalid email format.',
    'Забагато спроб. Зачекайте кілька хвилин.': 'Too many attempts. Wait a few minutes.', 'Немає інтернету. Для першого входу потрібна мережа.': 'No internet. The first sign-in needs a connection.',
    'Цей акаунт вимкнено.': 'This account is disabled.', 'Не вдалося увійти. Спробуйте ще раз.': 'Could not sign in. Try again.',
    'Введіть email, і ми надішлемо посилання для зміни пароля.': 'Enter your email and we will send a password reset link.',
    'Перевірте пошту': 'Check your email', 'Якщо такий акаунт існує, на нього надіслано посилання для зміни пароля.': 'If this account exists, a password reset link has been sent to it.',
    'Акаунт': 'Account', 'Ви увійшли як': 'Signed in as', 'Вийти з акаунта': 'Sign out', 'Вийти з акаунта?': 'Sign out?', 'Вийти': 'Sign out',
    'Немає доступу до бази': 'No access to the database',
    // Загальне
    'Скасувати': 'Cancel', 'Підтвердити': 'Confirm', 'Зрозуміло': 'OK', 'Сповіщення': 'Notice', 'Успіх': 'Done', 'Збережено': 'Saved', 'Готово': 'Done',
    'Зберегти': 'Save', 'Додати': 'Add', '+ Додати': '+ Add', 'Редагувати': 'Edit', 'Редагувати витрату': 'Edit expense', 'Редагувати дохід': 'Edit income', 'Редагувати регулярний платіж': 'Edit recurring payment', 'Редагувати ціль': 'Edit goal', 'Редагувати особистий дохід': 'Edit personal income', 'Редагувати особисту витрату': 'Edit personal expense', 'Редагувати передплату': 'Edit subscription', 'Видалити': 'Delete', 'Відмінити': 'Undo', 'Прибрати': 'Remove',
    'Усі': 'All', 'Новіші': 'Newest', 'Старіші': 'Oldest', 'Сума ↓': 'Amount ↓', 'Сума ↑': 'Amount ↑', 'Пошук…': 'Search…', 'Пошук...': 'Search…',
    'Дата': 'Date', 'Назва': 'Name', 'Сума': 'Amount', 'Сума (': 'Amount (', 'Категорія': 'Category', 'Тип': 'Type', 'Примітка': 'Note', 'Джерело': 'Source',
    'Немає записів': 'No records', 'Необов’язково': 'Optional', 'Необов’язково': 'Optional', 'Профілі та дати оновлено!': 'Profiles and dates updated!', 'Параметри збережено!': 'Settings saved!',
    'Однакові імена': 'Same names', 'Імена партнерів мають відрізнятися: за ними застосунок розрізняє, хто платив.': 'Partner names must differ: the app uses them to tell who paid.',
    // Головна
    'Можна ще витратити': 'Still available to spend', 'На спільній картці:': 'On the shared card:', 'Картка в мінусі': 'Card is overdrawn', 'з цього місяця:': 'from this month:', 'за цей місяць:': 'this month:', 'мінус з минулих:': 'shortfall from previous months:', 'залишок з минулих:': 'left from previous months:', 'Є на картці зараз': 'On the card now', 'Витратили зі спільної картки': 'Spent from the shared card', 'Підсумок місяця': 'Month summary', 'Лишилось з внесків цього місяця': 'Left from this month’s contributions', 'Перевитрата внесків цього місяця': 'Overspent this month’s contributions', 'День місяця': 'Day of the month', 'Вкажіть число від 1 до 28: не в кожному місяці є 29–31 число.': 'Enter a number from 1 to 28: not every month has days 29–31.', 'Спільна картка': 'Shared card', 'Ліміти': 'Limits', 'Усі категорії': 'All categories',
    'вичерпано': 'used up', 'вклад цього місяця': 'paid this month', 'Вирівняти': 'Settle up', 'Баланс між вами рівний': 'You are even',
    'Найближчі платежі': 'Upcoming payments', 'прострочено': 'overdue', 'скоро': 'soon', 'Сплатити': 'Pay',
    'Спільні витрати за категоріями': 'Shared spending by category', 'Вклад партнерів за місяць': 'Partner contributions this month', 'Без витрат': 'No expenses',
    // Категорії, які створює застосунок
    'Оренда': 'Rent', 'Комунальні': 'Utilities', 'Продукти': 'Groceries', 'Ресторани': 'Restaurants', 'Розваги': 'Entertainment', 'Транспорт': 'Transport',
    'Здоровʼя': 'Health', 'Здоров’я': 'Health', 'Інше': 'Other', 'Передплати': 'Subscriptions', 'Скарбничка': 'Savings jar',
    'Хобі': 'Hobbies', 'Косметика/Догляд': 'Beauty/Care', 'Книги': 'Books', 'Одежа': 'Clothes', 'Ґаджети': 'Gadgets', 'Авто/Спорт': 'Car/Sport', 'Ігри/Підписки': 'Games/Subscriptions',
    // Швидка витрата
    'Швидка витрата': 'Quick expense', 'Швидко додати витрату': 'Quickly add an expense', 'Записати витрату': 'Record an expense', 'Що купили': 'What you bought',
    'Хто платив і для кого': 'Who paid and for whom', '· Спільна картка, спільна витрата': '· Shared card, shared expense', 'Хто платив': 'Who paid', 'Для кого': 'For whom',
    'Спільна витрата': 'Shared expense', 'Спільно': 'Together', 'Сьогодні': 'Today', 'Вчора': 'Yesterday', 'Вкажіть суму.': 'Enter an amount.', 'Особисту покупку оплачує картка або сам власник.': 'A personal purchase is paid by the card or by its owner.',
    // Записи
    'Витрати': 'Expenses', 'Внески': 'Contributions', 'Додати витрату': 'Add expense', 'Назва витрати': 'Expense name', 'Хто сплатив': 'Who paid', '+ Додати витрату': '+ Add expense',
    'Продукти...': 'Groceries…', 'Контроль лімітів за категоріями (План / Факт)': 'Category limits (plan vs actual)', 'Близько': 'Close', 'У нормі': 'On track', 'Перевищено': 'Over',
    'Невитрачений залишок лімітів за місяць:': 'Unspent limits this month:', 'Перенести в ціль': 'Move to a goal', 'Ліміти на категорії (місяць)': 'Category limits (month)',
    'Вкажіть максимальну суму витрат для кожної категорії.': 'Set the maximum monthly spend for each category.', 'Без ліміту': 'No limit', 'Ліміт ₴': 'Limit ₴',
    'Історія витрат': 'Expense history', 'Спільних регулярних цього місяця немає. Особисті — увімкніть перемикач вище': 'No shared recurring payments this month. For personal ones, turn on the switch above', 'Додати в ціль: сума і хто вносить': 'Add to goal: amount and who pays in', 'Платник:': 'Paid by:', 'Усі платники': 'All payers', '— без цілі —': '— no goal —',
    'Внесок на спільну картку': 'Contribution to the shared card', 'Ваші зарплати й інші доходи тепер записуються в особистих вкладках. Тут лише перекази на спільну картку.': 'Salaries and other income now go in the personal sections. Only transfers to the shared card go here.',
    'Хто вніс': 'Who paid in', '+ Додати внесок': '+ Add contribution', 'Внесок за місяць': 'Contribution for the month', 'Фактичний баланс у банку': 'Actual bank balance',
    'Розрахунковий баланс. Раз на тиждень звіряйте його з банком: різниця запишеться одним записом, і дрібні покупки можна не вносити окремо.': 'Calculated balance. Check it against the bank once a week: the difference is recorded as one entry, so small purchases need not be entered one by one.',
    'Звірити': 'Reconcile', 'Внески за місяць': 'Contributions this month', 'Внесків за цей місяць немає': 'No contributions this month',
    // План
    'Регулярні': 'Recurring', 'Цілі': 'Goals', 'Регулярні платежі': 'Recurring payments', 'Нова регулярна операція': 'New recurring item',
    'Платежі, відкладання в ціль, кредити, зарплати та щомісячні внески на картку. Кожен платіж проводиться одним натисканням.': 'Payments, savings, loans, salaries and monthly card top-ups. Each one is recorded with a single tap.',
    'Платіж': 'Payment', 'Відкладання в ціль': 'Saving towards a goal', 'Кредит / борг': 'Loan / debt', 'Кредит / Борг': 'Loan / debt', 'Дохід (зарплата)': 'Income (salary)', 'Внесок на картку': 'Card top-up',
    'Витрата': 'Expense', 'Накопичення': 'Savings', 'Борг': 'Debt', 'Борг / Кредит': 'Debt / loan',
    'Щомісяця': 'Monthly', 'Щотижня': 'Weekly', 'Щокварталу': 'Quarterly', 'Щороку': 'Yearly', 'Частота': 'Frequency', 'Перший платіж': 'First payment',
    'Діє до (необов’язково)': 'Ends (optional)', 'Діє до (необов’язково)': 'Ends (optional)', 'Хто платить': 'Who pays', 'Спільний': 'Shared', 'Оренда, зарплата...': 'Rent, salary…',
    'Цього місяця': 'This month', 'Прострочено': 'Overdue', 'Скоро': 'Soon', 'Заплановано': 'Planned', 'Сплачено': 'Paid', 'Відкласти': 'Set aside', 'Відкладено': 'Set aside',
    'Отримано': 'Received', 'Переказано': 'Transferred', 'спільний': 'shared', 'з картки': 'from the card',
    'Створити ціль накопичення': 'Create a savings goal', 'Встановлюйте спільні цілі або особисті скарбнички.': 'Set shared goals or personal savings jars.', 'Назва цілі': 'Goal name',
    'Цільова сума (': 'Target amount (', 'Цільова дата (опц.)': 'Target date (optional)', '+ Створити ціль': '+ Create goal', 'Спільна': 'Shared', 'Спільна ціль': 'Shared goal',
    'Останні внески:': 'Recent contributions:', 'Відпустка...': 'Holiday…', 'Ціль досягнуто!': 'Goal reached!',
    // Особисте
    'Мій дохід мінус внесок у спільне, витрати й відкладене': 'My income minus my share, spending and savings', 'Без PIN': 'No PIN', 'Захищено': 'Protected', 'Без захисту': 'Not protected',
    'Дохід': 'Income', 'У спільне': 'To shared', 'Витрачено': 'Spent', 'Вільний залишок': 'Free balance', 'Вільний залишок ': 'Free balance', 'Особисті цілі': 'Personal goals', 'Скарбнички': 'Savings jars',
    'Внести залишок': 'Add the remainder', 'Мої регулярні': 'My recurring', '+ Додати в «Регулярні»': '+ Add to Recurring', 'Додати власний дохід': 'Add my income',
    'Додати особисту витрату': 'Add a personal expense', 'Власні категорії та ліміти': 'My categories and limits', 'Мої доходи': 'My income', 'Мої витрати': 'My expenses',
    'Структура особистих витрат': 'Personal spending breakdown', 'Додайте витрату за період': 'Add an expense for this period', 'Назва (iPad)': 'Name (iPad)', 'Ціль ₴': 'Target ₴',
    'Підробіток': 'Side job', 'Покупка': 'Purchase', 'Нова категорія...': 'New category…', 'розділ заблоковано': 'section locked', 'Розблокувати': 'Unlock', 'Розділ заблоковано': 'Section locked',
    // Ми: баланс
    'Баланс': 'Balance', 'Баланс між партнерами': 'Balance between partners',
    'вклав': 'paid in', 'Історія переказів між вами': 'Transfers between you', 'Підтверджених розрахунків ще немає': 'No confirmed settlements yet',
    // Ми: налаштування
    'Аналітика за місяцями': 'Monthly analytics', 'Графіки й підсумки': 'Charts and totals', 'Налаштування пари та бюджету': 'Couple and budget settings',
    'Керуйте іменами партнерів, валютою та категоріями': 'Manage partner names, currency and categories', 'Персоналізація партнерів': 'Partner profiles',
    'Перший партнер': 'First partner', 'Другий партнер': 'Second partner', "Ім'я": 'Name', 'Ім’я': 'Name', 'Аватар': 'Avatar', 'Ініціал імені': 'Initial',
    'Квітка': 'Flower', 'Зірка': 'Star', 'Сонце': 'Sun', 'Місяць': 'Moon', 'Листок': 'Leaf', 'Серце': 'Heart', 'Блискавка': 'Lightning', 'Хвиля': 'Wave', 'Гори': 'Mountains',
    'Кава': 'Coffee', 'Кіт': 'Cat', 'Музика': 'Music', 'Паросток': 'Sprout', 'День народження': 'Birthday', 'Колір': 'Colour', 'Дата річниці пари': 'Anniversary date',
    'Зберегти профілі та дати': 'Save profiles and dates', 'Фінансові параметри': 'Money settings', 'Валюта': 'Currency', '50 / 50 (Порівну)': '50 / 50 (Equal)',
    'Пропорційно доходу': 'Proportional to income', 'Пропорційно': 'Proportional', 'Баланс картки на дату старту': 'Card balance on the start date', 'Баланс між вами рахується з': 'Balance between you counts from',
    'Зберегти параметри': 'Save settings', 'Категорії витрат': 'Expense categories', 'Відновити типові': 'Restore defaults', 'Автокопії': 'Automatic backups',
    'Страховка від випадкового видалення. Сервер щоночі зберігає копію всього бюджету (30 днів), а цей пристрій — раз на день і перед масовими змінами (останні 7).': 'Insurance against accidental deletion. The server keeps a copy of the whole budget every night (30 days), and this device once a day and before bulk changes (last 7).',
    'На сервері': 'On the server', 'На цьому пристрої': 'On this device', 'Зробити копію зараз': 'Back up now', 'Відновити': 'Restore', 'Відновити копію?': 'Restore this copy?', 'Копію відновлено.': 'Copy restored.', 'щоночі': 'nightly', 'вручну': 'manual', 'перед відновленням': 'before restore', 'Зачекайте…': 'Please wait…', 'Увійдіть у застосунок ще раз.': 'Sign in to the app again.', 'Сервер не налаштовано.': 'The server is not set up.', 'Копій ще немає: перша з’явиться вночі або після «Зробити копію зараз».': 'No copies yet: the first appears overnight or after “Back up now”.',
    'перед переходом на модель внесків': 'before switching to contributions', 'перед масовою зміною': 'before a bulk change', 'щоденна': 'daily',
    'Повернути внески': 'Restore contributions', 'Відновити все': 'Restore everything', 'Тема оформлення': 'Theme', 'Зайчик': 'Bunny', 'Хом\u2019ячок': 'Hamster', 'Мочі': 'Mochi', 'Щічки повні заощаджень': 'Cheeks full of savings', 'Круглий і солодкий': 'Round and sweet', 'Кошеня': 'Kitten', 'Цукерка': 'Candy', 'М\u2019яко, як зефір': 'Soft as marshmallow', 'Тепло й мурчно': 'Warm and purring', 'Солодкий бюджет': 'Sweet budget', 'Вибір зберігається на цьому пристрої.': 'Saved on this device.',
    'Авто за календарем': 'Auto by calendar', 'Без сезонності': 'No seasonal colours', 'стандартна тема': 'standard theme', 'Позначки партнерів': 'Partner markers', 'Ініціали': 'Initials', 'Емодзі': 'Emoji',
    'Цей запис щойно видалили на іншому телефоні.': 'This record was just deleted on the other phone.',
    'Нові з картки': 'New from card', 'Усе одно додати': 'Add anyway', 'Прийшли з телефона. У бюджет потрапить лише те, що ви додасте.': 'Sent from a phone. Only what you add goes into the budget.', 'Додати': 'Add', 'Пропустити': 'Skip', 'Сума': 'Amount', 'Категорія': 'Category', 'Чиє': 'Whose', 'Спільне · зі спільної картки': 'Shared · from the shared card', 'Згорнути': 'Collapse', 'Надходження': 'Incoming', 'Додати як дохід': 'Add as income', 'Разом витратили': 'Spent together', 'Чий це телефон?': 'Whose phone is this?', 'У вас нових немає.': 'Nothing new for you.', 'змінити': 'change', 'Сховати інший телефон': 'Hide the other phone', 'Вніс(ла) на картку': 'Put on the card', 'Чий дохід': 'Whose income', 'Переказ на картку': 'Transfer to card', 'Вкажіть суму більше нуля.': 'Enter an amount above zero.', 'Скопійовано': 'Copied',
    'Автоплатежі з телефона': 'Payments from your phone', "Оплата Apple Pay чи Google Pay сама з'являється на головній у «Нові з картки». Кожен налаштовує свій телефон своїм посиланням.": 'An Apple Pay or Google Pay payment appears on Home under “New from card” by itself. Each of you sets up your own phone with your own link.',
    'Скопіювати посилання': 'Copy link', 'Новий ключ': 'New key', 'Створити посилання': 'Create link', 'Як налаштувати iPhone': 'How to set up an iPhone', 'Посилання': 'Link', 'Створити': 'Create',
    '«Новий ключ» вимикає старе посилання: тоді його треба вставити в телефон заново. Посилання нікому не пересилайте.': '“New key” turns off the old link, so it has to be pasted into the phone again. Do not send the link to anyone.',
    'Натисніть «Скопіювати посилання» біля свого імені.': 'Tap “Copy link” next to your name.',
    'Відкрийте застосунок «Команди» → вкладка «Автоматизація» → «+» (або «Нова автоматизація»).': 'Open the Shortcuts app → Automation tab → “+” (or “New Automation”).',
    'Оберіть «Транзакція» (Transaction), позначте свої картки, «Запускати одразу» (Run Immediately) → «Далі».': 'Choose “Transaction”, select your cards, “Run Immediately” → “Next”.',
    '«Нова пуста автоматизація» → «Додати дію» → знайдіть «Отримати вміст URL» (Get Contents of URL).': '“New Blank Automation” → “Add Action” → find “Get Contents of URL”.',
    'У поле URL вставте скопійоване посилання.': 'Paste the copied link into the URL field.',
    'Розкрийте стрілку біля дії: Метод — POST, Тіло запиту — JSON.': 'Expand the arrow on the action: Method — POST, Request Body — JSON.',
    '«Готово». Заплатіть будь-що через Apple Pay — за кілька секунд платіж буде на головній.': '“Done”. Pay for anything with Apple Pay — in a few seconds the payment is on Home.',
    'Додайте 4 поля (Додати нове поле → Текст): amount = змінна «Сума» (Amount), merchant = «Продавець» (Merchant), card = «Картка або пропуск» (Card or Pass), src = iphone.': 'Add 4 fields (Add new field → Text): amount = the “Amount” variable, merchant = “Merchant”, card = “Card or Pass”, src = iphone.',
    'Перевірити': 'Test', 'Надсилаю…': 'Sending…', 'Перевіряю…': 'Checking…', 'Як налаштувати Android': 'How to set up Android', 'Перевірити текст сповіщення': 'Check a notification text', 'Перевірити текст': 'Check text',
    'Вставте текст сповіщення банку, щоб побачити, що з нього вийде. Нічого не записується.': 'Paste a bank notification text to see what comes out of it. Nothing is saved.',
    'Працює: тестовий платіж 1 ₴ з’явиться на головній. Його можна пропустити.': 'Works: a 1 ₴ test payment will appear on Home. You can skip it.',
    'Сервер ще не бачить цей ключ. Зачекайте хвилину й спробуйте знову.': 'The server does not see this key yet. Wait a minute and try again.',
    'Немає зв’язку з сервером.': 'No connection to the server.', 'Вставте текст сповіщення.': 'Paste a notification text.', 'Спершу створіть посилання.': 'Create a link first.',
    'Це не покупка — буде пропущено.': 'Not a purchase — it will be skipped.', 'Сервер ще не бачить ключ. Зачекайте хвилину.': 'The server does not see the key yet. Wait a minute.', 'Суму не знайдено.': 'No amount found.', 'Перевірка зв’язку': 'Connection test',
    'Встановіть MacroDroid із Google Play (безкоштовної версії досить).': 'Install MacroDroid from Google Play (the free version is enough).',
    'У MacroDroid: «Додати макрос» (Add Macro). Назвіть його UsBudget.': 'In MacroDroid: “Add Macro”. Name it UsBudget.',
    'Тригер «+» → «Пристрій» → «Сповіщення» (Notification) → «Сповіщення отримано» (Notification Received). Оберіть застосунки банків, якими платите, і «Будь-який вміст». Дозвольте MacroDroid доступ до сповіщень.': 'Trigger “+” → Device → Notification → “Notification Received”. Pick the bank apps you pay with and “Any content”. Allow MacroDroid notification access.',
    'Дія «+» → «Мережа» (Connectivity / Web) → «HTTP-запит» (HTTP Request). Метод POST, у поле URL вставте скопійоване посилання.': 'Action “+” → Connectivity / Web → “HTTP Request”. Method POST, paste the copied link into URL.',
    'У «Параметри запиту» (Query parameters) додайте три: src = android; title = кнопка «…» (Magic text) → «Заголовок сповіщення» (Notification title); text = «…» → «Текст сповіщення» (Notification text).': 'Under “Query parameters” add three: src = android; title = “…” (Magic text) → Notification title; text = “…” → Notification text.',
    'Збережіть макрос (галочка).': 'Save the macro (tick).',
    'Налаштування телефона → Батарея → MacroDroid → «Без обмежень», щоб телефон його не присипляв.': 'Phone settings → Battery → MacroDroid → “Unrestricted”, so the phone does not put it to sleep.',
    'Заплатіть будь-що: за кілька секунд платіж буде на головній. Зарахування, коди й повідомлення без суми сервер пропускає сам.': 'Pay for anything: in a few seconds the payment is on Home. Incoming money, codes and messages without an amount are skipped by the server.',
    'Конвертер': 'Converter', 'Конвертер валют': 'Currency converter', 'Віддаю': 'You give', 'Отримую': 'You get', 'Закрити': 'Close', 'Назад': 'Back', 'Поміняти місцями': 'Swap', 'Пошук': 'Search', 'Пошук: USD, біткоїн, Apple…': 'Search: USD, bitcoin, Apple…', 'Нічого не знайдено': 'Nothing found', 'Ціни ще не завантажено': 'Prices not loaded yet', 'Завантажую ціни…': 'Loading prices…', 'Немає ціни для цієї пари': 'No price for this pair',
    'Обрані': 'Favourites', 'Валюти': 'Currencies', 'Криптовалюти': 'Cryptocurrencies', 'Метали': 'Metals', 'Акції та ETF': 'Stocks and ETFs',
    'Не вдалося отримати ціни, а збережених ще немає. Перевірте інтернет і відкрийте ще раз.': 'Could not get prices and none are saved yet. Check your internet and open again.',
    'Це середній ринковий курс, в обміннику чи банку він інший. Акції — із затримкою близько 15 хвилин.': 'This is the mid-market rate; a bank or exchange office uses a different one. Stocks are delayed by about 15 minutes.',
    'валюти й метали': 'currencies and metals', 'криптовалюти': 'cryptocurrencies', 'акції': 'stocks', 'валюти й метали, акції': 'currencies and metals, stocks',
    'Гривня': 'Hryvnia', 'Долар США': 'US dollar', 'Євро': 'Euro', 'Злотий': 'Zloty', 'Фунт стерлінгів': 'Pound sterling', 'Швейцарський франк': 'Swiss franc', 'Чеська крона': 'Czech koruna', 'Канадський долар': 'Canadian dollar', 'Єна': 'Yen', 'Турецька ліра': 'Turkish lira', 'Золото (унція)': 'Gold (ounce)', 'Срібло (унція)': 'Silver (ounce)', 'Платина (унція)': 'Platinum (ounce)', 'Паладій (унція)': 'Palladium (ounce)', 'Біткоїн': 'Bitcoin', 'Ефіріум': 'Ethereum',
    'Свій період': 'Custom period', 'Рахувати особистий бюджет з дати й до дати, а не за календарний місяць': 'Count the personal budget between two dates instead of a calendar month',
    'З': 'From', 'До': 'To', 'У цьому періоді немає': 'None in this period',
    'Дата «до» раніша за «з». Поки рахується вибраний місяць.': 'The “to” date is before the “from” date. The selected month is used for now.',
    'Вкажіть дату «з». Поки рахується вибраний місяць.': 'Set the “from” date. The selected month is used for now.',
    'Показувати особисті платежі': 'Show personal payments', 'Особисті видно у вкладках партнерів': 'Personal ones are in each partner’s tab',
    'Особисті платежі партнерів теж у списку': 'Partners’ personal payments are in the list too',
    'Анімації': 'Animations', 'Плавні переходи, хвиля при натисканні, анімовані графіки й числа': 'Smooth transitions, tap ripple, animated charts and numbers',
    'Застосунок і сповіщення': 'App and notifications', 'Встановіть UsBudget на головний екран і отримуйте нагадування про платежі.': 'Install UsBudget on your home screen and get payment reminders.',
    'У меню браузера виберіть': 'In the browser menu choose', '«Встановити застосунок»': '“Install app”', 'або': 'or', '«Додати на головний екран»': '“Add to Home Screen”',
    'Сповіщення заборонено в налаштуваннях телефона або браузера для цього сайту. Дозвольте їх там і поверніться сюди.': 'Notifications are blocked for this site in your phone or browser settings. Allow them there and come back.',
    'Чий це телефон:': 'Whose phone is this:', 'Увімкнути сповіщення': 'Turn on notifications', 'Вимкнути': 'Turn off', 'Тестове сповіщення': 'Test notification',
    'PIN-захист особистих вкладок': 'PIN for personal sections', 'Захистіть особисті розділи від випадкового перегляду.': 'Protect personal sections from casual viewing.',
    'Поточний PIN': 'Current PIN', 'Новий PIN (4-8 цифр)': 'New PIN (4–8 digits)', 'Резервне копіювання': 'Backup', 'Експорт у JSON': 'Export to JSON', 'Імпорт з JSON': 'Import from JSON', 'Очистити все': 'Clear everything',
    'Мова інтерфейсу': 'Language', 'Українська': 'Українська', 'Партнер 1': 'Partner 1', 'Партнер 2': 'Partner 2', 'Spotify, зал...': 'Spotify, salary…', 'Spotify, зарплата...': 'Spotify, salary…',
    // Аналітика
    'Аналітика': 'Analytics', 'Спільні витрати та внески': 'Shared spending and contributions', 'Баланс картки на кінець місяця': 'Card balance at month end',
    'Категорії: цей місяць проти минулого': 'Categories: this month vs last', 'Зміна': 'Change', 'Підсумки за місяцями': 'Monthly totals', 'Спільні витрати': 'Shared spending',
    'Картка': 'Card', 'Особисті підсумки': 'Personal totals', 'Норма': 'Rate', 'Зберегли': 'Kept', 'На себе': 'For me', 'Експорт і звіт': 'Export and report', 'Звіт для друку / PDF': 'Printable report / PDF',
    'Особисті дані заблокованих розділів не потрапляють ні в експорт, ні у звіт.': 'Personal data from locked sections is left out of both the export and the report.',
    'Куди пішли гроші': 'Where the money went', 'Темп місяця': 'Monthly pace', 'Решта': 'Other', 'Частки категорій': 'Category shares', 'Спільних витрат за цей період ще немає.': 'No shared expenses in this period yet.',
    'Місяць завершено': 'Month finished', 'У середньому за день': 'Average per day', 'Якщо так і далі, до кінця місяця вийде': 'At this pace, by the end of the month you will reach',
    // Діалоги
    "Баланс врегульовано": "Balance settled",
    "Вимкнено": "Turned off",
    "Відновити копію?": "Restore this backup?",
    "Відновлення": "Restore",
    "Демо-дані": "Demo data",
    "Збігається": "Matches",
    "Звіт завантажено": "Report downloaded",
    "Надіслано": "Sent",
    "Не вдалося": "Something went wrong",
    "Не вдалося увімкнути": "Could not turn on",
    "Немає дозволу": "No permission",
    "Нічого повертати": "Nothing to restore",
    "Очищення": "Clear data",
    "Очищено": "Cleared",
    "Перенести залишок?": "Move the remainder?",
    "Повернути внески?": "Restore contributions?",
    "Помилка": "Error",
    "Підписку збережено": "Subscription saved",
    "Підтвердити розрахунок?": "Confirm the settlement?",
    "Скасувати оплату?": "Cancel the payment?",
    "Скасувати проведення?": "Undo this entry?",
    "Скинути PIN?": "Reset PIN?",
    "Увага": "Attention",
    "🎉 Ціль досягнуто!": "🎉 Goal reached!",
    "PIN встановлено!": "PIN set!",
    "PIN знято.": "PIN removed.",
    "PIN має бути від 4 до 8 цифр.": "The PIN must be 4 to 8 digits.",
    "Але тестове сповіщення не надіслалося: схоже, серверну частину ще не налаштовано на Vercel (ключі в Environment Variables). Див. інструкцію в README.": "But the test notification was not sent: the server part does not seem to be set up on Vercel yet (keys in Environment Variables). See the README.",
    "Без дозволу на сповіщення нагадування не надходитимуть.": "Without notification permission, reminders will not arrive.",
    "Браузер заблокував нове вікно, тож звіт збережено файлом. Відкрийте його й натисніть «Друкувати / PDF».": "The browser blocked the new window, so the report was saved as a file. Open it and press “Print / PDF”.",
    "Введіть суму внеску.": "Enter the contribution amount.",
    "Видалити всі записи?": "Delete all records?",
    "Внески повернуто.": "Contributions restored.",
    "Відновити типові категорії?": "Restore default categories?",
    "Дані імпортовано!": "Data imported!",
    "Дата «до» раніша за перший платіж.": "The end date is earlier than the first payment.",
    "Демо-дані завантажено!": "Demo data loaded!",
    "Завантажити демо-записи?": "Load demo records?",
    "Залишок внесено до цілі та списано з вільного балансу.": "The remainder went to the goal and was taken from the free balance.",
    "Залишок не є позитивним для переказу!": "There is no positive remainder to move!",
    "Залишіть хоча б одну категорію.": "Keep at least one category.",
    "Категорія вже існує!": "This category already exists!",
    "Категорії відновлено!": "Categories restored!",
    "Копію відновлено.": "Backup restored.",
    "Нагадування на цьому пристрої вимкнено.": "Reminders are off on this device.",
    "Не вдалося завантажити модуль Excel. Перевірте інтернет або скористайтеся CSV: він теж відкривається в Excel.": "Could not load the Excel module. Check your connection or use CSV: it opens in Excel too.",
    "Не вдалося підписатися на сповіщення. Перевірте інтернет і спробуйте ще раз.": "Could not subscribe to notifications. Check your connection and try again.",
    "Невірний формат.": "Invalid format.",
    "Ніхто нікому не винен за цей період.": "Nobody owes anybody for this period.",
    "Особистий платіж оплачує картка або хтось із партнерів.": "A personal payment is paid by the card or by one of the partners.",
    "Поточний PIN невірний.": "The current PIN is wrong.",
    "Розрахунковий баланс збігається з банком.": "The calculated balance matches the bank.",
    "Тестове сповіщення має з’явитися за кілька секунд.": "The test notification should appear in a few seconds.",
    "Усі внески з цієї копії вже є в застосунку.": "All contributions from this backup are already in the app.",
    "Усі записи видалено.": "All records deleted.",
    "Фінансові параметри оновлено.": "Money settings updated.", "Частка з урахуванням змін": "Share, with changes over time", "Доступна нова версія": "A new version is available", "Оновити": "Update", "Пізніше": "Later",
    "Ціль уже досягнута.": "The goal is already reached.",
    "Видалити й скинути": "Delete and reset",
    "Скасувати оплату": "Cancel payment",
    "Повернути": "Restore",
    "Відновити": "Restore",
    "Перенести": "Move",
    "Очистити": "Clear",
    "Завантажити": "Load",
    '6 місяців': '6 months', '12 місяців': '12 months', 'Вибраний місяць': 'Selected month', 'Рік вибраного місяця': 'Year of the selected month', 'Увесь час': 'All time',
    // v6.29
    'Чим платили': 'Paid with', 'monobank — без налаштування телефона': 'monobank: no phone setup needed', 'Кожна оплата карткою monobank сама приходить у «Нові з картки», навіть якщо телефон вимкнено.': 'Every monobank card payment arrives in “New from card” by itself, even if the phone is off.', 'Відкрийте api.monobank.ua у браузері, увійдіть через застосунок monobank (QR-код) і скопіюйте свій токен.': 'Open api.monobank.ua in a browser, sign in with the monobank app (QR code) and copy your token.', 'Vercel → ваш проєкт → Settings → Environment Variables: додайте змінну з назвою, що стоїть біля вашого імені нижче, а значення — токен. Save, потім Deployments → Redeploy.': 'Vercel → your project → Settings → Environment Variables: add a variable named as shown next to your name below, with the token as its value. Save, then Deployments → Redeploy.', 'Тут: «Створити посилання» біля свого імені (якщо ще немає), потім «Підключити monobank».': 'Here: “Create link” next to your name (if there is none yet), then “Connect monobank”.', 'токен на Vercel є': 'token is on Vercel', 'токена на Vercel ще немає': 'no token on Vercel yet', 'Підключити monobank': 'Connect monobank', 'Токен лише читає виписку — переказати гроші ним не можна. Зберігається тільки на Vercel; у застосунок і в чат його не вставляйте.': 'The token can only read your statement; it cannot move money. It is stored only on Vercel; do not paste it into the app or a chat.', 'Підключаю…': 'Connecting…', 'Готово: наступна оплата карткою monobank з’явиться в «Нові з картки».': 'Done: your next monobank card payment will appear in “New from card”.', 'Спершу натисніть «Створити посилання» біля свого імені вгорі.': 'First tap “Create link” next to your name above.', 'Сервер не впізнав вхід. Вийдіть і увійдіть у застосунок ще раз.': 'The server did not recognise your sign-in. Sign out and sign in again.', 'Хто платив?': 'Who paid?', 'Для кого?': 'For whom?', 'Для нас': 'For us', 'Для мене': 'For me', 'Я': 'Me', 'Борг не зміниться.': 'The debt will not change.', 'Витрата': 'Expense', 'На картку': 'To card', 'Дохід': 'Income', 'Борг': 'Debt', 'Гроші підуть зі спільної картки.': 'The money comes off the shared card.', 'Своя покупка за свої гроші — борг не зміниться.': 'Your own purchase with your own money: the debt does not change.', 'Виберіть категорію.': 'Choose a category.',
    // v6.29
    'у спільне за місяць': 'into shared this month', 'Внесків на картку ще немає': 'No card top-ups yet', 'Коли хтось скине гроші на спільну картку, запишіть це — і тут буде видно, скільки ще можна витратити.': 'When one of you puts money on the shared card, record it and you will see here how much is left to spend.', 'Витратили більше, ніж внесли': 'Spent more than you put in',
    // v6.29
    'Ліміти за категоріями: скільки лишилось': 'Category limits: what is left', 'Є запас': 'Room left', 'Понад ліміт': 'Over the limit', 'Вичерпано': 'Used up', 'Мало лишилось': 'Running low',
    // v6.29
    // v6.84
    'Запис': 'Record', 'Запису немає': 'No record', 'Відновити': 'Restore', 'Запис відновлено': 'Record restored',
    // v6.83
    'Уже сплачені платежі': 'Payments already made', 'Не змінювати, лише майбутні': 'Leave as is, future ones only',
    // v6.82
    'Покупки': 'Purchases', 'За цей період покупок ще немає.': 'No purchases this period yet.',
    // v6.81
    'Видалити дані бюджету з цього телефона?': 'Delete the budget data from this phone?',
    'У вашому акаунті все лишиться, після входу бюджет завантажиться знову.': 'Everything stays in your account; the budget loads again after you sign in.',
    'Є зміни, які ще не надіслані в базу. Якщо видалити дані, вони зникнуть. Краще зачекайте на інтернет.': 'Some changes have not been sent to the database yet. If you delete the data, they will be lost. Better wait for the internet.',
    'Вийти й видалити дані': 'Sign out and delete data',
    'Зникнуть і автокопії, сповіщення на цьому телефоні вимкнуться.': 'Auto backups go too, and notifications on this phone turn off.',
    'Вийти, автокопії лишити': 'Sign out, keep auto backups',
    'перед виходом': 'before sign-out',
    // v6.80
    'Що це за операція': 'What this is',
    'Не регулярний': 'Not a recurring one',
    'Звичайний дохід': 'Ordinary income',
    'Провести': 'Record',
    'Поповнити ціль': 'Top up the goal',
    'Поповнити': 'Top up',
    'Змінити внесок': 'Edit contribution',
    'Видалити внесок': 'Delete contribution',
    'Внесок видалено': 'Contribution deleted',
    'Внесок змінено': 'Contribution updated',
    'За рахунок': 'Paid from',
    'Час': 'Time',
    'Останні внески': 'Recent contributions',
    'З ліміту або іншою датою': 'From a limit or on another date',
    'Свої гроші, без ліміту': 'Own money, no limit',
    'Введіть суму внеску.': 'Enter the contribution amount.',
    'Ця дата ще не настала.': 'This date is in the future.',
    'Цей внесок щойно змінили на іншому телефоні. Відкрийте його ще раз.': 'This contribution was just changed on another phone. Open it again.',
    'Гроші підуть з вашого особистого бюджету в ціль, ліміт того місяця зменшиться на цю суму.': 'The money goes from your personal budget into the goal, and that month’s limit drops by this amount.',
    'Гроші підуть зі спільної картки в ціль, ліміт того місяця зменшиться на цю суму.': 'The money goes from the shared card into the goal, and that month’s limit drops by this amount.',
    'Гроші підуть з особистого бюджету в ціль, ліміти не зміняться.': 'The money goes from the personal budget into the goal; limits stay the same.',
    'Гроші підуть з особистого бюджету в ціль.': 'The money goes from the personal budget into the goal.',
    'Гроші підуть з особистого бюджету. Щоб вносити за рахунок ліміту, задайте особистий ліміт категорії в цій вкладці.': 'The money comes from the personal budget. To pay from a limit, set a personal category limit on this tab.',
    'Тут усі записи місяця за їхньою датою — і ті, що раніше за дату «Рахувати з». Вище — лише гроші, що пройшли через картку.': 'This counts every record of the month by its date, including those before the “Count from” date. Above is only the money that went through the card.',
    'Борг змінився': 'The debt has changed',
    'Поки вікно було відкрите, дані оновились. Перевірте суму й запишіть ще раз.': 'The data was updated while this window was open. Check the amount and record it again.',
    'Перейменувати категорію': 'Rename category', 'Нова назва': 'New name', 'Введіть назву до 40 символів.': 'Enter a name of up to 40 characters.', 'Така категорія вже є.': 'This category already exists.',
    'Цієї категорії вже немає: її змінили на іншому телефоні.': 'This category is gone: it was changed on the other phone.', 'Категорію перейменовано': 'Category renamed',
    'Назва зміниться і в уже записаних витратах, лімітах та регулярних платежах. Суми не зміняться.': 'The name also changes in recorded expenses, limits and recurring payments. Amounts stay the same.',
    'Відновити типові категорії? Ваші власні категорії зникнуть зі списку разом з їхніми лімітами, записи залишаться.': 'Restore the default categories? Your own categories will leave the list together with their limits; records stay.',
    'Видалити категорію?': 'Delete the category?',
    // v6.29
    'Усі ліміти': 'All limits',
    // v6.29
    '✓ Боргу немає': '✓ No debt', 'Ви квити — ніхто нікому не винен.': 'You are square — nobody owes anybody.', 'Сьогодні записали обоє — ви молодці': 'You both logged something today — well done', 'Боргу немає': 'No debt', 'Записати повернення боргу?': 'Record the debt repayment?', 'Кожен покриває свою частку спільних витрат. «Заплачено» — що людина вже покрила: спільне, оплачене своєю карткою, і її частина витрат зі спільної картки (за тим, чиї внески були на картці в момент покупки), мінус її особисте зі спільної картки. Хто покрив менше за свою частку, винен різницю. Гроші, що лежать на картці, боргу не створюють.': 'Each of you covers your share of the shared expenses. “Paid” is what a person has already covered: shared things paid with their own card plus their part of the shared-card spending (by whose top-ups were on the card at the time of purchase), minus their personal purchases from the shared card. Whoever covered less than their share owes the difference. Money still on the card creates no debt.', 'Скільки було на спільній картці в день старту': 'Shared card balance on the start day', 'Сума з банку на дату нижче — щоб «Можна ще витратити» збігалося з карткою.': 'The bank balance on the date below, so that “Still available to spend” matches the card.', 'Рахувати з дати': 'Count from', 'Записи до цієї дати не впливають ні на борг, ні на суму на картці.': 'Entries before this date affect neither the debt nor the card balance.', 'Це розрахунок від дати «Рахувати з дати» в налаштуваннях. Якщо в банку інакше, звірте суму: Записи → На картку.': 'This is calculated from the “Count from” date in settings. If the bank shows a different amount, check it in Entries → To the card.',
    // v6.29
    'Кожен покриває свою частку спільних витрат — частки задаються в налаштуваннях. Хто покрив менше за свою частку, винен різницю. Гроші, що лежать на картці, боргу не створюють.': 'Each of you covers your share of the shared expenses; the shares are set in settings. Whoever covered less than their share owes the difference. Money still on the card creates no debt.', 'Повернення боргу': 'Debt repayments', 'Повернень боргу ще не було': 'No debt repayments yet',
    // v6.29
    'Спільних цілей ще немає. Додайте першу — наприклад, «Відпустка» на 30 000 ₴, і тут з’явиться банка, що наповнюється.': 'No shared goals yet. Add your first, for example “Holiday” for 30,000 ₴, and a jar that fills up will appear here.', 'Цілей ще немає. Додайте першу вище — наприклад, «Відпустка» на 30 000 ₴.': 'No goals yet. Add your first above, for example “Holiday” for 30,000 ₴.', 'Передплат ще немає. Додайте, наприклад, Spotify за 150 ₴ — і вона врахується в «Можна витратити на себе».': 'No subscriptions yet. Add one, for example Spotify for 150 ₴, and it will count in “Safe to spend on you”.', '· риска — сьогодні': '· the mark is today', 'Витрат за цей період немає. Додати: «+» → «Для мене».': 'No expenses for this period. To add one: “+” → “For me”.', 'Доходів за цей період немає. Додати: «+» → «Дохід».': 'No income for this period. To add some: “+” → “Income”.', 'Особисті гроші: дохід мінус те, що пішло у спільне, витрати й відкладене': 'Personal money: income minus what went into shared, spending and savings', 'мінус з минулих місяців:': 'minus from previous months:', 'залишок з минулих місяців:': 'left from previous months:', 'Звірити зі своєю карткою': 'Match with your card', 'Звірити з банком': 'Match with bank', 'Фільтр': 'Filter', 'Якщо число не збігається з банком — введіть суму з картки, і залишок вирівняється': 'If the number does not match the bank, enter the amount from your card and the balance will be adjusted', 'Якщо число не збігається з банком — введіть суму з картки, і залишок вирівняється.': 'If the number does not match the bank, enter the amount from your card and the balance will be adjusted.', '«Вільний залишок» стане цією сумою. Доходи й витрати не зміняться — різниця піде в «залишок з минулих місяців».': '“Free balance” will become this amount. Income and spending do not change; the difference goes into “left from previous months”.',
    // v6.29
    'Оплачено': 'Paid', 'Прибрати позначку?': 'Remove the mark?',
    // v6.29
    'Нічого відкладати': 'Nothing to set aside', 'Вільного залишку за цей період немає.': 'There is no free balance for this period.', 'Відкласти залишок': 'Set aside the balance',
    // v6.29
    'Пошук у записах': 'Search entries', 'Порядок': 'Order', 'За який час': 'Time range', 'Період для вивантаження': 'Export period', 'Ціль для залишку': 'Goal for the remainder', 'Нова категорія': 'New category', 'Відновити типові категорії': 'Restore default categories',
    // v6.29
    'Календарний місяць': 'Calendar month', 'Тиждень': 'Week', 'Спільні витрати (місяць)': 'Shared expenses (month)', 'Платник': 'Paid by', 'Розподіл': 'Split', 'Дії': 'Actions', 'Ціль': 'Goal', 'Тип та власник цілі': 'Goal type and owner', 'Розподіл за замовчуванням': 'Default split', 'одні кольори щомісяця': 'same colours every month', 'У цьому місяці регулярних операцій немає': 'No recurring payments this month',
    // v6.29
    'Видалено': 'Deleted', 'Вкажіть дату.': 'Enter a date.', 'Перевірте дату.': 'Check the date.', 'Зміни збережено': 'Changes saved', 'Звірити з банком?': 'Check against the bank?', 'Збігається': 'It matches', 'Сума на картці збігається з банком — записувати нічого не треба.': 'The card balance matches the bank; nothing to record.',
    // v6.29
    'Скільки має бути на картці за записами. Раз на тиждень звіряйте з банком: введіть суму з банку — різниця запишеться одним рядком, і дрібні покупки можна не вносити окремо.': 'How much should be on the card according to your entries. Check it against the bank once a week: enter the bank amount and the difference is recorded as one line, so small purchases need not be entered one by one.', '💳 Залишок на картці на кінець місяця': '💳 Card balance at month end', 'Залишок на картці на кінець місяця': 'Card balance at month end', '💳 Кредит у банку': '💳 Bank loan', 'Кредит у банку': 'Bank loan', 'Сума на картці в банку': 'Card balance in the bank',
    // v6.29
    'Записати повернення': 'Record repayment', 'Записати дохід': 'Record income',
    // v6.29
    'Хто платив:': 'Paid by:',
    // v6.29
    'Один з вас переказав гроші іншому, щоб закрити борг': 'One of you sent money to the other to clear the debt',
    // v6.30
    'Особисте зі спільної картки': 'Personal from the shared card', 'З них у межах лімітів': 'Of which within limits', 'З них поза лімітами': 'Of which outside limits',
    // v6.69: спрощення
    'Внесків ще немає': 'No contributions yet', 'Історія боргу і повернення': 'Debt history & repayments',
    'Кожен день, коли борг змінився. Натисніть день, щоб побачити записи й виправити їх.': 'Every day the debt changed. Tap a day to see its records and fix them.',
    'Усі повернення боргу': 'All repayments', 'Хто скільки заплатив': 'Who paid how much',
    'Кожен покриває свою частку спільних витрат — частки задаються в налаштуваннях. Хто покрив менше за свою частку, винен різницю. Гроші, скинуті на спільну картку, борг не змінюють: його змінюють покупки (своїми чи з картки) і повернення боргу.': 'Each person covers their share of shared spending — shares are set in settings. Whoever covered less than their share owes the difference. Money put on the shared card does not change the debt: purchases (own money or card) and repayments do.',
    'Огляд': 'Overview', 'Графіки': 'Charts', 'Звіти': 'Reports', 'Висновки місяця': 'Month in brief', 'Розділ аналітики': 'Analytics section',
    'Вільно до кінця періоду': 'Free until the end of the period', 'Бракує до кінця періоду': 'Short until the end of the period',
    // v6.70: важливі й неважливі ліміти
    'Обов’язкове': 'Essentials', 'Бажане': 'Nice-to-have', 'Важливий': 'Essential', 'Неважливий': 'Optional', 'Деталі й перекинути': 'Details & move',
    'Перекинути залишок': 'Move what’s left', 'Перекинути': 'Move', 'Перекинуто сюди': 'Moved in', 'Перекинуто звідси': 'Moved out',
    'Ліміт цього місяця': 'This month’s limit', 'Ліміт з налаштувань': 'Limit from settings', 'Списано в цілі': 'Moved to goals', 'Лишилось': 'Left',
    'Перекидання цього місяця': 'Moves this month', 'У ціль': 'To a goal', 'В інший ліміт': 'To another limit', 'На інші витрати': 'To other spending',
    'Куди перекинути': 'Where to move', 'Ліміт': 'Limit', 'Інші витрати': 'Other spending', '→ Інші витрати': '→ Other spending', '← Інші витрати': '← Other spending',
    'Нічого перекидати': 'Nothing to move', 'Поки не можна': 'Not yet', 'На обов’язкове може не вистачити': 'Essentials may run short',
    'На обов’язкове й бажане вистачає': 'Enough for essentials and extras', 'На обов’язкове вистачає': 'Enough for essentials',
    'Важливий: гроші під нього заброньовані до кінця місяця.': 'Essential: the money for it is reserved until the end of the month.',
    'Неважливий: залишок можна будь-коли перекинути в ціль, інший ліміт чи на інші витрати.': 'Optional: what is left can be moved any time to a goal, another limit or other spending.',
    'Гроші підуть з вашого особистого бюджету в ціль, ліміт на цей місяць зменшиться.': 'The money goes from your personal budget to the goal; this month’s limit gets smaller.',
    'Гроші підуть зі спільної картки в ціль, ліміт на цей місяць зменшиться.': 'The money goes from the shared card to the goal; this month’s limit gets smaller.',
    'Гроші лишаються на картці: цей ліміт меншає, вибраний — більшає. Діє лише цього місяця.': 'The money stays on the card: this limit shrinks, the chosen one grows. This month only.',
    'Ліміт меншає, і ці гроші можна витратити на будь-що. Діє лише цього місяця.': 'The limit shrinks and this money can be spent on anything. This month only.',
    'Ліміт меншає, і ці гроші можна витратити на покупки без ліміту. Діє лише цього місяця.': 'The limit shrinks and this money can go to purchases without a limit. This month only.',
    'Поповнить «Непередбачене» — на покупки без ліміту. Діє лише цього місяця.': 'Tops up “Unplanned” — for purchases without a limit. This month only.',
    'Рахунки цієї категорії за місяць уже сплачено, тож залишок вільний.': 'This category’s bills for the month are paid, so what is left is free.',
    'До кінця місяця менше тижня. Переконайтеся, що на обов’язкове ще вистачить.': 'Less than a week left in the month. Make sure essentials are still covered.',
    // v6.71
    'Перекидання лімітів:': 'Limit moves:', 'Сповіщати, коли партнер перекидає': 'Notify when the partner moves money',
    'Сховати на цей місяць': 'Hide for this month',
  };

  var P = [
    [/^«(.+)» позначено сплаченим, але в обліку його немає, тож у витрати й борг він не входить\. Відновити запис на (.+)\?$/, '“$1” is marked paid but has no record, so it is not in expenses or the debt. Restore a record of $2?'],
    [/^Виправити платіж за (.+)$/, function (_, d) { return 'Fix the payment for ' + (tr(d) || d); }], [/^Виправити всі сплачені: (\d+)$/, 'Fix all paid ones: $1'],
    [/^(\d+ \S+) записано: (.+?)\. Від цього залежить борг\.$/, function (_, d, w) { return (tr(d) || d) + ' recorded: ' + (tr(w) || w) + '. The debt depends on it.'; }],
    [/^(\d{2}\.\d{2}) · схоже, вже записано: «(.+)»$/, '$1 · looks already recorded: “$2”'],
    [/^Регулярний: (.+)$/, 'Recurring: $1'], [/^Дохід: (.+)$/, 'Income: $1'], [/^регулярних: (\d+)$/, 'recurring: $1'], [/^Звірити з регулярними: (\d+)$/, 'Match with recurring: $1'], [/^Звірено з регулярними: (\d+)$/, 'Matched with recurring: $1'],
    [/^Уже позначено сплаченим за (\S+) — вдруге не додається\.$/, 'Already marked paid for $1 — not added twice.'],
    [/^Уже позначено сплаченим за (\S+) — другого запису не буде\.$/, 'Already marked paid for $1 — no second record.'],
    [/^Уже позначено сплаченим за (\S+) — другого запису не буде\. Суму виправимо: (.+) → (.+)\.$/, 'Already marked paid for $1 — no second record. Amount will be corrected: $2 → $3.'],
    [/^Буде позначено сплаченим за (\S+)\. Зазвичай (.+), запишемо (.+)\.$/, 'Will be marked paid for $1. Usually $2, will record $3.'],
    [/^Буде позначено сплаченим за (\S+)\. Збіглися сума й дата — перевірте, чи це він\.$/, 'Will be marked paid for $1. Amount and date match — check that it is the one.'],
    [/^Буде позначено сплаченим за (\d\d\.\d\d)\.$/, 'Will be marked paid for $1.'],
    [/^Ліміт «(.+)» · заброньовано$/, '“$1” limit · reserved'], [/^Ліміт «(.+)» · (.+)$/, '“$1” limit · $2'],
    [/^Свої гроші: (.+)$/, 'Own money: $1'], [/^До цілі бракує лише (.+)\.$/, 'The goal needs only $1 more.'], [/^У ліміті «(.+)» лишилось (.+)\.$/, 'The “$1” limit has $2 left.'],
    [/^Додано в ціль: (.+)$/, 'Added to the goal: $1'], [/^Усі внески \((\d+)\)$/, 'All contributions ($1)'], [/^(.+) · ліміт «(.+)»$/, '$1 · “$2” limit'], [/^Змінити внесок: (.+)$/, 'Edit contribution: $1'],
    [/^Схоже на повтор: «(.+)» теж чекає, телефон (.+)$/, 'Looks like a repeat: “$1” is also waiting, phone: $2'],
    [/^Схоже на повтор: уже записано «(.+)», (.+)$/, 'Looks like a repeat: “$1” is already recorded, $2'],
    [/^перекинуто сюди (.+)$/, 'moved here $1'],
    [/^«(.+)» понад ліміт на (.+)\.$/, '«$1» is over its limit by $2.'],
    [/^Покрити з «(.+)» · (.+)$/, 'Cover from «$1» · $2'],
    [/^Неважливі ліміти: лишилось (.+)$/, 'Optional limits: $1 left'],
    [/^Усе в ціль · (.+)$/, 'All to the goal · $1'],
    [/^На обов’язкове бракує (.+)$/, 'Short for essentials: $1'],
    [/^на бажане бракує (.+)$/, 'short for extras: $1'],
    [/^Перекинути з «(.+)»$/, 'Move from «$1»'],
    [/^Лишилось (.+)$/, '$1 left'],
    [/^Тип ліміту: (.+)$/, 'Limit type: $1'],
    [/^(.+) · важливий$/, '$1 · essential'],
    [/^→ ціль «(.+)»$/, '→ goal «$1»'],
    [/^У ліміті «(.+)» залишку немає\.$/, 'Nothing is left in «$1».'],
    [/^«(.+)» — важливий ліміт: гроші під нього заброньовані\. Перекинути його залишок можна, коли рахунки цієї категорії за місяць сплачено, або в останні 7 днів місяця\. Якщо ці гроші справді зайві, позначте ліміт як неважливий\.$/, '«$1» is an essential limit: its money is reserved. You can move what is left once this category’s bills for the month are paid, or in the last 7 days of the month. If the money really is spare, mark the limit as optional.'],
    [/^На картці (.+), а на обов’язкове цього місяця треба ще (.+)\. Усе одно перекинути (.+) у «(.+)»\?$/, 'The card has $1, and essentials still need $2 this month. Move $3 to «$4» anyway?'],
    [/^Разом витратили (.+)\. Запишіть внесок — і тут буде видно, скільки ще можна витратити\.$/, 'Together you spent $1. Record a contribution to see how much you can still spend.'],
    [/^Запишіть внесок — і тут буде видно, скільки ще можна витратити\.$/, 'Record a contribution to see how much you can still spend.'],
    [/^Разом витратили (.+) — на (.+) більше, ніж за ті самі дні минулого місяця$/, 'Spent $1 together — $2 more than the same days last month'],
    [/^Разом витратили (.+) — на (.+) менше, ніж за ті самі дні минулого місяця$/, 'Spent $1 together — $2 less than the same days last month'],
    [/^Разом витратили (.+)$/, 'Spent $1 together'],
    [/^Найбільше — «(.+)»: (.+) \((\d+)%\)$/, 'Most went to “$1”: $2 ($3%)'],
    [/^Найдорожчий день — (.+): (.+)$/, 'Priciest day — $1: $2'],
    [/^повернення (.+)$/, 'repayment $1'],
    [/^Борг: ([^·]+) → ([^·]+)$/, 'Debt: $1 → $2'],
    [/^Внесок на картку: (.+)$/, 'Card contribution: $1'],
    [/^Цього місяця разом витратили (.+)\.$/, 'Together you spent $1 this month.'],
    [/^зберете ~(\S+) (\d{4})$/, function (m, mo, y) { var i = monthOf(mo, M_SHORT); if (i === null) return null; return 'reached around ' + MONTHS[i].slice(0, 3) + ' ' + y; }],
    [/^Встигаєте за нинішнім темпом: треба ≈ ([^·]+?)\/міс до (.+)$/, 'On track at your current pace: need ≈ $1/mo by $2'],
    [/^Було: (.+)$/, 'Was: $1'], [/^платник: (.+)$/, 'paid by $1'], [/^особисте (.+)$/, 'personal, $1'],
    [/^Повернення: (.+)$/, 'Repayment: $1'], [/^(\d+) (?:витрата|витрати|витрат)$/, function (m, n) { return n + (n === '1' ? ' expense' : ' expenses'); }], [/^(\d+) (?:внесок|внески|внесків)$/, function (m, n) { return n + (n === '1' ? ' contribution' : ' contributions'); }], [/^(\d+) (?:особиста|особисті|особистих)$/, function (m, n) { return n + ' personal'; }],
    [/^(.+) питає: «А це що\?»$/, '$1 asks: “What is this?”'], [/^(.+): подобається$/, '$1 likes it'], [/^(.+): А це що\?$/, '$1: What is this?'], [/^(.+): Подобається$/, '$1: Like it'], [/^і ще (\d+)$/, 'and $1 more'],
[/^на картці лишиться (.+)$/, 'card will have $1 left'], [/^бракуватиме (.+)$/, '$1 short'],
    // v6.57: частка з дати
    [/^Фінансові параметри оновлено\. Нова частка діє з (.+); минулі місяці рахуються за старою\.$/, function (m, a) { return 'Money settings updated. The new share applies from ' + (tr(a) || a) + '; past months use the old one.'; }],
    // v6.39: менше тексту
    [/^Ліміти: бракує (.+)$/, 'Limits: $1 short'], [/^\(([+−])(.+) з минулих\)$/, '($1$2 from earlier)'], [/^(\d[^А-Яа-яЇїІіЄєҐґ]*) за наступні 12 міс$/, '$1 over the next 12 mo'], [/^частка (\d+)\/(\d+)$/, 'share $1/$2'],
    [/^\+ (\d.*) з картки$/, '+ $1 from the card'], [/^Витрачено (\d+)%$/, 'Spent $1%'], [/^Заплачено (.+) з частки (.+)$/, 'Paid $1 of the $2 share'],
    [/^Стрілка — різниця з (.+) за перші (\d+) (?:день|дні|днів)$/, function (m, a, n) { return 'Arrow — change vs ' + (tr(a) || a) + ' over the first ' + n + ' days'; }],
    [/^Стрілка — різниця з (.+)$/, function (m, a) { return 'Arrow — change vs ' + (tr(a) || a); }],
    // v6.38: пара
    [/^Витрати партнера \((.+)\):$/, 'Partner spending ($1):'], [/^Від (\d.*)$/, 'From $1'],
    // v6.37: мотивація
    [/^День (\d+) з (\d+)$/, 'Day $1 of $2'],
    [/^(Тиждень|Два тижні|Місяць) без «(.+)»$/, function (m, w, c) { return { 'Тиждень': 'A week', 'Два тижні': 'Two weeks', 'Місяць': 'A month' }[w] + ' without “' + c + '”'; }],
    [/^(\d+) (?:день|дні|днів) без «(.+)»$/, '$1 days without “$2”'],
    [/^Зараз: (.+), день (\d+) з (\d+)\.$/, function (m, t, d, n) { var r = tr(t); return 'Now: ' + (r === null ? t : r) + ', day ' + d + ' of ' + n + '.'; }],
    [/^заощаджено ~(.+)$/, 'saved ~$1'], [/^до того заощаджено ~(.+)$/, 'saved ~$1 before that'],
    [/^Виконано! Заощаджено ~(.+)$/, 'Done! Saved ~$1'], [/^Виконано!$/, 'Done!'],
    [/^Челендж зірвано (\d{1,2}\s\S{3}) \((.+)\)$/, function (m, d, x) { return 'Challenge broken on ' + dayEn(d) + ' (' + x + ')'; }],
    [/^Ваш (\d{4}) рік$/, 'Your $1 in review'], [/^Ваш (\d{4}) рік разом$/, 'Your $1 together'], [/^Підсумок (\d{4}) року$/, '$1 summary'],
    [/^записів: (\d+)$/, 'entries: $1'], [/^(\d+) днів$/, '$1 days'], [/^(\d+)% усіх витрат$/, '$1% of all spending'],
    [/^найбільша покупка: «(.+)», (.+)$/, 'biggest purchase: “$1”, $2'], [/^Витратили (\d.*)$/, 'Spent $1'],
    // v6.36: швидкий запис
    [/^Прибрати куплене \((\d+)\)$/, 'Remove bought ($1)'], [/^Категорія як минулого разу: (.+)$/, 'Category as last time: $1'], [/^Категорія з правил імпорту: (.+)$/, 'Category from import rules: $1'],
    [/^Почуто: «(.+)»$/, 'Heard: “$1”'], [/^(\d[^А-Яа-яЇїІіЄєҐґ]*)\/міс$/, '$1/mo'], [/^(\d[^А-Яа-яЇїІіЄєҐґ]*)\/рік$/, '$1/yr'], [/^наступна (\d{1,2}\s\S{3})$/, function (m, d) { return 'next ' + dayEn(d); }],
    // v6.35: куди пішли гроші
    [/^Проти минулого місяця, за перші (\d+) (?:день|дні|днів)$/, function (m, n) { return 'Compared with last month, first ' + n + (n === '1' ? ' day' : ' days'); }],
    [/^Порівняно перші (\d+) (?:день|дні|днів) обох місяців$/, 'Comparing the first $1 days of both months'],
    [/^Разом \(([+−]\d+%)\)$/, 'Total ($1)'], [/^Дрібні витрати \(до (.+)\)$/, 'Small purchases (up to $1)'],
    [/^(\d+) (?:раз|рази|разів)$/, function (m, n) { return n === '1' ? '1 time' : n + ' times'; }], [/^у середньому (\d.*)$/, 'on average $1'],
    // v6.34: цілі
    [/^Темп ≈ (.+)\/міс — зберете ~(\S+) (\d{4})(, пізніше за дедлайн)?$/, function (m, p, mo, y, late) { var i = monthOf(mo, M_SHORT); if (i === null) return null; return 'Pace ≈ ' + p + '/mo — you will reach it around ' + MONTHS[i].slice(0, 3) + ' ' + y + (late ? ', after the deadline' : ''); }],
    [/^На картці лишиться (.+) — ≈ (.+)\/день до (.+)$/, function (m, a, d, t) { return a + ' will be left on the card — ≈ ' + d + '/day until ' + dayEn(t); }],
    [/^Картка піде в мінус на (.+)$/, 'The card will go $1 into the negative'],
    [/^На ліміти потрібно ще (.+) — бракуватиме (.+)$/, 'Limits still need $1 — you will be $2 short'], [/^На ліміти потрібно ще (.+) — вистачить$/, 'Limits still need $1 — there will be enough'],
    [/^Якщо взяти з «(.+)» — ціль відсунеться менш ніж на місяць$/, 'If taken from “$1”, the goal moves back by less than a month'],
    [/^Якщо взяти з «(.+)» — ціль відсунеться на ~(\d+) міс\.$/, function (m, g, n) { return 'If taken from “' + g + '”, the goal moves back by ~' + n + (n === '1' ? ' month' : ' months'); }],
    [/^Торік у (\S+) «(.+)» забрали$/, function (m, mo, c) { var i = monthOf(mo, M_LOC); return i === null ? null : 'Last ' + MONTHS[i] + ', “' + c + '” took'; }],
    [/^Створити ціль (\d.*)$/, 'Create a $1 goal'],
    // v6.33: кінець місяця
    [/^Гроші на картці закінчились ~(.+), за (\d+) (?:день|дні|днів) до кінця місяця$/, function (m, d, n) { return 'The card ran out of money around ' + dayEn(d) + ', ' + n + (n === '1' ? ' day' : ' days') + ' before the month ended'; }],
    [/^Поза лімітами (\d.*?): (.+)$/, function (m, v, l) { return 'Outside limits ' + v + ': ' + l.replace(/ \(понад ліміт\)/g, ' (over the limit)'); }],
    [/^Внесли на (.+) менше, ніж у (\S+)$/, function (m, v, mo) { var i = monthOf(mo, M_LOC); return i === null ? null : 'Put in ' + v + ' less than in ' + MONTHS[i]; }],
    [/^«(.+)» без ліміту 3 місяці поспіль, у середньому (.+)$/, '“$1” has had no limit for 3 months in a row, averaging $2'],
    [/^«(.+)» 3 місяці поспіль понад ліміт (.+), у середньому (.+)$/, '“$1” has been over its $2 limit for 3 months in a row, averaging $3'],
    [/^Додати ліміт (\d.*)$/, 'Add a $1 limit'], [/^Підняти до (\d.*)$/, 'Raise to $1'],
    [/^(.+) буде відкладено (зі спільної картки|з вашого особистого бюджету) у ціль «(.+)»\.$/, function (m, v, src, g) { return v + ' will be set aside ' + (src[0] === 'з' && src[1] === 'і' ? 'from the shared card' : 'from your personal budget') + ' into the goal “' + g + '”.'; }],
    // v6.32: гроші на день, прогноз, серія
    [/^≈ (.+) на день$/, '≈ $1 a day'], [/^ще (\d+) (?:день|дні|днів)$/, function (m, n) { return n === '1' ? '1 day left' : n + ' days left'; }],
    [/^Якщо так і далі — на (.+) лишиться ~(.+)$/, function (m, d, v) { return 'At this pace, about ' + v + ' will be left on ' + dayEn(d); }],
    [/^Якщо витрачати як зараз \((.+)\/\u2060?день\), гроші закінчаться ~(.+)$/, function (m, v, d) { return 'At the current pace (' + v + '/\u2060day), the money runs out around ' + dayEn(d); }],
    [/^(\d+) (?:день|дні|днів) поспіль у межах$/, '$1 days in a row within the plan'],
    [/^Після цього: ≈ (.+)\/день до (.+)$/, function (m, v, d) { return 'After this: ≈ ' + v + '/day until ' + dayEn(d); }],
    [/^Після цього на картці −(.+)$/, 'After this the card will be at −$1'],
    [/^(.+) ÷ (\d+) (?:день|дні|днів) до (.+)$/, function (m, v, n, d) { return v + ' ÷ ' + n + ' days until ' + dayEn(d); }],
    [/^(.+)\/день$/, '$1/day'],
    [/^— (.+)$/, function (a, b) { var r = tr(b); return r === null ? null : '— ' + r; }],
    [/^Поза лімітами витрачено (.+)$/, 'Spent outside limits: $1'], [/^(.+): понад ліміт$/, '$1: over the limit'],
    // v6.29: раніше за загальне «… з …»
    [/^швидше за план: на сьогодні (.+)$/, 'ahead of plan: by today $1'], [/^Витрачено (\d+)%, минуло (\d+)% місяця$/, 'Spent $1%, $2% of the month gone'], [/^лишилось (.+) з (.+)$/, '$1 left of $2'], [/^витрачено (.+) з (.+)$/, '$1 spent of $2'],
    [/^Не вдалося увійти\. Спробуйте ще раз\. \((.+)\)$/, 'Could not sign in. Try again. ($1)'],
    [/^Нові з картки · (\d+)$/, 'New from card · $1'],
    [/^Показати всі \((\d+)\)$/, 'Show all ($1)'],
    [/^сьогодні (\d{2}:\d{2})$/, 'today $1'],
    [/^Спільне · платив\(ла\) (.+)$/, 'Shared · paid by $1'],
    [/^Особисте · (.+) \(платив\(ла\) (.+)\)$/, 'Personal · $1 (paid by $2)'], [/^Витратили на (.+) більше, ніж внесли на картку\.$/, 'Spent $1 more than was put on the card.'],
    [/^Особисте за партнера: (.+)$/, 'Personal paid for partner: $1'],
    [/^Особисте · (.+)$/, 'Personal · $1'],
    [/^Додано: (.+)$/, 'Added: $1'],
    [/^Пропущено: (.+)$/, 'Skipped: $1'],
    [/^(.+) — перевірте суму$/, '$1 — check the amount'],
    [/^Старе посилання на телефоні (.+) перестане працювати\. Створити нове\?$/, 'The old link on $1’s phone will stop working. Create a new one?'],
    [/^Сума (.+), магазин: (.+)$/, 'Amount $1, merchant: $2'],
    [/^Надходження (.+), від: (.+)$/, 'Incoming $1, from: $2'],
    [/^Особистий дохід · (.+)$/, 'Personal income · $1'],
    [/^Помилка сервера: (.+)$/, 'Server error: $1'],
    [/^записів: (\d+)$/, 'records: $1'],
    [/^Дані повернуться до стану на (.+)\. Зміни, зроблені після цього, зникнуть\. Перед цим поточний стан збережеться окремою копією\. Заблоковані особисті розділи не зачіпаються\.$/, 'Data will go back to $1. Changes made after that will be lost. The current state is saved as a separate copy first. Locked personal sections are not touched.'],
    [/^Ціни на (.+)$/, 'Prices as of $1'],
    [/^Застарілі ціни від (.+) — немає зв’язку$/, 'Outdated prices from $1 — no connection'],
    [/^Немає даних: (.+)$/, 'No data: $1'],
    [/^Рахується з (.+) до (.+) включно\. Перемикач місяців на цю вкладку не діє\.$/, 'Counted from $1 to $2 inclusive. The month switcher does not apply to this tab.'],
    [/^Рахується з (.+) без кінцевої дати\. Перемикач місяців на цю вкладку не діє\.$/, 'Counted from $1 with no end date. The month switcher does not apply to this tab.'],
    [/^Приховано особистих: (\d+)\. Їх видно у вкладках партнерів$/, 'Personal hidden: $1. They are in each partner’s tab'],
    [/^спільний, платить (.+)$/, 'shared, paid by $1'], [/^платить (.+)$/, 'paid by $1'],
    [/^(\d{2}\.\d{2}) · (.+)$/, function (m, d, a) { var N = { 'між своїми картками': 'between your own cards', 'схоже, вже додано з телефона': 'looks already added from the phone', 'надходження — вирішіть': 'incoming — your call', 'переказ — вирішіть': 'transfer — your call', 'може бути змішано': 'may be mixed', 'ваше правило': 'your rule', 'ваше правило: не додавати': 'your rule: skip', 'гроші на спільну картку додайте як внесок': 'add money on the shared card as a contribution' }; var parts = a.split(' · ').map(function (x) { return N[x]; }); return parts.indexOf(undefined) >= 0 ? null : d + ' · ' + parts.join(' · '); }],
    [/^Додати (\d+) · витрати (.+?)( · доходи (.+))?$/, function (m, n, a, x, b) { return 'Add ' + n + ' · spending ' + a + (b ? ' · income ' + b : ''); }],
    [/^(.+) · операцій: (\d+)(.*)$/, function (m, b, n, rest) { return b.replace('Монобанк', 'Monobank').replace('ПриватБанк', 'PrivatBank').replace(/^Банк$/, 'Bank') + ' · transactions: ' + n + rest.replace('уже імпортовано раніше', 'already imported'); }],
    [/^Решта (.+) → (.+)$/, function (m, a, c) { return 'Remaining ' + a + ' → ' + (tr(c) || c); }], [/^Дохід: (.+)$/, 'Income: $1'], [/^Забути правила \((\d+)\)$/, 'Forget rules ($1)'],
    [/^Імпортовано записів: (\d+)$/, 'Imported entries: $1'], [/^Розділено: (.+) → (.+)$/, function (m, a, c) { return 'Split: ' + a + ' → ' + (tr(c) || c); }],
    [/^Збережених правил: (\d+)\. Наступний імпорт знову запропонує категорії автоматично\.$/, 'Saved rules: $1. The next import will suggest categories automatically again.'],
    [/^(\S+) (\d{4}) р\.$/, function (m, a, y) { var i = monthOf(a, M_NOM); return i === null ? null : MONTHS[i] + ' ' + y; }],
    [/^(\S+) (\d{4})$/, function (m, a, y) { var i = monthOf(a, M_NOM); return i === null ? null : MONTHS[i] + ' ' + y; }],
    [/^(\S{3}) (\d{4})$/, function (m, a, y) { var i = monthOf(a, M_SHORT); return i === null ? null : MONTHS[i].slice(0, 3) + ' ' + y; }],
    [/^(\S+) (\d{2})$/, function (m, a, y) { var i = monthOf(a, M_SHORT); return i === null ? null : MONTHS[i].slice(0, 3) + ' ' + y; }],
    [/^(\d{1,2}) (\S{3})$/, function (m, d, a) { var i = monthOf(a, M_SHORT); return i === null ? null : d + ' ' + MONTHS[i].slice(0, 3); }],
    [/^(січень|лютий|березень|квітень|травень|червень|липень|серпень|вересень|жовтень|листопад|грудень)$/i, function (m, a) { return MONTHS[monthOf(a, M_NOM)]; }],
    [/^зараз: (\S+)$/, function (m, a) { var i = monthOf(a, M_NOM); return i === null ? null : 'now: ' + MONTHS[i]; }], [/^зараз: (.+)$/, function (m, a) { var r = tr(a); return r === null ? null : 'now: ' + r; }],
    [/^У (\S+) ви разом витратили$/, function (m, a) { var i = monthOf(a, M_LOC); return i === null ? null : 'In ' + MONTHS[i] + ' you spent together'; }],
    [/^Телефон: (.+)$/, 'Phone: $1'],
    [/^Інший телефон: (.+) \((\d+)\)$/, 'Other phone: $1 ($2)'],
    [/^Підсумок (\S+)$/, function (m, a) { var i = monthOf(a, M_GEN); return i === null ? null : MONTHS[i] + ' summary'; }],
    [/^У (\S+) спільних витрат ще немає\.$/, function (m, a) { var i = monthOf(a, M_LOC); return i === null ? null : 'No shared expenses in ' + MONTHS[i] + ' yet.'; }],
    [/^— на (\d+)% (менше|більше), ніж у (\S+)\.$/, function (m, n, d, a) { var i = monthOf(a, M_LOC); return i === null ? null : '— ' + n + '% ' + (d === 'менше' ? 'less' : 'more') + ' than in ' + MONTHS[i] + '.'; }],
    [/^— стільки ж, як у (\S+)\.$/, function (m, a) { var i = monthOf(a, M_LOC); return i === null ? null : '— the same as in ' + MONTHS[i] + '.'; }],
    [/^з (\d.*)$/, 'of $1'], [/^День (\d+) з (\d+)$/, 'Day $1 of $2'], [/^Звірено з карткою (.+):$/, 'Matched with the card on $1:'], [/^(.+) нічого не записував\(ла\) (\d+) (?:день|дні|днів) — залишок і ліміти можуть бути неточні\.$/, '$1 has not recorded anything for $2 days — the balance and limits may be inaccurate.'], [/^(.+) ще нічого не записував\(ла\) — залишок і ліміти можуть бути неточні\.$/, '$1 has not recorded anything yet — the balance and limits may be inaccurate.'], [/^За лімітами лишилось (.+) — грошей вистачає$/, '$1 left within limits — there is enough money'], [/^За лімітами лишилось (.+) — бракує (.+)$/, '$1 left within limits — $2 short'], [/^Було на картці на початку місяця \((.+)\)$/, 'On the card at the start of the month ($1)'], [/^(.*\d.*) з (\d.*)$/, '$1 of $2'], [/^понад ліміт на (.+)$/, 'over by $1'],
    [/^Кому: (.+)$/, 'To: $1'], [/^Особисте: (.+)$/, 'Personal: $1'], [/^· частка (\d+)% = (.+)$/, '· share $1% = $2'], [/^Зі своєї картки: (.+)$/, 'From own card: $1'], [/^Заплачено: (.+)$/, 'Paid by $1'], [/^Частка (\d+)%$/, 'Share $1%'], [/^Скинули на картку: (.+) — (.+)$/, 'Put on the card: $1 — $2'], [/^Борг повернуто: (.+) → (.+), (.+)$/, 'Debt paid back: $1 → $2, $3'], [/^Дохід: (.+) — (.+)$/, 'Income: $1 — $2'], [/^Борг: (.+) → (.+) · (.+)$/, '$1 owes $2: $3'], [/^(.+) доплачує (.+)$/, '$1 owes $2'], [/^(.+) має доплатити (.+)$/, '$1 needs to pay $2'],
    [/^Особисте: (.+)$/, 'Personal: $1'], [/^Особистий:\s+(.+)$/, 'Personal: $1'], [/^Особиста \((.+)\)$/, function (m, a) { return 'Personal (' + (tr(a) || a) + ')'; }], [/^· (.+)$/, function (m, a) { var r = tr(a); return r === null ? null : '· ' + r; }], [/^(.+) \(зі своїх\)$/, '$1 (own money)'],
    [/^Частка (.+), %$/, '$1’s share, %'], [/^Показано (\d+) із (\d+)$/, 'Showing $1 of $2'], [/^записів: (\d+)$/, 'entries: $1'],
    [/^Платежі (.+) \(проведено (.+)\)$/, 'Payments $1 (paid $2)'], [/^доходи (.+)$/, 'income $1'], [/^внески (.+)$/, 'contributions $1'], [/^відкладено (.+)$/, 'saved $1'],
    [/^зі своїх (.+)$/, 'own money $1'], [/^зі своїх$/, 'own money'], [/^Непроведені з минулих місяців: (\d+)$/, 'Unpaid from previous months: $1'], [/^До: (.+)$/, 'By: $1'],
    [/^Прогрес: (\d+)%$/, 'Progress: $1%'], [/^Треба ≈ ([^·]+?)\/міс до ([^·]+?), заплановано ([^·]+?)\/міс$/, 'Need ≈ $1/mo by $2, planned $3/mo'], [/^не вистачає ([^·]+)\/міс$/, 'short by $1/mo'],
    [/^мав (\d+)% = (.+)$/, 'share $1% = $2'], [/^Облік з (.+)$/, 'Tracking since $1'], [/^З зарплати: (.+)$/, 'From payday: $1'], [/^Календарний: (.+)$/, 'Calendar: $1'], [/^частки (.+)$/, 'shares $1'], [/^картка: (.+)$/, 'card: $1'],
    [/^Переказ для (.+): (.+)$/, 'Transfer to $1: $2'], [/^(\d+) КБ$/, '$1 KB'], [/^Додано: (.+) — (.+)$/, function (m, a, b) { return 'Added: ' + (tr(a) || a) + ' — ' + b; }],
    [/^Сума, (.+)$/, 'Amount, $1'], [/^(.+): розділ заблоковано$/, '$1: section locked'], [/^в ціль «(.+)»$/, 'to goal “$1”'], [/^лишилось (\d+) пл\. \((.+)\)$/, '$1 payments left ($2)'],
    [/^(.+) \(регулярний\)$/, '$1 (recurring)'], [/^, це на (.+) більше за ліміти\.$/, ', $1 over the limits.'], [/^, у межах лімітів \((.+)\)\.$/, ', within the limits ($1).'], [/^Не вдалося оновити вхід \((.+)\)\. Перевірте інтернет і відкрийте застосунок ще раз\.$/, 'Could not refresh the sign-in ($1). Check the internet connection and open the app again.'], [/^База не прийняла вхід \((.+)\)\. Закрийте застосунок повністю й відкрийте знову\.$/, 'The database did not accept the sign-in ($1). Close the app completely and open it again.'], [/^Акаунт є у списку дозволених, але бюджет не відкривається\. Перевірте правила бази \(Rules\) — вони мають збігатися з database\.rules\.json\.$/, 'The account is on the allowed list, but the budget does not open. Check the database Rules: they must match database.rules.json.'], [/^Цей акаунт ще не додано до списку дозволених\. У Firebase Console → Realtime Database → Data створіть запис members\/(.+) зі значенням true\.$/, 'This account is not on the allowed list yet. In Firebase Console → Realtime Database → Data, create members/$1 with the value true.'], [/^Внесок до цілі: (.+)$/, 'Goal contribution: $1'],
    [/^(.+), своя картка$/, '$1, own card'], [/^На Vercel немає (MONO_TOKEN_P\d)\. Додайте його і зробіть Redeploy \(крок 2\)\.$/, 'There is no $1 on Vercel. Add it and Redeploy (step 2).'], [/^monobank відповів: (.+)\. Перевірте токен і спробуйте за хвилину\.$/, 'monobank replied: $1. Check the token and try again in a minute.'], [/^Для: (.+)$/, 'For: $1'], [/^Борг стане: (.+) \(зараз: (.+)\)$/, function (m, a, b) { return 'Debt will be: ' + a + ' (now: ' + (b === 'немає' ? 'none' : b) + ')'; }], [/^Боргу не буде \(зараз: (.+)\)$/, 'No debt after this (now: $1)'], [/^Платить (.+) — партнер поверне свою частку через борг\.$/, '$1 pays: the partner pays back their share through the debt.'], [/^Гроші підуть зі спільної картки, покупка особиста: (.+)\.$/, 'The money comes off the shared card; a personal purchase for $1.'], [/^Платить (.+), покупка особиста — (.+) поверне цю суму через борг\.$/, '$1 pays for a personal purchase: $2 pays this amount back through the debt.'],
    [/^З (.+) по (.+) ви разом витратили$/, 'From $1 to $2 you spent together'], [/^З (.+) по (.+) спільних витрат ще немає\.$/, 'No shared expenses from $1 to $2 yet.'], [/^— на (\d+)% (менше|більше), ніж за попередній місяць\.$/, function (m, n, d) { return '— ' + n + '% ' + (d === 'менше' ? 'less' : 'more') + ' than the previous month.'; }], [/^— стільки ж, як за попередній місяць\.$/, '— the same as the previous month.'],
    [/^мало: лишилось з (.+)$/, 'running low, of $1'], [/^лишилось з (.+)$/, 'left of $1'],
    [/^Перейменувати категорію (.+)$/, 'Rename category $1'], [/^Видалити категорію (.+)$/, 'Delete category $1'], [/^Ліміт на місяць: (.+)$/, 'Monthly limit: $1'], [/^«(.+)» зникне зі списку\. Записи з цією категорією залишаться\.$/, '“$1” will be removed from the list. Entries with this category stay.'], [/^понад ліміт на (.+)$/, '$1 over the limit'], [/^лишилось (.+)$/, '$1 left'],
    [/^(.+): заплачено (.+) при частці (.+) — бракує (.+)\.$/, '$1: paid $2 against a share of $3, $4 short.'], [/^Рахуємо з (.+)$/, 'Counting from $1'], [/^на картці: (.+)$/, 'on the card: $1'], [/^частки (\d+)\/(\d+)$/, 'shares $1/$2'], [/^Записати повернення боргу · (.+)$/, 'Record debt repayment · $1'], [/^Натисніть, коли (.+) перекаже ці гроші партнеру\.$/, 'Tap when $1 has sent this money to the partner.'], [/^(.+) → (.+): (.+)\. Після цього боргу не буде\.$/, '$1 → $2: $3. After this there is no debt.'],
    [/^Оплачено: (.+)$/, 'Paid: $1'], [/^«(.+)» за (.+) знову стане неоплаченим, а запис зникне з обліку\.$/, '“$1” for $2 will be unpaid again and the entry will be removed.'],
    [/^(.+) відкладено в ціль «(.+)»\. «Вільний залишок» зменшився на цю суму\.$/, '$1 set aside for “$2”. “Free balance” went down by this amount.'],
    [/^Ліміт: (.+)$/, 'Limit: $1'],
    [/^Покупка (\S+) UAH Сільпо$/, 'Purchase $1 UAH Silpo'],
    [/^Заповніть поле «(.+)»\.$/, function (m, a) { return 'Fill in “' + (tr(a) || a) + '”.'; }], [/^Перевірте поле «(.+)»\.$/, function (m, a) { return 'Check “' + (tr(a) || a) + '”.'; }], [/^Додано: (.+)$/, 'Added: $1'], [/^Старе посилання на телефоні (.+) перестане працювати\. Створити нове\?$/, 'The old link on $1’s phone will stop working. Create a new one?'], [/^Цей акаунт ще не має доступу до ваших даних\. Той, хто налаштовував застосунок, має додати його: (.+)$/, 'This account has no access to your data yet. Whoever set up the app needs to add it: $1'], [/^Не вдалося оновити вхід \((.+)\)\. Перевірте інтернет і відкрийте застосунок ще раз\.$/, 'Could not refresh the sign-in ($1). Check the internet connection and open the app again.'], [/^База не прийняла вхід \((.+)\)\. Закрийте застосунок повністю й відкрийте знову\.$/, 'The database rejected the sign-in ($1). Close the app completely and open it again.'], [/^У банку на (.+) менше, ніж записано\. Різницю запишемо як спільну витрату «Дрібні покупки \(звірка\)» зі спільної картки\.$/, 'The bank shows $1 less than recorded. The difference will be recorded as a shared “Small purchases (check)” expense from the shared card.'], [/^У банку на (.+) більше, ніж записано\. Різницю запишемо окремим рядком «Коригування \(звірка з банком\)»\.$/, 'The bank shows $1 more than recorded. The difference will be recorded as a separate “Adjustment (bank check)” line.'],
    [/^лишилось (\d+) (?:платіж|платежі|платежів) \((.+)\)$/, function (m, n, s) { return n + (n === '1' ? ' payment' : ' payments') + ' left (' + s + ')'; }],
    [/^(.+): нових записів немає вже (\d+) (?:день|дні|днів) — залишок і ліміти можуть бути неточні\.$/, '$1: nothing new for $2 days — the balance and limits may be inaccurate.'], [/^(.+): записів ще немає — залишок і ліміти можуть бути неточні\.$/, '$1: no entries yet — the balance and limits may be inaccurate.'], [/^Спільне · платить (.+)$/, 'Shared · paid by $1'], [/^Внески на картку · (.+)$/, 'Card top-ups · $1'], [/^(.+) \(оплата: (.+)\)$/, '$1 (paid by $2)'],
    [/^ділимо (\d+\/\d+)$/, 'split $1'],
  ];

  function tr(t) {
    if (Object.prototype.hasOwnProperty.call(D, t)) return D[t];
    for (var i = 0; i < P.length; i++) {
      var m = t.match(P[i][0]);
      if (!m) continue;
      var out = typeof P[i][1] === 'function' ? P[i][1].apply(null, m) : t.replace(P[i][0], P[i][1]);
      if (out !== null && out !== undefined) return out;
    }
    var em = t.match(/^((?:\p{Extended_Pictographic}\uFE0F?\s*)+)(.+)$/u);
    if (em) { var re2 = tr(em[2]); if (re2 !== null) return em[1] + re2; }
    if (t.indexOf(' · ') > 0) {
      var parts = t.split(' · '), changed = false;
      parts = parts.map(function (p) { var q = p.trim(), r = q ? tr(q) : null; if (r !== null) { changed = true; return p.replace(q, r); } return p; });
      return changed ? parts.join(' · ') : null;
    }
    return null;
  }

  var CYR = /[А-Яа-яЇїІіЄєҐґ]/, ATTRS = ['placeholder', 'aria-label', 'title'];
  function translate(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue;
      if (!CYR.test(v)) continue;
      var p = n.parentNode;
      if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA') continue;
      var t = v.trim(), r = tr(t);
      if (r !== null && r !== t) n.nodeValue = v.replace(t, r);
    }
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label],[title]') : [];
    for (var i = 0; i < els.length; i++) {
      for (var j = 0; j < ATTRS.length; j++) {
        var a = els[i].getAttribute(ATTRS[j]);
        if (a && CYR.test(a)) { var ra = tr(a.trim()); if (ra !== null) els[i].setAttribute(ATTRS[j], ra); }
      }
    }
  }
  window.usbTranslate = translate;

  var queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; translate(document.body); }); }
  document.addEventListener('DOMContentLoaded', function () {
    document.title = 'UsBudget — budget for two · ' + window.USB_VERSION;
    translate(document.body);
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
}());
