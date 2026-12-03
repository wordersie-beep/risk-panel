import { createRequire } from 'node:module'; import { execSync, spawn } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8774; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const c = await b.newContext({ viewport: { width: 390, height: 1250 }, deviceScaleFactor: 1, colorScheme: 'dark' }); const p = await c.newPage();
  await p.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=ru')}&real=1&depth=1`);
  await p.evaluate(() => { document.getElementById('f').style.height = '1250px'; });
  const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
  await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(2500);
  await f.locator('#tabs button[data-tab="scalp"]').click(); await p.waitForTimeout(14000);
  await p.screenshot({ path: '/tmp/scalp.png', clip: { x: 0, y: 0, width: 390, height: 1250 } });
} finally { await b.close(); srv.kill(); }
