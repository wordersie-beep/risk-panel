// Свечной график на canvas: живая последняя свеча, сдвиг пальцем, масштаб щипком и кнопками,
// индикаторы (EMA, Bollinger, RSI), авто-уровни и авто-Фибоначчи по видимому участку.
import { ema, FAST, SLOW } from './signal.js';

const AXIS_W = 58, AXIS_H = 18, PAD_T = 18, RIGHT_GAP = 3;
const MIN_W = 1.5, MAX_W = 40, DEF_W = 7;
const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export function bollinger(closes, len, k) {
  const up = new Array(closes.length).fill(null), dn = up.slice(), mid = up.slice();
  let sum = 0, sq = 0;
  for (let i = 0; i < closes.length; i++) {
    sum += closes[i]; sq += closes[i] * closes[i];
    if (i >= len) { sum -= closes[i - len]; sq -= closes[i - len] * closes[i - len]; }
    if (i >= len - 1) { const m = sum / len; const sd = Math.sqrt(Math.max(0, sq / len - m * m)); mid[i] = m; up[i] = m + k * sd; dn[i] = m - k * sd; }
  }
  return { up, mid, dn };
}
export function rsi(closes, len) {
  const out = new Array(closes.length).fill(null);
  if (closes.length <= len) return out;
  let g = 0, l = 0;
  for (let i = 1; i <= len; i++) { const d = closes[i] - closes[i - 1]; if (d > 0) g += d; else l -= d; }
  g /= len; l /= len; out[len] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  for (let i = len + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    g = (g * (len - 1) + (d > 0 ? d : 0)) / len; l = (l * (len - 1) + (d < 0 ? -d : 0)) / len;
    out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  return out;
}
// Уровни поддержки и сопротивления: развороты цены, которые повторялись рядом друг с другом.
export function keyLevels(bars, max) {
  const w = 5, n = bars.length; if (n < w * 2 + 5) return [];
  let rng = 0; const m = Math.min(50, n); for (let i = n - m; i < n; i++) rng += bars[i].h - bars[i].l; rng /= m;
  const pts = [];
  for (let i = w; i < n - w; i++) {
    let hi = true, lo = true;
    for (let j = i - w; j <= i + w; j++) { if (bars[j].h > bars[i].h) hi = false; if (bars[j].l < bars[i].l) lo = false; }
    if (hi) pts.push({ p: bars[i].h, i }); if (lo) pts.push({ p: bars[i].l, i });
  }
  pts.sort((a, b) => a.p - b.p);
  const groups = []; const tol = Math.max(rng * 0.6, 1e-12);
  for (const pt of pts) {
    const g = groups[groups.length - 1];
    if (g && pt.p - g.first <= tol) { g.sum += pt.p; g.n++; g.last = Math.max(g.last, pt.i); } else groups.push({ first: pt.p, sum: pt.p, n: 1, last: pt.i });
  }
  // Оставляем ближайшие к текущей цене: по нескольку сверху и снизу.
  const all = groups.map((g) => ({ price: g.sum / g.n, touches: g.n, last: g.last }));
  const strong = all.filter((l) => l.touches >= 2); const src = strong.length >= 2 ? strong : all;
  const px = bars[n - 1].c; const half = Math.max(1, Math.floor((max || 8) / 2));
  const above = src.filter((l) => l.price >= px).sort((a, b) => a.price - b.price).slice(0, half);
  const below = src.filter((l) => l.price < px).sort((a, b) => b.price - a.price).slice(0, half);
  return below.reverse().concat(above);
}

export function createChart(canvas, opts) {
  const o = opts || {};
  const ctx = canvas.getContext('2d');
  const s = { bars: [], fast: [], slow: [], e200: [], bb: null, rsi: [], lv: [], digits: 5, barW: DEF_W, off: 0, sel: -1, last: null, lines: [], marks: [], tIdx: new Map(), w: 0, h: 0, raf: 0, key: '', view: null };
  const css = (name, fb) => { const v = getComputedStyle(canvas).getPropertyValue(name).trim(); return v || fb; };
  const ind = () => (o.ind ? o.ind() : { ema: true }) || {};
  const plotW = () => Math.max(10, s.w - AXIS_W);
  const plotH = () => Math.max(10, s.h - AXIS_H - PAD_T);
  const clampOff = () => { const max = Math.max(0, s.bars.length - 5); s.off = Math.min(max, Math.max(-(plotW() / s.barW) * 0.5, s.off)); };
  const xOf = (i) => plotW() - (s.bars.length - 1 - i + RIGHT_GAP - s.off + 0.5) * s.barW;
  const iAt = (x) => Math.round(s.bars.length - 1 + RIGHT_GAP - s.off - 0.5 - (plotW() - x) / s.barW + 1);

  function schedule() { if (!s.raf) s.raf = requestAnimationFrame(() => { s.raf = 0; draw(); }); }
  function resize() {
    const r = canvas.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
    if (!r.width || !r.height) return;
    s.w = r.width; s.h = r.height;
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    clampOff(); schedule();
  }
  const fmt = (v) => (isFinite(v) ? v.toFixed(s.digits) : '');
  const two = (n) => String(n).padStart(2, '0');
  function timeLabel(t, mode) {
    const d = new Date(t); const dm = two(d.getDate()) + '.' + two(d.getMonth() + 1); const hm = two(d.getHours()) + ':' + two(d.getMinutes());
    return mode === 'd' ? dm : mode === 'dt' ? dm + ' ' + hm : hm;
  }

  function draw() {
    if (!s.w) { resize(); if (!s.w) return; }
    const I = ind(); const W = plotW(); const fullH = plotH();
    const rsiH = I.rsi ? Math.max(40, Math.round(fullH * 0.24)) : 0; const H = fullH - (rsiH ? rsiH + 8 : 0);
    ctx.clearRect(0, 0, s.w, s.h);
    const colLine = css('--line', '#2b313c'), colMut = css('--mut', '#8a93a3'), colText = css('--text', '#e8ebf0');
    const colUp = css('--buy', '#17a673'), colDn = css('--sell', '#e0484f'), colAcc = css('--acc', '#f0b429');
    ctx.font = '500 11px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif'; ctx.textBaseline = 'middle';
    if (!s.bars.length) { ctx.fillStyle = colMut; ctx.textAlign = 'center'; ctx.fillText(o.emptyText ? o.emptyText() : '…', s.w / 2, s.h / 2); s.view = null; return; }
    const n = s.bars.length;
    const i0 = Math.min(n - 1, Math.max(0, iAt(0) - 1)), i1 = Math.max(i0, Math.min(n - 1, iAt(W) + 1));
    let lo = Infinity, hi = -Infinity, hiI = i0, loI = i0;
    for (let i = i0; i <= i1; i++) { const b = s.bars[i]; if (b.l < lo) { lo = b.l; loI = i; } if (b.h > hi) { hi = b.h; hiI = i; } }
    const swHi = hi, swLo = lo;
    if (I.bb && s.bb) for (let i = i0; i <= i1; i++) { if (s.bb.up[i] != null) { hi = Math.max(hi, s.bb.up[i]); lo = Math.min(lo, s.bb.dn[i]); } }
    if (hi <= lo) hi = lo + Math.pow(10, -s.digits);
    const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const yOf = (p) => PAD_T + (hi - p) / (hi - lo) * H;
    s.view = { i0, i1, lo, hi, H };

    // сетка и цены
    ctx.lineWidth = 1; ctx.strokeStyle = colLine; ctx.fillStyle = colMut; ctx.textAlign = 'left';
    const lastY = s.last != null && s.last >= lo && s.last <= hi ? yOf(s.last) : null;
    for (let k = 0; k <= 4; k++) {
      const p = lo + (hi - lo) * k / 4; const y = Math.round(yOf(p)) + 0.5;
      ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.globalAlpha = 1;
      const ly = Math.min(PAD_T + H - 6, Math.max(PAD_T + 6, y));
      if (lastY == null || Math.abs(ly - lastY) > 15) ctx.fillText(fmt(p), W + 5, ly);
    }
    const tag = (text, x, y, color, align) => {   // подпись на тёмной подложке, чтобы читалась поверх свечей
      ctx.textAlign = 'left'; const w = ctx.measureText(text).width + 8; const x0 = align === 'right' ? x - w : x;
      ctx.globalAlpha = 0.82; ctx.fillStyle = css('--in', '#12151a'); ctx.fillRect(x0, y - 7, w, 14); ctx.globalAlpha = 1;
      ctx.fillStyle = color; ctx.fillText(text, x0 + 4, y);
    };
    // время
    const stepBars = Math.max(1, Math.ceil(84 / s.barW)); ctx.textAlign = 'center';
    const stepMs = n > 1 ? s.bars[n - 1].t - s.bars[n - 2].t : 0;
    const mode = stepMs >= 20 * 3600000 ? 'd' : (s.bars[i1].t - s.bars[i0].t) > 20 * 3600000 ? 'dt' : 't';
    for (let i = i1 - (i1 % stepBars); i >= i0; i -= stepBars) {
      const x = xOf(i); if (x < 30 || x > W - 20) continue;
      ctx.fillStyle = colMut; ctx.fillText(timeLabel(s.bars[i].t, mode), x, PAD_T + fullH + AXIS_H / 2 + 1);
    }

    const lineOf = (arr, color, width, y) => {
      ctx.strokeStyle = color; ctx.lineWidth = width || 1.5; ctx.beginPath(); let on = false;
      for (let i = i0; i <= i1; i++) { const v = arr[i]; if (v == null || !isFinite(v)) { on = false; continue; } const x = xOf(i), yy = y(v); if (on) ctx.lineTo(x, yy); else { ctx.moveTo(x, yy); on = true; } }
      ctx.stroke(); ctx.lineWidth = 1;
    };
    ctx.save(); ctx.beginPath(); ctx.rect(0, PAD_T - 2, W, H + 4); ctx.clip();
    ctx.globalAlpha = 0.4;
    if (I.bb && s.bb) { lineOf(s.bb.up, '#6fb3c8', 1, yOf); lineOf(s.bb.dn, '#6fb3c8', 1, yOf); ctx.globalAlpha = 0.25; lineOf(s.bb.mid, '#6fb3c8', 1, yOf); ctx.globalAlpha = 0.4; }
    if (I.ema200) lineOf(s.e200, '#e86ad0', 1, yOf);
    if (I.ema !== false) { lineOf(s.slow, '#3b9bff', 1, yOf); lineOf(s.fast, colAcc, 1, yOf); }
    ctx.globalAlpha = 1;
    // свечи
    const bw = Math.max(1, Math.floor(s.barW * 0.82)); ctx.lineWidth = s.barW >= 4 ? 1.5 : 1;
    for (let i = i0; i <= i1; i++) {
      const b = s.bars[i]; const x = xOf(i); const up = b.c >= b.o; ctx.fillStyle = ctx.strokeStyle = up ? colUp : colDn;
      const xm = Math.round(x) + 0.5;
      ctx.beginPath(); ctx.moveTo(xm, yOf(b.h)); ctx.lineTo(xm, yOf(b.l)); ctx.stroke();
      const y1 = yOf(Math.max(b.o, b.c)), y2 = yOf(Math.min(b.o, b.c));
      ctx.fillRect(Math.round(x - bw / 2), y1, bw, Math.max(1.5, y2 - y1));
    }
    ctx.lineWidth = 1;
    // прошлые сигналы: треугольник вверх — покупка, вниз — продажа; зелёный — дошёл до цели, красный — до стопа, серый — ещё в работе
    if (I.bt !== false) for (const m of s.marks) {
      const i = s.tIdx.get(m.t); if (i == null || i < i0 || i > i1) continue;
      const b = s.bars[i]; const x = xOf(i); const buy = m.side === 'buy'; const y = buy ? yOf(b.l) + 5 : yOf(b.h) - 5; const d = buy ? 1 : -1; const r = Math.max(4, Math.min(7, s.barW * 0.8));
      ctx.fillStyle = m.res === 'win' ? colUp : m.res === 'loss' ? colDn : colMut; ctx.strokeStyle = colText; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - r, y + d * r * 1.5); ctx.lineTo(x + r, y + d * r * 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // авто-уровни
    let lvUp = null, lvDn = null;   // ближайшие уровни за пределами экрана
    if (I.lv) for (const l of s.lv) {
      if (l.price > hi) { if (!lvUp || l.price < lvUp.price) lvUp = l; continue; }
      if (l.price < lo) { if (!lvDn || l.price > lvDn.price) lvDn = l; continue; }
      const y = Math.round(yOf(l.price)) + 0.5;
      ctx.strokeStyle = '#9aa7ba'; ctx.globalAlpha = 0.4; ctx.lineWidth = l.touches >= 3 ? 1.5 : 1; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
      tag(fmt(l.price) + ' ×' + l.touches, W - 4, y - 8, '#c3cbd8', 'right');
    }
    if (lvUp) tag('↑ ' + fmt(lvUp.price) + ' ×' + lvUp.touches, W - 4, PAD_T + 9, '#c3cbd8', 'right');
    if (lvDn) tag('↓ ' + fmt(lvDn.price) + ' ×' + lvDn.touches, W - 4, PAD_T + H - 9, '#c3cbd8', 'right');
    // авто-Фибоначчи по видимому участку
    if (I.fib && hiI !== loI) {
      const upSwing = hiI > loI; const x0 = Math.max(0, xOf(Math.min(hiI, loI)));
      for (const r of FIB) {
        const p = upSwing ? swHi - (swHi - swLo) * r : swLo + (swHi - swLo) * r; const y = Math.round(yOf(p)) + 0.5;
        ctx.strokeStyle = '#b58cff'; ctx.globalAlpha = r === 0.5 || r === 0.618 || r === 0.382 ? 0.95 : 0.55; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.globalAlpha = 1;
        tag((r * 100).toFixed(1).replace('.0', '') + '%  ' + fmt(p), Math.max(2, Math.min(W - 104, x0 + 2)), y - 8, '#c9adff', 'left');
      }
    }
    ctx.restore();

    // линии: свои уровни, позиции, план, текущая цена
    const level = (price, color, text, dash, filled) => {
      if (price == null || !isFinite(price) || price < lo || price > hi) return;
      const y = Math.round(yOf(price)) + 0.5;
      ctx.strokeStyle = color; ctx.setLineDash(dash || [4, 3]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(W + 1.5, y - 9, AXIS_W - 4, 18, 9); else ctx.rect(W + 1.5, y - 9, AXIS_W - 4, 18);
      if (filled) { ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = '#fff'; } else { ctx.fillStyle = css('--in', '#0c0c0d'); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = color; }
      ctx.textAlign = 'left'; ctx.fillText(fmt(price), W + 6, y + 0.5);
      if (text) { ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(text, 4, y - 7); }
    };
    for (const l of s.lines) {
      const c = l.kind === 'sl' ? colDn : l.kind === 'tp' ? colUp : l.kind === 'plan' ? colAcc : l.kind === 'user' ? colText : colMut;
      level(l.price, c, l.text, l.kind === 'user' ? [] : l.kind === 'plan' ? [6, 3] : [2, 3]);
    }
    if (s.last != null) level(s.last, '#5d5d63', '', [5, 3], true);

    // RSI
    if (rsiH) {
      const top = PAD_T + H + 8; const yR = (v) => top + (100 - v) / 100 * rsiH;
      ctx.strokeStyle = colLine; ctx.strokeRect(0.5, top + 0.5, W - 1, rsiH - 1);
      ctx.setLineDash([3, 3]); for (const v of [30, 70]) { const y = Math.round(yR(v)) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.fillStyle = colMut; ctx.textAlign = 'left'; ctx.fillText(String(v), W + 5, y); } ctx.setLineDash([]);
      ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, rsiH); ctx.clip(); lineOf(s.rsi, '#c9a0ff', 1.5, yR); ctx.restore();
      const rv = s.rsi[s.sel >= 0 && s.sel < n ? s.sel : n - 1];
      ctx.fillStyle = colMut; ctx.textAlign = 'left'; ctx.fillText('RSI 14' + (rv != null ? '  ' + rv.toFixed(1) : ''), 4, top + 9);
    }

    // выбранная свеча
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const si = s.sel >= 0 && s.sel < n ? s.sel : -1;
    if (si >= 0) { const x = Math.round(xOf(si)) + 0.5; if (x > 0 && x < W) { ctx.strokeStyle = colMut; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(x, PAD_T); ctx.lineTo(x, PAD_T + fullH); ctx.stroke(); ctx.setLineDash([]); } }
    const b = s.bars[si >= 0 ? si : n - 1];
    ctx.fillStyle = si >= 0 ? colText : colMut;
    ctx.fillText((si >= 0 ? timeLabel(b.t, mode === 'd' ? 'd' : 'dt') + '  ' : '') + 'O ' + fmt(b.o) + '  H ' + fmt(b.h) + '  L ' + fmt(b.l) + '  C ' + fmt(b.c), 4, 8);
  }

  // ---- жесты ----
  const pts = new Map(); let moved = false, pinch = 0, lastX = 0, downAt = 0;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function zoomAt(f, x) {
    const W = plotW(); const ax = x == null ? W - RIGHT_GAP * s.barW : Math.min(W, Math.max(0, x));
    const nw = Math.min(MAX_W, Math.max(MIN_W, s.barW * f));
    s.off += (W - ax) / s.barW - (W - ax) / nw; s.barW = nw; clampOff(); schedule();
  }
  canvas.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, local(e)); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* не критично */ }
    if (pts.size === 1) { moved = false; lastX = local(e).x; downAt = Date.now(); }
    if (pts.size === 2) { const a = Array.from(pts.values()); pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); moved = true; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const p = local(e); pts.set(e.pointerId, p);
    if (pts.size === 1) {
      const dx = p.x - lastX; if (Math.abs(dx) > 3) moved = true;
      if (moved) { s.off += dx / s.barW; lastX = p.x; clampOff(); schedule(); if (s.off > s.bars.length - plotW() / s.barW - 2 && o.onNeedMore) o.onNeedMore(); }
    } else if (pts.size === 2) {
      const a = Array.from(pts.values()); const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinch > 0 && d > 0) zoomAt(d / pinch, (a[0].x + a[1].x) / 2);
      pinch = d;
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (pts.size === 0 && !moved && e.type === 'pointerup' && Date.now() - downAt < 500 && p.x < plotW()) {
      const v = s.view; const i = iAt(p.x);
      const price = v && p.y >= PAD_T && p.y <= PAD_T + v.H ? v.hi - (p.y - PAD_T) / v.H * (v.hi - v.lo) : null;
      if (!(price != null && o.onTap && o.onTap(price, i))) { s.sel = (i >= 0 && i < s.bars.length && i !== s.sel) ? i : -1; }
      schedule();
    }
    if (pts.size === 1) { lastX = Array.from(pts.values())[0].x; }
    pinch = 0;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, local(e).x); }, { passive: false });

  return {
    // key меняется при смене инструмента или таймфрейма: тогда вид сбрасывается к последним свечам
    setData(bars, digits, key) {
      const grew = key === s.key ? bars.length - s.bars.length : 0;
      const prevFirst = s.bars.length ? s.bars[0].t : null;
      s.bars = bars || []; s.digits = digits != null ? digits : s.digits;
      const closes = s.bars.map((b) => b.c); const I = ind();
      s.tIdx = new Map(); for (let i = 0; i < s.bars.length; i++) s.tIdx.set(s.bars[i].t, i);
      s.fast = ema(closes, FAST); s.slow = ema(closes, SLOW);
      s.e200 = I.ema200 ? ema(closes, 200) : []; s.bb = I.bb ? bollinger(closes, 20, 2) : null; s.rsi = I.rsi ? rsi(closes, 14) : [];
      if (I.lv && (key !== s.key || s.lvN !== s.bars.length)) { s.lv = keyLevels(s.bars, 8); s.lvN = s.bars.length; } else if (!I.lv) { s.lv = []; s.lvN = -1; }
      if (key !== s.key) { s.key = key; s.off = 0; s.sel = -1; s.last = null; }
      else if (grew > 0 && prevFirst != null && s.bars[0].t < prevFirst) { if (s.sel >= 0) s.sel += grew; } // история догрузилась слева
      else if (grew > 0 && s.off > 0.5) s.off += grew;                                                     // справа новая свеча, вид не сдвигаем
      clampOff(); schedule();
    },
    setLast(price) { s.last = price; schedule(); },
    setLines(lines) { s.lines = lines || []; schedule(); },
    setMarks(marks) { s.marks = marks || []; schedule(); },
    zoom(f) { zoomAt(f, null); },
    reset() { s.barW = DEF_W; s.off = 0; s.sel = -1; clampOff(); schedule(); },
    resize, redraw: schedule,
    state() { return { bars: s.bars.length, barW: +s.barW.toFixed(2), off: +s.off.toFixed(2), sel: s.sel, view: s.view || null, w: s.w, h: s.h, lines: s.lines.length, lv: s.lv.length, marks: s.marks.length }; },
  };
}
