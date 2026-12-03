// Снимки экранов для инструкции: help/<lang>-<name>.png
import { createRequire } from 'node:module'; import { execSync, spawn } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8771; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const lang of ['ru', 'en']) {
    const open = async (extra) => { const c = await b.newContext({ viewport: { width: 390, height: 1800 }, deviceScaleFactor: 1.5, colorScheme: 'dark' }); const p = await c.newPage();
      await p.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=' + lang)}${extra}`);
      await p.evaluate(() => { document.getElementById('f').style.height = '1800px'; });
      const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 }); return { c, p, f }; };
    const shot = async (p, name, sels) => {
      const r = await p.frames()[1].evaluate((ss) => { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
        for (const s of ss) for (const el of document.querySelectorAll(s)) { const q = el.getBoundingClientRect(); if (!q.width || !q.height) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); }
        return { x0, y0, x1, y1 }; }, sels);
      const pad = 8; const y = Math.max(0, r.y0 - pad);
      await p.screenshot({ path: `help/${lang}-${name}.png`, clip: { x: 0, y, width: 390, height: r.y1 + pad - y } });
    };
    {
      const { c, p, f } = await open('&real=1');
      await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(2200);
      await shot(p, 'top', ['.hdr', '#tabs', '#tab-entry > .card:nth-child(1)']);
      await shot(p, 'chart', ['#sigCard > .lbl', '#tfChips', '#chartBox']);
      await f.locator('#chToggle').click(); await p.waitForTimeout(300);
      await shot(p, 'sig', ['#sigCard']);
      await f.locator('#chToggle').click(); await p.waitForTimeout(300);
      await f.locator('#sigStop').click(); await p.waitForTimeout(400);
      await shot(p, 'calc', ['#tab-entry > .card:nth-child(n+3)', '.act']);
      await f.locator('#buyBtn').click(); await p.waitForTimeout(300);
      await shot(p, 'confirm', ['#tab-entry > .card:nth-child(7)', '.act']);
      await f.locator('#buyBtn').click(); await p.waitForTimeout(1600);
      await f.locator('#tabs button[data-tab="pos"]').click(); await p.waitForTimeout(1200);
      await f.locator('#posList button[data-act="trail"]').click(); await p.waitForTimeout(1300);
      await f.locator('#posList button[data-act="edit"]').click(); await p.waitForTimeout(300);
      await shot(p, 'pos', ['#tabs', '#tab-pos > .card:nth-child(1)']);
      await f.locator('#posList button[data-act="edit"]').click();
      await f.locator('#posList button[data-act="close"]').click(); await f.locator('#posList button[data-act="close"]').click(); await p.waitForTimeout(2000);
      await f.locator('#tabs button[data-tab="day"]').click(); await p.waitForTimeout(1800);
      await shot(p, 'day', ['#tabs', '#tab-day > *']);
      await f.locator('#tabs button[data-tab="scan"]').click(); await p.waitForTimeout(6000);
      await shot(p, 'scan', ['#tabs', '#tab-scan > .card']);
      await f.locator('#tabs button[data-tab="set"]').click(); await p.waitForTimeout(500);
      await shot(p, 'set', ['#tabs', '#helpOpen', '#tab-set > .card:nth-of-type(1)', '#betaNote', '#diagCopy']);
      await c.close();
    }
    {
      const { c, p, f } = await open('&nolive=1');
      await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(1500);
      await shot(p, 'demo', ['.hdr', '#banner']);
      await c.close();
    }
  }
  console.log('shots ok');
} finally { await b.close(); srv.kill(); }
