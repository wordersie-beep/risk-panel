// PDF-руководство из того же текста, что и инструкция в панели.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { HELP } from '../src/help.js';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const VERSION = /const VERSION = '([^']+)'/.exec(readFileSync('src/app.js', 'utf8'))[1];
const img = (lang, name) => 'data:image/png;base64,' + readFileSync(`help/${lang}-${name}.png`).toString('base64');
const css = `
@page{size:A4;margin:16mm 15mm 16mm}
*{box-sizing:border-box}
body{font:10.5pt/1.42 "Inter","Segoe UI","Liberation Sans","DejaVu Sans",Arial,sans-serif;color:#141a22;margin:0}
h1{font-size:23pt;margin:0 0 3mm;line-height:1.15}
.sub{color:#5d6878;font-size:10.5pt;margin-bottom:5mm}
.toc{columns:2;column-gap:8mm;padding:0 0 0 5mm;margin:0 0 6mm;font-size:10pt}
.toc li{margin-bottom:1mm}
section{margin-top:6mm}
h2{font-size:14.5pt;margin:0 0 3mm;padding-bottom:1.5mm;border-bottom:.4mm solid #17a673;break-after:avoid}
h3{font-size:11pt;margin:4mm 0 1.5mm;break-after:avoid}
p{margin:0 0 2.2mm}
ul,ol{margin:0 0 2.2mm;padding-left:5.5mm}
li{margin-bottom:1mm}
.head{break-inside:avoid}
.fig{margin:0 auto 4mm;text-align:center}
.fig img{display:inline-block;max-width:96mm;max-height:86mm;border-radius:2.5mm;border:.3mm solid #c9d0da}
.kv{display:table;width:100%;border-collapse:collapse;margin:0 0 2.5mm}
.kv>div{display:table-row;break-inside:avoid}
.kv b,.kv span{display:table-cell;padding:1.6mm 0;border-top:.2mm solid #dfe4ea;vertical-align:top}
.kv>div:first-child b,.kv>div:first-child span{border-top:0}
.kv b{width:36%;padding-right:4mm}
.kv span{color:#333b47}
.hwarn{background:#fff4dc;border:.3mm solid #e3bd6a;color:#6b4a00;border-radius:2mm;padding:2.2mm 3mm;margin:2.5mm 0;break-inside:avoid;font-size:10pt}
.clear{clear:both}
.foot{margin-top:8mm;color:#5d6878;font-size:9pt;border-top:.2mm solid #dfe4ea;padding-top:2mm}
`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
mkdirSync('out', { recursive: true });
try {
  for (const [lang, file] of [['ru', 'Risk-Panel-rukovodstvo-RU.pdf'], ['en', 'Risk-Panel-guide-EN.pdf']]) {
    const H = HELP[lang];
    const body = H.sections.map((s, i) => `<section><div class="head"><h2>${i + 1}. ${s.h}</h2>`
      + (s.img ? `<div class="fig"><img src="${img(lang, s.img)}" alt="${s.alt}"></div>` : '') + '</div>' + s.body + '</section>').join('');
    const foot = lang === 'ru' ? `Risk Panel ${VERSION}, тестовая версия. Та же инструкция открывается в панели кнопкой «?».` : `Risk Panel ${VERSION}, test build. The same guide opens in the panel with the “?” button.`;
    const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${H.docTitle}</title><style>${css}</style></head><body>`
      + `<h1>${H.docTitle}</h1><div class="sub">${H.docSub.replace('{v}', VERSION)}</div><ol class="toc">${H.sections.map((s) => `<li>${s.h}</li>`).join('')}</ol>`
      + body + `<div class="foot">${foot}</div></body></html>`;
    writeFileSync(`out/${lang}.html`, html);
    const p = await b.newPage(); await p.setContent(html, { waitUntil: 'load' });
    await p.pdf({ path: `out/${file}`, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: '<div style="font-size:8px;color:#777;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>', margin: { top: '16mm', bottom: '16mm', left: '15mm', right: '15mm' } });
    await p.close(); console.log(file);
  }
} finally { await b.close(); }
