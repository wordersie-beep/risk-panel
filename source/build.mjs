import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  write: false,
  legalComments: 'none',
  logLevel: 'warning',
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = readFileSync('src/template.html', 'utf8');
// Защитная политика страницы: выполняется только этот собранный скрипт (по хэшу), чужой код, вставленный в страницу, не запустится.
// Сеть: только свой адрес (проверка версии). Внешние скрипты, формы, объекты, <base> и подмена адресов запрещены.
const hash = createHash('sha256').update(js).digest('base64');
const csp = "default-src 'none'; script-src 'sha256-" + hash + "'; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src data: blob:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'";
const html = tpl.replace('<!--CSP-->', '<meta http-equiv="Content-Security-Policy" content="' + csp + '">').replace('/*BUNDLE*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
if (existsSync('help')) cpSync('help', 'dist/help', { recursive: true });
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
