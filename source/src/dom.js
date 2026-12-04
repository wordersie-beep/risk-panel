// Модели «стакана». Два источника данных:
//  broker — заявки, которые прислал cTrader (объём по уровням);
//  quotes — если стакана нет, считаем по котировкам: сколько секунд цена стояла на уровне.
// Во втором случае это НЕ лимитные заявки, а след цены; на экране это подписано.

export const DOM_VIEWS = ['cols', 'depth', 'profile', 'heat', 'foot', 'press'];
const lv = (p, step) => Math.round(p / step + 1e-9);
const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);

export function fromQuotes({ ticks, now, winMs, step }) {
  const bid = new Map(), ask = new Map(), up = new Map(), dn = new Map();
  const out = { source: 'quotes', step, bid, ask, up, dn, ticks: 0, bestBid: null, bestAsk: null };
  if (!ticks || !ticks.length || !(step > 0)) return out;
  const t0 = now - winMs;
  let s = ticks.length - 1; while (s > 0 && ticks[s].t >= t0) s--;   // одна свеча до окна, чтобы окно не начиналось пустым
  let prevMid = null;
  for (let i = s; i < ticks.length; i++) {
    const x = ticks[i]; const end = i + 1 < ticks.length ? ticks[i + 1].t : now; const mid = (x.bid + x.ask) / 2;
    const dur = (end - Math.max(x.t, t0)) / 1000;
    if (dur > 0) { add(bid, lv(x.bid, step), dur); add(ask, lv(x.ask, step), dur); }
    if (x.t >= t0) { out.ticks++; if (prevMid != null) { if (mid > prevMid) add(up, lv(x.ask, step), 1); else if (mid < prevMid) add(dn, lv(x.bid, step), 1); } }
    prevMid = mid;
  }
  const last = ticks[ticks.length - 1]; out.bestBid = lv(last.bid, step); out.bestAsk = lv(last.ask, step);
  return out;
}

// rows — как прислал cTrader: { bid|ask: цена в единицах протокола, size }; sc — делитель цены; conv — множитель объёма в лоты.
export function fromBroker({ rows, sc, step, conv }) {
  const bid = new Map(), ask = new Map();
  for (const r of rows || []) {
    const isAsk = Number(r.ask) > 0; const p = (isAsk ? Number(r.ask) : Number(r.bid)) / (sc || 1); const size = (Number(r.size) || 0) * (conv || 1);
    if (!(p > 0) || !(size >= 0)) continue; add(isAsk ? ask : bid, lv(p, step), size);
  }
  const bk = [...bid.keys()], ak = [...ask.keys()];
  return { source: 'broker', step, bid, ask, up: new Map(), dn: new Map(), ticks: 0, bestBid: bk.length ? Math.max(...bk) : null, bestAsk: ak.length ? Math.min(...ak) : null };
}

const mids = (m) => (m.bestBid != null && m.bestAsk != null ? (m.bestBid + m.bestAsk) / 2 : m.bestBid != null ? m.bestBid : m.bestAsk);

// Две колонки: слева покупка (под ценой), справа продажа (над ценой), лучшие уровни в первой строке.
export function colsRows(m, n = 8) {
  const out = []; if (m.bestBid == null || m.bestAsk == null) return out;
  for (let k = 0; k < n; k++) { const b = m.bestBid - k, a = m.bestAsk + k; out.push({ bl: b, al: a, b: m.bid.get(b) || 0, a: m.ask.get(a) || 0 }); }
  return out;
}

// График глубины: накопленный объём от лучшей цены наружу.
export function depthCurve(m, n = 16) {
  const bids = [], asks = []; if (m.bestBid == null || m.bestAsk == null) return { bids, asks, max: 0 };
  let cb = 0, ca = 0;
  for (let k = 0; k < n; k++) { cb += m.bid.get(m.bestBid - k) || 0; ca += m.ask.get(m.bestAsk + k) || 0; bids.push({ lvl: m.bestBid - k, cum: cb }); asks.push({ lvl: m.bestAsk + k, cum: ca }); }
  return { bids, asks, max: Math.max(cb, ca) };
}

// Профиль цены: сколько всего «объёма» на каждом уровне, точка максимума (POC) и зона 70%.
export function profile(m, rows = 13) {
  const c = Math.round(mids(m) || 0); const out = []; if (!c) return { rows: out, poc: null, max: 0 };
  let max = 0, poc = null;
  for (let k = Math.floor(rows / 2); k >= -Math.floor(rows / 2); k--) { const l = c + k; const v = (m.bid.get(l) || 0) + (m.ask.get(l) || 0); out.push({ lvl: l, v, poc: false, va: false }); if (v > max) { max = v; poc = l; } }
  const total = out.reduce((s, x) => s + x.v, 0);
  if (poc != null && total > 0) {
    const idx = out.findIndex((x) => x.lvl === poc); out[idx].poc = true; out[idx].va = true; let acc = out[idx].v, lo = idx, hi = idx;
    while (acc < total * 0.7 && (lo > 0 || hi < out.length - 1)) {
      const a = lo > 0 ? out[lo - 1].v : -1, b = hi < out.length - 1 ? out[hi + 1].v : -1;
      if (a >= b) { lo--; acc += out[lo].v; out[lo].va = true; } else { hi++; acc += out[hi].v; out[hi].va = true; }
    }
  }
  return { rows: out, poc, max };
}

// Тепловая карта: строки — уровни (сверху вниз), столбцы — время (слева старое). Значение — секунды у цены или объём заявок.
export function heat({ ticks, snaps, now, winMs, step, center, rows = 13, cols = 24 }) {
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(0)); const half = Math.floor(rows / 2); let max = 0;
  const t0 = now - winMs, cw = winMs / cols; const rowOf = (price) => { const r = half - (lv(price, step) - center); return r >= 0 && r < rows ? r : -1; };
  if (snaps && snaps.length) {
    for (let c = 0; c < cols; c++) {
      const tc = t0 + cw * (c + 1); let s = null; for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].t <= tc) { s = snaps[i]; break; }
      if (!s) continue; for (const x of s.lv) { const r = rowOf(x.p); if (r >= 0) { grid[r][c] += x.size; if (grid[r][c] > max) max = grid[r][c]; } }
    }
    return { grid, max, source: 'broker' };
  }
  if (!ticks || !ticks.length) return { grid, max: 0, source: 'quotes' };
  for (let i = 0; i < ticks.length; i++) {
    const x = ticks[i]; const end = i + 1 < ticks.length ? ticks[i + 1].t : now; const a = Math.max(x.t, t0); if (end <= a) continue;
    const r = rowOf((x.bid + x.ask) / 2); if (r < 0) continue;
    for (let c = Math.floor((a - t0) / cw); c < cols && t0 + c * cw < end; c++) { const o = Math.min(end, t0 + (c + 1) * cw) - Math.max(a, t0 + c * cw); if (o > 0) { grid[r][c] += o / 1000; if (grid[r][c] > max) max = grid[r][c]; } }
  }
  return { grid, max, source: 'quotes' };
}

// Кластеры: по каждому интервалу и уровню — сколько тиков вверх (покупали по ask) и вниз (продавали по bid).
export function foot({ ticks, now, winMs, step, center, rows = 9, cols = 5 }) {
  const half = Math.floor(rows / 2); const cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ up: 0, dn: 0 })));
  const t0 = now - winMs, cw = winMs / cols; let prevMid = null;
  for (const x of ticks || []) {
    const mid = (x.bid + x.ask) / 2; const p = prevMid; prevMid = mid;
    if (x.t < t0 || p == null || mid === p) continue;
    const isUp = mid > p; const r = half - (lv(isUp ? x.ask : x.bid, step) - center); const c = Math.min(cols - 1, Math.floor((x.t - t0) / cw));
    if (r >= 0 && r < rows && c >= 0) cells[r][c][isUp ? 'up' : 'dn']++;
  }
  return { cells, rows, cols };
}

// Давление: доля покупателей. По заявкам брокера — объём под ценой против объёма над ценой; по котировкам — тики вверх против тиков вниз.
export function pressure(m, n = 10) {
  let buy = 0, sell = 0;
  if (m.source === 'broker') { if (m.bestBid != null) for (let k = 0; k < n; k++) buy += m.bid.get(m.bestBid - k) || 0; if (m.bestAsk != null) for (let k = 0; k < n; k++) sell += m.ask.get(m.bestAsk + k) || 0; }
  else { for (const v of m.up.values()) buy += v; for (const v of m.dn.values()) sell += v; }
  const tot = buy + sell; return { buy, sell, pct: tot > 0 ? Math.round(buy / tot * 100) : null };
}

// Активность рынка по тиковому объёму свечей M1 (сколько котировок пришло за минуту; это не лоты) и по скорости тиков.
export function activity({ vols, n10 = 0, n60 = 0 }) {
  const v = (vols || []).filter((x) => Number.isFinite(x) && x >= 0);
  if (v.length < 6) return null;
  const done = v.slice(0, -1);                                   // последняя свеча ещё формируется
  const base = done.slice(-21, -3); const recent = done.slice(-3);
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); const n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
  const m = med(base); const r = recent.reduce((a, x) => a + x, 0) / recent.length;
  const ratio = m > 0 ? r / m : null;
  const level = ratio == null ? null : ratio < 0.6 ? 'quiet' : ratio < 1.3 ? 'normal' : ratio < 2 ? 'busy' : 'hot';
  const rate10 = n10 / 10, rate60 = n60 / 60;
  const speed = rate60 > 0 ? rate10 / rate60 : null;
  return { level, ratio, med: m, recent: r, cur: v[v.length - 1], bars: v.slice(-30), speed, rate10 };
}
