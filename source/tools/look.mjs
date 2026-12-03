import { createRequire } from 'node:module'; import { execSync, spawn } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8773; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const theme of ['dark', 'light']) {
    const c = await b.newContext({ viewport: { width: 390, height: 2000 }, deviceScaleFactor: 1, colorScheme: theme }); const p = await c.newPage();
    await p.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=ru&theme=' + theme)}&real=1`);
    await p.evaluate(() => { document.getElementById('f').style.height = "2000px"; });
    const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
    await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(4500);
    await p.screenshot({ path: `/tmp/look-${theme}-entry.png`, clip: { x: 0, y: 0, width: 390, height: 2000 } });
    if (theme === 'dark') {
      await f.locator('#buyBtn').click(); await p.waitForTimeout(150); await f.locator('#buyBtn').click(); await p.waitForTimeout(1500);
      await f.locator('#tabs button[data-tab="pos"]').click(); await p.waitForTimeout(1000); await p.screenshot({ path: '/tmp/look-pos.png', clip: { x: 0, y: 0, width: 390, height: 520 } });
      await f.locator('#tabs button[data-tab="day"]').click(); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/look-day.png', clip: { x: 0, y: 0, width: 390, height: 520 } });
      await f.locator('#tabs button[data-tab="scan"]').click(); await p.waitForTimeout(6000); await p.screenshot({ path: '/tmp/look-scan.png', clip: { x: 0, y: 0, width: 390, height: 520 } });
    }
    await c.close();
  }
} finally { await b.close(); srv.kill(); }
