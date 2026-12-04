import assert from 'node:assert/strict';
import * as G from '../src/signal.js';

const sym = { pipPosition: 4 };
const mk = (closes, wick = 0.0002) => closes.map((c, i) => { const o = i ? closes[i - 1] : c; return { t: i * 300000, o, h: Math.max(o, c) + wick, l: Math.min(o, c) - wick, c }; });
// Зигзаг: шаг вверх, шаг вниз — как настоящий рынок с шумом.
const zig = (n, from, a, b) => { const out = []; let p = from; for (let i = 0; i < n; i++) { p += i % 2 === 0 ? a : b; out.push(p); } return out; };
const withForming = (closes) => [...closes, closes[closes.length - 1]];

// EMA и ATR.
assert.deepEqual(G.ema([1, 1, 1, 1], 2).slice(1), [1, 1, 1]);
assert.equal(G.ema([1, 2], 3)[1], null);
assert.ok(Math.abs(G.atr(mk(zig(40, 1.1, 0.0006, -0.0006)), 14) - 0.0010) < 1e-9);

// 1) Мало свечей → подсказки нет.
let r = G.analyze({ bars: mk(zig(30, 1.1, 0.0006, -0.0006)), sym });
assert.equal(r.state, 'none'); assert.deepEqual(r.reasons, ['few']);

// 2) Боковик → ждать, тренда нет.
r = G.analyze({ bars: mk(zig(160, 1.1, 0.0006, -0.0006)), sym });
assert.equal(r.state, 'wait'); assert.deepEqual(r.reasons, ['flat']); assert.equal(r.stopPips, null);

// 3) Снижение, затем разворот вверх. Смотрим, что подсказка говорит на каждой свече после разворота.
const down = zig(140, 1.1500, -0.0009, 0.0007);            // в среднем −1 п. за свечу
const base = down[down.length - 1];
const states = [];
for (let k = 4; k <= 150; k++) {
  const closes = [...down, ...zig(k, base, 0.0010, -0.0007)];  // в среднем +1.5 п. за свечу
  const res = G.analyze({ bars: mk(withForming(closes)), sym, ask: closes[closes.length - 1] + 0.0001, bid: closes[closes.length - 1] });
  states.push({ k, closes, res });
}
const buys = states.filter((x) => x.res.state === 'buy');
assert.ok(buys.length >= 2, 'после разворота есть сигнал на покупку');
for (const x of buys) {
  assert.equal(x.res.dir, 'up');
  assert.ok(x.res.crossAgo <= G.FRESH_BARS, 'покупка только в начале тренда');
  const lastClosed = x.closes[x.closes.length - 1] - x.closes[x.closes.length - 2];
  assert.ok(lastClosed > 0, 'последняя закрытая свеча растущая');
  assert.ok(x.res.stopPips > 0 && x.res.stopSide === 'buy');
}
assert.ok(states.every((x) => x.res.state !== 'sell' || x.k < buys[0].k), 'после разворота вверх продаж нет');
// Сразу после разворота, пока средние не пересеклись, покупки нет.
assert.notEqual(states[0].res.state, 'buy');
// Тренд идёт давно → «поздно».
const late = states[states.length - 1].res;
assert.equal(late.dir, 'up'); assert.equal(late.state, 'wait'); assert.ok(late.reasons.includes('late'));
// Свеча против тренда в начале тренда → ждать подтверждения.
const candle = states.find((x) => x.res.dir === 'up' && x.res.crossAgo <= G.FRESH_BARS && x.res.reasons.length === 1 && x.res.reasons[0] === 'candle');
assert.ok(candle, 'есть случай «жди растущую свечу»');

// Стоп: за минимумом последних 10 закрытых свечей с запасом 0.25 ATR, но не меньше 1 ATR.
{
  const x = buys[0]; const bars = mk(withForming(x.closes)); const closed = bars.slice(0, -1);
  const lo = Math.min(...closed.slice(-10).map((b) => b.l)); const a = G.atr(closed, 14); const ask = x.closes[x.closes.length - 1] + 0.0001;
  assert.equal(x.res.stopPips, Math.ceil(Math.max(ask - (lo - 0.25 * a), a) / 0.0001 - 1e-9));
}

// 4) Старший таймфрейм против → ждать; по тренду → не мешает.
{
  const x = buys[0]; const bars = mk(withForming(x.closes));
  r = G.analyze({ bars, higher: mk(zig(160, 1.3, -0.004, 0.002)), sym });
  assert.equal(r.htf, 'down'); assert.equal(r.state, 'wait'); assert.deepEqual(r.reasons, ['htf']);
  r = G.analyze({ bars, higher: mk(zig(160, 1.0, 0.004, -0.002)), sym });
  assert.equal(r.htf, 'up'); assert.equal(r.state, 'buy');
  r = G.analyze({ bars, higher: mk(zig(160, 1.1, 0.0006, -0.0006)), sym });
  assert.equal(r.htf, 'flat'); assert.equal(r.state, 'buy');
}

// 5) Резкий рывок далеко от средней → ждать отката.
{
  const x = buys[0]; const c = x.closes.slice(); let p = c[c.length - 1];
  for (let i = 0; i < 4; i++) { p += 0.0045; c.push(p); }
  r = G.analyze({ bars: mk(withForming(c)), sym });
  assert.equal(r.dir, 'up'); assert.equal(r.state, 'wait'); assert.ok(r.reasons.includes('stretched'), r.reasons.join());
}

// 6) Зеркально: рост, затем разворот вниз → есть сигнал на продажу, стоп за максимумом.
{
  const up = zig(140, 1.0500, 0.0009, -0.0007); const b0 = up[up.length - 1]; const sells = [];
  for (let k = 4; k <= 150; k++) {
    const closes = [...up, ...zig(k, b0, -0.0010, 0.0007)];
    const res = G.analyze({ bars: mk(withForming(closes)), sym, ask: closes[closes.length - 1] + 0.0001, bid: closes[closes.length - 1] });
    if (res.state === 'sell') sells.push(res);
    assert.notEqual(res.state === 'buy' && k > 60, true);
  }
  assert.ok(sells.length >= 2); assert.ok(sells.every((s) => s.stopSide === 'sell' && s.stopPips > 0 && s.crossAgo <= G.FRESH_BARS));
}

// 7) Золото: пункт 0.1, стоп считается в пунктах инструмента и выходит разумным.
{
  const gd = zig(140, 3900, -3.0, 2.3); const g0 = gd[gd.length - 1]; let found = null;
  for (let k = 4; k <= 150 && !found; k++) {
    const closes = [...gd, ...zig(k, g0, 3.3, -2.3)];
    const res = G.analyze({ bars: mk(withForming(closes), 0.6), sym: { pipPosition: 1 }, ask: closes[closes.length - 1] + 0.1, bid: closes[closes.length - 1] });
    if (res.state === 'buy') found = res;
  }
  assert.ok(found, 'сигнал по золоту найден');
  assert.ok(found.stopPips >= 30 && found.stopPips <= 300, 'стоп по золоту: ' + found.stopPips + ' п.');
  assert.ok(found.atrPips > 20 && found.atrPips < 80);
}


// Объяснения с цифрами, «почти сигнал» и мягкий режим.
{
  const lateS = states[states.length - 1];
  const bars = mk(withForming(lateS.closes));
  const strict = G.analyze({ bars, sym }); const soft = G.analyze({ bars, sym, soft: true });
  assert.equal(strict.maxFresh, 12); assert.equal(soft.maxFresh, 20); assert.equal(soft.maxStretch, 3);
  assert.ok(strict.stretchAtr > 0 && strict.gapAtr > 0);
  // один недостающий пункт = near; два и больше = нет
  const one = states.find((x) => x.res.reasons.length === 1 && x.res.reasons[0] !== 'ok' && x.res.reasons[0] !== 'flat');
  assert.ok(one && one.res.near === true, 'почти сигнал, когда не хватает одного условия');
  assert.ok(states.every((x) => x.res.near === (x.res.reasons.length === 1 && x.res.reasons[0] !== 'ok' && x.res.reasons[0] !== 'few' && x.res.reasons[0] !== 'flat' && x.res.state === 'wait')));
  // мягкий режим не бывает строже строгого: всё, что строгий считает сигналом, мягкий тоже
  let moreSoft = 0;
  for (const x of states) {
    const b = mk(withForming(x.closes)); const a = G.analyze({ bars: b, sym }); const c = G.analyze({ bars: b, sym, soft: true });
    if (a.state === 'buy' || a.state === 'sell') assert.equal(c.state, a.state);
    if ((c.state === 'buy') && a.state !== 'buy') { moreSoft++; assert.ok(c.crossAgo <= 20 && c.stretchAtr <= 3); }
  }
  assert.ok(moreSoft >= 1, 'мягкий режим даёт больше сигналов: ' + moreSoft);
}

{
  // Проверка на истории: падение, затем разворот вверх и рост. Должна найтись покупка, а счёт сходиться.
  const pip = 0.0001; const closes = []; let p = 1.2;
  for (let i = 0; i < 150; i++) { p += (i % 2 === 0 ? -9 : 7) * pip; closes.push(p); }
  for (let i = 0; i < 120; i++) { p += (i % 2 === 0 ? 10 : -7) * pip; closes.push(p); }
  const bars = closes.map((c, i) => { const o = i ? closes[i - 1] : c; return { t: i * 300000, o, h: Math.max(o, c) + 2 * pip, l: Math.min(o, c) - 2 * pip, c }; });
  const bt = G.backtest({ bars, higher: null, sym: { pipPosition: 4 }, tfMin: 5, htfMin: 15, R: 2 });
  assert.ok(bt.n >= 1, 'сигналы на истории найдены: ' + bt.n);
  assert.equal(bt.wins + bt.losses + bt.open, bt.n);
  assert.ok(Math.abs(bt.totalR - (bt.wins * 2 - bt.losses)) < 1e-9);
  assert.ok(bt.trades.every((x) => x.exitT >= x.t && (x.side === 'buy' ? x.sl < x.entry && x.tp > x.entry : x.sl > x.entry && x.tp < x.entry)));
  assert.equal(bt.trades[0].side, 'buy'); assert.equal(bt.trades[0].res, 'win');
  for (let k = 1; k < bt.trades.length; k++) assert.ok(bt.trades[k].t >= bt.trades[k - 1].exitT, 'сделки не накладываются');
  // Будущее не подглядывается: результат первой сделки не зависит от свечей до её входа, а без роста после сигнала цели нет.
  const cut = bars.filter((b) => b.t <= bt.trades[0].t + 300000);
  const bt2 = G.backtest({ bars: cut, higher: null, sym: { pipPosition: 4 }, tfMin: 5, htfMin: 15, R: 2 });
  assert.ok(bt2.n === 0 || bt2.trades[bt2.trades.length - 1].res === 'open', 'на обрезанной истории сделка ещё не закрыта');
  // Спред вычитается из каждой сделки: чем он больше, тем хуже итог, и итог = gross − издержки.
  const btc = G.backtest({ bars, higher: null, sym: { pipPosition: 4 }, tfMin: 5, htfMin: 15, R: 2, spreadPips: 2 });
  assert.equal(btc.n, bt.n); assert.ok(btc.costR > 0 && btc.totalR < bt.totalR, 'спред уменьшает итог');
  assert.ok(Math.abs(btc.totalR - (bt.totalR - btc.costR)) < 1e-9, 'итог = без спреда − издержки');
  assert.equal(bt.costR, 0);
  console.log('backtest: сигналов ' + bt.n + ', цель ' + bt.wins + ', стоп ' + bt.losses + ', итог ' + bt.totalR + ' R');
}
console.log('signal: все проверки пройдены', '(покупок в сценарии: ' + buys.length + ', свечи после разворота: ' + buys.map((x) => x.k).join(',') + ')');
