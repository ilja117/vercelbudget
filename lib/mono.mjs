// v6.54: monobank — оплати приходять самі (вебхук особистого API monobank).
// Ключ monobank (X-Token) — лише в Vercel: MONO_TOKEN_P1 / MONO_TOKEN_P2. Він лише читає виписку.
import { createHash } from 'node:crypto';

const CUR = { 980: '', 840: 'USD', 978: 'EUR', 985: 'PLN', 826: 'GBP' };
const str = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

// Тіло вебхука monobank → платіж для inbox або { error }
export function fromMono(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (b.type !== 'StatementItem' || !b.data || !b.data.statementItem) return { error: 'not statement' };
  const si = b.data.statementItem, kop = Number(si.amount);
  if (!isFinite(kop) || kop === 0 || Math.abs(kop) >= 1e9) return { error: 'amount' };
  const merchant = str(si.description, 80) || str(si.counterName, 80) || (kop > 0 ? 'Надходження' : 'Покупка');
  const out = { amount: Math.round(Math.abs(kop)) / 100, currency: CUR[si.currencyCode] != null ? CUR[si.currencyCode] : '', merchant, card: 'monobank', src: 'mono' };
  if (kop > 0) out.kind = 'in';
  if (si.mcc) out.mcc = String(si.mcc).slice(0, 4);
  if (si.comment) out.raw = str(si.comment, 200);
  const ts = Number(si.time) * 1000; // лише розумний час: зіпсоване значення валило нагадування й нічну копію (v6.80)
  out.ts = ts > 1.5e12 && ts < Date.now() + 864e5 ? ts : Date.now();
  out.monoId = str(si.id, 64);
  return out;
}

// Один і той самий рядок виписки (monobank повторює запит, якщо не отримав відповідь) — один запис
export function monoItemId(who, it) {
  return 'm' + createHash('sha256').update(['mono', who, it.monoId || (it.amount + '|' + it.merchant + '|' + it.ts)].join('|')).digest('hex').slice(0, 15);
}

export const monoToken = who => (who === 'p1' ? process.env.MONO_TOKEN_P1 : who === 'p2' ? process.env.MONO_TOKEN_P2 : '') || '';

// Сказати monobank, куди слати оплати
export async function setMonoWebhook(token, url, fetchImpl = fetch) {
  const r = await fetchImpl('https://api.monobank.ua/personal/webhook', { method: 'POST', headers: { 'X-Token': token, 'Content-Type': 'application/json' }, body: JSON.stringify({ webHookUrl: url }) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, error: j && j.errorDescription ? String(j.errorDescription).slice(0, 200) : '' };
}
