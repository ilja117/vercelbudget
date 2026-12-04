// npm test: словник англійської (public/i18n.js) цілий — кожен шаблон P це [RegExp, рядок|функція]
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/i18n.js', import.meta.url), 'utf8');
const block = name => { const m = src.match(new RegExp('var ' + name + ' = ([\\[{][\\s\\S]*?)\\n  [\\]}];')); assert.ok(m, name); return m[1] + (name === 'P' ? '\n]' : '\n}'); };
const pre = src.match(/var MONTHS[\s\S]*?var monthOf = [^\n]*\n/)[0];

test('шаблони P — пари [RegExp, переклад]', () => {
  const P = new Function('tr', pre + 'return ' + block('P'))(() => null);
  P.forEach((x, i) => {
    assert.ok(Array.isArray(x) && x[0] instanceof RegExp, 'P[' + i + '] не [RegExp, …]: ' + String(x));
    assert.ok(typeof x[1] === 'string' || typeof x[1] === 'function', 'P[' + i + '] без перекладу');
  });
});

test('словник D — лише рядки', () => {
  const D = new Function('return ' + block('D'))();
  for (const k in D) assert.equal(typeof D[k], 'string', k);
});
