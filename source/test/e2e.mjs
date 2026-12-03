// Проверка панели в Chrome: макет cTrader (протокол v2) и режим просмотра.
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const groot = execSync('npm root -g').toString().trim();
const { chromium } = require(groot + '/playwright');

const PORT = 8765;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist-test'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const results = [];
const ok = (name) => { results.push(name); console.log('  ✓', name); };

async function openHost(query) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/host.html${query || ''}`);
  const frame = page.frameLocator('#f');
  await frame.locator('#app').waitFor({ state: 'visible', timeout: 15000 });
  return { ctx, page, frame, errors };
}
const txt = (frame, sel) => frame.locator(sel).innerText();
const hostLog = (page, type) => page.evaluate((t) => window.__log.filter((x) => x.type === t).map((x) => x.data), type);

try {
  // ---------- 1. Макет cTrader, демо-счёт в EUR ----------
  console.log('Макет cTrader (v2), демо, счёт EUR');
  let { ctx, page, frame, errors } = await openHost('');
  await page.waitForTimeout(1500);
  assert.match(await txt(frame, '#connText'), /на связи/); ok('подключение по v2');
  assert.match(await txt(frame, '#acc'), /10\s000,00 EUR/); ok('баланс счёта');
  // По умолчанию выбран XAUUSD (первый в избранном).
  assert.equal(await txt(frame, '#symBtn'), 'XAUUSD');
  // Переключаемся на EURUSD: риск 1% = 100 EUR, стоп 20 п., курс 1.16 → 0.58 лота.
  await frame.locator('#favs button', { hasText: 'EURUSD' }).click();
  await page.waitForTimeout(900);
  assert.equal(await txt(frame, '#sumLots'), '0.58'); ok('EURUSD: 1% риска, стоп 20 п. → 0.58 лота');
  const risk = await txt(frame, '#sumRisk');
  assert.match(risk, /^(99,9\d|100,00) EUR$/); ok('риск в деньгах: ' + risk);
  assert.match(await txt(frame, '#sumTp'), /^(199,\d\d|200,00) EUR$/); ok('цель 2R в деньгах');
  // Первый тап только взводит кнопку, ордер не уходит.
  await frame.locator('#buyBtn').click();
  await page.waitForTimeout(300);
  assert.equal((await hostLog(page, 'newOrderReq')).length, 0);
  assert.match(await txt(frame, '#buyBtn'), /Нажми ещё раз/); ok('первое нажатие не отправляет ордер');
  await frame.locator('#buyBtn').click();
  await page.waitForTimeout(1200);
  let orders = await hostLog(page, 'newOrderReq');
  assert.equal(orders.length, 1);
  assert.deepEqual({ ...orders[0] }, { symbolId: 1, orderType: 'market', side: 'buy', volume: 58000, stopLossPips: 20, takeProfitPips: 40, label: 'RiskPanel' });
  ok('ордер: buy 58000 ед., стоп 20 п., цель 40 п.');
  // Золото: 1% = 100 EUR ≈ 116 USD, стоп 50 п. = 5.00 → 23 унции = 0.23 лота.
  await frame.locator('#favs button', { hasText: 'XAUUSD' }).click();
  await page.waitForTimeout(900);
  await frame.locator('#slPips').fill('50');
  await page.waitForTimeout(300);
  assert.equal(await txt(frame, '#sumLots'), '0.23'); ok('XAUUSD: стоп 50 п. → 0.23 лота');
  // USDJPY: 100 EUR, стоп 30 п., пересчёт JPY→USD→EUR (155 и 1.16) → 0.59 лота.
  await frame.locator('#symBtn').click();
  await frame.locator('#symSearch').fill('JPY');
  await frame.locator('#symList button', { hasText: 'USDJPY' }).click();
  await page.waitForTimeout(1200);
  await frame.locator('#slPips').fill('30');
  await page.waitForTimeout(300);
  assert.equal(await txt(frame, '#sumLots'), '0.59'); ok('USDJPY: пересчёт через две пары → 0.59 лота');
  // Позиции.
  await frame.locator('#tabs button[data-tab="pos"]').click();
  await page.waitForTimeout(900);
  assert.match(await txt(frame, '#posList'), /EURUSD/); ok('позиция видна в списке');
  await frame.locator('#posList button[data-act="p50"]').click();
  await page.waitForTimeout(1200);
  let closes = await hostLog(page, 'closePositionReq');
  assert.deepEqual({ ...closes[0] }, { positionId: 500, volume: 29000 }); ok('закрытие 50% → 29000 ед.');
  await frame.locator('#posList button[data-act="edit"]').click();
  await frame.locator('#posList input[data-f="sl"]').fill('1.1585');
  await frame.locator('#posList button[data-act="save"]').click();
  await page.waitForTimeout(1200);
  let amends = await hostLog(page, 'amendPositionProtectionReq');
  assert.equal(amends[amends.length - 1].stopLoss, 1.1585); ok('правка стопа уходит в cTrader');
  await frame.locator('#posList button[data-act="trail"]').click();
  await page.waitForTimeout(1200);
  amends = await hostLog(page, 'amendPositionProtectionReq');
  assert.equal(amends[amends.length - 1].trailingStopLoss, true); ok('трейлинг включается');
  await frame.locator('#posList button[data-act="close"]').click();
  await page.waitForTimeout(300);
  assert.equal((await hostLog(page, 'closePositionReq')).length, 1); ok('закрытие требует второго нажатия');
  await frame.locator('#posList button[data-act="close"]').click();
  await page.waitForTimeout(1500);
  closes = await hostLog(page, 'closePositionReq');
  assert.equal(closes.length, 2);
  assert.match(await txt(frame, '#posList'), /Позиций нет/); ok('позиция закрыта полностью');
  // День.
  await frame.locator('#tabs button[data-tab="day"]').click();
  await page.waitForTimeout(1200);
  assert.equal(await txt(frame, '#dayTrades'), '2'); ok('день: 2 закрытые сделки');
  assert.match(await txt(frame, '#dayTotal'), /−2,25 EUR/); ok('день: итог −2,25 EUR');
  await page.screenshot({ path: 'dist-test/shot-day.png' });
  await frame.locator('#tabs button[data-tab="entry"]').click();
  await page.screenshot({ path: 'dist-test/shot-entry.png' });
  assert.deepEqual(errors, []); ok('ошибок в консоли нет');
  await ctx.close();

  // ---------- 2. Реальный счёт: торговля закрыта ----------
  console.log('Макет cTrader, реальный счёт');
  ({ ctx, page, frame, errors } = await openHost('?env=live'));
  await page.waitForTimeout(2000);
  assert.match(await txt(frame, '#banner'), /Реальный счёт\. Вход с панели выключен/);
  assert.equal(await frame.locator('#buyBtn').isDisabled(), true);
  assert.equal(await frame.locator('#sellBtn').isDisabled(), true);
  ok('на реальном счёте кнопки входа выключены');
  await ctx.close();

  // ---------- 3. Дневной лимит ----------
  console.log('Дневной лимит');
  ({ ctx, page, frame, errors } = await openHost(''));
  await page.waitForTimeout(1500);
  await frame.locator('#tabs button[data-tab="set"]').click();
  await frame.locator('#setDayLimit').fill('0.01');   // лимит 1 EUR
  await frame.locator('#setConfirm').uncheck();
  await frame.locator('#tabs button[data-tab="entry"]').click();
  await frame.locator('#favs button', { hasText: 'EURUSD' }).click();
  await page.waitForTimeout(900);
  await frame.locator('#buyBtn').click();              // позиция с плавающим −1.5 EUR
  await page.waitForTimeout(1500);
  await frame.locator('#tabs button[data-tab="pos"]').click();
  await page.waitForTimeout(800);
  await frame.locator('#posList button[data-act="close"]').click();
  await frame.locator('#posList button[data-act="close"]').click();
  await page.waitForTimeout(2500);
  await frame.locator('#tabs button[data-tab="day"]').click();
  await page.waitForTimeout(1500);
  await frame.locator('#tabs button[data-tab="entry"]').click();
  await page.waitForTimeout(500);
  assert.match(await txt(frame, '#banner'), /Дневной лимит/);
  assert.equal(await frame.locator('#buyBtn').isDisabled(), true);
  ok('после достижения лимита вход закрыт');
  await page.screenshot({ path: 'dist-test/shot-limit.png' });
  await ctx.close();

  // ---------- 4. Без cTrader: режим просмотра ----------
  console.log('Без cTrader');
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p2 = await c2.newPage();
  const errs2 = [];
  p2.on('pageerror', (e) => errs2.push(String(e)));
  await p2.goto(`http://localhost:${PORT}/index.html`);
  await p2.locator('#simBtn').waitFor({ state: 'visible', timeout: 20000 });
  assert.match(await p2.locator('#startText').innerText(), /Нет связи с cTrader/); ok('без cTrader показывает понятное сообщение');
  await p2.locator('#simBtn').click();
  await p2.locator('#app').waitFor({ state: 'visible', timeout: 5000 });
  await p2.waitForTimeout(1200);
  assert.notEqual(await p2.locator('#sumLots').innerText(), '—'); ok('режим просмотра считает объём');
  await p2.locator('#buyBtn').click(); await p2.locator('#buyBtn').click();
  await p2.waitForTimeout(1500);
  await p2.locator('#tabs button[data-tab="pos"]').click();
  await p2.waitForTimeout(900);
  assert.match(await p2.locator('#posList').innerText(), /XAUUSD/); ok('режим просмотра открывает учебную позицию');
  await p2.screenshot({ path: 'dist-test/shot-pos.png' });
  assert.deepEqual(errs2, []); ok('ошибок в консоли нет');
  await c2.close();

  // ---------- 5. Английский язык ----------
  const c3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p3 = await c3.newPage();
  await p3.goto(`http://localhost:${PORT}/index.html?proto=sim&lang=en`);
  await p3.locator('#app').waitFor({ state: 'visible', timeout: 5000 });
  assert.match(await p3.locator('#buyBtn').innerText(), /BUY/); ok('английский интерфейс');
  await c3.close();

  console.log(`\nИтог: ${results.length} проверок пройдено`);
} catch (e) {
  console.log('\nОШИБКА:', e && e.message ? e.message.slice(0, 1200) : e);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}
