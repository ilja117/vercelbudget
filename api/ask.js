// «Запитай про бюджет»: POST { question, context } → { ok, text }. Лише для учасників бюджету (Firebase ID-токен).
// Ключ ANTHROPIC_API_KEY — тільки у змінних Vercel.
import Anthropic from '@anthropic-ai/sdk';
import { verifyMember } from '../lib/firebase-server.mjs';
import { readInput, askClaude } from '../lib/ask.mjs';

export async function handle(request, { verify = verifyMember, makeClient = () => new Anthropic() } = {}) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ ok: false, error: 'not configured' }, { status: 503 });
  if (!(await verify(request).catch(() => null))) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  let body = null;
  try { body = await request.json(); } catch (e) {}
  const inp = readInput(body);
  if (inp.error) return Response.json({ ok: false, error: inp.error }, { status: 400 });
  try {
    const r = await askClaude(makeClient(), inp.question, inp.context);
    return Response.json(r, { status: r.ok ? 200 : 422 });
  } catch (e) {
    const st = e && e.status;
    return Response.json({ ok: false, error: st === 429 ? 'busy' : 'ai error' }, { status: st === 429 ? 429 : 502 });
  }
}

export const POST = request => handle(request);
