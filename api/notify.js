// v6.38: сповіщення партнеру про нову спільну витрату (викликає застосунок після збереження)
import webpush from 'web-push';
import { verifyMember } from '../lib/firebase-server.mjs';
import { runNotify } from '../lib/notify.mjs';

export async function POST(request) {
  if (process.env.REQUIRE_AUTH === '1' && !(await verifyMember(request).catch(() => null))) return new Response('Unauthorized', { status: 401 });
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return Response.json({ sent: 0, reason: 'no service account' });
  let body;
  try { body = await request.json(); } catch (e) { return new Response('bad json', { status: 400 }); }
  webpush.setVapidDetails('mailto:' + (process.env.VAPID_CONTACT || 'usbudget@example.com'), process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  return Response.json(await runNotify(body && body.ids, { push: webpush, pids: body && body.pids, mids: body && body.mids }));
}
