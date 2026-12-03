import { createRequire } from 'node:module'; import { execSync, spawn } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8772; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'dark' }); const p = await c.newPage();
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=ru')}&real=1`);
  const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
  await f.locator('#helpBtn').click(); await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/help1.png' });
  await f.locator('#helpToc button').nth(4).click(); await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/help2.png' });
  await f.locator('#helpLang button[data-v="en"]').click(); await p.waitForTimeout(600);
  await f.locator('#helpToc button').nth(7).click(); await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/help3.png' });
  const imgs = await p.frames()[1].evaluate(async () => { const r = []; for (const i of document.querySelectorAll('#helpBody img')) { i.loading = 'eager'; } await new Promise(x => setTimeout(x, 1500)); for (const i of document.querySelectorAll('#helpBody img')) r.push(i.naturalWidth); return r; });
  console.log('imgs', imgs.join(','), 'errors', errs.length, errs.slice(0, 3).join(' | '));
  await f.locator('#helpClose').click(); await p.waitForTimeout(200);
  console.log('closed', await f.locator('#help').isVisible());
} finally { await b.close(); srv.kill(); }
