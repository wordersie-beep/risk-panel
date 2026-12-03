import assert from 'node:assert/strict';
import * as C from '../src/core.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const EURUSD = { digits: 5, pipPosition: 4, lotSize: 100000, minVolume: 1000, maxVolume: 10000000, stepVolume: 1000 };
const XAU = { digits: 2, pipPosition: 1, lotSize: 100, minVolume: 1, maxVolume: 5000, stepVolume: 1 };
const JPY = { digits: 3, pipPosition: 2, lotSize: 100000, minVolume: 1000, maxVolume: 10000000, stepVolume: 1000 };

// 1) EURUSD, счёт в USD: риск 100, стоп 20 п. → 0.5 лота.
let r = C.calcVolume({ riskMoney: 100, slPips: 20, sym: EURUSD, unitsPerVol: 1, conv: 1, maxLots: 0 });
near(r.lots, 0.5); near(r.risk, 100);

// 2) EURUSD, счёт в EUR при курсе 1.16: 100 EUR, стоп 20 п. → 0.58 лота, риск не выше 100.
r = C.calcVolume({ riskMoney: 100, slPips: 20, sym: EURUSD, unitsPerVol: 1, conv: 1 / 1.16, maxLots: 0 });
near(r.lots, 0.58); assert.ok(r.risk <= 100 + 1e-9 && r.risk > 99);

// 3) То же в «центах» старого протокола (лот = 10 000 000, шаг 100 000) → тот же ответ.
const EURUSD1 = { ...EURUSD, lotSize: 10000000, minVolume: 100000, maxVolume: 1e9, stepVolume: 100000 };
r = C.calcVolume({ riskMoney: 100, slPips: 20, sym: EURUSD1, unitsPerVol: 0.01, conv: 1, maxLots: 0 });
near(r.lots, 0.5); near(r.risk, 100);

// 4) Золото: риск 100 USD, стоп 50 п. (5.00 по цене) → 20 унций = 0.2 лота.
r = C.calcVolume({ riskMoney: 100, slPips: 50, sym: XAU, unitsPerVol: 1, conv: 1, maxLots: 0 });
near(r.lots, 0.2); near(r.risk, 100);

// 5) USDJPY, счёт в USD при 155: риск 100, стоп 30 п. → 0.51 лота.
r = C.calcVolume({ riskMoney: 100, slPips: 30, sym: JPY, unitsPerVol: 1, conv: 1 / 155, maxLots: 0 });
near(r.lots, 0.51); assert.ok(r.risk <= 100 + 1e-9);

// 6) Слишком малый риск → объём 0 и подсказка с минимальным риском.
r = C.calcVolume({ riskMoney: 1, slPips: 20, sym: EURUSD, unitsPerVol: 1, conv: 1, maxLots: 0 });
assert.equal(r.volume, 0); assert.equal(r.note, 'belowMin'); near(r.minRisk, 2); near(r.minLots, 0.01);

// 7) Ограничение «максимум лотов».
r = C.calcVolume({ riskMoney: 5000, slPips: 5, sym: EURUSD, unitsPerVol: 1, conv: 1, maxLots: 5 });
near(r.lots, 5); assert.equal(r.note, 'maxLots'); near(r.risk, 250);

// 8) Некорректные данные → null.
assert.equal(C.calcVolume({ riskMoney: 100, slPips: 0, sym: EURUSD, unitsPerVol: 1, conv: 1 }), null);
assert.equal(C.calcVolume({ riskMoney: 100, slPips: 20, sym: EURUSD, unitsPerVol: 1, conv: null }), null);

// Конвертация валют.
const list = [
  { id: 1, baseAssetId: 1, quoteAssetId: 2 }, // EURUSD
  { id: 3, baseAssetId: 2, quoteAssetId: 4 }, // USDJPY
  { id: 4, baseAssetId: 3, quoteAssetId: 4 }, // GBPJPY
];
assert.deepEqual(C.findConvPath(list, 2, 2), []);
assert.deepEqual(C.findConvPath(list, 2, 1), [{ symbolId: 1, invert: true }]);        // USD→EUR
assert.deepEqual(C.findConvPath(list, 4, 2), [{ symbolId: 3, invert: true }]);        // JPY→USD
assert.deepEqual(C.findConvPath(list, 4, 1), [{ symbolId: 3, invert: true }, { symbolId: 1, invert: true }]); // JPY→USD→EUR
assert.equal(C.findConvPath(list, 9, 1), null);
assert.equal(C.findConvPath(list, null, 1), null);
near(C.convRate([{ symbolId: 3, invert: true }, { symbolId: 1, invert: true }], new Map([[3, 155], [1, 1.16]])), 1 / 155 / 1.16);
assert.equal(C.convRate([{ symbolId: 3, invert: true }], new Map()), null);

// Уровни стопа и цели.
let lv = C.levels({ side: 'buy', entry: 1.16, slPips: 20, tpPips: 40, sym: EURUSD });
near(lv.sl, 1.158); near(lv.tp, 1.164);
lv = C.levels({ side: 'sell', entry: 4200, slPips: 50, tpPips: 0, sym: XAU });
near(lv.sl, 4205); assert.equal(lv.tp, null);

// Безубыток.
near(C.breakEvenPrice({ side: 'buy', entry: 1.16, offsetPips: 1, sym: EURUSD }), 1.1601);
near(C.breakEvenPrice({ side: 'sell', entry: 155, offsetPips: 2, sym: JPY }), 154.98);

// Трейлинг двигается только в прибыль.
near(C.trailStop({ side: 'buy', price: 1.165, distPips: 20, currentSl: 1.158, sym: EURUSD }), 1.163);
assert.equal(C.trailStop({ side: 'buy', price: 1.159, distPips: 20, currentSl: 1.158, sym: EURUSD }), null);
near(C.trailStop({ side: 'sell', price: 1.15, distPips: 20, currentSl: 1.162, sym: EURUSD }), 1.152);

// Частичное закрытие.
near(C.partialVolume(58000, 0.5, EURUSD), 29000);
near(C.partialVolume(58000, 0.25, EURUSD), 14000);
near(C.partialVolume(1000, 0.5, EURUSD), 1000);   // меньше минимума не остаётся → закрыть всё
near(C.partialVolume(2000, 0.75, EURUSD), 1000);

// Итог дня и лимит.
let d = C.daySummary({ deals: [{ net: 50 }, { net: -120 }, { net: -30 }], floating: -40, startBalance: 10000, limitPct: 3 });
near(d.realized, -100); near(d.total, -140); assert.equal(d.wins, 1); assert.equal(d.losses, 2); near(d.limit, 300); near(d.used, 140 / 300); assert.equal(d.blocked, false);
d = C.daySummary({ deals: [{ net: -280 }], floating: -25, startBalance: 10000, limitPct: 3 });
assert.equal(d.blocked, true);
d = C.daySummary({ deals: [{ net: -900 }], floating: 0, startBalance: 10000, limitPct: 0 });
assert.equal(d.blocked, false);

// Определение масштаба.
assert.deepEqual(C.detectScales({ eurusdLotSize: 100000, eurusdBid: 1.16 }), { unitsPerVol: 1, priceScale: 1 });
assert.deepEqual(C.detectScales({ eurusdLotSize: 10000000, eurusdBid: 116000 }), { unitsPerVol: 0.01, priceScale: 100000 });
assert.deepEqual(C.detectScales({ eurusdLotSize: null, eurusdBid: null }), { unitsPerVol: null, priceScale: null });

console.log('core: все проверки пройдены');
