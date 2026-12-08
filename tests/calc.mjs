// Завантажує public/js/calc.js так само, як браузер: звичайний скрипт у глобальній області (функції — у globalThis).
// Місячним функціям потрібна monthStartDay: globalThis.monthStartDay = () => 6.
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

runInThisContext(readFileSync(new URL('../public/js/calc.js', import.meta.url), 'utf8'), { filename: 'public/js/calc.js' });
export default globalThis;
