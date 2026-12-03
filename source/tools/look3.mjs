import { createRequire } from 'node:module'; import { execSync, spawn } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8775; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const c = await b.newContext({ viewport: { width: 390, height: 1500 }, deviceScaleFactor: 1, colorScheme: 'dark' }); const p = await c.newPage();
  await p.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=ru')}&real=1&many=1&nolive=1&login=5`);
  await p.evaluate(() => { document.getElementById('f').style.height = '1500px'; });
  const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
  await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(2500);
  await f.locator('#bannerBtn2').click(); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/l-ban1.png', clip: { x: 0, y: 0, width: 390, height: 330 } });
  await f.locator('#bannerBtn2').click(); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/l-entry.png', clip: { x: 0, y: 0, width: 390, height: 1500 } });
  await f.locator('#tpChips').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); const bx = await f.locator('#tpChips').boundingBox(); await p.screenshot({ path: '/tmp/l-tp.png', clip: { x: 0, y: Math.max(0, bx.y - 60), width: 390, height: 260 } });
  await f.locator('#favs button[data-add]').click(); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/l-pick.png', clip: { x: 0, y: 0, width: 390, height: 760 } });
  await f.locator('#symSearch').fill('золото'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/l-pick2.png', clip: { x: 0, y: 0, width: 390, height: 330 } });
  await f.locator('#pickClose').click();
  await f.locator('#tabs button[data-tab="scalp"]').click(); await p.waitForTimeout(16000); await p.screenshot({ path: '/tmp/l-scalp.png', clip: { x: 0, y: 0, width: 390, height: 1500 } });
  await f.locator('#tabs button[data-tab="scan"]').click(); await f.locator('#scanTfs button[data-v="M1"]').click(); await f.locator('#scanTfs button[data-v="M30"]').click(); await f.locator('#scanTfs button[data-v="D1"]').click(); await p.waitForTimeout(12000); await p.screenshot({ path: '/tmp/l-scan.png', clip: { x: 0, y: 0, width: 390, height: 620 } });
} finally { await b.close(); srv.kill(); }
