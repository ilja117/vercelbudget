// npm test: public/tw.css зібрано з поточного index.html (інакше нові класи Tailwind не матимуть стилів). Виправлення: npm run css
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = new URL('..', import.meta.url).pathname;
const bin = join(root, 'node_modules/.bin/tailwindcss');

test('public/tw.css свіжий (npm run css)', { skip: !existsSync(bin) && 'tailwindcss не встановлено (npm i)' }, () => {
  const out = join(mkdtempSync(join(tmpdir(), 'tw-')), 'tw.css');
  execFileSync(bin, ['-c', 'tailwind.config.cjs', '-i', 'tailwind.in.css', '-o', out, '--minify'], { cwd: root, stdio: 'ignore' });
  assert.ok(readFileSync(out, 'utf8') === readFileSync(join(root, 'public/tw.css'), 'utf8'), 'public/tw.css застарів — запустіть npm run css');
});

test('index.html підключає tw.css і не тягне Tailwind з CDN', () => {
  const html = readFileSync(join(root, 'public/index.html'), 'utf8');
  assert.match(html, /<link rel="stylesheet" href="tw.css">/);
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com/);
});

// v6.44 (розділення на файли): кожен свій файл підключено з ?v=… і він є в офлайн-кеші sw.js;
// v6.46.0: ?v= — хеш вмісту файлу (npm run stamp), тож незмінені файли після оновлення не качаються знову
test('свої файли css/ і js/ — з хешем вмісту і в SHELL sw.js (npm run stamp)', () => {
  const html = readFileSync(join(root, 'public/index.html'), 'utf8'), sw = readFileSync(join(root, 'public/sw.js'), 'utf8');
  const ver = html.match(/<title>[^<]*· v([\d.]+)<\/title>/)[1];
  assert.equal(sw.match(/const CACHE = 'usbudget-v([\d.]+)'/)[1], ver, 'CACHE у sw.js ≠ версії в <title>');
  assert.doesNotMatch(html.slice(html.indexOf('<header'), html.indexOf('</header>')), /v\d+\.\d+/, 'версія в шапці — лише з <title> (USB_VERSION)');
  const files = [...html.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(files.length >= 3);
  for (const f of files) {
    const want = createHash('sha256').update(readFileSync(join(root, 'public', f.split('?')[0]))).digest('hex').slice(0, 10);
    assert.equal(f.split('?v=')[1], want, f + ': ?v= не відповідає вмісту — запустіть npm run stamp');
    assert.ok(sw.includes("'./" + f + "'"), f + ' немає в SHELL sw.js');
    assert.ok(existsSync(join(root, 'public', f.split('?')[0])), f + ' не існує');
  }
});
