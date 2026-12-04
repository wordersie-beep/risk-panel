import assert from 'node:assert/strict';
import * as D from '../src/dom.js';

const step = 0.0001;
// Котировки: 10 секунд, цена стоит, потом идёт вверх.
const now = 100000;
const ticks = [{ t: 90000, bid: 1.1000, ask: 1.1001 }, { t: 94000, bid: 1.1001, ask: 1.1002 }, { t: 97000, bid: 1.1002, ask: 1.1003 }];
let m = D.fromQuotes({ ticks, now, winMs: 10000, step });
assert.equal(m.source, 'quotes'); assert.equal(m.ticks, 3);
assert.equal(Math.round(m.bid.get(11000)), 4); assert.equal(Math.round(m.bid.get(11001)), 3); assert.equal(Math.round(m.bid.get(11002)), 3);
assert.equal(m.bestBid, 11002); assert.equal(m.bestAsk, 11003);
assert.equal(m.up.size, 2); assert.equal(m.dn.size, 0);
// Окно короче: время до окна не считается.
m = D.fromQuotes({ ticks, now, winMs: 5000, step }); assert.equal(Math.round([...m.bid.values()].reduce((a, b) => a + b, 0)), 5);
// Пустые данные не ломают.
m = D.fromQuotes({ ticks: [], now, winMs: 1000, step }); assert.equal(m.bestBid, null); assert.deepEqual(D.colsRows(m), []); assert.equal(D.depthCurve(m).max, 0); assert.deepEqual(D.profile(m).rows, []);
assert.equal(D.pressure(m).pct, null);

// Стакан брокера.
const rows = [{ bid: 110000, size: 5 }, { bid: 109990, size: 8 }, { ask: 110010, size: 3 }, { ask: 110020, size: 9 }, { bid: 109980, size: 2 }];
const b = D.fromBroker({ rows, sc: 100000, step, conv: 2 });
assert.equal(b.source, 'broker'); assert.equal(b.bestBid, 11000); assert.equal(b.bestAsk, 11001);
assert.equal(b.bid.get(11000), 10); assert.equal(b.ask.get(11002), 18);
const cr = D.colsRows(b, 4); assert.equal(cr.length, 4); assert.equal(cr[0].b, 10); assert.equal(cr[1].b, 16); assert.equal(cr[0].a, 6); assert.equal(cr[1].a, 18); assert.equal(cr[3].a, 0);
const dc = D.depthCurve(b, 4); assert.equal(dc.bids[2].cum, 10 + 16 + 4); assert.equal(dc.asks[1].cum, 24); assert.equal(dc.max, 30);
const pr = D.pressure(b); assert.equal(pr.buy, 30); assert.equal(pr.sell, 24); assert.equal(pr.pct, Math.round(30 / 54 * 100));
// Профиль: POC на уровне с максимумом, зона 70% включает POC.
const pf = D.profile(b, 7); assert.equal(pf.rows.length, 7); assert.ok(pf.poc != null); assert.ok(pf.rows.find((x) => x.poc).va);
assert.equal(pf.rows.find((x) => x.poc).v, pf.max);
assert.ok(pf.rows[0].lvl > pf.rows[pf.rows.length - 1].lvl, 'сверху цена выше');
// Мусор от брокера пропускается.
const bad = D.fromBroker({ rows: [{ bid: 0, size: 1 }, { ask: 'x', size: 'y' }, null].filter(Boolean), sc: 100000, step, conv: 1 }); assert.equal(bad.bestBid, null);

// Тепловая карта и кластеры по котировкам.
const hq = D.heat({ ticks, now, winMs: 10000, step, center: 11001, rows: 5, cols: 10 });
assert.equal(hq.grid.length, 5); assert.equal(hq.grid[0].length, 10); assert.ok(hq.max > 0);
const tot = hq.grid.flat().reduce((a, c) => a + c, 0); assert.ok(Math.abs(tot - 10) < 0.01, 'сумма секунд = окно: ' + tot);
const hb = D.heat({ snaps: [{ t: 95000, lv: [{ p: 1.1, size: 4 }] }], now, winMs: 10000, step, center: 11000, rows: 5, cols: 10 });
assert.equal(hb.source, 'broker'); assert.equal(hb.grid[2][9], 4); assert.equal(hb.grid[2][0], 0);
const fp = D.foot({ ticks, now, winMs: 10000, step, center: 11002, rows: 5, cols: 5 });
assert.equal(fp.cells.flat(2 === 2 ? 1 : 1).reduce((a, c) => a + c.up, 0), 2); assert.equal(fp.cells.flat().reduce((a, c) => a + c.dn, 0), 0);
const p2 = D.pressure(D.fromQuotes({ ticks, now, winMs: 10000, step })); assert.equal(p2.pct, 100);
console.log('dom: все проверки пройдены');

// Активность рынка по тиковому объёму M1.
{
  const calm = Array(20).fill(100).concat([100, 100, 100, 40]);
  let a = D.activity({ vols: calm, n10: 10, n60: 60 }); assert.equal(a.level, 'normal'); assert.equal(Math.round(a.ratio * 10), 10); assert.equal(Math.round(a.speed * 10), 10);
  a = D.activity({ vols: Array(20).fill(100).concat([30, 30, 30, 50]), n10: 2, n60: 60 }); assert.equal(a.level, 'quiet'); assert.ok(a.speed < 0.5);
  a = D.activity({ vols: Array(20).fill(100).concat([150, 160, 170, 10]), n10: 20, n60: 60 }); assert.equal(a.level, 'busy');
  a = D.activity({ vols: Array(20).fill(100).concat([300, 300, 300, 10]), n10: 0, n60: 0 }); assert.equal(a.level, 'hot'); assert.equal(a.speed, null);
  assert.equal(D.activity({ vols: [1, 2, 3] }), null); assert.equal(D.activity({ vols: undefined }), null);
  assert.equal(D.activity({ vols: Array(10).fill(0), n10: 0, n60: 0 }).level, null);
}
