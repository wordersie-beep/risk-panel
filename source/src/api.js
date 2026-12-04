// Слой связи с cTrader. Поддерживает оба поколения протокола плагинов и режим просмотра без cTrader.
import * as S2 from '@spotware-web-team/sdk';
import { createClientAdapter as createAdapter2 } from '@spotware-web-team/sdk-external-api';
import * as S1 from 'sdk1';
import { createClientAdapter as createAdapter1 } from 'ext1';
import { createLogger } from '@veksa/logger';
import { firstValueFrom, timeout, take } from 'rxjs';
import { TF_MIN } from './signal.js';

const REQ_TIMEOUT = 12000;

function num(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
  return null;
}

// ---- Терпимый разбор ответов старого протокола: реальный cTrader может присылать данные
// во вложенных обёртках, строками JSON, с другим регистром ключей и числами в виде строк.
function camel(k) { const c = String(k).replace(/[_-]+([a-zA-Z0-9])/g, (m, ch) => ch.toUpperCase()); return c.charAt(0).toLowerCase() + c.slice(1); }
function canon(x, depth = 0) {
  if (depth > 12) return x;
  if (typeof x === 'string') {
    const t = x.trim();
    if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) { try { return canon(JSON.parse(t), depth + 1); } catch (e) { return x; } }
    return x;
  }
  if (Array.isArray(x)) return x.map((v) => canon(v, depth + 1));
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) o[camel(k)] = canon(x[k], depth + 1); return o; }
  return x;
}
function walk(root, visit) {
  const queue = [root]; let guard = 0;
  while (queue.length && guard++ < 20000) {
    const x = queue.shift();
    if (!x || typeof x !== 'object') continue;
    const r = visit(x); if (r !== undefined) return r;
    if (Array.isArray(x)) { for (let i = 0; i < x.length && i < 3; i++) queue.push(x[i]); } else for (const k of Object.keys(x)) queue.push(x[k]);
  }
  return undefined;
}
const findObj = (root, pred) => walk(root, (x) => (!Array.isArray(x) && pred(x) ? x : undefined));
const findArr = (root, pred) => walk(root, (x) => (Array.isArray(x) && x.length && x[0] && typeof x[0] === 'object' && pred(x[0]) ? x : undefined));
const SAFE_STR = /^(depositCurrency|errorCode|payloadType|executionType|accountType|tradeSide|orderType|positionStatus|environmentType|hostKind)$/;
const HIDE_NUM = /login|traderid|userid|phone|document|introducing|parent|ctid/i;
function skeleton(x, key = '', depth = 0) {
  if (x === null || typeof x === 'boolean' || x === undefined) return x;
  if (typeof x === 'number') return HIDE_NUM.test(key) ? '#' : x;
  if (typeof x === 'string') return SAFE_STR.test(key) ? x : (num(x) != null && !HIDE_NUM.test(key) && x.length < 16 ? 'n"' + x + '"' : 's' + x.length);
  if (depth > 5) return '…';
  if (Array.isArray(x)) return x.length ? [skeleton(x[0], key, depth + 1), '×' + x.length] : [];
  const o = {}; let i = 0;
  for (const k of Object.keys(x)) { if (i++ > 45) { o['…'] = Object.keys(x).length; break; } o[k] = skeleton(x[k], k, depth + 1); }
  return o;
}
function prev0(map, id) { return map.has(id); }
// Сделка закрывающая, только если в closePositionDetail есть настоящие данные. Пустой объект с нулями (так присылает часть хостов)
// у входящей сделки раньше считался закрытием: позиция «закрывалась» в тот же миг и не появлялась в списке.
function isClosing(d) {
  const c = d && d.closePositionDetail; if (!c || typeof c !== 'object') return false;
  return (num(c.closedVolume) || 0) > 0 || (num(c.entryPrice) || 0) > 0 || (num(c.profit) || 0) !== 0 || (num(c.balance) || 0) !== 0 || (num(c.commission) || 0) !== 0 || (num(c.swap) || 0) !== 0;
}
// Свечи в любом из видов: абсолютные open/high/low/close или low + дельты (как в протоколе cTrader).
function parseBars(root, scale, count) {
  const arr = findArr(root, (e) => e.low !== undefined || e.close !== undefined || e.deltaClose !== undefined) || [];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const e = arr[i]; if (!e) continue;
    const low = num(e.low);
    let o, h, l, c;
    if (num(e.open) != null && num(e.close) != null) { o = num(e.open); c = num(e.close); h = num(e.high) ?? Math.max(o, c); l = low ?? Math.min(o, c); }
    else if (low != null) { l = low; o = low + (num(e.deltaOpen) || 0); h = low + (num(e.deltaHigh) || 0); c = low + (num(e.deltaClose) || 0); }
    else continue;
    let t = num(e.utcTimestampInMinutes) != null ? num(e.utcTimestampInMinutes) * 60000 : (num(e.timestamp) ?? num(e.utcTimestamp) ?? (typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : null));
    if (t == null || !isFinite(t)) t = i;
    const vol = num(e.volume);
    out.push({ t, o: o / scale, h: h / scale, l: l / scale, c: c / scale, v: vol != null ? vol : undefined });
  }
  out.sort((x, y) => x.t - y.t);
  return count ? out.slice(-count) : out;
}
function shape(x) { try { return JSON.stringify(skeleton(x)).slice(0, 900); } catch (e) { return String(e); } }

// ---------- Протокол v2 ----------
function makeV2(adapter, hello) {
  const call = (fn, data) => firstValueFrom(fn(adapter, data, { timeoutMs: REQ_TIMEOUT }));
  const can = (name) => !hello || !Array.isArray(hello.requestTypes) || hello.requestTypes.includes(name);
  const api = {
    proto: 'v2',
    host: hello ? `${hello.hostKind} ${hello.hostVersion}` : '',
    priceScale: null,        // определяется калибровкой
    moneyScale: 1,
    caps: { positions: can('positionsReq'), pending: can('pendingOrdersReq'), deals: can('dealHistoryReq'), nativeTrailing: true },
    raw: {},
    async account() {
      const a = await call(S2.accountInfo, undefined);
      api.raw.account = a;
      return {
        balance: num(a.balance), equity: num(a.equity), unrealized: num(a.unrealizedNetPnl),
        currency: a.depositCurrency || '', leverage: num(a.leverage), env: a.environmentType || null,
        depositAssetId: null, freeMargin: num(a.freeMargin), login: a.login,
      };
    },
    async symbols() {
      const r = await call(S2.symbols, undefined);
      return (r.symbols || []).filter((s) => s && s.name && !s.isPredictionMarket)
        .map((s) => ({ id: s.id, name: s.name, desc: s.description ? String(s.description) : '', baseAssetId: s.baseAssetId ?? null, quoteAssetId: s.quoteAssetId ?? null }));
    },
    async symbol(id) {
      const r = await call(S2.symbolById, { symbolId: [id] });
      const s = (r.symbols || [])[0];
      if (!s) throw new Error('symbol not found');
      api.raw.symbol = s;
      return {
        id: s.symbolId, name: s.name, digits: s.digits, pipPosition: s.pipPosition, lotSize: s.lotSize,
        minVolume: s.minVolume ?? s.volumeStep, maxVolume: s.maxVolume ?? 0, stepVolume: s.volumeStep,
        baseAssetId: s.baseAssetId ?? null, quoteAssetId: s.quoteAssetId ?? null, marketOpen: s.isMarketOpen,
      };
    },
    subscribe(ids, cb) {
      const sub = S2.subscribeQuotes(adapter, { symbolIds: ids }, { timeoutMs: REQ_TIMEOUT }).subscribe({
        next: (q) => cb({ symbolId: q.symbolId, bid: num(q.bid), ask: num(q.ask) }),
        error: (e) => cb({ error: e }),
      });
      // Сразу запросим снимок цены, чтобы не ждать первого тика.
      for (const id of ids) {
        call(S2.quote, { symbolId: id }).then((q) => cb({ symbolId: q.symbolId, bid: num(q.bid), ask: num(q.ask) })).catch(() => {});
      }
      return () => sub.unsubscribe();
    },
    async order(o) {
      const sc = api.priceScale || 1;
      const req = { symbolId: o.symbolId, orderType: o.type, side: o.side, volume: o.volume };
      if (o.type !== 'market') req.entryPrice = o.entryPrice * sc;
      if (o.type === 'market') {
        if (o.slPips > 0) req.stopLossPips = o.slPips;
        if (o.tpPips > 0) req.takeProfitPips = o.tpPips;
      } else {
        if (o.slPrice != null) req.stopLoss = o.slPrice * sc;
        if (o.tpPrice != null) req.takeProfit = o.tpPrice * sc;
      }
      if (o.trailing && o.slPips > 0) req.trailingStopLoss = true;
      req.label = 'RiskPanel';
      return call(S2.newOrder, req);
    },
    async positions() {
      const sc = api.priceScale || 1;
      const r = await call(S2.positions, undefined);
      return (r.positions || []).map((p) => ({
        id: p.positionId, symbolId: p.symbolId, symbolName: p.symbolName, side: p.side, volume: p.volume,
        lots: num(p.quantity), entry: p.entryPrice / sc, sl: p.stopLoss != null ? p.stopLoss / sc : null,
        tp: p.takeProfit != null ? p.takeProfit / sc : null, trailing: !!p.trailingStopLoss, net: num(p.netPnl),
      }));
    },
    async pending() {
      if (!api.caps.pending) return [];
      const sc = api.priceScale || 1;
      const r = await call(S2.pendingOrders, undefined);
      return (r.pendingOrders || []).map((p) => ({
        id: p.orderId, symbolId: p.symbolId, symbolName: p.symbolName, side: p.side, type: p.type, volume: p.volume,
        lots: num(p.quantity), entry: p.entryPrice != null ? p.entryPrice / sc : null,
        sl: p.stopLoss != null ? p.stopLoss / sc : null, tp: p.takeProfit != null ? p.takeProfit / sc : null,
      }));
    },
    close(id, volume) {
      const req = { positionId: id };
      if (volume != null) req.volume = volume;
      return call(S2.closePosition, req);
    },
    protect(id, { sl, tp, trailing }) {
      const sc = api.priceScale || 1;
      const req = { positionId: id };
      if (sl != null) req.stopLoss = sl * sc;
      if (tp != null) req.takeProfit = tp * sc;
      if (trailing != null) req.trailingStopLoss = !!trailing;
      return call(S2.amendPositionProtection, req);
    },
    cancel(orderId) { return call(S2.cancelOrder, { orderId }); },
    async bars(symbolId, tf, count) {
      const sc = api.priceScale || 1; let lastErr = null;
      for (const period of [tf.toLowerCase(), tf, String(TF_MIN[tf]) + 'm']) {
        try { const r = await call(S2.trendbars, { symbolId, period, count }); return parseBars(r, sc, count); } catch (e) { lastErr = e; }
      }
      throw lastErr || new Error('no bars');
    },
    async deals(fromMs, toMs) {
      if (!api.caps.deals) return [];
      const r = await call(S2.dealHistory, { fromTimestamp: new Date(fromMs).toISOString(), toTimestamp: new Date(toMs).toISOString() });
      const out = [];
      for (const d of r.deals || []) {
        if (!d.closingTime) continue;
        const t = Date.parse(d.closingTime);
        if (!(t >= fromMs)) continue;
        const net = d.netProfit != null ? d.netProfit : (d.grossProfit || 0) + (d.swap || 0) + (d.commission || 0);
        out.push({ net, time: t, symbolName: d.symbolName });
      }
      return out;
    },
    onExec(cb) {
      const subs = [];
      try { subs.push(S2.subscribeExecutions(adapter, undefined, { timeoutMs: 'none' }).subscribe({ next: (e) => cb({ kind: 'exec', info: e }), error: () => {} })); } catch (e) { /* нет подписки */ }
      try { subs.push(S2.orderErrorEvent(adapter).subscribe({ next: (e) => cb({ kind: 'error', info: e.data || e }), error: () => {} })); } catch (e) { /* нет события */ }
      return () => subs.forEach((s) => s.unsubscribe());
    },
    destroy() { try { adapter.destroy(); } catch (e) { /* уже закрыт */ } },
  };
  return api;
}

// ---------- Протокол v1 ----------
function p1(res) {
  const r = canon(res);
  const err = findObj(r, (o) => typeof o.errorCode === 'string' && o.balance === undefined && o.symbol === undefined && o.position === undefined && o.deal === undefined);
  if (err) { const e = new Error(err.description || err.errorCode); e.code = err.errorCode; throw e; }
  return r && typeof r === 'object' ? r : {};
}

function makeV1(adapter) {
  // Запросы идут строго по одному: настоящий cTrader на одновременные запросы иногда отвечает «Client not authorized».
  const once = (fn, data) => firstValueFrom(fn(adapter, data).pipe(take(1), timeout(REQ_TIMEOUT))).then(p1);
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  let chain = Promise.resolve();
  const call = (fn, data) => {
    const run = async () => {
      try { return await once(fn, data); } catch (e) {
        if (!/not authorized/i.test(String(e && e.message))) throw e;
        api.raw.dump.retries = (api.raw.dump.retries || 0) + 1;
        await pause(600);
        return once(fn, data);
      }
    };
    const p = chain.then(run, run);
    chain = p.catch(() => {});
    return p;
  };
  const tracked = new Map();
  const pendTracked = new Map();   // отложенные ордера, поставленные через панель
  const names = new Map();
  let moneyDigits = 2;
  const listeners = new Set();
  const quoteRefs = new Map();
  const pendingReqs = [];
  const symInfo = new Map();
  let seen = 0;
  try {
    adapter.event$.subscribe({
      next: (m) => {
        let c; try { c = canon(m); } catch (e) { return; }
        if (seen < 4 && !(findObj(c, (o) => o.symbolId !== undefined && (o.bid !== undefined || o.ask !== undefined)) && seen > 0)) { seen++; api.raw.dump['event' + seen] = shape(c).slice(0, 400); }
        for (const h of Array.from(listeners)) { try { h(c); } catch (e) { /* обработчик не должен ронять поток */ } }
      },
      error: () => {},
    });
  } catch (e) { /* у адаптера нет общего потока событий */ }
  const api = {
    proto: 'v1',
    host: '',
    priceScale: 100000,
    caps: { positions: false, pending: false, deals: true, nativeTrailing: true },
    raw: { dump: {} },
    async account() {
      const a = await call(S1.getAccountInformation, {});
      api.raw.dump.account = shape(a);
      try { const tt = findObj(a, (o) => o.balance !== undefined); api.raw.dump.accountKeys = tt ? Object.keys(tt).join(',') : ''; } catch (e) { /* не критично */ }
      const t = findObj(a, (o) => o.balance !== undefined) || {};
      api.raw.account = { balance: t.balance, moneyDigits: t.moneyDigits, depositAssetId: t.depositAssetId, leverageInCents: t.leverageInCents, isLive: t.isLive, accountType: t.accountType };
      if (num(t.moneyDigits) != null) moneyDigits = num(t.moneyDigits);
      let currency = '';
      try {
        const g = await call(S1.getAccountGroupInformation, {});
        api.raw.dump.group = shape(g);
        const c = findObj(g, (o) => typeof o.depositCurrency === 'string');
        currency = c ? c.depositCurrency : '';
      } catch (e) { api.raw.dump.group = 'error: ' + (e && e.message); }
      const live = t.isLive !== undefined ? t.isLive : (findObj(a, (o) => o.isLive !== undefined) || {}).isLive;
      return {
        balance: num(t.balance) != null ? num(t.balance) / Math.pow(10, moneyDigits) : null, equity: null, unrealized: null,
        currency, leverage: num(t.leverageInCents) ? num(t.leverageInCents) / 100 : null,
        env: live === true || live === 'true' ? 'live' : (live === false || live === 'false' ? 'demo' : null),
        depositAssetId: num(t.depositAssetId), freeMargin: null, login: t.login ?? t.traderId ?? t.ctidTraderAccountId ?? null,
      };
    },
    async symbols() {
      const r = await call(S1.getLightSymbolList, {});
      const arr = findArr(r, (e) => (e.name ?? e.symbolName) != null && (e.id ?? e.symbolId) != null) || [];
      const list = arr.filter((s) => s && (s.name ?? s.symbolName) && s.enabled !== false && s.enabled !== 'false')
        .map((s) => ({ id: num(s.id ?? s.symbolId), name: String(s.name ?? s.symbolName), desc: s.description ? String(s.description) : '', baseAssetId: num(s.baseAssetId), quoteAssetId: num(s.quoteAssetId) }));
      for (const s of list) names.set(s.id, s.name);
      api.raw.dump.symbols = shape(r).slice(0, 500) + ' | найдено ' + list.length + ': ' + list.slice(0, 6).map((x) => x.name).join(',');
      return list;
    },
    async symbol(id) {
      const r = await call(S1.getSymbol, { symbolId: [id] });
      api.raw.dump.symbol = shape(r);
      const arr = findArr(r, (e) => e.digits !== undefined && e.pipPosition !== undefined);
      const s = (arr && (arr.find((e) => num(e.symbolId ?? e.id) === id) || arr[0])) || findObj(r, (o) => o.digits !== undefined && o.pipPosition !== undefined);
      if (!s) throw new Error('symbol not found');
      api.raw.symbol = { lotSize: s.lotSize, minVolume: s.minVolume, stepVolume: s.stepVolume, maxVolume: s.maxVolume, digits: s.digits, pipPosition: s.pipPosition };
      symInfo.set(id, { digits: num(s.digits), pipPosition: num(s.pipPosition) });
      return {
        id: num(s.symbolId ?? s.id) ?? id, name: s.name || names.get(id) || '', digits: num(s.digits), pipPosition: num(s.pipPosition), lotSize: num(s.lotSize),
        minVolume: num(s.minVolume) ?? num(s.stepVolume), maxVolume: num(s.maxVolume) ?? 0, stepVolume: num(s.stepVolume) ?? num(s.minVolume),
        baseAssetId: num(s.baseAssetId), quoteAssetId: num(s.quoteAssetId), marketOpen: null,
      };
    },
    subscribe(ids, cb) {
      const h = (c) => {
        const q = findObj(c, (o) => o.symbolId !== undefined && (o.bid !== undefined || o.ask !== undefined));
        if (!q) return;
        const id = num(q.symbolId);
        if (!api.raw.dump.quote) api.raw.dump.quote = shape(q);
        if (!api.raw.dump.quoteKeys) api.raw.dump.quoteKeys = Object.keys(q).join(',');
        if (Array.isArray(q.depth) && q.depth.length) api.raw.dump.depth = 'levels ' + q.depth.length + ' ' + shape(q.depth[0]).slice(0, 160);
        if (ids.includes(id)) cb({ symbolId: id, bid: num(q.bid), ask: num(q.ask), depth: Array.isArray(q.depth) && q.depth.length ? q.depth : undefined });
      };
      listeners.add(h);
      for (const id of ids) quoteRefs.set(id, (quoteRefs.get(id) || 0) + 1);   // одну цену могут слушать выбранный инструмент и позиции
      const req = S1.subscribeQuotes(adapter, { symbolId: ids }).pipe(take(1)).subscribe({
        next: (r) => { try { api.raw.dump.subscribe = shape(canon(r)); h(canon(r)); } catch (e) { /* не критично */ } },
        error: (e) => { api.raw.dump.subscribe = 'error: ' + (e && e.message); },
      });
      return () => {
        listeners.delete(h); req.unsubscribe();
        const last = ids.filter((id) => { const n = (quoteRefs.get(id) || 1) - 1; if (n > 0) { quoteRefs.set(id, n); return false; } quoteRefs.delete(id); return true; });
        if (!last.length) return;
        try { S1.unsubscribeQuotes(adapter, { symbolId: last }).pipe(take(1)).subscribe({ error: () => {} }); } catch (e) { /* не критично */ }
      };
    },
    async order(o) {
      const side = o.side === 'buy' ? 1 : 2;
      const rel = (pips) => {
        const d = o.sym.digits || 0;
        const steps = Math.round(pips * Math.pow(10, -o.sym.pipPosition) * Math.pow(10, d));
        return steps * Math.pow(10, 5 - d);
      };
      const req = { symbolId: o.symbolId, tradeSide: side, volume: o.volume, label: 'RiskPanel' };
      if (o.type === 'market') {
        req.orderType = 1;
        if (o.slPips > 0) req.relativeStopLoss = rel(o.slPips);
        if (o.tpPips > 0) req.relativeTakeProfit = rel(o.tpPips);
      } else {
        req.orderType = o.type === 'limit' ? 2 : 3;
        if (o.type === 'limit') req.limitPrice = o.entryPrice; else req.stopPrice = o.entryPrice;
        if (o.slPrice != null) req.stopLoss = o.slPrice;
        if (o.tpPrice != null) req.takeProfit = o.tpPrice;
      }
      if (o.trailing && o.slPips > 0) req.trailingStopLoss = true;
      pendingReqs.push({ symbolId: o.symbolId, side: o.side, slPips: o.type === 'market' ? o.slPips : 0, tpPips: o.type === 'market' ? o.tpPips : 0, trailing: !!o.trailing, sym: o.sym, ts: Date.now(),
        pend: o.type !== 'market', type: o.type, entry: o.entryPrice, sl: o.slPrice, tp: o.tpPrice, volume: o.volume });
      return call(S1.createNewOrder, req).then((r) => { api.raw.dump.order = shape(r).slice(0, 500); if (api.execTap) api.execTap(r); return r; });
    },
    async positions() { return Array.from(tracked.values()); },
    // Позиции с прошлого сеанса: панель помнит свои сделки, но что с ними стало, знает только cTrader.
    restorePositions(list) { for (const p of (list || [])) { if (p && p.id != null && !tracked.has(p.id)) tracked.set(p.id, { ...p, net: null, req: null, stale: true }); } },
    forgetPosition(id) { tracked.delete(id); },
    // Открыть экран cTrader по внутренней ссылке (работает в cTrader Mobile).
    openInternal(url) { return call(S1.openInternalUrl, { url }).then((r) => { api.raw.dump.openUrl = url + ' ok ' + shape(r).slice(0, 120); return { ok: true }; }).catch((e) => { const m = String(e && e.message || e).slice(0, 160); api.raw.dump.openUrl = url + ' ошибка: ' + m; return { ok: false, err: m }; }); },
    // Ручное добавление: cTrader не отдаёт открытия, а позиция из прошлого сеанса могла потеряться.
    addManual(p) { tracked.set(p.id, { id: p.id, symbolId: p.symbolId, symbolName: p.symbolName, side: p.side, volume: p.volume, lots: p.lots, entry: null, sl: null, tp: null, trailing: false, net: null, req: null, stale: true, manual: true }); },
    // Сверка с историей сделок: закрытые убираем, открытые (в том числе не через панель) добавляем.
    // История сделок целиком: если cTrader ответил «есть ещё» (hasMore), окно делится пополам и запрашивается заново.
    async fetchDeals(from, to, depth = 0, info = { calls: 0, more: 0 }) {
      const r = await call(S1.getDealList, { fromTimestamp: from, toTimestamp: to }); info.calls++;
      const arr = findArr(r, (e) => e.dealId !== undefined || e.positionId !== undefined || e.executionTimestamp !== undefined) || [];
      const hm = findObj(r, (o) => o.hasMore !== undefined); const more = !!hm && (hm.hasMore === true || hm.hasMore === 'true' || hm.hasMore === 1);
      if (more) {
        info.more++;
        if (depth < 6 && to - from > 3600000) {
          const mid = Math.floor((from + to) / 2);
          const a = await api.fetchDeals(from, mid, depth + 1, info); const b = await api.fetchDeals(mid, to, depth + 1, info);
          const seen = new Set(); const out = [];
          for (const d of a.concat(b)) { const k = d.dealId != null ? String(d.dealId) : JSON.stringify(d).slice(0, 80); if (!seen.has(k)) { seen.add(k); out.push(d); } }
          return out;
        }
      }
      return arr;
    },
    async syncPositions(fromMs) {
      const info = { calls: 0, more: 0 };
      // Длинное окно cTrader может обрезать: добавляем короткие окна (сутки, 3 часа, 30 минут) и склеиваем по dealId.
      const nowMs = Date.now(); const wins = [fromMs, nowMs - 86400000, nowMs - 3 * 3600000, nowMs - 1800000].filter((w, i) => i === 0 || w > fromMs);
      const seenD = new Set(); const arr = []; const winInfo = [];
      for (const w of wins) {
        let part = []; try { part = await api.fetchDeals(w, nowMs + 60000, 0, info); } catch (e) { if (w === fromMs) throw e; }
        let nw = 0; for (const d of part) { const k = d.dealId != null ? String(d.dealId) : JSON.stringify(d).slice(0, 80); if (!seenD.has(k)) { seenD.add(k); arr.push(d); nw++; } }
        winInfo.push(Math.round((nowMs - w) / 3600000 * 10) / 10 + 'ч:' + part.length + (nw ? '(+' + nw + ')' : ''));
      }
      api.raw.dump.windows = winInfo.join(' ') + '; без закрытия ' + arr.filter((d) => !isClosing(d)).length;
      if (arr.length) { const nw = arr.slice().sort((a, b) => (num(b.executionTimestamp) || 0) - (num(a.executionTimestamp) || 0))[0]; api.raw.dump.dealOne = shape(nw).slice(0, 500); }
      const by = new Map();
      const filled = (d) => { const st = d.dealStatus; return st === undefined || st === 2 || st === 3 || /^(2|3)$/.test(String(st)) || /FILLED/i.test(String(st)); };
      for (const d of arr.slice().sort((a, b) => (num(a.executionTimestamp) || 0) - (num(b.executionTimestamp) || 0))) {
        const pid = num(d.positionId); if (pid == null || !filled(d)) continue;
        const g = by.get(pid) || { opened: 0, closed: 0, pv: 0, sid: num(d.symbolId), side: null, label: '', ts: 0 }; by.set(pid, g);
        const fv = num(d.filledVolume) > 0 ? num(d.filledVolume) : (num(d.volume) || 0); const c = isClosing(d) ? d.closePositionDetail : null;
        if (c) g.closed += num(c.closedVolume) > 0 ? num(c.closedVolume) : fv;
        else { g.opened += fv; const px = num(d.executionPrice); if (px > 0) g.pv += px * fv; const sd = d.tradeSide; g.side = sd === 1 || sd === '1' || /BUY/i.test(String(sd)) ? 'buy' : 'sell'; g.label = String(d.label || g.label || ''); g.ts = num(d.executionTimestamp) || g.ts; }
      }
      let added = 0, removed = 0;
      for (const [pid, g] of by) {
        const t = tracked.get(pid);
        if (g.opened > 0) {                       // вход виден в истории: знаем точно
          const net = g.opened - g.closed;
          if (net <= 0) { if (t) { tracked.delete(pid); removed++; } continue; }
          if (t) { t.volume = net; continue; }
          let entry = g.pv > 0 ? g.pv / g.opened : null; if (entry != null && api.priceScale > 1 && entry > 20000000) entry /= api.priceScale;
          tracked.set(pid, { id: pid, symbolId: g.sid, symbolName: names.get(g.sid) || String(g.sid), side: g.side, volume: net, lots: null, entry, sl: null, tp: null, trailing: false, net: null, req: null, fromDeals: true, panel: /RiskPanel/i.test(g.label) });
          added++;
        } else if (t && g.closed > 0) {           // вход был раньше окна, а закрытие в окне
          if (g.closed >= (t.volume || 0) - 1e-9) { tracked.delete(pid); removed++; } else { t.volume -= g.closed; }
        }
      }
      api.raw.dump.sync = 'deals ' + arr.length + ', positions ' + by.size + ', +' + added + ' −' + removed;
      api.raw.dump.syncInfo = new Date().toISOString().slice(11, 19) + ' запросов ' + info.calls + ', «есть ещё» ' + info.more + '; в списке ' + tracked.size + '; ' +
        Array.from(by).slice(-6).map(([pid, g]) => pid + ':вход ' + g.opened + '/закр ' + g.closed + (tracked.has(pid) ? '/в списке' : '')).join(' ');
      return { added, removed };
    },
    async pending() { return Array.from(pendTracked.values()); },
    restorePending(list) { for (const p of (list || [])) { if (p && p.id != null && !pendTracked.has(p.id)) pendTracked.set(p.id, { ...p, stale: true }); } },
    forgetPending(id) { pendTracked.delete(id); },
    close(id, volume) {
      const pos = tracked.get(id);
      return call(S1.closePosition, { positionId: id, volume: volume != null ? volume : (pos ? pos.volume : 0) });
    },
    protect(id, { sl, tp, trailing }) {
      const req = { positionId: id };
      if (sl != null) req.stopLoss = sl;
      if (tp != null) req.takeProfit = tp;
      if (trailing != null) req.trailingStopLoss = !!trailing;
      return call(S1.modifyOrderProtection, req).then((r) => {
        api.raw.dump.protect = shape(r).slice(0, 300);
        const t = tracked.get(id);
        if (t) { if (sl != null) t.sl = sl; if (tp != null) t.tp = tp; if (trailing != null) t.trailing = !!trailing; }
        if (api.execTap) api.execTap(r);
        return r;
      });
    },
    cancel(orderId) { return call(S1.cancelOrder, { orderId }).then((r) => { api.raw.dump.cancel = shape(r).slice(0, 300); pendTracked.delete(orderId); if (api.execTap) api.execTap(r); return r; }); },
    async bars(symbolId, tf, count) {
      const P = { M1: 1, M5: 5, M15: 11, M30: 13, H1: 15, H4: 18, D1: 22, W1: 25 };
      const now = Date.now(); const span = TF_MIN[tf] * 60000 * count * 3;
      const r = await call(S1.getTrendbarList, { symbolId, period: P[tf], fromTimestamp: now - span, toTimestamp: now, count });
      const out = parseBars(r, api.priceScale || 100000, count);
      api.raw.dump.bars = tf + ' ' + shape(r).slice(0, 420) + ' | разобрано ' + out.length + (out.length ? ', последняя ' + out[out.length - 1].c : '');
      return out;
    },
    async deals(fromMs, toMs) {
      const arr = await api.fetchDeals(fromMs, toMs);
      if (!api.raw.dump.deals) api.raw.dump.deals = 'сделок ' + arr.length + (arr.length ? ' ' + shape(arr[0]).slice(0, 420) : '');
      const out = [];
      for (const d of arr) {
        if (!isClosing(d)) continue;
        const c = d.closePositionDetail;
        const md = num(c.moneyDigits) != null ? num(c.moneyDigits) : moneyDigits;
        out.push({ net: ((num(c.profit) || 0) + (num(c.swap) || 0) + (num(c.commission) || 0)) / Math.pow(10, md), time: num(d.executionTimestamp), symbolName: names.get(num(d.symbolId)) || '' });
      }
      return out;
    },
    onExec(cb) {
      const h = (c) => {
        const e = findObj(c, (o) => o.executionType !== undefined);
        if (!e) return;
        const pos = e.position;
        const td = pos && pos.tradeData;
        // Отложенный ордер: запоминаем по номеру, чтобы показать в панели и уметь отменить.
        const ord = e.order;
        if (ord && num(ord.orderId) != null) {
          const ot = ord.orderType; const isPend = ot === 2 || ot === 3 || ot === 6 || /^(2|3|6|LIMIT|STOP|STOP_LIMIT)$/i.test(String(ot));
          const oid = num(ord.orderId); const et = String(e.executionType); const os = String(ord.orderStatus);
          const gone = /FILLED|CANCELLED|EXPIRED|REJECTED/i.test(et + ' ' + os) || /^(3|5|6|7)$/.test(et) || /^(2|3|4|5)$/.test(os);
          if (gone) pendTracked.delete(oid);
          else if (isPend) {
            const otd = ord.tradeData || td || {}; const sid = num(otd.symbolId); const sd = otd.tradeSide;
            const side = sd === 1 || sd === '1' || /BUY/i.test(String(sd)) ? 'buy' : 'sell';
            const k = pendingReqs.findIndex((r) => r.pend && r.symbolId === sid && r.side === side && Date.now() - r.ts < 120000);
            const req = k >= 0 ? pendingReqs.splice(k, 1)[0] : null; const prev = pendTracked.get(oid);
            const pv = (v) => (num(v) > 0 ? num(v) : null);
            const stopType = ot === 3 || /^(3|STOP)$/i.test(String(ot));
            pendTracked.set(oid, { id: oid, symbolId: sid, symbolName: names.get(sid) || String(sid), side, type: stopType ? 'stop' : 'limit',
              volume: pv(otd.volume) ?? (req ? req.volume : (prev ? prev.volume : null)), lots: null,
              entry: pv(stopType ? ord.stopPrice : ord.limitPrice) ?? pv(ord.limitPrice) ?? pv(ord.stopPrice) ?? (req ? req.entry : (prev ? prev.entry : null)),
              sl: pv(ord.stopLoss) ?? (req ? req.sl : (prev ? prev.sl : null)), tp: pv(ord.takeProfit) ?? (req ? req.tp : (prev ? prev.tp : null)) });
            if (!api.raw.dump.pendExec) api.raw.dump.pendExec = shape(e).slice(0, 500);
          }
        } else if (!ord && pos && /CREATED/i.test(String(pos.positionStatus)) && pendingReqs.some((r) => r.pend) && !api.raw.dump.pendNoOrder) api.raw.dump.pendNoOrder = shape(e).slice(0, 500);
        if (!api.raw.dump.execLog) api.raw.dump.execLog = [];
        api.raw.dump.execLog.push([e.executionType, pos && pos.positionStatus, td && td.volume, pos && pos.price, pos && pos.stopLoss, pos && pos.takeProfit, pos && pos.trailingStopLoss, e.errorCode || ''].join('|'));
        if (api.raw.dump.execLog.length > 8) api.raw.dump.execLog.shift();
        if (pos && td) {
          const id = num(pos.positionId); const st = pos.positionStatus; const vol = num(td.volume);
          const open = st === 1 || st === '1' || /OPEN/i.test(String(st)); const closed = st === 2 || st === '2' || /CLOSED/i.test(String(st));
          if (open && vol > 0) {
            const sid = num(td.symbolId); const sd = td.tradeSide;
            const side = sd === 1 || sd === '1' || /BUY/i.test(String(sd)) ? 'buy' : 'sell';
            const prev = tracked.get(id);
            let req = prev ? prev.req : null;
            if (!prev) {
              const k = pendingReqs.findIndex((r) => r.symbolId === sid && r.side === side && Date.now() - r.ts < 120000);
              if (k >= 0) req = pendingReqs.splice(k, 1)[0];
            }
            // В ответах cTrader ноль означает «не передано»: сохраняем уже известные уровни.
            const positive = (v) => (num(v) > 0 ? num(v) : null);
            const entry = positive(pos.price) ?? (prev ? prev.entry : null);
            let sl = positive(pos.stopLoss) ?? (prev ? prev.sl : null);
            let tp = positive(pos.takeProfit) ?? (prev ? prev.tp : null);
            const info = (req && req.sym) || symInfo.get(sid);
            if (entry != null && req && info && num(info.digits) != null && num(info.pipPosition) != null) {
              // Стоп и цель рыночного ордера сервер ставит от цены входа на заданное расстояние.
              const pip = Math.pow(10, -info.pipPosition); const dir = side === 'buy' ? 1 : -1; const k10 = Math.pow(10, info.digits);
              if (sl == null && req.slPips > 0) sl = Math.round((entry - dir * req.slPips * pip) * k10) / k10;
              if (tp == null && req.tpPips > 0) tp = Math.round((entry + dir * req.tpPips * pip) * k10) / k10;
            }
            const trailing = pos.trailingStopLoss === true || pos.trailingStopLoss === 'true' || (prev ? prev.trailing : !!(req && req.trailing && sl != null));
            tracked.set(id, { id, symbolId: sid, symbolName: names.get(sid) || String(sid), side, volume: vol, lots: null, entry, sl, tp, trailing, net: null, req });
          } else if (closed || (prev0(tracked, id) && vol === 0 && !/CREATED/i.test(String(st)))) {
            tracked.delete(id);
          }
        }
        if (e.errorCode) cb({ kind: 'error', info: { errorCode: e.errorCode } }); else cb({ kind: 'exec', info: e });
      };
      listeners.add(h);
      api.execTap = h;
      return () => listeners.delete(h);
    },
    destroy() { try { adapter.destroy(); } catch (e) { /* уже закрыт */ } },
  };
  return api;
}

function v1Handshake(adapter, ms) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; sub.unsubscribe(); reject(new Error('v1 handshake timeout')); } }, ms);
    const sub = S1.registerEvent(adapter).pipe(take(1)).subscribe({
      next: () => {
        if (done) return;
        done = true; clearTimeout(timer);
        try { S1.handleConfirmEvent(adapter, {}).subscribe({ error: () => {} }); } catch (e) { /* подтверждение не обязательно */ }
        resolve();
      },
      error: (e) => { if (!done) { done = true; clearTimeout(timer); reject(e); } },
    });
    try { S1.handleConfirmEvent(adapter, {}).subscribe({ error: () => {} }); } catch (e) { /* отправим позже */ }
  });
}

// ---------- Режим просмотра без cTrader ----------
function makeSim() {
  const syms = [
    { id: 1, name: 'EURUSD', baseAssetId: 1, quoteAssetId: 2, digits: 5, pipPosition: 4, lotSize: 100000, minVolume: 1000, maxVolume: 5000000, stepVolume: 1000, price: 1.0875 },
    { id: 2, name: 'GBPUSD', baseAssetId: 3, quoteAssetId: 2, digits: 5, pipPosition: 4, lotSize: 100000, minVolume: 1000, maxVolume: 5000000, stepVolume: 1000, price: 1.2710 },
    { id: 3, name: 'USDJPY', baseAssetId: 2, quoteAssetId: 4, digits: 3, pipPosition: 2, lotSize: 100000, minVolume: 1000, maxVolume: 5000000, stepVolume: 1000, price: 151.25 },
    { id: 4, name: 'XAUUSD', baseAssetId: 5, quoteAssetId: 2, digits: 2, pipPosition: 1, lotSize: 100, minVolume: 1, maxVolume: 5000, stepVolume: 1, price: 2650.4 },
    { id: 5, name: 'EURJPY', baseAssetId: 1, quoteAssetId: 4, digits: 3, pipPosition: 2, lotSize: 100000, minVolume: 1000, maxVolume: 5000000, stepVolume: 1000, price: 164.48 },
    { id: 6, name: 'US500', baseAssetId: 6, quoteAssetId: 2, digits: 1, pipPosition: 1, lotSize: 1, minVolume: 0.1, maxVolume: 500, stepVolume: 0.1, price: 6012.5 },
  ];
  const byId = new Map(syms.map((s) => [s.id, s]));
  let balance = 10000;
  let nextId = 100;
  const positions = new Map();
  const pending = new Map();
  const deals = [];
  const listeners = new Set();
  const execs = new Set();
  const spread = (s) => 1.2 * Math.pow(10, -s.pipPosition) * (s.name === 'XAUUSD' ? 2.5 : 1);
  const conv = (s) => (s.quoteAssetId === 1 ? 1 : (s.quoteAssetId === 2 ? 1 / byId.get(1).price : 1 / byId.get(5).price));
  const pnl = (p) => {
    const s = byId.get(p.symbolId);
    const px = p.side === 'buy' ? s.price : s.price + spread(s);
    return (p.side === 'buy' ? px - p.entry : p.entry - px) * p.volume * conv(s);
  };
  const closePos = (p, volume) => {
    const part = Math.min(volume ?? p.volume, p.volume);
    const net = pnl(p) * (part / p.volume);
    balance += net;
    deals.push({ net, time: Date.now(), symbolName: p.symbolName });
    p.volume -= part;
    if (p.volume <= 1e-9) positions.delete(p.id);
    execs.forEach((cb) => cb({ kind: 'exec', info: {} }));
  };
  setInterval(() => {
    for (const s of syms) {
      s.price = s.price * (1 + (Math.random() - 0.5) * 0.0004);
      listeners.forEach((l) => { if (l.ids.includes(s.id)) l.cb({ symbolId: s.id, bid: s.price, ask: s.price + spread(s) }); });
    }
    for (const p of Array.from(positions.values())) {
      const s = byId.get(p.symbolId);
      const px = p.side === 'buy' ? s.price : s.price + spread(s);
      if (p.sl != null && ((p.side === 'buy' && px <= p.sl) || (p.side === 'sell' && px >= p.sl))) closePos(p);
      else if (p.tp != null && ((p.side === 'buy' && px >= p.tp) || (p.side === 'sell' && px <= p.tp))) closePos(p);
    }
  }, 700);
  const api = {
    proto: 'sim', host: 'preview', priceScale: 1, caps: { positions: true, pending: true, deals: true, nativeTrailing: false }, raw: {},
    async account() {
      let fl = 0; positions.forEach((p) => { fl += pnl(p); });
      return { balance, equity: balance + fl, unrealized: fl, currency: 'EUR', leverage: 30, env: 'demo', depositAssetId: 1, freeMargin: balance, login: 0 };
    },
    async symbols() { return syms.map((s) => ({ id: s.id, name: s.name, baseAssetId: s.baseAssetId, quoteAssetId: s.quoteAssetId })); },
    async symbol(id) { const s = byId.get(id); return { ...s, marketOpen: true }; },
    subscribe(ids, cb) {
      const l = { ids, cb }; listeners.add(l);
      for (const id of ids) { const s = byId.get(id); if (s) cb({ symbolId: id, bid: s.price, ask: s.price + spread(s) }); }
      return () => listeners.delete(l);
    },
    async order(o) {
      const s = byId.get(o.symbolId);
      const id = nextId++;
      if (o.type === 'market') {
        const entry = o.side === 'buy' ? s.price + spread(s) : s.price;
        const dir = o.side === 'buy' ? 1 : -1;
        const pip = Math.pow(10, -s.pipPosition);
        positions.set(id, {
          id, symbolId: s.id, symbolName: s.name, side: o.side, volume: o.volume, lots: o.volume / s.lotSize, entry,
          sl: o.slPips > 0 ? entry - dir * o.slPips * pip : null, tp: o.tpPips > 0 ? entry + dir * o.tpPips * pip : null, trailing: !!o.trailing, net: 0,
        });
      } else {
        pending.set(id, { id, symbolId: s.id, symbolName: s.name, side: o.side, type: o.type, volume: o.volume, lots: o.volume / s.lotSize, entry: o.entryPrice, sl: o.slPrice, tp: o.tpPrice });
      }
      execs.forEach((cb) => cb({ kind: 'exec', info: {} }));
      return { orderId: id };
    },
    async positions() { return Array.from(positions.values()).map((p) => ({ ...p, net: pnl(p) })); },
    async pending() { return Array.from(pending.values()); },
    async close(id, volume) { const p = positions.get(id); if (p) closePos(p, volume); },
    async protect(id, { sl, tp, trailing }) { const p = positions.get(id); if (!p) return; if (sl != null) p.sl = sl; if (tp != null) p.tp = tp; if (trailing != null) p.trailing = trailing; },
    async cancel(id) { pending.delete(id); },
    async deals(fromMs) { return deals.filter((d) => d.time >= fromMs); },
    async bars(symbolId, tf, count) {
      // Учебные свечи: снижение, затем разворот вверх; последняя свеча — у текущей цены.
      const sym = byId.get(symbolId); const pip = Math.pow(10, -sym.pipPosition); const n = 163; const closes = []; let p = 0;
      const upBars = tf === 'M5' || tf === 'M1' ? 23 : (tf === 'M15' ? 60 : 4);
      for (let i = 0; i < n - upBars; i++) { p += (i % 2 === 0 ? -9 : 7) * pip; closes.push(p); }
      for (let i = 0; i < upBars; i++) { p += (i % 2 === 0 ? 10 : -7) * pip; closes.push(p); }
      const shift = sym.price - closes[closes.length - 1]; const step = TF_MIN[tf] * 60000; const t0 = Math.floor(Date.now() / step) * step - (n - 1) * step;
      const out = closes.map((c, i) => { const o = (i ? closes[i - 1] : c) + shift; const cc = c + shift; return { t: t0 + i * step, o, h: Math.max(o, cc) + 2 * pip, l: Math.min(o, cc) - 2 * pip, c: cc }; });
      out.push({ t: t0 + n * step, o: sym.price, h: sym.price + pip, l: sym.price - pip, c: sym.price });
      return out.slice(-count);
    },
    onExec(cb) { execs.add(cb); return () => execs.delete(cb); },
    destroy() {},
  };
  return api;
}

// Подключение: сначала новый протокол, затем старый. При неудаче возвращает null.
export async function connect({ force, onStep } = {}) {
  const say = (t) => { if (onStep) onStep(t); };
  if (force === 'sim') return makeSim();
  if (force !== '1') {
    let adapter = null;
    try {
      say('v2');
      adapter = createAdapter2();
      const hello = await firstValueFrom(S2.handshake(adapter, { timeoutMs: force === '2' ? 15000 : 4000 }));
      return makeV2(adapter, hello);
    } catch (e) {
      try { if (adapter) adapter.destroy(); } catch (e2) { /* уже закрыт */ }
      if (force === '2') throw e;
    }
  }
  let adapter1 = null;
  try {
    say('v1');
    adapter1 = createAdapter1({ logger: createLogger(false) });
    await v1Handshake(adapter1, force === '1' ? 15000 : 6000);
    return makeV1(adapter1);
  } catch (e) {
    try { if (adapter1) adapter1.destroy(); } catch (e2) { /* уже закрыт */ }
    if (force === '1') throw e;
  }
  return null;
}

export { makeSim };
