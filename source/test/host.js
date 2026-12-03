// Макет cTrader (сторона хоста, протокол v2) для проверки панели в браузере.
import * as S from '@spotware-web-team/sdk';
import { createHostAdapter } from '@spotware-web-team/sdk-external-api';
import { Observable, of } from 'rxjs';

const q = new URLSearchParams(location.search);
const env = q.get('env') || 'demo';
const frame = document.getElementById('f');
frame.src = 'index.html' + (q.get('inner') ? '?' + q.get('inner') : '');
const adapter = createHostAdapter({ id: 'mock', frame });

const syms = [
  { symbolId: 1, name: 'EURUSD', baseAssetId: 1, quoteAssetId: 2, digits: 5, pipPosition: 4, minVolume: 1000, maxVolume: 10000000, volumeStep: 1000, lotSize: 100000, price: 1.16 },
  { symbolId: 2, name: 'XAUUSD', baseAssetId: 5, quoteAssetId: 2, digits: 2, pipPosition: 1, minVolume: 1, maxVolume: 5000, volumeStep: 1, lotSize: 100, price: 4200 },
  { symbolId: 3, name: 'USDJPY', baseAssetId: 2, quoteAssetId: 4, digits: 3, pipPosition: 2, minVolume: 1000, maxVolume: 10000000, volumeStep: 1000, lotSize: 100000, price: 155 },
  { symbolId: 4, name: 'GBPJPY', baseAssetId: 3, quoteAssetId: 4, digits: 3, pipPosition: 2, minVolume: 1000, maxVolume: 10000000, volumeStep: 1000, lotSize: 100000, price: 205 },
];
const by = new Map(syms.map((s) => [s.symbolId, s]));
const log = []; window.__log = log;
let nextId = 500;
const positions = new Map();
const deals = [];
let balance = 10000;
const iso = () => new Date().toISOString();
const spread = (s) => Math.pow(10, -s.pipPosition);

const reg = (h, cb) => h(adapter, (data, ctx) => { log.push({ type: ctx.type, data }); return cb(data, ctx); }).subscribe({ error: (e) => log.push({ hostError: String(e) }) });

reg(S.helloHandler, () => of({ hostKind: 'mobile', hostVersion: 'mock-1' }));
reg(S.accountInfoHandler, () => of({
  userId: 1, traderId: 1, login: 1234567, accountType: 'hedged', environmentType: env, depositCurrency: 'EUR', leverage: 30,
  registrationTimestamp: iso(), isSwapFree: false, isLimitedRisk: false, balance, equity: balance, margin: 0, freeMargin: balance, unrealizedNetPnl: 0,
}));
reg(S.symbolsHandler, () => of({ symbols: syms.map((s) => ({ id: s.symbolId, name: s.name, baseAssetId: s.baseAssetId, quoteAssetId: s.quoteAssetId })) }));
reg(S.symbolByIdHandler, (d) => of({ symbols: d.symbolId.map((id) => { const { price, ...rest } = by.get(id); return { ...rest, pnlConversionFeeRate: 0, isMarketOpen: true }; }) }));
reg(S.quoteHandler, (d) => { const s = by.get(d.symbolId); return of({ symbolId: s.symbolId, bid: s.price, ask: s.price + spread(s), spread: spread(s) }); });
reg(S.subscribeQuotesHandler, (d) => new Observable((sub) => {
  const t = setInterval(() => { for (const id of d.symbolIds) { const s = by.get(id); if (s) sub.next({ type: 'quoteEvent', data: { symbolId: id, bid: s.price, ask: s.price + spread(s) } }); } }, 300);
  return () => clearInterval(t);
}));
reg(S.subscribeExecutionsHandler, () => new Observable(() => {}));
reg(S.newOrderHandler, (d) => {
  const s = by.get(d.symbolId); const id = nextId++;
  if (d.orderType === 'market') {
    const entry = d.side === 'buy' ? s.price + spread(s) : s.price; const dir = d.side === 'buy' ? 1 : -1; const pip = Math.pow(10, -s.pipPosition);
    positions.set(id, {
      positionId: id, symbolId: s.symbolId, symbolName: s.name, side: d.side, volume: d.volume, quantity: d.volume / s.lotSize, entryPrice: entry,
      stopLoss: d.stopLossPips ? entry - dir * d.stopLossPips * pip : null, takeProfit: d.takeProfitPips ? entry + dir * d.takeProfitPips * pip : null,
      trailingStopLoss: !!d.trailingStopLoss, advancedTakeProfits: [], swap: 0, commission: 0, usedMargin: 0, openTimestamp: iso(), netPnl: -1.5,
    });
  }
  return of({ orderId: id });
});
reg(S.positionsHandler, () => of({ positions: Array.from(positions.values()) }));
reg(S.pendingOrdersHandler, () => of({ pendingOrders: [] }));
reg(S.closePositionHandler, (d) => {
  const p = positions.get(d.positionId);
  if (p) {
    const part = d.volume != null ? d.volume : p.volume;
    deals.push({ dealId: nextId++, orderId: nextId++, symbolId: p.symbolId, symbolName: p.symbolName, openingDirection: p.side, openingTime: p.openTimestamp, closingTime: iso(), entryPrice: p.entryPrice, netProfit: -1.5 * part / p.volume });
    p.volume -= part; p.quantity = p.volume / by.get(p.symbolId).lotSize;
    if (p.volume <= 0) positions.delete(d.positionId);
  }
  return of(undefined);
});
reg(S.amendPositionProtectionHandler, (d) => {
  const p = positions.get(d.positionId);
  if (p) { if (d.stopLoss != null) p.stopLoss = d.stopLoss; if (d.takeProfit != null) p.takeProfit = d.takeProfit; if (d.trailingStopLoss != null) p.trailingStopLoss = d.trailingStopLoss; }
  return of(undefined);
});
reg(S.dealHistoryHandler, () => of({ deals, hasMore: false }));
window.__ready = true;
