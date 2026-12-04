// Подсказка по свечам. Правило простое и открытое: две скользящие средние (EMA 20 и EMA 50),
// средний размах свечи (ATR 14) и последние минимумы/максимумы. Это индикатор, а не прогноз.

export const TF_LIST = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];
export const TF_MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60, H4: 240, D1: 1440, W1: 10080 };
export const TF_HIGHER = { M1: 'M5', M5: 'M15', M15: 'H1', M30: 'H1', H1: 'H4', H4: 'D1', D1: 'W1' };

export const FAST = 20;
export const SLOW = 50;
export const ATR_LEN = 14;
export const FRESH_BARS = 12;   // «начало тренда»: средние пересеклись не больше стольких свечей назад
export const STRETCH_ATR = 2; // цена дальше от быстрой средней — вход поздний, ждать отката
export const SOFT_FRESH_BARS = 20;   // мягкий режим: тренд до 20 свечей
export const SOFT_STRETCH_ATR = 3;   // мягкий режим: отход цены до 3 размахов
export const SWING_BARS = 10;   // стоп за минимум/максимум последних свечей
export const SWING_PAD_ATR = 0.25;
export const FLAT_ATR = 0.2;     // средние ближе этого друг к другу — тренда нет

export function ema(values, len) {
  const out = new Array(values.length).fill(null);
  if (values.length < len) return out;
  let sum = 0;
  for (let i = 0; i < len; i++) sum += values[i];
  let prev = sum / len;
  out[len - 1] = prev;
  const k = 2 / (len + 1);
  for (let i = len; i < values.length; i++) { prev = values[i] * k + prev * (1 - k); out[i] = prev; }
  return out;
}

export function atr(bars, len) {
  if (bars.length < len + 1) return null;
  const tr = [];
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i]; const pc = bars[i - 1].c;
    tr.push(Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc)));
  }
  let a = 0;
  for (let i = 0; i < len; i++) a += tr[i];
  a /= len;
  for (let i = len; i < tr.length; i++) a = (a * (len - 1) + tr[i]) / len;
  return a;
}

// Направление по закрытым свечам: 'up' | 'down' | 'flat' | null (мало данных).
export function trendOf(bars) {
  if (!bars || bars.length < SLOW + 2) return { dir: null, crossAgo: null };
  const closes = bars.map((b) => b.c);
  const f = ema(closes, FAST); const s = ema(closes, SLOW);
  const n = bars.length - 1;
  const rel = (i) => (f[i] == null || s[i] == null ? 0 : Math.sign(f[i] - s[i]));
  const now = rel(n);
  let crossAgo = null;
  for (let i = n - 1; i >= SLOW - 1; i--) { if (rel(i) !== now) { crossAgo = n - i; break; } }
  const a = atr(bars, ATR_LEN);
  let dir = 'flat';
  const apart = a != null && Math.abs(f[n] - s[n]) >= FLAT_ATR * a;
  if (apart && now > 0 && closes[n] > s[n]) dir = 'up';
  else if (apart && now < 0 && closes[n] < s[n]) dir = 'down';
  return { dir, crossAgo, fast: f[n], slow: s[n], close: closes[n] };
}

// bars — свечи выбранного таймфрейма по возрастанию времени, последняя ещё формируется.
// higher — свечи старшего таймфрейма (можно null). sym — { pipPosition }.
export function analyze({ bars, higher, sym, ask, bid, soft }) {
  const maxFresh = soft ? SOFT_FRESH_BARS : FRESH_BARS; const maxStretch = soft ? SOFT_STRETCH_ATR : STRETCH_ATR;
  const res = { state: 'none', reasons: [], dir: null, soft: !!soft, maxFresh, maxStretch, stretchAtr: null, gapAtr: null, near: false, htf: null, crossAgo: null, atrPips: null, stopPips: null, stopSide: null };
  if (!bars || bars.length < SLOW + ATR_LEN + 3) { res.reasons.push('few'); return res; }
  const closed = bars.slice(0, -1);
  const t = trendOf(closed);
  const a = atr(closed, ATR_LEN);
  const pip = Math.pow(10, -(sym && sym.pipPosition != null ? sym.pipPosition : 4));
  res.dir = t.dir; res.crossAgo = t.crossAgo;
  res.atrPips = a != null ? a / pip : null;
  if (higher && higher.length >= SLOW + 3) res.htf = trendOf(higher.slice(0, -1)).dir;
  res.gapAtr = a != null && t.fast != null ? Math.abs(t.fast - t.slow) / a : null;
  const last = closed[closed.length - 1];
  res.stretchAtr = a != null && t.fast != null ? Math.abs(last.c - t.fast) / a : null;
  const stretched = res.stretchAtr != null && res.stretchAtr > maxStretch;

  const swing = closed.slice(-SWING_BARS);
  const lo = Math.min(...swing.map((b) => b.l)); const hi = Math.max(...swing.map((b) => b.h));
  const stopFor = (side) => {
    if (a == null) return null;
    const price = side === 'buy' ? (ask > 0 ? ask : last.c) : (bid > 0 ? bid : last.c);
    const level = side === 'buy' ? lo - SWING_PAD_ATR * a : hi + SWING_PAD_ATR * a;
    const dist = Math.max(side === 'buy' ? price - level : level - price, a);
    return Math.ceil(dist / pip - 1e-9);
  };

  res.state = 'wait';
  if (t.dir === 'flat' || t.dir == null) { res.reasons.push('flat'); return res; }
  const side = t.dir === 'up' ? 'buy' : 'sell';
  res.stopSide = side; res.stopPips = stopFor(side);
  const fresh = t.crossAgo != null && t.crossAgo <= maxFresh;
  const against = (side === 'buy' && res.htf === 'down') || (side === 'sell' && res.htf === 'up');
  const candleOk = side === 'buy' ? last.c > last.o : last.c < last.o;
  if (!fresh) res.reasons.push('late');
  if (stretched) res.reasons.push('stretched');
  if (against) res.reasons.push('htf');
  if (!candleOk) res.reasons.push('candle');
  if (!res.reasons.length) { res.state = side; res.reasons.push('ok'); }
  else if (res.reasons.length === 1) res.near = true; // не хватает одного условия: «почти сигнал»
  return res;
}

// Проверка правила на истории. Вход по закрытию сигнальной свечи, стоп по свечам, цель R×стоп.
// Новый сигнал не берётся, пока прошлая сделка не закрылась. Спред и проскальзывание не учитываются.
// Если стоп и цель задеты одной свечой, засчитывается стоп.
export function backtest({ bars, higher, sym, tfMin, htfMin, R, soft, spreadPips = 0 }) {
  const out = { n: 0, wins: 0, losses: 0, open: 0, totalR: 0, costR: 0, R: R > 0 ? R : 2, bars: bars ? bars.length : 0, trades: [] };
  const need = SLOW + ATR_LEN + 4;
  if (!bars || bars.length < need + 5) return out;
  const pip = Math.pow(10, -(sym && sym.pipPosition != null ? sym.pipPosition : 4));
  const step = tfMin * 60000, hstep = htfMin * 60000;
  let busy = -1, hp = 0;
  for (let i = need; i < bars.length - 1; i++) {
    if (i <= busy) continue;
    const c = bars[i].c; const tEnd = bars[i].t + step;
    let hs = null;
    if (higher && higher.length) {
      while (hp < higher.length && higher[hp].t + hstep <= tEnd) hp++;
      hs = higher.slice(Math.max(0, hp - 130), hp); hs.push({ t: tEnd, o: c, h: c, l: c, c });
    }
    const r = analyze({ bars: bars.slice(Math.max(0, i - 220), i + 2), higher: hs, sym, ask: c, bid: c, soft });
    if ((r.state !== 'buy' && r.state !== 'sell') || !(r.stopPips > 0)) continue;
    const dir = r.state === 'buy' ? 1 : -1; const dist = r.stopPips * pip;
    const sl = c - dir * dist, tp = c + dir * dist * out.R;
    let res = 'open', exit = bars.length - 1;
    for (let j = i + 1; j < bars.length; j++) {
      const b = bars[j];
      if (dir > 0 ? b.l <= sl : b.h >= sl) { res = 'loss'; exit = j; break; }
      if (dir > 0 ? b.h >= tp : b.l <= tp) { res = 'win'; exit = j; break; }
    }
    out.trades.push({ t: bars[i].t, side: r.state, entry: c, sl, tp, res, exitT: bars[exit].t });
    const cost = spreadPips > 0 ? spreadPips / r.stopPips : 0;   // спред при входе в долях риска (R)
    out.n++; if (res === 'win') { out.wins++; out.totalR += out.R - cost; out.costR += cost; } else if (res === 'loss') { out.losses++; out.totalR -= 1 + cost; out.costR += cost; } else out.open++;
    busy = res === 'open' ? bars.length : exit;
  }
  return out;
}
