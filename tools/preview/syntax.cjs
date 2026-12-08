// Синтаксис кожного inline-<script> у index.html, i18n.js, sw.js і public/js/: node tools/preview/syntax.cjs (без сервера)
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '../../public'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let n = 0, bad = 0;
html.replace(/<script(?![^>]*src)([^>]*)>([\s\S]*?)<\/script>/g, (m, attrs, code) => { n++; try { new vm.Script(code); } catch (e) { bad++; console.log(`✗ скрипт №${n} ${attrs.trim()}: ${e.message}`); } });
const own = fs.existsSync(path.join(root, 'js')) ? fs.readdirSync(path.join(root, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'js/' + f) : [];
for (const f of ['i18n.js', 'sw.js', ...own]) { try { new vm.Script(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { bad++; console.log(`✗ ${f}: ${e.message}`); } }
console.log(bad ? `Помилок: ${bad}` : `ok: ${n} скриптів + i18n.js + sw.js` + (own.length ? ' + ' + own.join(', ') : ''));
process.exit(bad ? 1 : 0);
