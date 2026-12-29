// v6.54: monobank → «Нові з картки».
// GET — monobank перевіряє адресу (має бути 200).
// POST ?k=<ключ «Автоплатежі»> — оплата від monobank (StatementItem) лягає в inbox, як платіж з телефона.
// POST ?setup=1 { who } з Authorization: Bearer <вхід у застосунок> — підключити monobank цієї людини (токен з MONO_TOKEN_P1/P2).
// GET ?status=1 — які токени є на Vercel (лише так/ні).
import { dbUrl, adminToken, verifyMember } from '../lib/firebase-server.mjs';
import { whoByKey, claimPayment } from '../lib/inbox.mjs';
import { fromMono, monoItemId, monoToken, setMonoWebhook } from '../lib/mono.mjs';

export async function GET(request) {
  const url = new URL(request.url);
  if (url.searchParams.get('status') === '1') return Response.json({ p1: !!monoToken('p1'), p2: !!monoToken('p2') });
  return new Response('ok');
}

async function keys() {
  const kr = await fetch(await dbUrl('shared_budget_data/settings/inboxKeys'));
  return kr.ok ? await kr.json() : null;
}

export async function POST(request) {
  if (!(await adminToken().catch(() => null))) return Response.json({ ok: false, error: 'server not configured' }, { status: 503 });
  const url = new URL(request.url);
  let body = {}; try { body = await request.json(); } catch (e) {}

  if (url.searchParams.get('setup') === '1') {
    if (!(await verifyMember(request).catch(() => null))) return Response.json({ ok: false, error: 'auth' }, { status: 401 });
    const who = body && (body.who === 'p1' || body.who === 'p2') ? body.who : '';
    if (!who) return Response.json({ ok: false, error: 'who' }, { status: 400 });
    const token = monoToken(who);
    if (!token) return Response.json({ ok: false, error: 'no token' });
    const k = ((await keys()) || {})[who];
    if (!k) return Response.json({ ok: false, error: 'no key' });
    const r = await setMonoWebhook(token, url.origin + '/api/mono?k=' + encodeURIComponent(k)).catch(() => ({ ok: false, error: 'network' }));
    return Response.json({ ok: !!r.ok, error: r.ok ? '' : (r.error || 'mono ' + (r.status || '')) });
  }

  const who = whoByKey(await keys(), url.searchParams.get('k'));
  if (!who) return Response.json({ ok: false, error: 'bad key' }, { status: 401 });
  const it = fromMono(body);
  if (it.error) return Response.json({ ok: true, ignored: it.error }); // 200 — інакше monobank повторюватиме
  const id = monoItemId(who, it), { ts, monoId, ...rest } = it;
  // v6.79: повтор вебхука після «Додати» / «Пропустити» або та сама оплата вже прийшла сповіщенням телефона
  const seen = await claimPayment({ who, it, ts, id, url: await dbUrl('inbox_seen') }).catch(() => ({ ok: false }));
  if (seen.dup) return Response.json({ ok: true, ignored: 'duplicate' });
  const w = await fetch(await dbUrl('inbox/' + id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, who, ts, ...rest }) }).catch(() => ({ ok: false })); // обрив зв'язку — теж «не записалось»
  if (!w.ok && seen.ok) await fetch(await dbUrl('inbox_seen/' + id), { method: 'DELETE' }).catch(() => {});
  if (!w.ok) return Response.json({ ok: false, error: 'db' }, { status: 502 });
  return Response.json({ ok: true });
}
