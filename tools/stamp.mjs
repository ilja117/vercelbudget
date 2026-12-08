// npm run stamp: кожному своєму файлу css/ і js/ — позначка ?v=<хеш вмісту> (v6.46.0).
// Незмінений файл зберігає адресу, тож після оновлення телефон бере його з пам'яті (sw.js) і не качає знову.
// Запускати після будь-якої зміни public/css або public/js (стежить tests/css.test.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const pub = process.argv[2] || new URL('../public/', import.meta.url).pathname;
export const hashOf = f => createHash('sha256').update(readFileSync(join(pub, f))).digest('hex').slice(0, 10);
const re = /((?:css|js)\/[\w./-]+?\.(?:css|js))\?v=[\w.]+/g;

for (const name of ['index.html', 'sw.js']) {
  const p = join(pub, name), src = readFileSync(p, 'utf8');
  const out = src.replace(re, (m, f) => f + '?v=' + hashOf(f));
  if (out !== src) { writeFileSync(p, out); console.log('stamp:', name); }
}
