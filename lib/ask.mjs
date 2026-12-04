// «Запитай про бюджет» (v6.30): питання + готові числа застосунку → коротка відповідь Claude.
// Числа рахує застосунок; ШІ лише пояснює їх. Імена й коментарі сюди не надходять (клієнт підставляє «Партнер 1/2»).
export const MODEL = 'claude-haiku-5-5';
export const MAX_QUESTION = 500;
export const MAX_CONTEXT = 120_000;

export const SYSTEM = `Ти помічник у застосунку спільного бюджету для пари. Відповідаєш на питання про їхні гроші.
Дані — JSON із застосунку: період місяця бюджету, «можна ще витратити» (гроші на спільній картці), ліміти категорій, борг, особисті залишки, записи за період. Партнери позначені «Партнер 1» і «Партнер 2».
Правила:
- Числа із застосунку правильні: не перераховуй залишки, борг і ліміти по-своєму, бери готові значення. Простий підрахунок дозволено (сума кількох записів, ділення на кількість днів до кінця періоду), коротко показуй, як отримано число.
- Якщо в даних немає відповіді, так і скажи і підкажи, що записати в застосунку.
- Відповідай мовою питання, коротко (2–5 речень), простими словами, без таблиць, заголовків і зірочок. Суми — з валютою з даних.
- Не давай інвестиційних, податкових чи юридичних порад; загальні поради щодо витрат — можна.`;

// Перевіряє тіло запиту; повертає { question, context } або { error }
export function readInput(body) {
  const q = body && typeof body.question === 'string' ? body.question.trim() : '';
  if (!q) return { error: 'empty question' };
  if (q.length > MAX_QUESTION) return { error: 'question too long' };
  const ctx = body.context;
  if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx)) return { error: 'no context' };
  const json = JSON.stringify(ctx);
  if (json.length > MAX_CONTEXT) return { error: 'context too large' };
  return { question: q, context: json };
}

// Запит до Claude; client — екземпляр Anthropic (у тестах — заглушка)
export async function askClaude(client, question, context) {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: SYSTEM,
    messages: [{ role: 'user', content: `<budget>\n${context}\n</budget>\n\nПитання: ${question}` }]
  });
  if (r.stop_reason === 'refusal') return { ok: false, error: 'refusal' };
  const text = (r.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  return text ? { ok: true, text } : { ok: false, error: 'empty answer' };
}
