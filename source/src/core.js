// Чистые расчёты без доступа к cTrader. Проверяются тестами.

export function pipSize(sym) {
  return Math.pow(10, -(sym.pipPosition || 0));
}

export function roundDownToStep(value, step) {
  if (!(step > 0)) return value;
  return Math.floor((value + step * 1e-9) / step) * step;
}

export function roundPrice(price, digits) {
  const m = Math.pow(10, digits || 0);
  return Math.round(price * m) / m;
}

// Объём по риску.
// riskMoney: деньги в валюте счёта; slPips: стоп в пунктах (pips);
// sym: {pipPosition, lotSize, minVolume, maxVolume, stepVolume} в «единицах протокола»;
// unitsPerVol: сколько реальных единиц актива в одной единице объёма протокола (1 или 0.01);
// conv: курс валюты котировки к валюте счёта.
export function calcVolume({ riskMoney, slPips, sym, unitsPerVol, conv, maxLots }) {
  const dist = slPips * pipSize(sym);
  const lossPerVol = unitsPerVol * dist * conv;
  if (!(lossPerVol > 0) || !(riskMoney > 0) || !(sym.lotSize > 0)) return null;
  const step = sym.stepVolume > 0 ? sym.stepVolume : (sym.minVolume > 0 ? sym.minVolume : 1);
  const min = sym.minVolume > 0 ? sym.minVolume : step;
  let volume = roundDownToStep(riskMoney / lossPerVol, step);
  let note = null;
  if (volume < min) {
    return { volume: 0, lots: 0, risk: 0, minRisk: min * lossPerVol, minLots: min / sym.lotSize, note: 'belowMin', lossPerVol };
  }
  if (sym.maxVolume > 0 && volume > sym.maxVolume) { volume = roundDownToStep(sym.maxVolume, step); note = 'maxSymbol'; }
  if (maxLots > 0 && volume / sym.lotSize > maxLots) { volume = roundDownToStep(maxLots * sym.lotSize, step); note = 'maxLots'; }
  return { volume, lots: volume / sym.lotSize, risk: volume * lossPerVol, note, lossPerVol };
}

// Поиск пути конвертации из валюты котировки в валюту счёта по идентификаторам активов.
// symbols: [{id, baseAssetId, quoteAssetId}]. Возвращает [{symbolId, invert}] или null.
export function findConvPath(symbols, fromAsset, toAsset) {
  if (fromAsset == null || toAsset == null) return null;
  if (fromAsset === toAsset) return [];
  const direct = oneHop(symbols, fromAsset, toAsset);
  if (direct) return [direct];
  const mids = new Set();
  for (const s of symbols) {
    if (s.baseAssetId === fromAsset) mids.add(s.quoteAssetId);
    if (s.quoteAssetId === fromAsset) mids.add(s.baseAssetId);
  }
  for (const mid of mids) {
    if (mid == null) continue;
    const a = oneHop(symbols, fromAsset, mid);
    const b = oneHop(symbols, mid, toAsset);
    if (a && b) return [a, b];
  }
  return null;
}

function oneHop(symbols, from, to) {
  for (const s of symbols) {
    if (s.baseAssetId === from && s.quoteAssetId === to) return { symbolId: s.id, invert: false };
  }
  for (const s of symbols) {
    if (s.baseAssetId === to && s.quoteAssetId === from) return { symbolId: s.id, invert: true };
  }
  return null;
}

// Курс по найденному пути. mids: Map(symbolId -> средняя цена).
export function convRate(path, mids) {
  if (!path) return null;
  let rate = 1;
  for (const hop of path) {
    const m = mids.get(hop.symbolId);
    if (!(m > 0)) return null;
    rate *= hop.invert ? 1 / m : m;
  }
  return rate;
}

// Цена стопа и цели от цены входа.
export function levels({ side, entry, slPips, tpPips, sym }) {
  const p = pipSize(sym);
  const dir = side === 'buy' ? 1 : -1;
  return {
    sl: slPips > 0 ? roundPrice(entry - dir * slPips * p, sym.digits) : null,
    tp: tpPips > 0 ? roundPrice(entry + dir * tpPips * p, sym.digits) : null,
  };
}

// Цена безубытка: вход плюс запас в пунктах в сторону прибыли.
export function breakEvenPrice({ side, entry, offsetPips, sym }) {
  const dir = side === 'buy' ? 1 : -1;
  return roundPrice(entry + dir * (offsetPips || 0) * pipSize(sym), sym.digits);
}

// Новый стоп для трейлинга: держит расстояние от текущей цены, двигается только в сторону прибыли.
export function trailStop({ side, price, distPips, currentSl, sym }) {
  const dir = side === 'buy' ? 1 : -1;
  const candidate = roundPrice(price - dir * distPips * pipSize(sym), sym.digits);
  if (currentSl == null) return candidate;
  if (side === 'buy') return candidate > currentSl ? candidate : null;
  return candidate < currentSl ? candidate : null;
}

// Часть позиции для закрытия с учётом шага и минимума.
export function partialVolume(volume, fraction, sym) {
  const step = sym.stepVolume > 0 ? sym.stepVolume : (sym.minVolume > 0 ? sym.minVolume : 1);
  const min = sym.minVolume > 0 ? sym.minVolume : step;
  let part = roundDownToStep(volume * fraction, step);
  if (part < min) part = min;
  if (volume - part < min) part = volume;
  return Math.min(part, volume);
}

export function startOfLocalDay(now) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Итог дня: закрытые сделки плюс плавающий результат.
export function daySummary({ deals, floating, startBalance, limitPct }) {
  let realized = 0, wins = 0, losses = 0;
  for (const d of deals) {
    const v = Number(d.net) || 0;
    realized += v;
    if (v > 0) wins++; else if (v < 0) losses++;
  }
  const total = realized + (Number(floating) || 0);
  const limit = startBalance > 0 && limitPct > 0 ? startBalance * limitPct / 100 : 0;
  const used = limit > 0 ? Math.max(0, -total) / limit : 0;
  return { realized, total, wins, losses, trades: wins + losses, limit, used, blocked: limit > 0 && -total >= limit };
}

// Определение масштаба: по паре EURUSD понять, в чём протокол считает объём и цену.
export function detectScales({ eurusdLotSize, eurusdBid }) {
  let unitsPerVol = null, priceScale = null;
  if (eurusdLotSize > 0) {
    if (Math.abs(eurusdLotSize - 100000) < 1) unitsPerVol = 1;
    else if (Math.abs(eurusdLotSize - 10000000) < 1) unitsPerVol = 0.01;
  }
  if (eurusdBid > 0) priceScale = eurusdBid > 50 ? 100000 : 1;
  return { unitsPerVol, priceScale };
}

export function fmtMoney(v, currency) {
  if (v == null || !isFinite(v)) return '—';
  const s = Math.abs(v).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? '−' : '') + s + (currency ? ' ' + currency : '');
}

export function fmtLots(lots) {
  if (lots == null || !isFinite(lots)) return '—';
  return (Math.round(lots * 1000) / 1000).toString();
}

export function fmtPrice(p, digits) {
  if (p == null || !isFinite(p)) return '—';
  return p.toFixed(digits == null ? 5 : digits);
}
