// Стакан: все варианты на вкладке «Скальп», без стакана брокера и со стаканом брокера.
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8781; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let n = 0; const ok = (m) => { n++; console.log('  ✓', m); };
try {
  const c = await b.newContext({ viewport: { width: 390, height: 1700 }, deviceScaleFactor: 1, colorScheme: 'dark' }); const p = await c.newPage(); const errors = [];
  p.on('pageerror', (e) => errors.push(String(e))); p.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); }); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/host.html?inner=${encodeURIComponent('lang=ru')}`);
  await p.evaluate(() => { document.getElementById('f').style.height = '1700px'; });
  const f = p.frameLocator('#f'); await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
  await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await p.waitForTimeout(1500);
  await f.locator('#tabs button[data-tab="scalp"]').click(); await p.waitForTimeout(6000);
  const views = ['cols', 'depth', 'profile', 'heat', 'foot', 'press'];
  for (const v of views) {
    await f.locator('#scVViews button[data-v="' + v + '"]').click(); await p.waitForTimeout(1300);
    const html = await f.locator('#scVBody').innerHTML(); assert.ok(html.length > 40, v + ': пусто');
    assert.ok(!/NaN|undefined|Infinity/.test(html), v + ': мусор в разметке');
    assert.match(await f.locator('#scVSrc').innerText(), /заявки не присылает/); 
    if (v === 'heat') assert.equal((await f.locator('.hmCells').count()), 13);
    if (v === 'profile') assert.equal((await f.locator('.pfRow').count()), 13);
    if (v === 'cols') assert.equal((await f.locator('#scVBody .domRow').count()), 9);
    if (v === 'foot') assert.equal((await f.locator('.fpRow').count()), 9);
    await p.screenshot({ path: 'dist-test/book-' + v + '.png', clip: { x: 0, y: 0, width: 390, height: 1700 } });
    ok('котировки: вариант «' + v + '» работает');
  }
  // Со стаканом брокера.
  const px = await f.locator('#scPx').innerText(); assert.match(px, /\d/);
  await p.evaluate(() => { const fr = document.getElementById('f').contentWindow; const rows = []; for (let i = 0; i < 10; i++) { rows.push({ bid: 1.16 - i * 0.0001, size: 100000 * (i + 1) }); rows.push({ ask: 1.1601 + i * 0.0001, size: 100000 * (10 - i) }); } fr.__rpDepth(rows); });
  for (const v of views) {
    await f.locator('#scVViews button[data-v="' + v + '"]').click(); await p.waitForTimeout(1300);
    const html = await f.locator('#scVBody').innerHTML(); assert.ok(html.length > 40 && !/NaN|undefined|Infinity/.test(html), v + ' (брокер): ' + html.slice(0, 80));
    assert.match(await f.locator('#scVSrc').innerText(), /стакан брокера/);
    await p.screenshot({ path: 'dist-test/book-b-' + v + '.png', clip: { x: 0, y: 0, width: 390, height: 1700 } });
    ok('стакан брокера: вариант «' + v + '» работает');
  }
  await f.locator('#scVViews button[data-v="cols"]').click(); await p.waitForTimeout(1200);
  assert.match(await f.locator('#scVBody').innerText(), /1[.,]16000/); ok('две колонки показывают цены брокера');
  assert.deepEqual(errors, []); ok('ошибок в консоли нет');
  console.log('\nИтог: ' + n + ' проверок пройдено');
} catch (e) { console.error('ОШИБКА:', e.message); process.exitCode = 1; } finally { await b.close(); srv.kill(); }
