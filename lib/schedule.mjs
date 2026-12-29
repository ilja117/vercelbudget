// Розклад регулярних операцій — та сама логіка, що й у застосунку
export const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const dateOf = s => { const p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1, 12); };
export const addDays = (iso, n) => { const d = dateOf(iso); return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
const recStart = fx => fx.startDate || (fx.frequency === 'week' ? '2000-01-03' : '2000-01-01');
export const toArr = v => Array.isArray(v) ? v.filter(Boolean) : Object.keys(v || {}).map(k => v[k]).filter(Boolean);

export function fxOccurrences(fx, fromISO, toISO) {
  const out = [], start = recStart(fx), end = fx.endDate && fx.endDate < toISO ? fx.endDate : toISO;
  const from = fromISO > start ? fromISO : start;
  if (end < from) return out;
  const s = dateOf(start);
  if (fx.frequency === 'week') {
    const days = Math.round((dateOf(from) - s) / 86400000);
    let iso = addDays(start, Math.ceil(Math.max(0, days) / 7) * 7);
    for (let n = 0; n < 1000 && iso <= end; n++) { out.push(iso); iso = addDays(iso, 7); }
    return out;
  }
  const step = { month: 1, quarter: 3, year: 12 }[fx.frequency] || 1, f = dateOf(from);
  const diff = (f.getFullYear() - s.getFullYear()) * 12 + (f.getMonth() - s.getMonth());
  for (let k = Math.max(0, Math.floor(diff / step) - 1), n = 0; n < 1000; k++, n++) {
    const m = s.getMonth() + k * step, y = s.getFullYear() + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    const iso = isoOf(new Date(y, mm, Math.min(s.getDate(), new Date(y, mm + 1, 0).getDate()), 12));
    if (iso > end) break;
    if (iso >= from) out.push(iso);
  }
  return out;
}

export function paidKeyFor(fx, occ) {
  const p = toArr(fx.paidPeriods);
  if (p.indexOf(occ) >= 0) return occ;
  // v6.80: як calc.js — у місяці (тижні) одна дата платежу, зміна «Перший платіж» не скидає «сплачено»
  const mon = d => addDays(d, -((dateOf(d).getDay() + 6) % 7)), same = fx.frequency === 'week' ? d => d.length > 7 && mon(d) === mon(occ) : d => d.slice(0, 7) === occ.slice(0, 7);
  return p.find(d => same(String(d))) || null;
}

export function kyivToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const KIND = { income: 'надходження', contribution: 'внесок на картку' };

// Нагадування для одного пристрою: спільне + особисте того, чий це пристрій
export function messageFor(data, owner, today) {
  const cur = (data.settings && data.settings.currency) || '₴';
  const money = n => Math.round(n).toLocaleString('uk-UA') + ' ' + cur;
  const tomorrow = addDays(today, 1), lines = [];
  let overdue = 0;
  toArr(data.fixedExpenses).forEach(fx => {
    // v6.75: особисте, яке оплачує партнер (payer p1|p2), нагадуємо тому, хто платить
    const pays = fx.kind !== 'income' && fx.kind !== 'contribution' && (fx.payer === 'p1' || fx.payer === 'p2') ? fx.payer : fx.scope;
    if (fx.scope && fx.scope !== 'shared' && pays !== owner) return;
    fxOccurrences(fx, addDays(today, -7), tomorrow).forEach(o => {
      if (paidKeyFor(fx, o)) return;
      if (o < today) { overdue++; return; }
      const what = KIND[fx.kind] ? `${KIND[fx.kind]} «${fx.title}»` : fx.title;
      lines.push({ o, text: `${o === today ? 'Сьогодні' : 'Завтра'}: ${what} — ${money(fx.amount)}` });
    });
  });
  lines.sort((a, b) => a.o.localeCompare(b.o));
  // v6.12: «Нові з картки» цієї людини, що чекають з учора або довше
  const waiting = Object.values(data.inbox || {}).filter(x => x && x.who === owner && x.ts > 0 && x.ts < 4e12 && kyivToday(new Date(x.ts)) < today);
  const oldest = waiting.length ? Math.round((dateOf(today) - dateOf(kyivToday(new Date(Math.min(...waiting.map(x => x.ts)))))) / 86400000) : 0;
  const one = n => n % 10 === 1 && n % 100 !== 11, few = n => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  const inboxLine = waiting.length ? `Нові з картки: ${waiting.length} ${one(waiting.length) ? 'чекає' : 'чекають'}, найстаріший — ${oldest} ${one(oldest) ? 'день' : few(oldest) ? 'дні' : 'днів'}` : '';
  if (!lines.length && !overdue) return inboxLine ? { title: 'UsBudget · нові з картки', body: inboxLine, url: './', tag: 'usbudget-' + today } : null;
  const body = lines.slice(0, 4).map(l => l.text);
  if (lines.length > 4) body.push(`і ще ${lines.length - 4}`);
  if (overdue) body.push(`Непроведених за тиждень: ${overdue}`);
  if (inboxLine) body.push(inboxLine);
  const todayCount = lines.filter(l => l.o === today).length;
  return { title: todayCount ? 'UsBudget · платежі сьогодні' : 'UsBudget · нагадування', body: body.join('\n'), url: './#fixed', tag: 'usbudget-' + today };
}
