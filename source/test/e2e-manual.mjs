// Ручное добавление позиции по ID (cTrader не отдаёт открывающие сделки).
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const PORT = 8771;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/host1.html?inner=${encodeURIComponent('proto=1&lang=ru')}`);
  const f = page.frameLocator('#f');
  await f.locator('#app').waitFor({ state: 'visible', timeout: 25000 });
  await f.locator('#favs button', { hasText: 'EURUSD' }).click(); await page.waitForTimeout(1200);
  await f.locator('#tabs button[data-tab="pos"], #tabs [data-t="tabPos"]').first().click().catch(() => {});
  await f.locator('#tabs button').nth(2).click(); await page.waitForTimeout(500);
  assert.match(await f.locator('#posList').innerText(), /Позиций нет/); console.log('  ✓ сначала позиций нет');
  await f.locator('#manCard summary').click();
  await f.locator('#manId').fill('61124700'); await f.locator('#manSide').selectOption('sell'); await f.locator('#manLots').fill('0.05');
  await f.locator('#manAdd').click(); await page.waitForTimeout(800);
  const t = await f.locator('#posList').innerText();
  assert.match(t, /EURUSD/); assert.match(t, /0\.05/); console.log('  ✓ позиция добавлена вручную: EURUSD 0.05');
  await f.locator('#posList .pos .h').first().click(); await page.waitForTimeout(1500);
  assert.match(await f.locator('#toast').innerText(), /cTrader/); console.log('  ✓ нажатие на позицию даёт ответ про открытие в cTrader');
  const urls = await page.evaluate(() => window.__log.filter((x) => x.type === 'openurl').map((x) => x.data.url)); assert.deepEqual(urls, ['/positions/61124700/details']); console.log('  ✓ в cTrader ушла ссылка', urls[0]);
  await f.locator('#tabs button').nth(1).click(); await page.waitForTimeout(500);
  assert.ok(await f.locator('#scQuick').isVisible()); assert.ok(await f.locator('#scPosList button[data-sc="close"]').count() >= 1); assert.ok(await f.locator('#scCloseAll').isVisible()); console.log('  ✓ на «Скальпе» есть «Закрыть» и «Закрыть всё»');
  await page.waitForTimeout(2500);
  assert.ok(await f.locator('#scActCard').isVisible()); assert.ok((await f.locator('#scActBody .actbars i').count()) >= 10, 'столбики активности');
  assert.match(await f.locator('#scActInfo').innerText(), /Обычно|Тихо|Оживлённо|Очень активно/); console.log('  ✓ активность рынка: столбики и оценка');
  assert.equal(errors.length, 0, errors.join('|')); console.log('  ✓ ошибок нет');
} finally { await browser.close(); server.kill(); }
