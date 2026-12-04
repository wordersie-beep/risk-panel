// Макет cTrader со старым протоколом (v1). ?weird=1 — «нестандартные» ответы: лишние обёртки, snake_case, числа строками.
import * as S from 'sdk1';
import { createHostAdapter } from 'ext1';
import { createLogger } from '@veksa/logger';
import { of } from 'rxjs';

const q = new URLSearchParams(location.search);
const weird = q.get('weird') === '1';
const frame = document.getElementById('f');
frame.src = 'index.html' + (q.get('inner') ? '?' + q.get('inner') : '');
const adapter = createHostAdapter({ trustedOrigin: location.origin, frame, logger: createLogger(false) });
const log = []; window.__log = log;

const syms = [
  { symbolId: 1, name: 'EURUSD', baseAssetId: 1, quoteAssetId: 2, digits: 5, pipPosition: 4, minVolume: 100000, maxVolume: 1000000000, stepVolume: 100000, lotSize: 10000000, price: 1.16 },
  { symbolId: 2, name: 'XAUUSD', baseAssetId: 5, quoteAssetId: 2, digits: 2, pipPosition: 1, minVolume: 100, maxVolume: 500000, stepVolume: 100, lotSize: 10000, price: 4200 },
  { symbolId: 3, name: 'USDJPY', baseAssetId: 2, quoteAssetId: 4, digits: 3, pipPosition: 2, minVolume: 100000, maxVolume: 1000000000, stepVolume: 100000, lotSize: 10000000, price: 155 },
];
const by = new Map(syms.map((s) => [s.symbolId, s]));
const snake = (k) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const twist = (x) => {
  if (Array.isArray(x)) return x.map(twist);
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) o[snake(k)] = twist(x[k]); return o; }
  return typeof x === 'number' ? String(x) : x;
};
const out = (payload) => of(weird ? { payloadType: 'RES', payload: JSON.stringify(twist(payload)) } : payload);
const reg = (h, name, cb) => h(adapter, (payload) => { log.push({ type: name, data: payload }); return cb(payload || {}); }).subscribe({ error: (e) => log.push({ hostError: String(e) }) });

S.confirmEvent(adapter).subscribe(() => { S.handleRegisterEvent(adapter, {}).subscribe({ error: () => {} }); });

let nextId = 700; const positions = new Map(); let deals = [];
const PERSIST = q.get('persist') === '1';
if (PERSIST) { try { const m = JSON.parse(sessionStorage.getItem('mock') || 'null'); if (m) { nextId = m.n; deals = m.d; for (const p of m.p) positions.set(p.id, p); } } catch (e) { /* чистый старт */ } }
const saveMock = () => { if (PERSIST) sessionStorage.setItem('mock', JSON.stringify({ n: nextId, d: deals, p: Array.from(positions.values()) })); };
const posMsg = (p, status) => ({
  executionType: 3, position: { positionId: p.id, positionStatus: status, price: p.entry, stopLoss: p.sl, takeProfit: p.tp, trailingStopLoss: p.trailing,
    tradeData: { symbolId: p.symbolId, volume: p.volume, tradeSide: p.side } },
});
const real = q.get('real') === '1';
const posReal = (p, type, status, filled) => ({ payloadType: 'PROTO_EXECUTION_EVENT', executionType: type, errorCode: '', position: { positionId: p.id, positionStatus: status, price: filled ? p.entry : 0, stopLoss: 0, takeProfit: 0, trailingStopLoss: false,
  tradeData: { symbolId: p.symbolId, volume: filled ? p.volume : 0, tradeSide: p.side === 1 ? 'BUY' : 'SELL', label: 'RiskPanel', comment: '' } } });
const emitReal = (p, type, status, filled) => { S.handleExecutionEvent(adapter, posReal(p, type, status, filled)).subscribe({ error: () => {} }); };
const emit = (p, status) => {
  if (real) { emitReal(p, status === 2 ? 'ORDER_FILLED' : 'ORDER_FILLED', status === 2 ? 'POSITION_STATUS_CLOSED' : 'POSITION_STATUS_OPEN', true); return; } const m = posMsg(p, status); S.handleExecutionEvent(adapter, weird ? twist(m) : m).subscribe({ error: () => {} }); };

const BAL = Number(q.get('bal') || 100000); const LOGIN = q.get('nologin') === '1' ? {} : { traderId: 5, login: Number(q.get('login') || 4279594) };
reg(S.getAccountInformationHandler, 'account', () => out({ trader: { ...LOGIN, groupId: 1, balance: BAL, moneyDigits: 2, depositAssetId: 1, leverageInCents: 3000, ...(q.get('nolive') === '1' ? {} : { isLive: false }), email: 'secret@example.com', name: 'Secret Name', passwordHash: 'hash' } }));
reg(S.getAccountGroupInformationHandler, 'group', () => out({ group: { groupId: 1 }, depositCurrency: 'EUR' }));
const EVIL = [['<img src=x onerror="window.__pwned=1">EVILONE', '<svg onload="window.__pwned=2"></svg>desc'], ['EVILTWO"><script>window.__pwned=3</script>', '</div><iframe src="javascript:window.__pwned=4"></iframe>']];
const extraList = q.get('evil') === '1' ? EVIL : q.get('many') === '1' ? [['GBPUSD', 'British Pound vs US Dollar'], ['NAS100', 'US Tech 100 Index'], ['GER40', 'Germany 40'], ['BTCUSD', 'Bitcoin'], ['SpotCrude', 'WTI Crude Oil'], ['AAPL.US', 'Apple Inc']] : [];
reg(S.getLightSymbolListHandler, 'symbols', () => out({ symbol: syms.map((s, i) => ({ id: s.symbolId, symbolCategoryId: 1, sortingNumber: i, name: s.name, description: s.name === 'XAUUSD' ? 'Gold vs US Dollar' : undefined, enabled: true, baseAssetId: s.baseAssetId, quoteAssetId: s.quoteAssetId })).concat(extraList.map(([name, description], i) => ({ id: 900 + i, symbolCategoryId: 2, sortingNumber: 50 + i, name, description, enabled: true, baseAssetId: 90 + i, quoteAssetId: 2 }))) }));
reg(S.getSymbolHandler, 'symbol', (d) => out({ symbol: (d.symbolId || []).map((id) => { const { price, name, ...rest } = by.get(Number(id)); return rest; }) }));
const timers = [];
reg(S.subscribeQuotesHandler, 'subscribe', (d) => {
  const ids = (d.symbolId || []).map(Number);
  timers.push(setInterval(() => { for (const id of ids) { const s = by.get(id); if (!s) continue; const m = { symbolId: id, bid: Math.round(s.price * 100000), ask: (q.get('zeroask') === '1' && (window.__zc = (window.__zc || 0) + 1) % 2) ? 0 : Math.round((s.price + Math.pow(10, -s.pipPosition)) * 100000) }; if (q.get('depth') === '1') { const bb = m.bid, aa = m.ask || m.bid + 10; m.depth = [0, 1, 2, 3].flatMap((k) => [{ id: k * 2, size: (4 - k) * 50000000, bid: bb - k * 5 }, { id: k * 2 + 1, size: (k + 1) * 40000000, ask: aa + k * 5 }]); if (q.get('move') !== '0') s.price += (Math.random() - 0.5) * 0.00004; }
    S.handleQuoteEvent(adapter, weird ? twist(m) : m).subscribe({ error: () => {} }); } }, 300));
  return out({});
});
reg(S.unsubscribeQuotesHandler, 'unsubscribe', () => out({}));
const orders = new Map();
const ordMsg = (o, type, status) => ({ payloadType: 'PROTO_EXECUTION_EVENT', executionType: type, errorCode: '',
  order: { orderId: o.id, orderType: o.kind, orderStatus: status, limitPrice: o.kind === 'LIMIT' ? o.price : 0, stopPrice: o.kind === 'STOP' ? o.price : 0, stopLoss: o.sl || 0, takeProfit: o.tp || 0,
    tradeData: { symbolId: o.symbolId, volume: o.volume, tradeSide: o.side === 1 ? 'BUY' : 'SELL', label: 'RiskPanel' } },
  position: { positionId: o.id + 1000, positionStatus: 'POSITION_STATUS_CREATED', price: 0, stopLoss: 0, takeProfit: 0, tradeData: { symbolId: o.symbolId, volume: 0, tradeSide: o.side === 1 ? 'BUY' : 'SELL' } } });
reg(S.openInternalUrlHandler, 'openurl', () => of({}));
reg(S.cancelOrderHandler, 'cancel', (d) => {
  const o = orders.get(Number(d.orderId));
  if (!o) { const rej = { payloadType: 'PROTO_EXECUTION_EVENT', executionType: 'ORDER_CANCEL_REJECTED', errorCode: 'ORDER_NOT_FOUND', order: { orderId: Number(d.orderId), orderType: 'LIMIT', orderStatus: 'ORDER_STATUS_CANCELLED', tradeData: {} } };
    setTimeout(() => S.handleExecutionEvent(adapter, rej).subscribe({ error: () => {} }), 100); return of(rej); }
  orders.delete(o.id); const m = ordMsg(o, 'ORDER_CANCELLED', 'ORDER_STATUS_CANCELLED');
  setTimeout(() => S.handleExecutionEvent(adapter, m).subscribe({ error: () => {} }), 100);
  return of(m);
});
reg(S.createNewOrderHandler, 'order', (d) => {
  if (Number(d.orderType) === 2 || Number(d.orderType) === 3) {
    const o = { id: nextId++, kind: Number(d.orderType) === 2 ? 'LIMIT' : 'STOP', price: Number(d.orderType) === 2 ? d.limitPrice : d.stopPrice, sl: d.stopLoss, tp: d.takeProfit, symbolId: Number(d.symbolId), volume: Number(d.volume), side: Number(d.tradeSide) };
    orders.set(o.id, o); const m = ordMsg(o, 'ORDER_ACCEPTED', 'ORDER_STATUS_ACCEPTED');
    setTimeout(() => S.handleExecutionEvent(adapter, m).subscribe({ error: () => {} }), 120);
    return of(m);
  }
  const s = by.get(Number(d.symbolId)); const buy = Number(d.tradeSide) === 1; const dir = buy ? 1 : -1;
  const entry = buy ? s.price + Math.pow(10, -s.pipPosition) : s.price;
  const p = { id: nextId++, symbolId: s.symbolId, side: Number(d.tradeSide), volume: Number(d.volume), entry,
    sl: d.relativeStopLoss ? entry - dir * d.relativeStopLoss / 100000 : undefined, tp: d.relativeTakeProfit ? entry + dir * d.relativeTakeProfit / 100000 : undefined, trailing: !!d.trailingStopLoss };
  positions.set(p.id, p); setTimeout(() => emit(p, 1), 150);
  deals.push({ dealId: nextId++, positionId: p.id, symbolId: p.symbolId, filledVolume: p.volume, volume: p.volume, tradeSide: p.side === 1 ? 'BUY' : 'SELL', dealStatus: 'FILLED', executionPrice: entry, executionTimestamp: Date.now() - (q.get('more') === '1' ? deals.length * 3 * 3600000 : 0), label: d.label || '', ...(q.get('zeroclose') === '1' ? { closePositionDetail: { entryPrice: 0, profit: 0, swap: 0, commission: 0, balance: 0 } } : {}) }); saveMock();
  if (real) return of(posReal(p, 'ORDER_ACCEPTED', 'POSITION_STATUS_CREATED', false));
  return out({ executionType: 2 });
});
reg(S.closePositionHandler, 'close', (d) => {
  const p = positions.get(Number(d.positionId));
  if (p) {
    const part = Number(d.volume) || p.volume;
    deals.push({ dealId: nextId++, positionId: p.id, symbolId: p.symbolId, filledVolume: part, volume: part, tradeSide: p.side === 1 ? 'SELL' : 'BUY', dealStatus: 'FILLED', executionTimestamp: Date.now(), closePositionDetail: { profit: Math.round(-150 * part / p.volume), swap: 0, commission: 0, moneyDigits: 2, closedVolume: part } });
    p.volume -= part;
    setTimeout(saveMock, 0);
    if (p.volume <= 0) { positions.delete(p.id); setTimeout(() => emit({ ...p, volume: 0 }, 2), 150); } else setTimeout(() => emit(p, 1), 150);
  }
  return out({ executionType: 3 });
});
reg(S.modifyOrderProtectionHandler, 'protect', (d) => {
  const p = positions.get(Number(d.positionId));
  if (p) { if (d.stopLoss != null) p.sl = Number(d.stopLoss); if (d.takeProfit != null) p.tp = Number(d.takeProfit); if (d.trailingStopLoss != null) p.trailing = !!d.trailingStopLoss; setTimeout(() => emit(p, 1), 150); }
  return out({ executionType: 5 });
});
// Свечи: для M5 (period 5) — снижение и свежий разворот вверх у цены 1.16; для остальных периодов — боковик.
const barsFor = (period) => {
  const pip = 0.0001; const closes = []; let p = 0;
  if (Number(period) === 5) { for (let i = 0; i < 140; i++) { p += (i % 2 === 0 ? -9 : 7) * pip; closes.push(p); } for (let i = 0; i < 23; i++) { p += (i % 2 === 0 ? 10 : -7) * pip; closes.push(p); } }
  else for (let i = 0; i < 163; i++) { p += (i % 2 === 0 ? 6 : -6) * pip; closes.push(p); }
  const shift = 1.16 - closes[closes.length - 1]; const t0 = Math.floor(Date.now() / 60000) - 164 * 5;
  const raw = (v) => Math.round(v * 100000);
  const out = closes.map((c, i) => { const o = (i ? closes[i - 1] : c) + shift; const cc = c + shift; const low = Math.min(o, cc) - 2 * pip; const high = Math.max(o, cc) + 2 * pip;
    return { volume: 100, low: raw(low), deltaOpen: raw(o) - raw(low), deltaHigh: raw(high) - raw(low), deltaClose: raw(cc) - raw(low), utcTimestampInMinutes: t0 + i * 5 }; });
  out.push({ volume: 10, low: raw(1.16 - pip), deltaOpen: raw(pip), deltaHigh: raw(2 * pip), deltaClose: raw(pip), utcTimestampInMinutes: t0 + 163 * 5 });
  return out;
};
reg(S.getTrendbarListHandler, 'bars', (d) => out({ trendbar: barsFor(d.period), hasMore: false }));
let dealCalls = 0;
reg(S.getDealListHandler, 'deals', (d) => { dealCalls++; if (q.get('flaky') === '1' && dealCalls % 2 === 1) return of({ payloadType: 'PROTO_ERROR_RES', errorCode: 'CH_CLIENT_NOT_AUTHENTICATED', description: 'Client not authorized' }); if (q.get('more') === '1') { const f = deals.filter((x) => x.executionTimestamp >= d.fromTimestamp && x.executionTimestamp <= d.toTimestamp).sort((a, b) => a.executionTimestamp - b.executionTimestamp); return out({ deal: f.slice(0, 1), hasMore: f.length > 1 }); } return out({ deal: deals, hasMore: false }); });
window.__ready = true;
