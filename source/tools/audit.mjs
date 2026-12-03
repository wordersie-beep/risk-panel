// Независимая перепроверка расчётов: объём, уровни, индикаторы, правило подсказки, проверка на истории.
import assert from 'node:assert/strict';
import * as C from '../src/core.js'; import * as G from '../src/signal.js';
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const out = []; const ok = (m) => out.push('✓ ' + m);

// 1. Объём по риску: 20 000 случайных случаев против прямой формулы
{
  const syms = [
    { n: 'EURUSD', pipPosition: 4, digits: 5, lotSize: 100000, minVolume: 1000, stepVolume: 1000, maxVolume: 5e6, px: 1.08 },
    { n: 'USDJPY', pipPosition: 2, digits: 3, lotSize: 100000, minVolume: 1000, stepVolume: 1000, maxVolume: 5e6, px: 160 },
    { n: 'XAUUSD', pipPosition: 1, digits: 2, lotSize: 100, minVolume: 1, stepVolume: 1, maxVolume: 5000, px: 4200 },
    { n: 'US500', pipPosition: 1, digits: 1, lotSize: 1, minVolume: 0.1, stepVolume: 0.1, maxVolume: 500, px: 6000 },
  ];
  let n = 0, below = 0;
  for (let k = 0; k < 20000; k++) {
    const s = syms[Math.floor(rnd() * syms.length)]; const risk = 0.05 + rnd() * 500; const sl = Math.ceil(rnd() * 300) / (rnd() < 0.3 ? 2 : 1); const conv = 0.005 + rnd() * 1.3;
    const r = C.calcVolume({ riskMoney: risk, slPips: sl, sym: s, unitsPerVol: 1, conv, maxLots: 0 });
    const lossPerUnit = sl * Math.pow(10, -s.pipPosition) * conv; // убыток на одну единицу актива в валюте счёта
    if (r.note === 'belowMin') { below++; assert.ok(s.minVolume * lossPerUnit > risk * (1 - 1e-9), 'минимальный лот должен быть дороже риска'); assert.equal(r.volume, 0); continue; }
    n++;
    const steps = r.volume / s.stepVolume; assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6, 'объём кратен шагу');
    assert.ok(r.volume >= s.minVolume - 1e-9); assert.ok(Math.abs(r.risk - r.volume * lossPerUnit) < 1e-9 * Math.max(1, r.risk));
    assert.ok(r.risk <= risk * (1 + 1e-9), 'риск не больше заданного');
    if (!r.note) assert.ok((r.volume + s.stepVolume) * lossPerUnit > risk * (1 - 1e-9), 'объём максимальный из допустимых');
    assert.ok(Math.abs(r.lots - r.volume / s.lotSize) < 1e-12);
  }
  ok(`объём по риску: ${n} случаев посчитаны верно (риск никогда не выше заданного, объём кратен шагу и максимален), ещё ${below} раз панель верно сказала «стоп слишком широкий»`);
  // ручные примеры
  const eur = syms[0]; let r = C.calcVolume({ riskMoney: 0.25, slPips: 2, sym: eur, unitsPerVol: 1, conv: 1 / 1.08142, maxLots: 0 });
  assert.equal(r.lots, 0.01); assert.ok(Math.abs(r.risk - 0.2 / 1.08142) < 1e-9);
  ok(`пример со снимка: счёт в EUR, EURUSD, риск 0,25 €, стоп 2 п. → 0.01 лота, риск ${r.risk.toFixed(3)} €, цель 2R ${(r.risk * 2).toFixed(3)} € (на экране 0,18 и 0,37)`);
  r = C.calcVolume({ riskMoney: 10, slPips: 20, sym: syms[2], unitsPerVol: 1, conv: 1 / 1.08, maxLots: 0 }); assert.equal(r.lots, 0.05);
  r = C.calcVolume({ riskMoney: 10, slPips: 25, sym: syms[1], unitsPerVol: 1, conv: 1 / 160 / 1.08 * 1.08 / 1.08, maxLots: 0 }); // JPY → EUR через USD
  assert.ok(Math.abs(r.lots - Math.floor(10 / (0.25 * (1 / 160 / 1.08)) / 1000) * 1000 / 100000) < 1e-9);
  ok('золото и USDJPY: ручные примеры сходятся');
}
// 2. Стоп, цель, безубыток, трейлинг, частичное закрытие
{
  for (let k = 0; k < 5000; k++) {
    const sym = rnd() < 0.5 ? { pipPosition: 4, digits: 5 } : { pipPosition: 2, digits: 3 }; const pip = C.pipSize(sym); const entry = sym.digits === 5 ? 1 + rnd() : 100 + rnd() * 80;
    const sl = Math.ceil(rnd() * 100), tp = Math.ceil(rnd() * 300); const side = rnd() < 0.5 ? 'buy' : 'sell'; const d = side === 'buy' ? 1 : -1;
    const lv = C.levels({ side, entry, slPips: sl, tpPips: tp, sym }); const tol = Math.pow(10, -sym.digits) * 0.51;
    assert.ok(Math.abs((entry - lv.sl) * d - sl * pip) <= tol); assert.ok(Math.abs((lv.tp - entry) * d - tp * pip) <= tol);
    assert.ok(d > 0 ? lv.sl < entry && lv.tp > entry : lv.sl > entry && lv.tp < entry, 'стоп с убыточной стороны, цель с прибыльной');
    const cur = lv.sl; const price = entry + d * rnd() * 0.01 * entry * (rnd() < 0.5 ? 1 : -1); const ns = C.trailStop({ side, price, distPips: sl, currentSl: cur, sym });
    if (ns != null) assert.ok(d > 0 ? ns > cur : ns < cur, 'трейлинг двигает стоп только в сторону прибыли');
    const be = C.breakEvenPrice({ side, entry, offsetPips: 1, sym }); assert.ok(d > 0 ? be > entry - tol : be < entry + tol);
  }
  const s = { stepVolume: 1000, minVolume: 1000 };
  for (let k = 0; k < 3000; k++) { const v = (1 + Math.floor(rnd() * 500)) * 1000; const fr = [0.25, 0.5, 0.75][Math.floor(rnd() * 3)]; const p = C.partialVolume(v, fr, s);
    assert.ok(p >= 1000 && p <= v && p % 1000 === 0); assert.ok(v - p === 0 || v - p >= 1000, 'остаток не меньше минимума'); }
  ok('стоп и цель стоят с правильной стороны на точном расстоянии; трейлинг не отодвигает стоп назад; частичное закрытие не оставляет «огрызков» (8 000 случаев)');
}
// 3. Индикаторы против простых эталонов
const mkBars = (n, drift, vol, t0 = 1.7e12, step = 300000) => { const b = []; let p = 1.1; for (let i = 0; i < n; i++) { const o = p; const c = o + (rnd() - 0.5 + drift) * vol; const h = Math.max(o, c) + rnd() * vol * 0.4, l = Math.min(o, c) - rnd() * vol * 0.4; b.push({ t: t0 + i * step, o, h, l, c }); p = c; } return b; };
{
  for (let k = 0; k < 200; k++) {
    const bars = mkBars(120 + Math.floor(rnd() * 200), (rnd() - 0.5) * 0.3, 0.0008); const cl = bars.map((b) => b.c);
    for (const len of [20, 50]) { const e = G.ema(cl, len); let ref = cl.slice(0, len).reduce((a, b) => a + b, 0) / len; for (let i = len; i < cl.length; i++) ref = (cl[i] - ref) * (2 / (len + 1)) + ref; assert.ok(Math.abs(e[cl.length - 1] - ref) < 1e-12); assert.equal(e[len - 2], null); }
    const tr = []; for (let i = 1; i < bars.length; i++) tr.push(Math.max(bars[i].h - bars[i].l, Math.abs(bars[i].h - bars[i - 1].c), Math.abs(bars[i].l - bars[i - 1].c)));
    let a = tr.slice(0, 14).reduce((x, y) => x + y, 0) / 14; for (let i = 14; i < tr.length; i++) a = (a * 13 + tr[i]) / 14; assert.ok(Math.abs(G.atr(bars, 14) - a) < 1e-12);
  }
  ok('EMA 20/50 и ATR 14 совпадают с эталонным расчётом (200 случайных рядов)');
}
// 4. Правило подсказки: сигнал появляется только при всех условиях и не зависит от незакрытой свечи
{
  let sig = 0, total = 0; const sym = { pipPosition: 4 };
  for (let k = 0; k < 4000; k++) {
    const bars = mkBars(140, (rnd() - 0.5) * 0.5, 0.0008); const higher = mkBars(140, (rnd() - 0.5) * 0.5, 0.002, 1.7e12, 900000);
    const last = bars[bars.length - 2]; const r = G.analyze({ bars, higher, sym, ask: last.c, bid: last.c }); total++;
    const b2 = bars.slice(); b2[b2.length - 1] = { ...b2[b2.length - 1], h: 9, l: 0.1, c: rnd() * 3 }; const r2 = G.analyze({ bars: b2, higher, sym, ask: last.c, bid: last.c });
    assert.equal(r2.state, r.state, 'незакрытая свеча не должна менять подсказку'); assert.equal(r2.stopPips, r.stopPips);
    if (r.state === 'buy' || r.state === 'sell') {
      sig++; const up = r.state === 'buy'; const closed = bars.slice(0, -1); const cl = closed.map((b) => b.c); const f = G.ema(cl, 20), s = G.ema(cl, 50); const n = cl.length - 1; const a = G.atr(closed, 14);
      assert.ok(up ? f[n] > s[n] && cl[n] > s[n] : f[n] < s[n] && cl[n] < s[n], 'быстрая средняя и цена по сторону сигнала');
      assert.ok(Math.abs(f[n] - s[n]) >= 0.2 * a); let ago = null; for (let i = n - 1; i >= 49; i--) if (Math.sign(f[i] - s[i]) !== Math.sign(f[n] - s[n])) { ago = n - i; break; }
      assert.ok(ago != null && ago <= 12, 'тренд свежий'); assert.ok(Math.abs(cl[n] - f[n]) <= 2 * a + 1e-12, 'цена не убежала');
      assert.ok(up ? last.c > last.o : last.c < last.o, 'последняя закрытая свеча по тренду'); assert.ok(up ? r.htf !== 'down' : r.htf !== 'up', 'старший таймфрейм не против');
      const sw = closed.slice(-10); const lvl = up ? Math.min(...sw.map((b) => b.l)) - 0.25 * a : Math.max(...sw.map((b) => b.h)) + 0.25 * a; const dist = Math.max(up ? last.c - lvl : lvl - last.c, a);
      assert.equal(r.stopPips, Math.ceil(dist / 0.0001 - 1e-9), 'стоп за минимумом/максимумом 10 свечей, не меньше размаха'); assert.ok(r.stopPips * 0.0001 >= a - 1e-12);
    } else assert.ok(r.reasons.length > 0 && !r.reasons.includes('ok'));
  }
  ok(`правило подсказки: в ${total} случайных рынках сигнал (${sig} шт.) появлялся только при всех шести условиях; незакрытая свеча на него не влияет; стоп посчитан верно`);
}
// 5. Проверка на истории: без подглядывания в будущее и с честным подсчётом
{
  let trades = 0; let cutChecked = 0; const sym = { pipPosition: 4 };
  for (let k = 0; k < 120; k++) {
    const bars = mkBars(500, (rnd() - 0.5) * 0.4, 0.0008); const higher = []; for (let i = 0; i + 2 < bars.length; i += 3) { const g = bars.slice(i, i + 3); higher.push({ t: g[0].t, o: g[0].o, h: Math.max(...g.map((b) => b.h)), l: Math.min(...g.map((b) => b.l)), c: g[2].c }); }
    const bt = G.backtest({ bars, higher, sym, tfMin: 5, htfMin: 15, R: 2 }); let prevExit = -Infinity; let w = 0, l = 0, op = 0;
    for (const tr of bt.trades) { trades++; const i = bars.findIndex((b) => b.t === tr.t); assert.ok(i >= 0); assert.ok(tr.t > prevExit || tr.t >= prevExit, 'сделки не накладываются'); assert.equal(tr.entry, bars[i].c);
      const d = tr.side === 'buy' ? 1 : -1; assert.ok(Math.abs((tr.tp - tr.entry) * d - 2 * (tr.entry - tr.sl) * d) < 1e-12, 'цель = 2 × стоп');
      let res = 'open', ex = bars.length - 1; for (let j = i + 1; j < bars.length; j++) { const b = bars[j]; if (d > 0 ? b.l <= tr.sl : b.h >= tr.sl) { res = 'loss'; ex = j; break; } if (d > 0 ? b.h >= tr.tp : b.l <= tr.tp) { res = 'win'; ex = j; break; } }
      assert.equal(tr.res, res); assert.equal(tr.exitT, bars[ex].t); prevExit = bars[ex].t; if (res === 'win') w++; else if (res === 'loss') l++; else op++;
      // сигнал не должен зависеть от свечей после входа
      const cut = bars.slice(0, i + 2); const hc = higher.filter((h) => h.t + 900000 <= bars[i].t + 300000); const bt2 = G.backtest({ bars: cut.concat([{ ...cut[cut.length - 1], t: cut[cut.length - 1].t + 300000 }]), higher: hc, sym, tfMin: 5, htfMin: 15, R: 2 });
      if (i >= 72) { assert.ok(bt2.trades.some((x) => x.t === tr.t && x.side === tr.side && Math.abs(x.sl - tr.sl) < 1e-12), 'сигнал тот же без будущих свечей: i=' + i); cutChecked++; }
    }
    assert.equal(bt.wins, w); assert.equal(bt.losses, l); assert.equal(bt.open, op); assert.ok(Math.abs(bt.totalR - (2 * w - l)) < 1e-9);
  }
  ok(`проверка на истории: ${trades} сделок пересчитаны отдельно — вход, стоп, цель и исход совпали; будущие свечи на сигнал не влияют (${cutChecked} проверок); итог в R = 2×победы − поражения`);
}
// 6. Итог дня и курс пересчёта
{
  const path = C.findConvPath([{ id: 1, baseAssetId: 1, quoteAssetId: 2 }, { id: 3, baseAssetId: 2, quoteAssetId: 4 }], 4, 1); // JPY → EUR через USD
  const rate = C.convRate(path, new Map([[1, 1.08], [3, 160]])); assert.ok(Math.abs(rate - 1 / 160 / 1.08) < 1e-15);
  ok('пересчёт валюты котировки в валюту счёта через две пары (JPY → USD → EUR) верный');
}
console.log(out.join('\n')); console.log('\nПерепроверка пройдена: ' + out.length + ' групп');
