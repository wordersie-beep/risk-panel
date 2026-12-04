import { connect } from './api.js';
import * as C from './core.js';
import * as G from './signal.js';
import * as DM from './dom.js';
import { symbolInfo, searchSymbols, CATS } from './symsearch.js';
import { HELP, helpHtml, helpToc } from './help.js';
import { createChart } from './chart.js';

const VERSION = '0.15.0';
const $ = (id) => document.getElementById(id);

const T = {
  ru: {
    sigTitle: 'Подсказка по свечам', sigBuy: 'ПОКУПКА', sigSell: 'ПРОДАЖА', sigWait: 'ЖДАТЬ', sigNone: 'НЕТ ДАННЫХ', sigLoad: 'Загружаю свечи…',
    chart: 'График', chartHint: 'График живой: последняя свеча идёт за ценой. Веди пальцем: сдвиг. Щипок или − / +: масштаб. Касание свечи: её цены. Кнопка со стрелками справа от «+» открывает график на весь экран.',
    tScalp: 'Скальп', scDom: 'Стакан брокера', scTape: 'Лента по секундам', scNoDom: 'Стакан брокера cTrader панели не передал: лестница построена по тикам.',
    scLad: 'Лестница цен', scLadHint: 'Строки стоят на месте, по ним ходят цена продажи и цена покупки. Серая полоса: сколько тиков цена провела на уровне за выбранное время. Лестница сдвигается, только когда цена подходит к краю.', scCenter: 'Центр', lBid: 'продажа', lAsk: 'покупка', lHi: 'макс', lLo: 'мин', lAvg: 'сред',
    scRangeT: 'Диапазон за {w}', scMin: 'Минимум', scAvgL: 'Средняя', scMax: 'Максимум', scPosLo: 'Цена сейчас у минимума диапазона.', scPosMid: 'Цена сейчас в середине диапазона.', scPosHi: 'Цена сейчас у максимума диапазона.', scRangeInfo: 'ход {n} п.',
    scOne: 'Вход в одно касание на этой вкладке', scOneNote: 'Рыночный ордер уходит сразу, без второго нажатия. На остальных вкладках остаётся два нажатия.', oneTap: '1 касание', scTk: '{n} тик.',
    scanTfHint: 'Нажми таймфрейм, чтобы добавить его в таблицу или убрать.',
    scDomHint: 'На форексе и CFD стакан — это цены и объёмы поставщиков брокера, а не заявки других трейдеров, как на бирже.',
    scSpreadNow: 'Спред сейчас', scSpreadAvg: 'Спред за минуту: средний / макс.', scSpeed: 'Тиков за 10 секунд', scRange: 'Ход цены за минуту',
    scCost: 'Спред {sp} п. — это {pct} % твоего стопа {sl} п. Столько сделка теряет сразу при входе.', scCostBad: ' Больше 30 %: при таком стопе спред съедает сделку.',
    scSum: '{lots} лота · стоп {sl} п. · {tp} · риск {risk}', scNoTp: 'без цели', scTrailTp: 'трейлинг без цели', scTpP: 'цель {n} п.', scSumHint: 'Риск, стоп и цель задаются на вкладке «Вход».', scWait: 'Жду тики…', scLevels: 'уровней: {n}', pipsShort: 'п.',
    iBt: 'Сигналы', tScan: 'Сканер', scanTitle: 'Где сейчас сигнал', scanWait: 'Нажми «Обновить»', scanBusy: 'проверяю {a} из {b}', scanAt: 'обновлено {t}',
    scanHint: 'Строки — избранные инструменты, столбцы — таймфреймы. ▲ покупка и ▼ продажа по правилу подсказки, серые стрелки — тренд без сигнала. Нажми на клетку, чтобы открыть инструмент на этом таймфрейме. Сканер обновляется по кнопке.',
    btHead: 'Проверка правила на истории', btNone: '{bars} свечей {tf}: сигналов не было.', btStat: '{bars} свечей {tf}: сигналов {n}, до цели {R}R дошли {w}, до стопа {l}{o}. Итог {sum} R.', btOpen: ', в работе {k}',
    btFew: 'Сигналов мало, вывод ненадёжный.', btNote: 'Спред и проскальзывание не учтены. Прошлое не обещает будущего.',
    sAlert: 'Звук и сообщение, когда подсказка меняется на ПОКУПКУ или ПРОДАЖУ', pendStale: 'Поставлен в прошлый раз. Мог исполниться или быть отменён, пока панель была закрыта: сверь с cTrader.', pendGone: 'Этого ордера в cTrader уже нет. Убрал из списка.', pendForget: 'Убрать из списка',
    iFib: 'Фибоначчи', iLv: 'Уровни', iAdd: '+ уровень', iClear: '✕ уровни', iAddHint: 'Коснись графика на нужной цене', planEntry: 'вход',
    pLimitBuy: 'Покупка лимитом по {p}: сработает, когда цена опустится до этого уровня.', pLimitSell: 'Продажа лимитом по {p}: сработает, когда цена поднимется до этого уровня.',
    pStopBuy: 'Покупка стоп-ордером по {p}: сработает, когда цена поднимется до этого уровня (пробой вверх).', pStopSell: 'Продажа стоп-ордером по {p}: сработает, когда цена опустится до этого уровня (пробой вниз).',
    pNone: 'Укажи цену входа: впиши её, подвинь кнопками − / + или коснись нужного уровня на графике.', pInside: 'Цена входа слишком близко к текущей. Отодвинь её.',
    pRuleLimit: 'Лимит: цена ниже текущей — покупка, выше — продажа.', pRuleStop: 'Стоп-ордер: цена выше текущей — покупка, ниже — продажа.',
    rOkBuy: 'Тренд вверх начался {n} св. назад, цена рядом со средней, последняя свеча растущая.', rOkSell: 'Тренд вниз начался {n} св. назад, цена рядом со средней, последняя свеча падающая.',
    rFlat: 'Тренда нет: средние рядом. Жди, пока цена выберет сторону.', rFlatN: 'Тренда нет: средние рядом ({g} размаха, нужно от {m}). Жди, пока цена выберет сторону.', rLateUp: 'Тренд вверх идёт уже {n} св., нужно не больше {max}. Начало упущено: жди отката или нового разворота.', rLateDown: 'Тренд вниз идёт уже {n} св., нужно не больше {max}. Начало упущено: жди отката или нового разворота.',
    rStretched: 'Цена ушла от средней на {x} размаха, нужно не больше {max}. Жди отката.', sigNear: 'ПОЧТИ', scBook: 'Стакан', hxT: 'Проверка правила на истории', hxHint: 'Прогоняет подсказку по свечам на истории (около 500 свечей на каждый инструмент и таймфрейм) и вычитает текущий спред. Итог в R: 1R = риск одной сделки. Выборка маленькая, это не обещание прибыли.', hxRun: 'Проверить на истории', hxBusy: 'Проверяю {a} из {b}…', hxDone: 'Готово', hxTot: 'Всего {n} сделок, итог {sum}R после спреда, в среднем {avg}R на сделку, плюсовых {w}%.', hxBad: 'Правило на этих данных в минусе после спреда. Входить по нему на этих таймфреймах не стоит.', hxOk: 'На этих данных правило в плюсе после спреда, но выборка маленькая: проверь на демо.', hxNone: 'Сделок нет: сигналов на этой истории не было.', hxNoClosed: 'Закрытых сделок нет (все ещё открыты): вывода сделать нельзя.', hxSp: 'спред {x} п.', lotsAuto: 'авто', nManual: 'Лоты вручную: риск {risk}, это {pct}% счёта. Сотри число, чтобы вернуть расчёт.', nManualBig: 'Риск больше заданного ({want}).', openIn: 'Открываю позицию в cTrader…', openOk: 'cTrader открыл позицию. Сверни панель (потяни вниз), чтобы увидеть её.', openFail: 'cTrader не открыл позицию: {e}', actT: 'Активность рынка', actNote: 'Тиковый объём свечей M1: сколько котировок пришло за минуту. Это не лоты, но показывает, жив ли рынок. Брокер реальных объёмов и заявок других участников не отдаёт.', actQuiet: 'Тихо', actNormal: 'Обычно', actBusy: 'Оживлённо', actHot: 'Очень активно', actVs: '{x}× от обычного', actSpeed: 'Тики: {r} в сек, {k}× к минуте', actLoad: 'Считаю…', actNone: 'Нет данных по минутным свечам', scStop: 'Закрыть всё и остановить', scClose: 'Закрыть', bv_cols: 'Две колонки', bv_depth: 'Глубина', bv_profile: 'Профиль', bv_heat: 'Тепло', bv_foot: 'Кластеры', bv_press: 'Давление', secShort: 'с',
    srcBroker: 'Источник: стакан брокера, заявки с cTrader ({n} ур.). Объём в лотах.', srcQuotes: 'cTrader заявки не присылает. Показано по котировкам: сколько секунд цена стояла на уровне. Это след цены, а не лимитные заявки.',
    bkBuy: 'Покупка', bkSell: 'Продажа', bkPoc: 'Больше всего времени/объёма: {p}', bkZone: 'Зона 70% подсвечена', bkPress: 'Покупатели {b}% · продавцы {s}%',
    bkPressB: 'Объём заявок на 10 уровнях под ценой против объёма над ценой.', bkPressQ: 'Тики вверх против тиков вниз за окно. Это движение цены, а не заявки.', bkFoot: 'В клетке: тики вниз × тики вверх на этом уровне. Столбцы: от старых к новым.', bkHeat: 'Столбцы: время слева направо, строки: цены. Ярче: дольше стояла цена (или больше заявок).', bkNoData: 'Жду котировки…', bkNoMove: 'Цена пока не двигалась: считать нечего.', nearLead: 'Почти сигнал: не хватает одного условия.', sSoft: 'Мягкий режим подсказки: тренд до 20 свечей, отход цены до 3 размахов. Сигналов больше, ложных тоже', btCmp: 'Для сравнения, {mode}: сигналов {n}, итог {sum} R.', modeStrict: 'строгий режим', modeSoft: 'мягкий режим', rHtf: 'Старший таймфрейм {tf} смотрит в другую сторону.', rCandleUp: 'Последняя свеча падающая. Жди растущую свечу.', rCandleDown: 'Последняя свеча растущая. Жди падающую свечу.',
    rFew: 'Мало свечей для расчёта.', rErr: 'cTrader не отдал свечи: {msg}', sigStop: 'Поставить стоп по свечам: {n} п.', atr: 'размах',
    sigNote: 'Правило: EMA 20/50, ATR 14, стоп за минимум или максимум 10 свечей. Это индикатор, а не прогноз и не гарантия.',
    tEntry: 'Вход', tPos: 'Позиции', tDay: 'День', tSet: 'Настройки',
    risk: 'Риск на сделку', stop: 'Стоп, пунктов', take: 'Цель', trail: 'Трейлинг-стоп',
    volume: 'Объём, лот', riskMoney: 'Риск', target: 'Цель',
    market: 'Рынок', limit: 'Лимит', stopOrd: 'Стоп-ордер', entryPh: 'Цена входа',
    buy: 'КУПИТЬ', sell: 'ПРОДАТЬ', again: 'Нажми ещё раз',
    positions: 'Открытые позиции', manTitle: 'Добавить позицию вручную', manHint: 'Если cTrader не показал позицию панели: выбери её инструмент на вкладке «Вход», введи ID (виден в cTrader в позиции), сторону и лоты.', manSell: 'Продажа', manBuy: 'Покупка', manAdd: 'Добавить', manSymNow: 'Инструмент: {s}', manSymNone: 'Сначала выбери инструмент на вкладке «Вход».', manBad: 'Проверь ID и лоты.', manDone: 'Позиция добавлена.', pending: 'Отложенные ордера', noPos: 'Позиций нет', closeAll: 'Закрыть все позиции',
    be: 'Безубыток', close: 'Закрыть', trailBtn: 'Трейл', edit: 'Стоп / цель', save: 'Сохранить', cancel: 'Отменить',
    dayResult: 'Результат дня', closed: 'Закрыто', floating: 'Плавающий', trades: 'Сделок', winLoss: 'Плюс / минус',
    dayLimit: 'Дневной лимит убытка', refresh: 'Обновить',
    sLang: 'Язык', sDayLimit: 'Дневной лимит, % от баланса', sBlock: 'Закрывать вход с панели при достижении лимита',
    sMaxLots: 'Максимум лотов на сделку', sBeOffset: 'Запас безубытка, пунктов', sConfirm: 'Подтверждать вход вторым нажатием',
    sAllowLive: 'Разрешить торговлю на реальном счёте', sFavs: 'Избранные инструменты', sFavsHint: 'Кнопки быстрого выбора на вкладке «Вход» и строки сканера.',
    beta: 'ТЕСТ', betaNote: 'Тестовая версия {v}. Панель в разработке, возможны ошибки. Проверяй объём, стоп и цель каждой сделки в самом cTrader. Только для демо-счетов.', diag: 'Диагностика', diagCopy: 'Скопировать диагностику', copied: 'Скопировано', copyFail: 'Не скопировалось, сделай скриншот', nNoSymbols: 'cTrader не передал список инструментов. Пришли диагностику.', none: 'нет', pips: 'п.', byPrice: 'по цене', spread: 'спред',
    connecting: 'Подключаюсь к cTrader…', noHost: 'Нет связи с cTrader. Эту страницу нужно открывать как плагин внутри cTrader.',
    simBtn: 'Посмотреть в режиме просмотра', simMode: 'просмотр, без торговли', online: 'на связи',
    nBelowMin: 'Стоп {sl} п. слишком широкий для твоего риска {want}: даже минимальный лот {lots} рискует {risk}. Выбери одно из двух.',
    fitStop: 'Сузить стоп до {n} п. (риск останется {want})', useMin: 'Войти лотом {lots}: риск {risk}, это {pct} % счёта', nMinForced: 'Минимальный лот: риск {risk}, это {pct} % счёта. Больше, чем ты задал.',
    stopSet: 'Стоп поставлен: {n} п. Объём пересчитан.', stopOn: '✓ Стоп по свечам стоит: {n} п.',
    nMaxLots: 'Объём ограничен настройкой «максимум лотов».', nMaxSym: 'Объём ограничен максимумом инструмента.',
    nNoConv: 'Не удалось пересчитать валюту инструмента в валюту счёта. Вход закрыт.',
    nNoQuote: 'Жду цену…', nClosed: 'Рынок по инструменту закрыт.',
    nLive: 'Реальный счёт. Вход с панели выключен.', allowBtn: 'Разрешить вход на реальном счёте',
    nLiveOn: 'РЕАЛЬНЫЙ СЧЁТ · сделки настоящими деньгами',
    sAcct: 'Этот счёт ты назвал: {type}', acctDemo: 'демо', acctLive: 'реальный', acctChange: 'Изменить',
    pickTitle: 'Инструменты', pickPh: 'Поиск: EURUSD, золото, евро, nasdaq', cFav: '★ Избранное', cAll: 'Все', cFx: 'Валюты', cMet: 'Металлы', cIdx: 'Индексы', cCom: 'Сырьё', cCry: 'Крипта', cOther: 'Другое',
    pickNone: 'Ничего не найдено. Попробуй название как в cTrader или слово: золото, нефть, евро, биткоин.', pickMore: 'Показаны первые {n}. Уточни поиск.', pickFavEmpty: 'Избранное пусто. Открой «Все» и нажми ☆ у нужных инструментов.', pickGone: 'нет у брокера под этим именем', pickHow: 'Строка открывает инструмент. Звезда добавляет в избранное или убирает. Стрелка поднимает выше.',
    setFavBtn: 'Выбрать инструменты', tpHint: 'Суммы под кнопками: прибыль при цели для текущего объёма, без комиссии брокера.',
    nEnvUnknown: 'cTrader не сообщает панели, демо это счёт или реальный. Скажи сам, какой счёт сейчас открыт (баланс {bal}). Вход закрыт, пока не ответишь.', demoOk: 'Демо-счёт', liveOk: 'Реальный счёт', acctReset: 'Спросить заново', realTag: 'РЕАЛ', realMoney: 'реальные деньги',
    tTrail: 'трейлинг', tpTrailInfo: 'без цели, стоп идёт за ценой', posStale: 'С прошлого сеанса. Стоп мог сдвинуться: точные значения в cTrader.', posFromDeals: 'Найдена по истории сделок. Стоп и цель панель не знает: смотри в cTrader.', posGone: 'Этой позиции в cTrader уже нет. Убрал из списка.',
    nLimit: 'Дневной лимит убытка достигнут. Вход с панели закрыт до завтра.',
    nAssumed: 'Масштаб объёма не подтверждён (нет EURUSD). Проверь первый вход минимальным риском.',
    sent: 'Ордер отправлен: {side} {lots} лота', done: 'Готово', err: 'Ошибка: {msg}',
    needEntry: 'Укажи цену входа', needSl: 'У позиции нет стопа', notInProfit: 'Цена ещё не дошла до безубытка',
    v1Hint: 'Панель показывает свои позиции и те, что нашла в истории сделок за 7 дней. Точные стоп и цель всегда в cTrader.',
    limitOff: 'Лимит выключен', used: 'использовано {pct}%', ofBal: 'от баланса на начало дня',
  },
  en: {
    sigTitle: 'Candle hint', sigBuy: 'BUY', sigSell: 'SELL', sigWait: 'WAIT', sigNone: 'NO DATA', sigLoad: 'Loading candles…',
    chart: 'Chart', chartHint: 'The chart is live: the last candle follows the price. Drag: scroll. Pinch or − / +: zoom. Tap a candle: its prices. The arrows button next to “+” opens the chart full screen.',
    tScalp: 'Scalp', scDom: 'Broker order book', scTape: 'Tape by second', scNoDom: 'cTrader did not send the broker order book to the panel: the ladder is built from ticks.',
    scLad: 'Price ladder', scLadHint: 'Rows stay in place; the sell and buy prices move across them. Grey bar: how many ticks price spent at the level in the chosen time. The ladder shifts only when price nears the edge.', scCenter: 'Centre', lBid: 'sell', lAsk: 'buy', lHi: 'high', lLo: 'low', lAvg: 'avg',
    scRangeT: 'Range over {w}', scMin: 'Low', scAvgL: 'Average', scMax: 'High', scPosLo: 'Price is now near the low of the range.', scPosMid: 'Price is now in the middle of the range.', scPosHi: 'Price is now near the high of the range.', scRangeInfo: 'range {n} pips',
    scOne: 'One-tap entry on this tab', scOneNote: 'A market order goes out at once, with no second tap. Other tabs keep two taps.', oneTap: '1 tap', scTk: '{n} ticks',
    scanTfHint: 'Tap a timeframe to add it to the table or remove it.',
    scDomHint: 'In forex and CFDs the book shows the prices and sizes of the broker’s liquidity providers, not other traders’ orders as on an exchange.',
    scSpreadNow: 'Spread now', scSpreadAvg: 'Spread per minute: average / max', scSpeed: 'Ticks in 10 seconds', scRange: 'Price range per minute',
    scCost: 'A {sp}-pip spread is {pct}% of your {sl}-pip stop. The trade loses that much the moment you enter.', scCostBad: ' Over 30%: with this stop the spread eats the trade.',
    scSum: '{lots} lots · stop {sl} pips · {tp} · risk {risk}', scNoTp: 'no target', scTrailTp: 'trailing, no target', scTpP: 'target {n} pips', scSumHint: 'Risk, stop and target are set on the Entry tab.', scWait: 'Waiting for ticks…', scLevels: 'levels: {n}', pipsShort: 'pips',
    iBt: 'Signals', tScan: 'Scanner', scanTitle: 'Where the signal is now', scanWait: 'Tap Refresh', scanBusy: 'checking {a} of {b}', scanAt: 'updated {t}',
    scanHint: 'Rows are your favourite symbols, columns are timeframes. ▲ buy and ▼ sell by the hint rule, grey arrows show a trend without a signal. Tap a cell to open that symbol on that timeframe. The scanner refreshes on the button.',
    btHead: 'Rule check on history', btNone: '{bars} {tf} candles: no signals.', btStat: '{bars} {tf} candles: {n} signals, {w} reached the {R}R target, {l} hit the stop{o}. Result {sum} R.', btOpen: ', {k} still open',
    btFew: 'Too few signals to rely on.', btNote: 'Spread and slippage are not included. The past does not promise the future.',
    sAlert: 'Sound and message when the hint changes to BUY or SELL', pendStale: 'Placed in an earlier session. It may have filled or been cancelled while the panel was closed: check cTrader.', pendGone: 'This order no longer exists in cTrader. Removed from the list.', pendForget: 'Remove from list',
    iFib: 'Fibonacci', iLv: 'Levels', iAdd: '+ level', iClear: '✕ levels', iAddHint: 'Tap the chart at the price you want', planEntry: 'entry',
    pLimitBuy: 'Buy limit at {p}: fills when price drops to this level.', pLimitSell: 'Sell limit at {p}: fills when price rises to this level.',
    pStopBuy: 'Buy stop at {p}: fills when price rises to this level (breakout up).', pStopSell: 'Sell stop at {p}: fills when price drops to this level (breakout down).',
    pNone: 'Set the entry price: type it, nudge it with − / + or tap the level on the chart.', pInside: 'The entry price is too close to the current price. Move it away.',
    pRuleLimit: 'Limit: below the current price is a buy, above is a sell.', pRuleStop: 'Stop order: above the current price is a buy, below is a sell.',
    rOkBuy: 'Uptrend started {n} bars ago, price is near the average, last candle is bullish.', rOkSell: 'Downtrend started {n} bars ago, price is near the average, last candle is bearish.',
    rFlat: 'No trend: the averages are close. Wait for price to pick a side.', rFlatN: 'No trend: the averages are close ({g} ranges apart, need {m}+). Wait for price to pick a side.', rLateUp: 'Uptrend is {n} bars old, need {max} at most. The start is gone: wait for a pullback or a new reversal.', rLateDown: 'Downtrend is {n} bars old, need {max} at most. The start is gone: wait for a pullback or a new reversal.',
    rStretched: 'Price is {x} ranges from the average, need {max} at most. Wait for a pullback.', sigNear: 'ALMOST', scBook: 'Order book', hxT: 'Rule check on history', hxHint: 'Runs the candle rule on history (about 500 candles per instrument and timeframe) and subtracts the current spread. Result in R: 1R = risk of one trade. Small sample, not a promise of profit.', hxRun: 'Check on history', hxBusy: 'Checking {a} of {b}…', hxDone: 'Done', hxTot: '{n} trades total, result {sum}R after spread, {avg}R per trade on average, {w}% winners.', hxBad: 'On this data the rule loses after spread. Not worth trading on these timeframes.', hxOk: 'On this data the rule is positive after spread, but the sample is small: test on demo.', hxNone: 'No trades: no signals in this history.', hxNoClosed: 'No closed trades (all still open): no conclusion possible.', hxSp: 'spread {x} p.', lotsAuto: 'auto', nManual: 'Manual lots: risk {risk}, that is {pct}% of the account. Clear the number to return to auto.', nManualBig: 'Risk is above the set one ({want}).', openIn: 'Opening the position in cTrader…', openOk: 'cTrader opened the position. Pull the panel down to see it.', openFail: 'cTrader did not open the position: {e}', actT: 'Market activity', actNote: 'Tick volume of M1 candles: how many quotes arrived per minute. Not lots, but shows if the market is alive. The broker does not provide real volumes or other traders\' orders.', actQuiet: 'Quiet', actNormal: 'Normal', actBusy: 'Busy', actHot: 'Very active', actVs: '{x}x of normal', actSpeed: 'Ticks: {r}/s, {k}x vs minute', actLoad: 'Calculating…', actNone: 'No M1 candle data', scStop: 'Close all and stop', scClose: 'Close', bv_cols: 'Two columns', bv_depth: 'Depth', bv_profile: 'Profile', bv_heat: 'Heat', bv_foot: 'Clusters', bv_press: 'Pressure', secShort: 's',
    srcBroker: 'Source: broker order book from cTrader ({n} levels). Volume in lots.', srcQuotes: 'cTrader does not send orders. Shown from quotes: how many seconds price stood at a level. It is price trace, not limit orders.',
    bkBuy: 'Buy', bkSell: 'Sell', bkPoc: 'Most time/volume: {p}', bkZone: '70% zone highlighted', bkPress: 'Buyers {b}% · sellers {s}%',
    bkPressB: 'Order volume on 10 levels below price against volume above price.', bkPressQ: 'Up ticks against down ticks in the window. This is price movement, not orders.', bkFoot: 'In a cell: down ticks × up ticks at that level. Columns: old to new.', bkHeat: 'Columns: time left to right, rows: prices. Brighter: price stood longer (or more orders).', bkNoData: 'Waiting for quotes…', bkNoMove: 'Price has not moved yet: nothing to count.', nearLead: 'Almost a signal: one condition is missing.', sSoft: 'Soft hint mode: trend up to 20 bars, price up to 3 ranges away. More signals, more false ones', btCmp: 'For comparison, {mode}: {n} signals, result {sum} R.', modeStrict: 'strict mode', modeSoft: 'soft mode', rHtf: 'Higher timeframe {tf} points the other way.', rCandleUp: 'Last candle is bearish. Wait for a bullish candle.', rCandleDown: 'Last candle is bullish. Wait for a bearish candle.',
    rFew: 'Not enough candles.', rErr: 'cTrader did not return candles: {msg}', sigStop: 'Set stop from candles: {n} pips', atr: 'range',
    sigNote: 'Rule: EMA 20/50, ATR 14, stop beyond the 10-bar low or high. This is an indicator, not a forecast or a guarantee.',
    tEntry: 'Entry', tPos: 'Positions', tDay: 'Day', tSet: 'Settings',
    risk: 'Risk per trade', stop: 'Stop, pips', take: 'Target', trail: 'Trailing stop',
    volume: 'Volume, lots', riskMoney: 'Risk', target: 'Target',
    market: 'Market', limit: 'Limit', stopOrd: 'Stop order', entryPh: 'Entry price',
    buy: 'BUY', sell: 'SELL', again: 'Tap again',
    positions: 'Open positions', manTitle: 'Add a position manually', manHint: 'If cTrader did not show a position to the panel: pick its instrument on the Entry tab, enter the ID (shown in cTrader), side and lots.', manSell: 'Sell', manBuy: 'Buy', manAdd: 'Add', manSymNow: 'Instrument: {s}', manSymNone: 'Pick an instrument on the Entry tab first.', manBad: 'Check the ID and lots.', manDone: 'Position added.', pending: 'Pending orders', noPos: 'No positions', closeAll: 'Close all positions',
    be: 'Break-even', close: 'Close', trailBtn: 'Trail', edit: 'Stop / target', save: 'Save', cancel: 'Cancel',
    dayResult: 'Day result', closed: 'Closed', floating: 'Floating', trades: 'Trades', winLoss: 'Wins / losses',
    dayLimit: 'Daily loss limit', refresh: 'Refresh',
    sLang: 'Language', sDayLimit: 'Daily limit, % of balance', sBlock: 'Block panel entries when the limit is hit',
    sMaxLots: 'Max lots per trade', sBeOffset: 'Break-even offset, pips', sConfirm: 'Confirm entry with a second tap',
    sAllowLive: 'Allow trading on a live account', sFavs: 'Favourite symbols', sFavsHint: 'Quick-pick buttons on the Entry tab and the scanner rows.',
    beta: 'BETA', betaNote: 'Test build {v}. The panel is in development and may contain errors. Verify the volume, stop and target of every trade in cTrader itself. Demo accounts only.', diag: 'Diagnostics', diagCopy: 'Copy diagnostics', copied: 'Copied', copyFail: 'Copy failed, take a screenshot', nNoSymbols: 'cTrader did not return the symbol list. Send diagnostics.', none: 'none', pips: 'pips', byPrice: 'in price', spread: 'spread',
    connecting: 'Connecting to cTrader…', noHost: 'No connection to cTrader. Open this page as a plugin inside cTrader.',
    simBtn: 'Open preview mode', simMode: 'preview, no trading', online: 'connected',
    nBelowMin: 'A {sl}-pip stop is too wide for your risk of {want}: even the minimum lot {lots} risks {risk}. Pick one of the two.',
    fitStop: 'Narrow the stop to {n} pips (risk stays {want})', useMin: 'Enter with {lots} lots: risk {risk}, that is {pct}% of the account', nMinForced: 'Minimum lot: risk {risk}, that is {pct}% of the account. More than you set.',
    stopSet: 'Stop set: {n} pips. Volume recalculated.', stopOn: '✓ Candle stop is set: {n} pips',
    nMaxLots: 'Volume capped by the "max lots" setting.', nMaxSym: 'Volume capped by the symbol maximum.',
    nNoConv: 'Cannot convert the symbol currency to the account currency. Entry is blocked.',
    nNoQuote: 'Waiting for price…', nClosed: 'Market is closed for this symbol.',
    nLive: 'Live account. Panel entries are off.', allowBtn: 'Allow entries on the live account',
    nLiveOn: 'LIVE ACCOUNT · trades use real money',
    sAcct: 'You named this account: {type}', acctDemo: 'demo', acctLive: 'live', acctChange: 'Change',
    pickTitle: 'Symbols', pickPh: 'Search: EURUSD, gold, euro, nasdaq', cFav: '★ Favourites', cAll: 'All', cFx: 'Forex', cMet: 'Metals', cIdx: 'Indices', cCom: 'Commodities', cCry: 'Crypto', cOther: 'Other',
    pickNone: 'Nothing found. Try the name as in cTrader or a word: gold, oil, euro, bitcoin.', pickMore: 'Showing the first {n}. Narrow the search.', pickFavEmpty: 'No favourites yet. Open All and tap ☆ next to the symbols you want.', pickGone: 'the broker has no symbol with this name', pickHow: 'A row opens the symbol. The star adds it to favourites or removes it. The arrow moves it up.',
    setFavBtn: 'Choose symbols', tpHint: 'Amounts under the buttons: profit at the target for the current volume, before broker commission.',
    nEnvUnknown: 'cTrader does not tell the panel whether this account is demo or live. Tell it yourself which account is open now (balance {bal}). Entries are blocked until you answer.', demoOk: 'Demo account', liveOk: 'Live account', acctReset: 'Ask again', realTag: 'LIVE', realMoney: 'real money',
    tTrail: 'trailing', tpTrailInfo: 'no target, the stop follows price', posStale: 'From an earlier session. The stop may have moved: exact values are in cTrader.', posFromDeals: 'Found in the deal history. The panel does not know its stop and target: check cTrader.', posGone: 'This position no longer exists in cTrader. Removed from the list.',
    nLimit: 'Daily loss limit reached. Panel entries are blocked until tomorrow.',
    nAssumed: 'Volume scale is not confirmed (no EURUSD). Check the first entry with minimal risk.',
    sent: 'Order sent: {side} {lots} lots', done: 'Done', err: 'Error: {msg}',
    needEntry: 'Enter the entry price', needSl: 'The position has no stop', notInProfit: 'Price has not reached break-even yet',
    v1Hint: 'The panel shows its own positions and those found in the last 7 days of deal history. Exact stop and target are always in cTrader.',
    limitOff: 'Limit is off', used: '{pct}% used', ofBal: 'of start-of-day balance',
  },
};

const DEF = {
  lang: 'ru', riskMode: 'pct', riskPct: 1, lotsMan: 0, riskMoney: 50, sl: {}, slDefault: 20, tpMode: 'r', tpR: 2, tpPips: 40,
  otype: 'market', trailing: false, confirm: true, dayLimitPct: 3, blockOnLimit: true, maxLots: 5, beOffset: 1,
  allowLive: false, demoOk: {}, acct: {}, tf: 'M5', chart: true, ind: { ema: true, ema200: false, bb: false, fib: false, lv: false, rsi: false, bt: true }, levels: {}, alert: true, soft: false, domView: 'cols', scOne: true, scanTf: ['M5', 'M15', 'H1', 'H4'], favs: ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'US500', 'NAS100'], last: '',
};

const st = {
  api: null, s: loadSettings(), account: null, symbols: [], sym: null, symCache: new Map(), quotes: new Map(),
  convPath: null, posConv: new Map(), posKey: '', posUnsub: null, depAsset: null, unitsPerVol: 1, calib: {}, positions: [], pending: [], day: null, tab: 'entry',
  sig: null, sigSeq: 0, minKey: '', pickCat: 'all', lad: null, scSlowAt: 0, scCool: 0, ticks: [], depth: null, scWin: 60, chart: null, cb: { key: '', bars: [] }, bt: null, lastSig: null, alerts: 0, scan: { rows: [], running: false, done: 0, total: 0, at: 0, seq: 0 }, armed: null, armTimer: null, unsub: null, res: null, lastError: '', editId: null, busy: false, dirty: false,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem('rp.settings');
    if (raw) { const o = { ...DEF, ...JSON.parse(raw) }; o.ind = { ...DEF.ind, ...(o.ind || {}) }; o.levels = o.levels || {}; return o; }
  } catch (e) { /* хранилище недоступно */ }
  return { ...DEF, sl: {}, ind: { ...DEF.ind }, levels: {} };
}
function saveSettings() {
  try { localStorage.setItem('rp.settings', JSON.stringify(st.s)); } catch (e) { /* хранилище недоступно */ }
}
function t(key, vars) {
  let s = (T[st.s.lang] || T.ru)[key] || T.ru[key] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
function esc(v) { return String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function cur() { return st.account && st.account.currency ? st.account.currency : ''; }
function money(v) { return C.fmtMoney(v, cur()); }
function clean(v) { return Math.round(v * 1e6) / 1e6; }

let toastTimer = null;
function toast(msg, isErr) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'on' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, isErr ? 6000 : 2600);
}
function fail(e) {
  const msg = (e && (e.description || e.message || e.code || e.errorCode)) || String(e);
  st.lastError = 'action: ' + msg;
  toast(t('err', { msg }), true);
  renderDiag();
}

// ---------- Подключение и запуск ----------
function params() {
  try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); }
}

async function start(force) {
  $('app').style.display = 'none';
  $('startup').style.display = 'block';
  $('simBtn').style.display = 'none';
  $('startText').textContent = t('connecting');
  setConn('wait');
  let api = null;
  try { api = await connect({ force }); } catch (e) { st.lastError = String(e && e.message || e); }
  if (!api) {
    setConn('bad');
    $('startText').textContent = t('noHost');
    $('simBtn').textContent = t('simBtn');
    $('simBtn').style.display = 'inline-block';
    return;
  }
  st.api = api;
  try {
    await init();
  } catch (e) {
    setConn('bad');
    $('startText').textContent = t('err', { msg: (e && e.message) || String(e) });
    st.lastError = String(e && e.message || e);
  }
}

function setConn(state) {
  const dot = $('dot');
  dot.className = 'dot' + (state === 'ok' ? ' ok' : state === 'bad' ? ' bad' : state === 'sim' ? ' sim' : '');
  $('connText').textContent = state === 'ok' ? t('online') : state === 'sim' ? t('simMode') : state === 'bad' ? '' : '…';
}

function firstQuote(id, ms) {
  return new Promise((resolve) => {
    let done = false; let un = null;
    const finish = (v) => { if (done) return; done = true; clearTimeout(timer); try { if (un) un(); } catch (e) { /* подписки уже нет */ } resolve(v); };
    const timer = setTimeout(() => finish(null), ms);
    try {
      un = st.api.subscribe([id], (q) => { if (q && !q.error && q.bid > 0) finish(q.bid); });
      if (done && un) un();
    } catch (e) { finish(null); }
  });
}

async function calibrate() {
  const api = st.api;
  if (api.proto === 'sim') { st.unitsPerVol = 1; st.calib = { sim: true }; return; }
  const eur = st.symbols.find((s) => s.name === 'EURUSD') || st.symbols.find((s) => /^EURUSD/i.test(s.name));
  let lot = null, bid = null;
  if (eur) {
    try { lot = (await api.symbol(eur.id)).lotSize; } catch (e) { /* без калибровки */ }
    bid = await firstQuote(eur.id, 5000);
  }
  const det = C.detectScales({ eurusdLotSize: lot, eurusdBid: bid });
  st.unitsPerVol = det.unitsPerVol != null ? det.unitsPerVol : (api.proto === 'v1' ? 0.01 : 1);
  if (det.priceScale != null) api.priceScale = det.priceScale;
  else if (api.proto === 'v2') api.priceScale = 1;
  st.calib = { eurusdLotSize: lot, eurusdBidRaw: bid, unitsPerVol: st.unitsPerVol, priceScale: api.priceScale, assumed: det.unitsPerVol == null };
}

function findDepAsset() {
  if (st.account.depositAssetId != null) return st.account.depositAssetId;
  const c = (st.account.currency || '').toUpperCase();
  if (!c) return null;
  const a = st.symbols.find((s) => s.name.length === 6 && s.name.toUpperCase().startsWith(c) && s.baseAssetId != null);
  if (a) return a.baseAssetId;
  const b = st.symbols.find((s) => s.name.length === 6 && s.name.toUpperCase().endsWith(c) && s.quoteAssetId != null);
  return b ? b.quoteAssetId : null;
}

async function init() {
  const api = st.api;
  st.account = await api.account();
  st.symbols = await api.symbols();
  for (const x of st.symbols) x.info = symbolInfo(x.name, x.desc);
  await calibrate();
  st.depAsset = findDepAsset();
  api.onExec(onExec);
  if (api.restorePending) { try { const raw = localStorage.getItem('rp.pend.' + acctKey()); if (raw) api.restorePending(JSON.parse(raw)); } catch (e) { /* нет сохранённых */ } }
  if (api.restorePositions && acctKey() !== 'unknown') { try { const raw = localStorage.getItem('rp.pos.' + acctKey()); if (raw) api.restorePositions(JSON.parse(raw)); } catch (e) { /* нет сохранённых */ } }
  syncPositions(true);
  $('startup').style.display = 'none';
  $('app').style.display = 'block';
  setConn(api.proto === 'sim' ? 'sim' : 'ok');
  applyLang();
  bindOnce();
  fillForm();
  renderAccount();
  const wanted = [qSymbol, st.s.last, ...st.s.favs].filter(Boolean);
  let pick = null;
  for (const name of wanted) { pick = st.symbols.find((s) => s.name.toUpperCase() === name.toUpperCase()); if (pick) break; }
  if (!pick) pick = st.symbols[0];
  if (pick) await selectSymbol(pick.id); else compute();
  refreshDay();
  setInterval(tick, 2500);
  setInterval(() => { refreshAccount(); }, 5000);
  setInterval(() => { refreshDay(); }, 20000);
  setInterval(() => { if (!document.hidden) refreshSignal(); }, 20000);
  renderDiag();
}

// ---------- Инструмент и котировки ----------
async function selectSymbol(id) {
  if (st.unsub) { try { st.unsub(); } catch (e) { /* подписки уже нет */ } st.unsub = null; }
  st.sym = null; st.res = null; disarm();
  st.s.lotsMan = 0; { const lm = $('lotsMan'); if (lm) lm.value = ''; }   // ручные лоты не переносятся на другой инструмент
  closePick();
  let d;
  try {
    d = st.symCache.get(id) || await st.api.symbol(id);
  } catch (e) { fail(e); return; }
  const light = st.symbols.find((s) => s.id === id);
  if (d.quoteAssetId == null && light) d.quoteAssetId = light.quoteAssetId;
  if (d.baseAssetId == null && light) d.baseAssetId = light.baseAssetId;
  st.symCache.set(id, d);
  st.sym = d;
  st.convPath = C.findConvPath(st.symbols, d.quoteAssetId, st.depAsset);
  const ids = [id];
  if (st.convPath) for (const h of st.convPath) if (!ids.includes(h.symbolId)) ids.push(h.symbolId);
  st.unsub = st.api.subscribe(ids, onQuote);
  st.s.last = d.name; saveSettings();
  $('entryPrice').value = ''; st.addLevel = false; renderInd();
  st.ticks = []; st.depth = null; st.depthHist = []; st.lad = null; st.scSlowAt = 0;
  $('symBtn').textContent = d.name;
  $('slPips').value = st.s.sl[d.name] != null ? st.s.sl[d.name] : st.s.slDefault;
  $('bid').textContent = '—'; $('ask').textContent = '—'; $('spread').textContent = '';
  renderFavs();
  compute();
  renderDiag();
  refreshSignal();
}

function onQuote(q) {
  if (!q || q.error) return;
  const sc = st.api.priceScale || 1;
  const prev = st.quotes.get(q.symbolId) || {};
  st.quotes.set(q.symbolId, { bid: q.bid > 0 ? q.bid / sc : prev.bid, ask: q.ask > 0 ? q.ask / sc : prev.ask });
  if (st.sym && q.symbolId === st.sym.id && q.bid > 0) tickChart(q.bid / sc);
  if (st.sym && q.symbolId === st.sym.id) {
    const cur = st.quotes.get(q.symbolId); const last = st.ticks[st.ticks.length - 1];
    if (cur && cur.bid > 0 && cur.ask > 0 && (!last || last.bid !== cur.bid || last.ask !== cur.ask)) { st.ticks.push({ t: Date.now(), bid: cur.bid, ask: cur.ask }); if (st.ticks.length > 3000) st.ticks.splice(0, 500); }
    if (q.depth) { st.depth = { at: Date.now(), rows: q.depth }; pushDepthSnap(q.depth); }
  }
  if (!st.dirty) { st.dirty = true; requestAnimationFrame(() => { st.dirty = false; compute(); }); }
}

function mid(id) {
  const q = st.quotes.get(id);
  if (!q) return null;
  if (q.bid > 0 && q.ask > 0) return (q.bid + q.ask) / 2;
  return q.bid > 0 ? q.bid : (q.ask > 0 ? q.ask : null);
}

function conv() {
  if (st.convPath == null) return null;
  if (st.convPath.length === 0) return 1;
  const mids = new Map();
  for (const h of st.convPath) mids.set(h.symbolId, mid(h.symbolId));
  return C.convRate(st.convPath, mids);
}

// ---------- Подсказка по свечам ----------
async function refreshSignal() {
  const sym = st.sym; if (!sym || !st.api || !st.api.bars) return;
  const tf = G.TF_LIST.includes(st.s.tf) ? st.s.tf : 'M5';
  const seq = ++st.sigSeq;
  if (!st.sig || st.sig.symId !== sym.id || st.sig.tf !== tf) { st.sig = { symId: sym.id, tf, loading: true }; renderSignal(); feedChart(sym, tf, null); }
  let bars = null, higher = null, err = '';
  try { bars = await st.api.bars(sym.id, tf, 160); } catch (e) { err = String((e && (e.message || e.code)) || e); }
  if (bars && bars.length) { try { higher = await st.api.bars(sym.id, G.TF_HIGHER[tf], 120); } catch (e) { higher = null; } }
  if (seq !== st.sigSeq || !st.sym || st.sym.id !== sym.id) return;
  if (bars && bars.length) feedChart(sym, tf, bars);
  const q = st.quotes.get(sym.id) || {};
  const res = bars && bars.length ? G.analyze({ bars, higher, sym, ask: q.ask, bid: q.bid, soft: !!st.s.soft }) : null;
  st.sig = { symId: sym.id, tf, res, err, at: Date.now(), count: bars ? bars.length : 0 };
  const sk = sym.id + '|' + tf; const now = res ? res.state : null;
  if (st.lastSig && st.lastSig.key === sk && (now === 'buy' || now === 'sell') && now !== st.lastSig.state) signalAlert(sym, tf, now);
  if (now) st.lastSig = { key: sk, state: now };
  renderSignal(); renderDiag();
}
function renderSignal() {
  const tf = G.TF_LIST.includes(st.s.tf) ? st.s.tf : 'M5';
  renderBt();
  document.documentElement.setAttribute('data-sig', st.sig && st.sig.res && (st.sig.res.state === 'buy' || st.sig.res.state === 'sell') ? st.sig.res.state : 'wait');
  $('tfChips').innerHTML = G.TF_LIST.map((x) => '<button class="chip' + (x === tf ? ' on' : '') + '" data-v="' + x + '">' + x + '</button>').join('');
  $('chartTf').innerHTML = $('tfChips').innerHTML;
  $('chartTitle').textContent = (st.sym ? st.sym.name : '') + ' · ' + tf;
  requestAnimationFrame(() => { const b = $('sigBadge'); $('chartSig').className = b.className; $('chartSig').textContent = b.textContent; });
  const badge = $('sigBadge'), text = $('sigText'), stop = $('sigStop'), meta = $('sigMeta');
  const sg = st.sig; stop.style.display = 'none'; meta.textContent = '';
  if (!sg || sg.loading) { badge.className = 'badge wait'; badge.textContent = '…'; text.textContent = t('sigLoad'); return; }
  const r = sg.res;
  if (!r) { badge.className = 'badge wait'; badge.textContent = t('sigNone'); text.textContent = sg.err ? t('rErr', { msg: sg.err }) : t('rFew'); return; }
  const arrow = (d) => (d === 'up' ? '↑' : d === 'down' ? '↓' : d === 'flat' ? '→' : '?');
  meta.textContent = sg.tf + ' ' + arrow(r.dir) + ' · ' + G.TF_HIGHER[sg.tf] + ' ' + arrow(r.htf) + (r.atrPips != null ? ' · ' + t('atr') + ' ' + Math.round(r.atrPips) + ' ' + t('pips') : '');
  badge.className = 'badge ' + (r.state === 'buy' ? 'buy' : r.state === 'sell' ? 'sell' : 'wait');
  badge.textContent = r.state === 'buy' ? t('sigBuy') : r.state === 'sell' ? t('sigSell') : r.state === 'wait' ? t('sigWait') : t('sigNone');
  const up = r.dir === 'up'; const n = r.crossAgo != null ? r.crossAgo : '100+';
  const num = (v) => (Math.round(v * 10) / 10).toString().replace('.', st.s.lang === 'en' ? '.' : ',');
  const line = (code) => ({
    ok: t(up ? 'rOkBuy' : 'rOkSell', { n }), flat: r.gapAtr != null && r.gapAtr < G.FLAT_ATR ? t('rFlatN', { g: num(r.gapAtr), m: num(G.FLAT_ATR) }) : t('rFlat'),
    late: t(up ? 'rLateUp' : 'rLateDown', { n, max: r.maxFresh }), stretched: t('rStretched', { x: num(r.stretchAtr), max: r.maxStretch }),
    htf: t('rHtf', { tf: G.TF_HIGHER[sg.tf] }), candle: t(up ? 'rCandleUp' : 'rCandleDown'), few: t('rFew'),
  }[code] || code);
  if (r.near) badge.textContent = t('sigNear');
  text.textContent = (r.near ? t('nearLead') + ' ' : '') + r.reasons.map(line).join(' ');
  if (r.stopPips > 0) { stop.style.display = 'block'; stop.textContent = t('sigStop', { n: r.stopPips }); stop.setAttribute('data-n', String(r.stopPips)); }
}

// ---------- График ----------
window.__rpChart = () => (st.chart ? { ...st.chart.state(), key: st.cb.key, history: st.cb.more || 0 } : null);
function curTf() { return G.TF_LIST.includes(st.s.tf) ? st.s.tf : 'M5'; }
function ensureChart() {
  if (!st.chart) st.chart = createChart($('chart'), { emptyText: () => t('sigLoad'), ind: () => st.s.ind, onTap: chartTap });
  return st.chart;
}
function mergeBars(a, b) {
  const m = new Map(); for (const x of a) m.set(x.t, x); for (const x of b) m.set(x.t, x);
  return Array.from(m.values()).sort((x, y) => x.t - y.t);
}
function showChart() { if (!st.sym) return; ensureChart().setData(st.cb.bars, st.sym.digits, st.cb.key); }
function feedChart(sym, tf, bars) {
  const key = sym.id + '|' + tf;
  if (st.cb.key !== key) { st.cb = { key, bars: [], more: 0 }; if (st.chart) st.chart.setMarks([]); }
  if (bars && bars.length) {
    const first = !st.cb.bars.length;
    st.cb.bars = mergeBars(st.cb.bars, bars.map((b) => ({ ...b })));
    if (first) loadChartHistory(sym, tf, key, 500);
  }
  showChart(); chartLines();
}
// История для прокрутки влево: отдельным запросом, чтобы подсказка не ждала.
async function loadChartHistory(sym, tf, key, count) {
  if (st.cb.loading || st.cb.more >= count) return;
  st.cb.loading = true;
  try {
    const more = await st.api.bars(sym.id, tf, count);
    if (st.cb.key === key && more && more.length) { st.cb.bars = mergeBars(more.map((b) => ({ ...b })), st.cb.bars); st.cb.more = count; showChart(); }
  } catch (e) { /* остаёмся с тем, что есть */ }
  if (st.cb.key === key) { st.cb.loading = false; runBacktest(sym, tf, key); }
}
// Проверка правила на истории: те же свечи, что на графике.
async function runBacktest(sym, tf, key) {
  const htf = G.TF_HIGHER[tf]; const n = st.cb.bars.length;
  let higher = null;
  try { higher = await st.api.bars(sym.id, htf, Math.min(600, Math.ceil(n * G.TF_MIN[tf] / G.TF_MIN[htf]) + 90)); } catch (e) { higher = null; }
  if (st.cb.key !== key) return;
  const R = st.s.tpMode === 'r' && st.s.tpR > 0 ? st.s.tpR : 2;
  let res = null, other = null; const bt = (soft) => G.backtest({ bars: st.cb.bars, higher, sym, tfMin: G.TF_MIN[tf], htfMin: G.TF_MIN[htf], R, soft });
  try { res = bt(!!st.s.soft); other = bt(!st.s.soft); } catch (e) { st.lastError = 'backtest: ' + String(e && e.message || e); }
  st.bt = { key, tf, res, other }; renderBt();
  if (st.chart && res) st.chart.setMarks(res.trades);
}
function fmtR(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + clean(Math.abs(v)).toFixed(1).replace('.0', ''); }
function renderBt() {
  const el = $('btLine'); const b = st.bt;
  if (!b || !b.res || !st.sym || b.key !== st.sym.id + '|' + curTf()) { el.className = ''; el.textContent = ''; return; }
  const r = b.res; const sum = (r.totalR > 0 ? '+' : r.totalR < 0 ? '−' : '') + clean(Math.abs(r.totalR)).toFixed(1).replace('.0', '');
  const line = r.n ? t('btStat', { bars: r.bars, tf: b.tf, n: r.n, R: clean(r.R), w: r.wins, l: r.losses, o: r.open ? t('btOpen', { k: r.open }) : '', sum }) : t('btNone', { bars: r.bars, tf: b.tf });
  el.className = 'on';
  el.innerHTML = '<b>' + esc(t('btHead')) + '.</b> ' + esc(line) + (r.n && r.n < 10 ? ' ' + esc(t('btFew')) : '') + (b.other ? ' ' + esc(t('btCmp', { mode: t(st.s.soft ? 'modeStrict' : 'modeSoft'), n: b.other.n, sum: fmtR(b.other.totalR) })) : '') + ' <span style="color:var(--mut)">' + esc(t('btNote')) + '</span>';
}

// ---------- Оповещение о смене подсказки ----------
let actx = null;
function unlockAudio() { try { if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); } if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { /* звука не будет */ } }
document.addEventListener('pointerdown', unlockAudio, { passive: true });
function beep(up) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime;
    [0, 0.2].forEach((d, k) => { const o = actx.createOscillator(); const g = actx.createGain(); o.frequency.value = up ? (k ? 988 : 740) : (k ? 523 : 698);
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.3, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
      o.connect(g); g.connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.19); });
  } catch (e) { /* звука не будет */ }
}
function signalAlert(sym, tf, state) {
  if (!st.s.alert || !sym) return;
  st.alerts++; beep(state === 'buy');
  try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) { /* вибрации нет */ }
  toast(sym.name + ' ' + tf + ': ' + t(state === 'buy' ? 'sigBuy' : 'sigSell'));
}
window.__rpAlert = (state) => signalAlert(st.sym, curTf(), state);

// ---------- Сканер избранного ----------
function scanTfs() { const v = Array.isArray(st.s.scanTf) ? G.TF_LIST.filter((x) => st.s.scanTf.includes(x)) : []; return v.length ? v : ['M5', 'M15', 'H1', 'H4']; }
async function runScan() {
  const sc = st.scan; if (sc.running || !st.api || !st.api.bars) return;
  const run = ++sc.seq; sc.running = true; sc.again = false;
  const tfs = scanTfs(); const load = [...new Set(tfs.concat(tfs.map((x) => G.TF_HIGHER[x])))];
  const syms = st.s.favs.map((n) => st.symbols.find((s) => s.name.toUpperCase() === n.toUpperCase())).filter(Boolean).slice(0, 12);
  sc.rows = syms.map((s) => ({ id: s.id, name: s.name, cells: {}, busy: true })); sc.done = 0; sc.total = syms.length * load.length; renderScan();
  for (const row of sc.rows) {
    let d = null; try { d = st.symCache.get(row.id) || await st.api.symbol(row.id); } catch (e) { d = null; }
    const cache = {};
    for (const tf of load) {
      if (d) { try { cache[tf] = await st.api.bars(row.id, tf, 160); } catch (e) { cache[tf] = null; } }
      sc.done++; if (run === sc.seq) renderScanInfo();
    }
    for (const tf of tfs) { const bars = cache[tf]; let r = null; try { r = bars && bars.length ? G.analyze({ bars, higher: cache[G.TF_HIGHER[tf]], sym: d, soft: !!st.s.soft }) : null; } catch (e) { r = null; } row.cells[tf] = r ? { state: r.state, dir: r.dir } : { state: 'none' }; }
    row.busy = false; renderScan();
  }
  sc.running = false; sc.at = Date.now(); renderScan();
  if (sc.again) runScan();
}
// Проверка правила на истории с учётом спреда: M1, M5, M15 по избранным инструментам.
function spreadOf(id, pip) {
  return new Promise((resolve) => {
    const q0 = st.quotes.get(id); if (q0 && q0.bid > 0 && q0.ask > q0.bid) { resolve((q0.ask - q0.bid) / pip); return; }
    let done = false, un = null; const fin = (v) => { if (done) return; done = true; try { if (un) un(); } catch (e) { /* уже снята */ } resolve(v); };
    try { un = st.api.subscribe([id], (q) => { if (q && !q.error && q.bid > 0 && q.ask > 0) fin((q.ask - q.bid) / pip / (st.api.priceScale > 1 ? st.api.priceScale : 1)); }); } catch (e) { fin(null); }
    setTimeout(() => fin(null), 2500);
  });
}
async function runHistoryCheck() {
  const hx = st.hx || (st.hx = { running: false }); if (hx.running || !st.api || !st.api.bars) return; hx.running = true;
  const tfs = ['M1', 'M5', 'M15'];
  const syms = st.s.favs.map((n) => st.symbols.find((s) => s.name.toUpperCase() === n.toUpperCase())).filter(Boolean).slice(0, 8);
  const R = st.s.tpMode === 'r' && st.s.tpR > 0 ? st.s.tpR : 2;
  const rows = []; let done = 0; const total = syms.length * tfs.length; let N = 0, SUM = 0, W = 0, L = 0;
  for (const s of syms) {
    let d = null; try { d = st.symCache.get(s.id) || await st.api.symbol(s.id); } catch (e) { d = null; }
    const row = { name: s.name, cells: {}, sp: null };
    if (d) {
      const pip = C.pipSize(d); row.sp = await spreadOf(s.id, pip);
      for (const tf of tfs) {
        done++; $('hxInfo').textContent = t('hxBusy', { a: done, b: total });
        try {
          const htf = G.TF_HIGHER[tf];
          const bars = await st.api.bars(s.id, tf, 500);
          let higher = null; try { higher = await st.api.bars(s.id, htf, Math.min(600, Math.ceil(500 * G.TF_MIN[tf] / G.TF_MIN[htf]) + 90)); } catch (e) { higher = null; }
          const b = G.backtest({ bars, higher, sym: d, tfMin: G.TF_MIN[tf], htfMin: G.TF_MIN[htf], R, soft: false, spreadPips: row.sp || 0 });
          row.cells[tf] = { n: b.n, r: b.totalR }; N += b.n; SUM += b.totalR; W += b.wins; L += b.losses;
        } catch (e) { row.cells[tf] = null; }
      }
    } else done += tfs.length;
    rows.push(row);
  }
  hx.running = false; $('hxInfo').textContent = t('hxDone');
  const cell = (c) => c ? (c.n ? '<span class="' + (c.r > 0 ? 'up' : c.r < 0 ? 'dn' : '') + '">' + esc(fmtR(c.r)) + ' (' + c.n + ')</span>' : '<span>·</span>') : '<span>—</span>';
  const closed = W + L; const avg = N ? SUM / N : 0;
  const verdict = !N ? t('hxNone') : !closed ? t('hxNoClosed') : SUM > 0 ? t('hxOk') : t('hxBad');
  $('hxBody').innerHTML = '<div class="hxgrid"><span></span>' + tfs.map((x) => '<span class="hd">' + x + '</span>').join('')
    + rows.map((r) => '<b>' + esc(r.name) + '<small> ' + (r.sp != null ? esc(t('hxSp', { x: clean(r.sp).toFixed(1) })) : '') + '</small></b>' + tfs.map((tf) => cell(r.cells[tf])).join('')).join('') + '</div>'
    + '<div class="hint" style="margin-top:8px"><b>' + esc(N ? t('hxTot', { n: N, sum: fmtR(SUM), avg: fmtR(Math.round(avg * 100) / 100), w: closed ? Math.round(W / closed * 100) : 0 }) : '') + '</b> ' + esc(verdict) + '</div>';
}
function renderScanInfo() {
  const sc = st.scan; const two = (n) => String(n).padStart(2, '0'); const d = new Date(sc.at);
  $('scanInfo').textContent = sc.running ? t('scanBusy', { a: sc.done, b: sc.total }) : (sc.at ? t('scanAt', { t: two(d.getHours()) + ':' + two(d.getMinutes()) }) : t('scanWait'));
  $('scanRun').textContent = t('refresh'); $('scanRun').disabled = sc.running;
}
function renderScan() {
  const sc = st.scan; renderScanInfo();
  const cell = (row, tf) => {
    const c = row.cells[tf];
    if (!c) return '<button disabled>' + (row.busy ? '…' : '·') + '</button>';
    const txt = c.state === 'buy' ? '▲' : c.state === 'sell' ? '▼' : c.state === 'wait' ? (c.dir === 'up' ? '↑' : c.dir === 'down' ? '↓' : '→') : '·';
    return '<button class="' + (c.state === 'buy' ? 'buy' : c.state === 'sell' ? 'sell' : '') + '" data-id="' + row.id + '" data-tf="' + tf + '">' + txt + '</button>';
  };
  const tfs = scanTfs();
  $('scanTfs').innerHTML = G.TF_LIST.map((x) => '<button class="chip' + (tfs.includes(x) ? ' on' : '') + '" data-v="' + x + '">' + x + '</button>').join('');
  $('scanGrid').style.gridTemplateColumns = (tfs.length > 5 ? '2.2fr' : '1.7fr') + ' repeat(' + tfs.length + ',1fr)'; $('scanGrid').className = tfs.length > 5 ? 'many' : '';
  $('scanGrid').innerHTML = sc.rows.length ? '<span></span>' + tfs.map((x) => '<span class="hd">' + x + '</span>').join('')
    + sc.rows.map((row) => '<button class="nm" data-id="' + row.id + '">' + esc(row.name) + '</button>' + tfs.map((tf) => cell(row, tf)).join('')).join('') : '';
}

function tickChart(bid) {
  $('chartPx').textContent = st.sym ? C.fmtPrice(bid, st.sym.digits) : '';
  const cb = st.cb; const tf = curTf();
  if (!st.chart || !cb.bars.length || !st.sym || cb.key !== st.sym.id + '|' + tf) return;
  const step = G.TF_MIN[tf] * 60000; const last = cb.bars[cb.bars.length - 1]; const k = Math.floor((Date.now() - last.t) / step);
  if (k >= 1) { if (k <= 3) cb.bars.push({ t: last.t + k * step, o: bid, h: bid, l: bid, c: bid }); }
  else { last.c = bid; if (bid > last.h) last.h = bid; if (bid < last.l) last.l = bid; }
  st.chart.setData(cb.bars, st.sym.digits, cb.key); st.chart.setLast(bid);
}
// Сторона отложенного ордера следует из его типа и цены относительно рынка.
function pendingSide() {
  if (st.s.otype === 'market' || !st.sym) return null;
  const e = numVal('entryPrice'); const q = st.quotes.get(st.sym.id);
  if (!(e > 0) || !q || !(q.bid > 0) || !(q.ask > 0)) return null;
  if (st.s.otype === 'limit') return e < q.bid ? 'buy' : (e > q.ask ? 'sell' : 'inside');
  return e > q.ask ? 'buy' : (e < q.bid ? 'sell' : 'inside');
}
function chartLines() {
  if (!st.chart || !st.sym) return;
  const lines = [];
  for (const p of (st.s.levels[st.sym.name] || [])) lines.push({ price: p, kind: 'user', text: '' });
  for (const p of st.positions) {
    if (p.symbolId !== st.sym.id) continue;
    if (p.entry > 0) lines.push({ price: p.entry, kind: 'entry', text: (p.side === 'buy' ? '▲ ' : '▼ ') + C.fmtLots(p.lots) });
    if (p.sl > 0) lines.push({ price: p.sl, kind: 'sl', text: 'SL' });
    if (p.tp > 0) lines.push({ price: p.tp, kind: 'tp', text: 'TP' });
  }
  if (st.s.otype !== 'market') {
    const e = numVal('entryPrice'); const side = pendingSide();
    if (e > 0) lines.push({ price: e, kind: 'plan', text: t('planEntry') + (side === 'buy' ? ' ▲' : side === 'sell' ? ' ▼' : '') });
    if (e > 0 && (side === 'buy' || side === 'sell')) {
      const slP = numVal('slPips'); const lv = C.levels({ side, entry: e, slPips: slP, tpPips: tpPips(slP), sym: st.sym });
      if (lv.sl > 0) lines.push({ price: lv.sl, kind: 'sl', text: 'SL' });
      if (lv.tp > 0) lines.push({ price: lv.tp, kind: 'tp', text: 'TP' });
    }
  }
  st.chart.setLines(lines);
}
function chartTap(price) {
  if (!st.sym) return false;
  if (st.addLevel) {
    const k = st.sym.name; const arr = st.s.levels[k] || (st.s.levels[k] = []);
    arr.push(C.roundPrice(price, st.sym.digits)); if (arr.length > 12) arr.shift();
    st.addLevel = false; saveSettings(); renderInd(); chartLines(); return true;
  }
  if (st.s.otype !== 'market') { $('entryPrice').value = C.fmtPrice(price, st.sym.digits); disarm(); compute(); return true; }
  return false;
}
function renderInd() {
  const I = st.s.ind; const mine = st.sym && (st.s.levels[st.sym.name] || []).length;
  const chip = (k, label) => '<button class="chip' + (I[k] ? ' on' : '') + '" data-k="' + k + '">' + esc(label) + '</button>';
  $('indChips').innerHTML = chip('ema', 'EMA 20/50') + chip('ema200', 'EMA 200') + chip('bb', 'Bollinger') + chip('rsi', 'RSI') + chip('fib', t('iFib')) + chip('lv', t('iLv')) + chip('bt', t('iBt'))
    + '<button class="chip' + (st.addLevel ? ' on' : '') + '" data-act="add">' + esc(st.addLevel ? t('iAddHint') : t('iAdd')) + '</button>'
    + (mine ? '<button class="chip" data-act="clear">' + esc(t('iClear')) + '</button>' : '');
}
function applyChartBox() {
  const box = $('chartBox'); const full = box.className.indexOf('full') >= 0;
  box.className = (st.s.chart ? '' : 'off') + (full ? ' full' : '') + (st.s.ind.rsi ? ' rsi' : '');
  $('chToggle').textContent = t('chart') + (st.s.chart ? ' ▾' : ' ▸');
  $('chFull').innerHTML = full ? '✕' : '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2h5v5M16 2l-6 6M7 16H2v-5M2 16l6-6"/></svg>';
  $('chartHint').textContent = t('chartHint');
  renderInd();
  document.body.style.overflow = full ? 'hidden' : '';
  requestAnimationFrame(() => { if (st.chart) st.chart.resize(); });
}
function setChartFull(on) { const box = $('chartBox'); box.className = on ? 'full' : ''; applyChartBox(); }

// ---------- Расчёт ----------
function numVal(id) { const v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) ? v : 0; }

function riskMoney() {
  if (st.s.riskMode === 'money') return st.s.riskMoney;
  const bal = st.account && st.account.balance > 0 ? st.account.balance : 0;
  return bal * st.s.riskPct / 100;
}
function tpPips(slPips) {
  if (st.s.tpMode === 'none') return 0;
  if (st.s.tpMode === 'pips') return st.s.tpPips > 0 ? st.s.tpPips : 0;
  return slPips * st.s.tpR;
}
function acctKey() { return st.account && st.account.login != null ? String(st.account.login) : 'unknown'; }
// Демо или реальный: если cTrader не сообщает, верим только явному ответу человека по этому счёту.
// Ответ для счёта без номера действует, пока баланс похож на прежний: иначе это мог оказаться другой счёт.
function acctType() {
  const a = st.account; if (!a) return null;
  if (a.env === 'live' || a.env === 'demo') return a.env;
  if (st.api && st.api.proto === 'sim') return 'demo';
  const rec = st.s.acct && st.s.acct[acctKey()]; if (!rec || !rec.type) return null;
  if (acctKey() === 'unknown' && rec.bal > 0 && a.balance > 0 && Math.abs(a.balance - rec.bal) > 0.2 * rec.bal) return null;
  return rec.type;
}
function setAcctType(type) {
  if (!st.s.acct || typeof st.s.acct !== 'object') st.s.acct = {};
  if (type) st.s.acct[acctKey()] = { type, bal: st.account ? st.account.balance : 0 }; else delete st.s.acct[acctKey()];
  saveSettings(); disarm(); applyLang(); compute();
}
function isLive() { return acctType() === 'live'; }
function liveLocked() { return isLive() && !st.s.allowLive; }
function unknownLocked() {
  return !!(st.account && st.api && st.api.proto !== 'sim' && acctType() == null);
}
function dayBlocked() { return !!(st.day && st.day.blocked && st.s.blockOnLimit); }

function compute() {
  const sym = st.sym;
  const notes = [];
  let res = null; let belowMin = null;
  const q = sym ? st.quotes.get(sym.id) : null;
  if (sym && q) {
    $('bid').textContent = C.fmtPrice(q.bid, sym.digits);
    $('ask').textContent = C.fmtPrice(q.ask, sym.digits);
    if (q.bid > 0 && q.ask > 0) $('spread').textContent = t('spread') + ' ' + clean((q.ask - q.bid) / C.pipSize(sym)).toFixed(1) + ' ' + t('pips');
  }
  const slP = numVal('slPips');
  const tpP = tpPips(slP);
  if (sym) {
    const dist = slP * C.pipSize(sym);
    $('slInfo').textContent = slP > 0 ? slP + ' ' + t('pips') + ' = ' + C.fmtPrice(dist, sym.digits) + ' ' + t('byPrice') : '';
    $('tpInfo').textContent = tpP > 0 ? clean(tpP) + ' ' + t('pips') : (st.s.tpMode === 'none' && st.s.trailing ? t('tpTrailInfo') : t('none'));
    const cv = conv();
    if (cv == null) notes.push(t(st.convPath == null ? 'nNoConv' : 'nNoQuote'));
    else if (slP > 0) {
      res = C.calcVolume({ riskMoney: riskMoney(), slPips: slP, sym, unitsPerVol: st.unitsPerVol, conv: cv, maxLots: st.s.maxLots });
      const n0 = notes.length;
      const mk = sym.id + '|' + slP + '|' + clean(riskMoney());
      if (res && res.note === 'belowMin') {
        const bal = st.account && st.account.balance > 0 ? st.account.balance : 0; const pct = bal ? clean(res.minRisk / bal * 100).toFixed(1) : '?';
        if (st.minKey === mk) {   // человек сам выбрал минимальный лот для этих стопа и риска
          res = { volume: res.minLots * sym.lotSize, lots: res.minLots, risk: res.minRisk, note: 'minForced', lossPerVol: res.lossPerVol };
          notes.push(t('nMinForced', { risk: money(res.risk), pct }));
        } else {
          belowMin = { fit: Math.max(1, Math.floor(slP * riskMoney() / res.minRisk)), lots: C.fmtLots(res.minLots), risk: money(res.minRisk), pct, key: mk };
          notes.push(t('nBelowMin', { sl: clean(slP), want: money(riskMoney()), lots: belowMin.lots, risk: belowMin.risk }));
        }
      } else if (st.minKey && st.minKey !== mk) st.minKey = '';
      if (res && res.note === 'maxLots') notes.push(t('nMaxLots'));
      if (res && res.note === 'maxSymbol') notes.push(t('nMaxSym'));
      if (st.s.lotsMan > 0) {   // лоты вручную: риск считаем от них
        const step = sym.stepVolume > 0 ? sym.stepVolume : (sym.minVolume > 0 ? sym.minVolume : 1); const min = sym.minVolume > 0 ? sym.minVolume : step;
        let vol = C.roundDownToStep(st.s.lotsMan * sym.lotSize, step); if (vol < min) vol = min; if (sym.maxVolume > 0 && vol > sym.maxVolume) vol = C.roundDownToStep(sym.maxVolume, step);
        const lpv = st.unitsPerVol * slP * C.pipSize(sym) * cv; const risk = vol * lpv;
        res = { volume: vol, lots: vol / sym.lotSize, risk, note: 'manual', lossPerVol: lpv }; belowMin = null; notes.length = n0;
        const bal = st.account && st.account.balance > 0 ? st.account.balance : 0;
        notes.push(t('nManual', { risk: money(risk), pct: bal ? clean(risk / bal * 100).toFixed(2) : '?' }) + (risk > riskMoney() * 1.05 ? ' ' + t('nManualBig', { want: money(riskMoney()) }) : ''));
      }
    }
    if (sym.marketOpen === false) notes.push(t('nClosed'));
  }
  if (!q || !(q.bid > 0)) notes.push(t('nNoQuote'));
  if (st.calib && st.calib.assumed) notes.push(t('nAssumed'));
  st.res = res;
  const ok = !!(res && res.volume > 0);
  $('sumLots').textContent = ok ? C.fmtLots(res.lots) : '—';
  $('sumRisk').textContent = ok ? money(res.risk) : '—';
  $('sumTp').textContent = ok && tpP > 0 && slP > 0 ? money(res.risk * tpP / slP) : '—';
  // Линейка риска: красная часть — расстояние до стопа, зелёная — до цели, в одном масштабе.
  $('rrS').style.flexGrow = slP > 0 ? String(slP) : '1'; $('rrT').style.flexGrow = slP > 0 && tpP > 0 ? String(tpP) : '0';
  $('rrRatio').textContent = slP > 0 && tpP > 0 ? '1 : ' + clean(tpP / slP).toFixed(2).replace(/\.?0+$/, '') : '';
  $('riskInfo').textContent = st.s.riskMode === 'pct' ? money(riskMoney()) : (st.account && st.account.balance > 0 ? clean(st.s.riskMoney / st.account.balance * 100).toFixed(2) + '%' : '');
  $('sumNote').textContent = [...new Set(notes)].join(' ');
  $('sumActs').className = belowMin ? 'on' : '';
  if (belowMin) { $('fitStop').textContent = t('fitStop', { n: belowMin.fit, want: money(riskMoney()) }); $('fitStop').setAttribute('data-n', String(belowMin.fit)); $('useMin').textContent = t('useMin', { lots: belowMin.lots, risk: belowMin.risk, pct: belowMin.pct }); $('useMin').setAttribute('data-k', belowMin.key); }
  const ss = $('sigStop'); const sn = parseFloat(ss.getAttribute('data-n')); const son = sn > 0 && Math.abs(numVal('slPips') - sn) < 1e-9;
  if (ss.style.display !== 'none' && sn > 0) { ss.className = 'sm wide' + (son ? ' on' : ''); ss.textContent = t(son ? 'stopOn' : 'sigStop', { n: sn }); }
  const can = ok && q && q.bid > 0 && q.ask > 0 && !liveLocked() && !unknownLocked() && !dayBlocked() && st.api.proto !== 'none' && !st.busy;
  const sell = $('sellBtn'), buy = $('buyBtn');
  const pend = st.s.otype !== 'market'; const ps = pend ? pendingSide() : null; const ent = pend ? numVal('entryPrice') : 0;
  sell.disabled = !can || (pend && ps !== 'sell'); buy.disabled = !can || (pend && ps !== 'buy');
  if (pend && sym) {
    const pf = C.fmtPrice(ent, sym.digits); const lim = st.s.otype === 'limit';
    $('pendNote').textContent = (ps === 'buy' ? t(lim ? 'pLimitBuy' : 'pStopBuy', { p: pf }) : ps === 'sell' ? t(lim ? 'pLimitSell' : 'pStopSell', { p: pf }) : ps === 'inside' ? t('pInside') : t('pNone'))
      + ' ' + t(lim ? 'pRuleLimit' : 'pRuleStop');
  }
  const px = (side) => (pend && ent > 0 && sym ? C.fmtPrice(ent, sym.digits) : (q ? C.fmtPrice(side === 'buy' ? q.ask : q.bid, sym ? sym.digits : 5) : ''));
  const rm = isLive() ? ' · ' + t('realMoney') : '';
  sell.innerHTML = st.armed === 'sell' ? esc(t('again')) + '<small>' + esc((ok ? C.fmtLots(res.lots) : '') + rm) + '</small>' : esc(t('sell')) + '<small>' + esc(px('sell')) + '</small>';
  buy.innerHTML = st.armed === 'buy' ? esc(t('again')) + '<small>' + esc((ok ? C.fmtLots(res.lots) : '') + rm) + '</small>' : esc(t('buy')) + '<small>' + esc(px('buy')) + '</small>';
  sell.className = 'big sell' + (st.armed === 'sell' ? ' arm' : '');
  buy.className = 'big buy' + (st.armed === 'buy' ? ' arm' : '');
  chartLines();
  renderBanner();
  Array.from($('tpChips').children).forEach((b) => {
    const v = b.getAttribute('data-v'); const sm = b.querySelector('small'); if (!sm) return;
    const mult = /^r[\d.]+$/.test(v) ? Number(v.slice(1)) : (v === 'pips' && st.s.tpPips > 0 && slP > 0 ? st.s.tpPips / slP : 0);
    sm.textContent = ok && mult > 0 ? '+' + money(res.risk * mult) : '';
  });
  const ss2 = $('scSell'), sb2 = $('scBuy');
  const one = st.s.scOne !== false; $('scOne').checked = one;
  if (one) {
    const mp = (side) => (q && sym ? C.fmtPrice(side === 'buy' ? q.ask : q.bid, sym.digits) : ''); const cool = Date.now() < st.scCool; const rm1 = isLive() ? ' · ' + t('realTag') : '';
    ss2.innerHTML = esc(t('sell')) + '<small>' + esc(mp('sell') + ' · ' + t('oneTap') + rm1) + '</small>'; sb2.innerHTML = esc(t('buy')) + '<small>' + esc(mp('buy') + ' · ' + t('oneTap') + rm1) + '</small>';
    ss2.disabled = sb2.disabled = !can || cool; ss2.className = 'big sell'; sb2.className = 'big buy';
  } else { ss2.innerHTML = sell.innerHTML; ss2.disabled = sell.disabled; ss2.className = sell.className; sb2.innerHTML = buy.innerHTML; sb2.disabled = buy.disabled; sb2.className = buy.className; }
  $('scSum').textContent = ok ? t('scSum', { lots: C.fmtLots(res.lots), sl: clean(slP), tp: tpP > 0 ? t('scTpP', { n: clean(tpP) }) : t(st.s.trailing ? 'scTrailTp' : 'scNoTp'), risk: money(res.risk) }) : ($('sumNote').textContent || '—');
}

// ---------- Скальпинг: тики, спред, лестница цен ----------
// Всё, что прыгает от каждого тика, пересчитывается раз в секунду; строки лестницы и кнопки входа стоят на месте.
const SC_WINS = [[30, '30с', '30s'], [60, '1м', '1m'], [180, '3м', '3m'], [300, '5м', '5m']];
const LAD_ROWS = 11;
function setHtml(id, html) { const el = $(id); if (el.__h !== html) { el.__h = html; el.innerHTML = html; } }
function scStats() {
  const now = Date.now(); const sym = st.sym; const pip = sym ? C.pipSize(sym) : 1; const tk = st.ticks;
  const last = tk[tk.length - 1]; if (!last) return null;
  let n10 = 0, spSum = 0, spMax = 0, spN = 0;
  for (let i = tk.length - 1; i >= 0; i--) { const x = tk[i]; const age = now - x.t; if (age > 60000) break; if (age <= 10000) n10++; const sp = (x.ask - x.bid) / pip; spSum += sp; spN++; if (sp > spMax) spMax = sp; }
  // минимум, максимум и средняя по времени (TWAP) цены продажи за выбранное окно
  const t0 = now - st.scWin * 1000; let lo = last.bid, hi = last.bid, wSum = 0, wT = 0, end = now;
  for (let i = tk.length - 1; i >= 0; i--) { const x = tk[i]; const from = Math.max(x.t, t0); if (end > from) { wSum += x.bid * (end - from); wT += end - from; } if (x.bid < lo) lo = x.bid; if (x.bid > hi) hi = x.bid; end = from; if (x.t <= t0) break; }
  return { sp: (last.ask - last.bid) / pip, spAvg: spN ? spSum / spN : 0, spMax, n10, lo, hi, avg: wT > 0 ? wSum / wT : last.bid, range: (hi - lo) / pip, bid: last.bid, ask: last.ask };
}
// Активность рынка: свечи M1 берём раз в 20 секунд, скорость тиков считаем из своих котировок.
async function refreshActivity() {
  const sym = st.sym; if (!sym || !st.api || !st.api.bars) return;
  const a = st.act; if (a && a.symId === sym.id && Date.now() - a.at < 20000) return;
  st.act = { symId: sym.id, at: Date.now(), bars: a && a.symId === sym.id ? a.bars : null };
  try { const b = await st.api.bars(sym.id, 'M1', 40); if (st.sym && st.sym.id === sym.id) st.act = { symId: sym.id, at: Date.now(), bars: b }; } catch (e) { /* без активности */ }
}
function renderActivity() {
  const card = $('scActCard'); if (!card) return; card.style.display = 'block';
  refreshActivity();
  const a = st.act; const s = st.scS;
  const vols = a && a.bars ? a.bars.map((b) => b.v) : [];
  const nA = s ? s.n10 : 0;
  let n60 = 0; { const now = Date.now(); for (let i = st.ticks.length - 1; i >= 0; i--) { if (now - st.ticks[i].t > 60000) break; n60++; } }
  const R = a && a.bars && vols.every((x) => x == null) ? null : DM.activity({ vols, n10: nA, n60 });
  if (!R) { setHtml('scActBody', '<div class="empty">' + esc(a && a.bars ? t('actNone') : t('actLoad')) + '</div>'); $('scActInfo').textContent = ''; return; }
  const names = { quiet: 'actQuiet', normal: 'actNormal', busy: 'actBusy', hot: 'actHot' };
  const mx = Math.max(1, ...R.bars);
  const bars = R.bars.map((v, i) => '<i style="height:' + Math.max(3, Math.round(v / mx * 100)) + '%;' + (i === R.bars.length - 1 ? 'opacity:.45' : '') + '"></i>').join('');
  $('scActInfo').textContent = R.level ? t(names[R.level]) : '';
  setHtml('scActBody', '<div class="actbars">' + bars + '</div><div class="hint" style="margin-top:6px">' + (R.ratio != null ? esc(t('actVs', { x: R.ratio.toFixed(1) })) + ' · ' : '') + (R.speed != null ? esc(t('actSpeed', { r: R.rate10.toFixed(1), k: R.speed.toFixed(1) })) : '') + '</div>');
}

function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
function drawTicks() {
  const cv = $('scChart'); const r = cv.getBoundingClientRect(); if (!r.width) return;
  const dpr = window.devicePixelRatio || 1; const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
  const css = (n, fb) => getComputedStyle(cv).getPropertyValue(n).trim() || fb;
  const colMut = css('--mut', '#8e8e95'), colLine = css('--line', '#2e2e31'), colUp = css('--buy', '#0fb463'), colDn = css('--sell', '#ff5a2c');
  ctx.font = '500 11px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif'; ctx.textBaseline = 'middle';
  const now = Date.now(); const win = st.scWin * 1000; const t0 = now - win; const tk = st.ticks; const dg = st.sym ? st.sym.digits : 5;
  let i0 = tk.length; while (i0 > 0 && tk[i0 - 1].t >= t0) i0--;
  const pts = tk.slice(Math.max(0, i0 - 1));
  if (!pts.length) { ctx.fillStyle = colMut; ctx.textAlign = 'center'; ctx.fillText(t('scWait'), r.width / 2, r.height / 2); return; }
  const AX = 58, PT = 10, PB = 18; const pw = r.width - AX, ph = r.height - PT - PB;
  let lo = Infinity, hi = -Infinity; for (const p of pts) { if (p.bid < lo) lo = p.bid; if (p.ask > hi) hi = p.ask; }
  // шкала привязана к круглым ценам и меняется, только когда цена выходит за линию сетки
  const g = niceStep(Math.max((hi - lo) / 3, Math.pow(10, -dg) * 2)); lo = Math.floor(lo / g + 1e-9) * g; hi = Math.ceil(hi / g - 1e-9) * g; if (!(hi > lo)) hi = lo + g;
  const X = (tt) => Math.max(0, (tt - t0) / win) * pw; const Y = (p) => PT + (hi - p) / (hi - lo) * ph;
  ctx.strokeStyle = colLine; ctx.fillStyle = colMut; ctx.textAlign = 'left'; ctx.lineWidth = 1;
  for (let p = lo; p <= hi + g * 0.01; p += g) { const y = Math.round(Y(p)) + 0.5; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(pw, y); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillText(p.toFixed(dg), pw + 6, Math.min(r.height - PB - 2, Math.max(8, y))); }
  const path = (key) => { ctx.beginPath(); let y = Y(pts[0][key]); ctx.moveTo(X(pts[0].t), y); for (let i = 1; i < pts.length; i++) { const nx = X(pts[i].t); ctx.lineTo(nx, y); y = Y(pts[i][key]); ctx.lineTo(nx, y); } ctx.lineTo(pw, y); };
  ctx.beginPath(); { let y = Y(pts[0].ask); ctx.moveTo(X(pts[0].t), y); for (let i = 1; i < pts.length; i++) { const nx = X(pts[i].t); ctx.lineTo(nx, y); y = Y(pts[i].ask); ctx.lineTo(nx, y); } ctx.lineTo(pw, y);
    let yb = Y(pts[pts.length - 1].bid); ctx.lineTo(pw, yb); for (let i = pts.length - 1; i >= 1; i--) { const nx = X(pts[i].t); ctx.lineTo(nx, yb); yb = Y(pts[i - 1].bid); ctx.lineTo(nx, yb); } ctx.lineTo(X(pts[0].t), yb); ctx.closePath(); }
  ctx.fillStyle = colMut; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = 1.2; ctx.strokeStyle = colUp; path('ask'); ctx.stroke(); ctx.strokeStyle = colDn; path('bid'); ctx.stroke(); ctx.lineWidth = 1;
  const lp = pts[pts.length - 1]; const yl = Y(lp.bid);
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(pw + 1.5, yl - 9, AX - 4, 18, 9); else ctx.rect(pw + 1.5, yl - 9, AX - 4, 18); ctx.fillStyle = '#5d5d63'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(lp.bid.toFixed(dg), pw + 6, yl + 0.5);
  ctx.fillStyle = colMut; ctx.textAlign = 'center'; const two = (v) => String(v).padStart(2, '0');
  for (let k = 0; k <= 2; k++) { const d = new Date(t0 + win * k / 2); ctx.fillText(two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()), Math.min(pw - 26, Math.max(26, pw * k / 2)), PT + ph + PB / 2 + 1); }
}
// Лестница: шаг и верхняя строка выбираются один раз и не меняются, пока цена не подойдёт к краю.
function ladder(bid, ask) {
  const sym = st.sym; const pip = C.pipSize(sym); let L = st.lad;
  const idx = (p) => Math.round((L.top - p) / L.step);
  if (L && L.symId === sym.id && idx(ask) >= 1 && idx(bid) <= LAD_ROWS - 2) return L;
  let step = pip * 0.5; const base = Math.max(pip * 0.5, ask - bid);
  for (const m of [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000]) { step = m * pip; if (step >= base - 1e-12) break; }
  const c = Math.round((bid + ask) / 2 / step) * step;
  L = st.lad = { symId: sym.id, step, top: c + step * Math.floor(LAD_ROWS / 2) }; st.scSlowAt = 0;
  return L;
}
function renderScalp() {
  if (st.tab !== 'scalp' || !st.sym) return;
  const sym = st.sym; const en = st.s.lang !== 'ru'; const now = Date.now(); const pip = C.pipSize(sym);
  const last = st.ticks[st.ticks.length - 1]; const f1 = (v) => clean(v).toFixed(1); const two = (v) => String(v).padStart(2, '0');
  $('scName').textContent = sym.name; $('scCenter').textContent = t('scCenter');
  setHtml('scWin', SC_WINS.map(([v, ru, e2]) => '<button class="chip' + (v === st.scWin ? ' on' : '') + '" data-v="' + v + '">' + (en ? e2 : ru) + '</button>').join(''));
  $('scPx').textContent = last ? C.fmtPrice(last.bid, sym.digits) + ' / ' + C.fmtPrice(last.ask, sym.digits) : '—';
  drawTicks();
  const slow = now - st.scSlowAt >= 1000; if (slow) { st.scSlowAt = now; st.scS = scStats(); }
  const s = st.scS;
  renderActivity();
  // лестница: отметки цены двигаются сразу, счётчики тиков раз в секунду
  if (last) {
    const L = ladder(last.bid, last.ask); const ix = (p) => Math.round((L.top - p) / L.step);
    if (slow || !st.ladCnt || st.ladCnt.top !== L.top) { const cnt = new Array(LAD_ROWS).fill(0); const t0 = now - st.scWin * 1000;
      for (let i = st.ticks.length - 1; i >= 0; i--) { const x = st.ticks[i]; if (x.t < t0) break; const k = ix((x.bid + x.ask) / 2); if (k >= 0 && k < LAD_ROWS) cnt[k]++; } st.ladCnt = { top: L.top, cnt, mx: Math.max(1, ...cnt) }; }
    const iB = ix(last.bid), iA = ix(last.ask); const iHi = s ? ix(s.hi) : -1, iLo = s ? ix(s.lo) : -1, iAv = s ? ix(s.avg) : -1; const rows = [];
    for (let i = 0; i < LAD_ROWS; i++) { const tag = [i === iHi ? t('lHi') : '', i === iAv ? t('lAvg') : '', i === iLo ? t('lLo') : ''].filter(Boolean).join(' · ');
      const mark = (i === iB ? '<span class="s">' + esc(t('lBid')) + '</span>' : '') + (i === iB && i === iA ? ' ' : '') + (i === iA ? '<span class="b">' + esc(t('lAsk')) + '</span>' : '');
      rows.push('<div class="lrow' + (i === iB ? ' bid' : '') + (i === iA ? ' ask' : '') + '"><i style="width:' + Math.round(st.ladCnt.cnt[i] / st.ladCnt.mx * 100) + '%"></i><span class="lm">' + mark + '</span><span class="lp">' + C.fmtPrice(L.top - i * L.step, sym.digits) + '</span><span class="lt">' + esc(tag) + '</span></div>'); }
    setHtml('scLadBody', rows.join(''));
  } else setHtml('scLadBody', '<div class="hint" style="margin-top:0">' + esc(t('scWait')) + '</div>');
  if (!slow) return;
  $('scSpread').textContent = s ? t('spread') + ' ' + f1(s.sp) + ' ' + t('pipsShort') : '…';
  setHtml('scStats', s ? [[t('scSpreadNow'), f1(s.sp) + ' ' + t('pipsShort')], [t('scSpreadAvg'), f1(s.spAvg) + ' / ' + f1(s.spMax) + ' ' + t('pipsShort')], [t('scSpeed'), String(s.n10)], [t('scRange'), f1(s.range) + ' ' + t('pipsShort')]]
    .map(([a, b]) => '<div><small>' + esc(a) + '</small><span>' + esc(b) + '</span></div>').join('') : '');
  const slP = numVal('slPips'); const pct = s && slP > 0 ? s.sp / slP * 100 : null;
  $('scCost').textContent = pct != null ? t('scCost', { sp: f1(s.sp), pct: Math.round(pct), sl: clean(slP) }) + (pct > 30 ? t('scCostBad') : '') : '';
  $('scCost').style.color = pct != null && pct > 30 ? 'var(--warntx)' : '';
  // минимум, средняя, максимум за окно
  const wl = SC_WINS.find((w) => w[0] === st.scWin) || SC_WINS[1]; $('scRangeT').textContent = t('scRangeT', { w: en ? wl[2] : wl[1] });
  $('scLo').textContent = s ? C.fmtPrice(s.lo, sym.digits) : '—'; $('scAvg').textContent = s ? C.fmtPrice(s.avg, sym.digits) : '—'; $('scHi').textContent = s ? C.fmtPrice(s.hi, sym.digits) : '—';
  $('scRangeInfo').textContent = s ? t('scRangeInfo', { n: f1(s.range) }) : '';
  const pos = s && s.hi > s.lo ? (s.bid - s.lo) / (s.hi - s.lo) : 0.5; $('scPos').style.left = Math.round(Math.min(1, Math.max(0, pos)) * 100) + '%';
  $('scPosTxt').textContent = s && s.hi > s.lo ? t(pos < 1 / 3 ? 'scPosLo' : pos > 2 / 3 ? 'scPosHi' : 'scPosMid') : '';
  // стакан брокера, если cTrader его прислал
  const d = st.depth && now - st.depth.at < 15000 ? st.depth.rows : null; const sc = st.api.priceScale || 1;
  $('scDomCard').style.display = 'none';
  $('scLadHint').textContent = (d && d.length ? '' : t('scNoDom') + ' ') + t('scLadHint');
  if (d && d.length) {
    const lv = d.map((x) => ({ p: (Number(x.ask) > 0 ? Number(x.ask) : Number(x.bid)) / sc, ask: Number(x.ask) > 0, size: Number(x.size) || 0 })).filter((x) => x.p > 0);
    const asks = lv.filter((x) => x.ask).sort((a, b) => a.p - b.p).slice(0, 8); const bids = lv.filter((x) => !x.ask).sort((a, b) => b.p - a.p).slice(0, 8);
    const mx = Math.max(1, ...asks.map((x) => x.size), ...bids.map((x) => x.size)); const lots = (v) => C.fmtLots(v * st.unitsPerVol / (sym.lotSize || 1));
    const rows = []; for (let i = 0; i < Math.max(asks.length, bids.length); i++) { const b = bids[i], a = asks[i];
      rows.push('<div class="domRow"><div class="b">' + (b ? C.fmtPrice(b.p, sym.digits) + ' <small>' + lots(b.size) + '</small><i style="width:' + Math.round(b.size / mx * 100) + '%"></i>' : '') + '</div><small>' + (i + 1) + '</small><div class="a">' + (a ? '<small>' + lots(a.size) + '</small> ' + C.fmtPrice(a.p, sym.digits) + '<i style="width:' + Math.round(a.size / mx * 100) + '%"></i>' : '') + '</div></div>'); }
    setHtml('scDomBody', rows.join('') + '<div class="hint">' + esc(t('scDomHint')) + '</div>'); $('scDomInfo').textContent = t('scLevels', { n: lv.length });
  }
  renderBook(now, last);
  // лента по секундам: одна строка на секунду, всегда восемь строк, чтобы ничего не прыгало
  const secs = []; let curSec = null;
  for (let i = st.ticks.length - 1; i >= 0 && secs.length < 9; i--) { const x = st.ticks[i]; const k = Math.floor(x.t / 1000); if (!curSec || curSec.k !== k) { curSec = { k, bid: x.bid, ask: x.ask, n: 0 }; secs.push(curSec); } curSec.n++; }
  const rows = [];
  for (let i = 0; i < 8; i++) { const x = secs[i], pr = secs[i + 1];
    if (!x) { rows.push('<div class="tapeRow"><span>&nbsp;</span><span></span><b></b><small></small></div>'); continue; }
    const dv = pr ? (x.bid - pr.bid) / pip : 0; const dt = new Date(x.k * 1000);
    rows.push('<div class="tapeRow"><span>' + two(dt.getHours()) + ':' + two(dt.getMinutes()) + ':' + two(dt.getSeconds()) + '</span><span>' + C.fmtPrice(x.bid, sym.digits) + ' / ' + C.fmtPrice(x.ask, sym.digits) + '</span><b class="' + (dv > 0 ? 'up' : dv < 0 ? 'dn' : '') + '">' + (dv > 0 ? '▲ +' : dv < 0 ? '▼ −' : '· ') + clean(Math.abs(dv)).toFixed(1) + '</b><small>' + esc(t('scTk', { n: x.n })) + '</small></div>'); }
  setHtml('scTapeBody', rows.join('')); $('scTapeInfo').textContent = s ? t('scSpeed') + ': ' + s.n10 : '';
}

// ---------- Стакан: все варианты ----------
function pushDepthSnap(rows) {
  if (!st.sym || !st.api) return; const now = Date.now(); const h = st.depthHist || (st.depthHist = []);
  if (h.length && now - h[h.length - 1].t < 1000) return;
  const sc = st.api.priceScale || 1; const conv = st.unitsPerVol / (st.sym.lotSize || 1);
  h.push({ t: now, lv: rows.map((x) => ({ p: (Number(x.ask) > 0 ? Number(x.ask) : Number(x.bid)) / sc, size: (Number(x.size) || 0) * conv })).filter((x) => x.p > 0) });
  while (h.length > 600 || (h.length && now - h[0].t > 15 * 60000)) h.shift();
}
function bookModel(now) {
  const sym = st.sym; const last = st.ticks[st.ticks.length - 1]; if (!sym || !last) return null;
  const L = ladder(last.bid, last.ask); const d = st.depth && now - st.depth.at < 15000 ? st.depth.rows : null;
  const conv = st.unitsPerVol / (sym.lotSize || 1); const sc = st.api.priceScale || 1;
  const m = d && d.length ? DM.fromBroker({ rows: d, sc, step: L.step, conv }) : DM.fromQuotes({ ticks: st.ticks, now, winMs: st.scWin * 1000, step: L.step });
  if (m.bestBid == null || m.bestAsk == null) { const q = DM.fromQuotes({ ticks: st.ticks, now, winMs: st.scWin * 1000, step: L.step }); if (m.source === 'broker') { m.bestBid = q.bestBid; m.bestAsk = q.bestAsk; } }
  m.levelsN = m.bid.size + m.ask.size; m.center = Math.round(((last.bid + last.ask) / 2) / L.step); m.last = last; m.step = L.step; m.winMs = st.scWin * 1000;
  return m;
}
function renderBook(now, last) {
  if (!$('scVBody')) return;
  const view = DM.DOM_VIEWS.includes(st.s.domView) ? st.s.domView : 'cols'; const sym = st.sym;
  setHtml('scVViews', DM.DOM_VIEWS.map((v) => '<button class="chip' + (v === view ? ' on' : '') + '" data-v="' + v + '">' + esc(t('bv_' + v)) + '</button>').join(''));
  const m = last ? bookModel(now) : null;
  if (!m) { setHtml('scVBody', '<div class="hint" style="margin-top:0">' + esc(t('bkNoData')) + '</div>'); $('scVSrc').textContent = ''; $('scVInfo').textContent = ''; return; }
  const broker = m.source === 'broker'; const px = (l) => C.fmtPrice(l * m.step, sym.digits);
  const fv = (v) => (broker ? C.fmtLots(v) : (v >= 10 ? Math.round(v) : clean(v).toFixed(1).replace('.0', '')) + t('secShort'));
  const pct = (v, mx) => (mx > 0 ? Math.max(v > 0 ? 2 : 0, Math.round(v / mx * 100)) : 0);
  let html = '';
  if (view === 'cols') {
    const rows = DM.colsRows(m, 8); const mx = Math.max(1e-9, ...rows.map((r) => Math.max(r.a, r.b)));
    html = '<div class="domRow bkHead"><small>' + esc(t('bkBuy')) + '</small><small></small><small style="text-align:right">' + esc(t('bkSell')) + '</small></div>' + rows.map((r, i) =>
      '<div class="domRow"><div class="b">' + px(r.bl) + ' <small>' + (r.b ? fv(r.b) : '') + '</small><i style="width:' + pct(r.b, mx) + '%"></i></div><small>' + (i + 1) + '</small><div class="a">' + (r.a ? '<small>' + fv(r.a) + '</small> ' : '') + px(r.al) + '<i style="width:' + pct(r.a, mx) + '%"></i></div></div>').join('');
  } else if (view === 'depth') {
    const n = 16; const dc = DM.depthCurve(m, n); const W = 320, H = 130, base = 118;
    if (!(dc.max > 0)) html = '<div class="hint" style="margin-top:0">' + esc(t('bkNoData')) + '</div>';
    else {
      const lmin = m.bestBid - (n - 1), lmax = m.bestAsk + (n - 1); const X = (l) => ((l - lmin) / (lmax - lmin) * W).toFixed(1); const Y = (c) => (base - c / dc.max * (base - 8)).toFixed(1);
      const path = (arr, first) => 'M' + X(arr[0].lvl) + ',' + base + ' ' + arr.map((a, k) => 'L' + X(a.lvl) + ',' + Y(k ? arr[k - 1].cum : 0) + ' L' + X(a.lvl) + ',' + Y(a.cum)).join(' ') + ' L' + X(arr[arr.length - 1].lvl) + ',' + base + ' Z';
      html = '<svg class="dpSvg" viewBox="0 0 ' + W + ' ' + H + '"><path d="' + path(dc.bids) + '" fill="var(--buy)" fill-opacity=".35" stroke="var(--buy)" stroke-width="1.5"/><path d="' + path(dc.asks) + '" fill="var(--sell)" fill-opacity=".35" stroke="var(--sell)" stroke-width="1.5"/>'
        + '<text x="2" y="' + (H - 3) + '" fill="var(--mut)" font-size="10">' + px(lmin) + '</text><text x="' + (W - 2) + '" y="' + (H - 3) + '" fill="var(--mut)" font-size="10" text-anchor="end">' + px(lmax) + '</text><text x="' + (W / 2) + '" y="10" fill="var(--mut)" font-size="10" text-anchor="middle">Σ ' + fv(dc.max) + '</text></svg>';
    }
  } else if (view === 'profile') {
    const pf = DM.profile(m, 13);
    html = pf.rows.map((r) => '<div class="pfRow' + (r.poc ? ' poc' : r.va ? ' va' : '') + (r.lvl === m.center ? ' cur' : '') + '"><span class="pp">' + px(r.lvl) + '</span><div><i style="width:' + pct(r.v, pf.max) + '%"></i></div><small>' + (r.v ? fv(r.v) : '') + '</small></div>').join('')
      + '<div class="hint">' + esc(pf.poc != null ? t('bkPoc', { p: px(pf.poc) }) + '. ' + t('bkZone') : t('bkNoData')) + '</div>';
  } else if (view === 'heat') {
    const rowsN = 13; const hm = DM.heat({ ticks: st.ticks, snaps: broker ? st.depthHist : null, now, winMs: broker ? 5 * 60000 : m.winMs, step: m.step, center: m.center, rows: rowsN, cols: 24 });
    html = hm.grid.map((row, r) => { const l = m.center + Math.floor(rowsN / 2) - r; return '<div class="hmRow' + (l === m.center ? ' cur' : '') + '"><span>' + px(l) + '</span><div class="hmCells">' + row.map((v) => '<i style="opacity:' + (hm.max > 0 ? Math.max(0.04, v / hm.max).toFixed(2) : '0.04') + '"></i>').join('') + '</div></div>'; }).join('')
      + '<div class="hint">' + esc(t('bkHeat')) + '</div>';
  } else if (view === 'foot') {
    const rowsN = 9, colsN = 5; const fp = DM.foot({ ticks: st.ticks, now, winMs: m.winMs, step: m.step, center: m.center, rows: rowsN, cols: colsN });
    html = fp.cells.map((row, r) => { const l = m.center + Math.floor(rowsN / 2) - r; return '<div class="fpRow"><b>' + px(l) + '</b>' + row.map((c) => '<span class="' + (c.up > c.dn ? 'u' : c.dn > c.up ? 'd' : '') + '">' + (c.up || c.dn ? c.dn + '×' + c.up : '·') + '</span>').join('') + '</div>'; }).join('')
      + '<div class="hint">' + esc(t('bkFoot')) + '</div>';
  } else {
    const pr = DM.pressure(m);
    html = pr.pct == null ? '<div class="hint" style="margin-top:0">' + esc(t('bkNoMove')) + '</div>' : '<div class="prBar"><i class="u" style="width:' + pr.pct + '%"></i><i class="d" style="width:' + (100 - pr.pct) + '%"></i></div><div class="prTxt"><span style="color:var(--buy)">' + pr.pct + '%</span><span style="color:var(--sell)">' + (100 - pr.pct) + '%</span></div>'
      + '<div class="hint">' + esc(t('bkPress', { b: pr.pct, s: 100 - pr.pct }) + '. ' + t(broker ? 'bkPressB' : 'bkPressQ')) + '</div>';
  }
  setHtml('scVBody', html);
  $('scVSrc').textContent = broker ? t('srcBroker', { n: m.levelsN }) : t('srcQuotes'); $('scVInfo').textContent = broker ? '' : (m.winMs / 1000 >= 60 ? Math.round(m.winMs / 60000) + (st.s.lang === 'en' ? 'm' : 'м') : (m.winMs / 1000) + t('secShort'));
}
// Для проверок: ряды с настоящими ценами, переводятся в единицы протокола.
window.__rpDepth = (rows) => { const sc = st.api.priceScale || 1; const r = rows.map((x) => ({ ...x, bid: x.bid ? x.bid * sc : x.bid, ask: x.ask ? x.ask * sc : x.ask })); st.depth = { at: Date.now(), rows: r }; pushDepthSnap(r); };
setInterval(() => { if (!document.hidden && st.tab === 'scalp') renderScalp(); }, 500);
window.__rpScalp = () => ({ ticks: st.ticks.length, depth: st.depth ? st.depth.rows.length : 0, win: st.scWin, lad: st.lad ? { step: st.lad.step, top: st.lad.top } : null, stats: st.scS || null });

function renderBanner() {
  const b = $('banner'); const b1 = $('bannerBtn'), b2 = $('bannerBtn2');
  let msg = ''; let mode = ''; let slim = false;
  if (unknownLocked()) { msg = t('nEnvUnknown', { bal: st.account ? money(st.account.balance) : '' }); mode = 'ask'; }
  else if (liveLocked()) { msg = t('nLive'); mode = 'allow'; }
  else if (st.api && st.api.proto !== 'sim' && st.account && !st.symbols.length) msg = t('nNoSymbols');
  else if (dayBlocked()) msg = t('nLimit');
  else if (isLive()) { msg = t('nLiveOn'); slim = true; }
  $('bannerText').textContent = msg;
  b1.style.display = mode === 'ask' ? 'block' : 'none'; b1.textContent = t('demoOk');
  b2.style.display = mode ? 'block' : 'none'; b2.textContent = mode === 'ask' ? t('liveOk') : t('allowBtn'); b2.setAttribute('data-m', mode);
  $('bannerBtns').style.gridTemplateColumns = mode === 'ask' ? '1fr 1fr' : '1fr';
  $('bannerBtns').style.display = mode ? 'grid' : 'none';
  b.className = (msg ? 'on' : '') + (isLive() && mode !== 'ask' ? ' live' : '') + (slim ? ' slim' : '');
  const live = isLive(); $('beta').textContent = live ? t('realTag') : t('beta'); $('beta').className = live ? 'live' : '';
  // свой ответ про тип счёта меняется в настройках, а не большой кнопкой на каждом экране
  const a = st.account; const own = !!(a && a.env !== 'live' && a.env !== 'demo' && st.api && st.api.proto !== 'sim' && acctType());
  $('acctRow').style.display = own ? 'flex' : 'none';
  if (own) { $('acctText').textContent = t('sAcct', { type: t(acctType() === 'live' ? 'acctLive' : 'acctDemo') }); $('acctReset').textContent = t('acctChange'); }
}

// ---------- Вход ----------
function disarm() { st.armed = null; clearTimeout(st.armTimer); }
function arm(side) {
  st.armed = side; clearTimeout(st.armTimer);
  st.armTimer = setTimeout(() => { st.armed = null; compute(); }, 4000);
  compute();
}

async function send(side, direct) {
  const res = st.res, sym = st.sym;
  if (!res || !(res.volume > 0) || !sym || st.busy) return;
  if (liveLocked() || unknownLocked() || dayBlocked()) return;
  if (direct && Date.now() < st.scCool) return;
  if (st.s.confirm && !direct && st.armed !== side) { arm(side); return; }
  disarm();
  if (direct) { st.scCool = Date.now() + 1500; setTimeout(compute, 1550); }
  const slP = numVal('slPips');
  const tpP = tpPips(slP);
  const o = { symbolId: sym.id, side, type: direct ? 'market' : st.s.otype, volume: clean(res.volume), slPips: slP, tpPips: clean(tpP), trailing: st.s.trailing, sym };
  if (o.type !== 'market') {
    const entry = numVal('entryPrice');
    if (!(entry > 0)) { toast(t('needEntry'), true); return; }
    const lv = C.levels({ side, entry, slPips: slP, tpPips: tpP, sym });
    o.entryPrice = C.roundPrice(entry, sym.digits); o.slPrice = lv.sl; o.tpPrice = lv.tp;
  }
  st.busy = true; compute();
  try {
    await st.api.order(o);
    st.s.sl[sym.name] = slP; saveSettings();
    toast(t('sent', { side: t(side), lots: C.fmtLots(res.lots) }));
    setTimeout(refreshAll, 700); setTimeout(refreshAll, 2500);
  } catch (e) { fail(e); }
  st.busy = false; compute();
}

// ---------- Позиции ----------
async function refreshPositions() {
  if (!st.api) return;
  try {
    st.positions = await st.api.positions();
    st.pending = await st.api.pending();
    if (st.api.restorePending) { try { localStorage.setItem('rp.pend.' + acctKey(), JSON.stringify(st.pending)); } catch (e) { /* хранилище недоступно */ } }
    if (st.api.restorePositions && acctKey() !== 'unknown') { try { localStorage.setItem('rp.pos.' + acctKey(), JSON.stringify(st.positions.map((p) => ({ id: p.id, symbolId: p.symbolId, symbolName: p.symbolName, side: p.side, volume: p.volume, lots: p.lots, entry: p.entry, sl: p.sl, tp: p.tp, trailing: p.trailing, panel: p.panel !== false && !p.fromDeals })))); } catch (e) { /* хранилище недоступно */ } }
  } catch (e) { st.lastError = 'positions: ' + String(e && e.message || e); }
  renderPositions();
  ensurePosQuotes();
}

// Прибыль по всем позициям (не только по выбранному инструменту): своя подписка на цены и свой путь пересчёта в валюту счёта.
function posConvFor(p) {
  if (st.sym && st.sym.id === p.symbolId) return st.convPath;
  return st.posConv.has(p.symbolId) ? st.posConv.get(p.symbolId) : null;
}
async function ensurePosQuotes() {
  if (!st.api || !st.api.subscribe || st.depAsset == null) return;
  const ids = new Set();
  for (const p of st.positions) {
    ids.add(p.symbolId);
    if (!st.symCache.has(p.symbolId)) {
      try {
        const d = await st.api.symbol(p.symbolId); const light = st.symbols.find((x) => x.id === p.symbolId);
        if (d.quoteAssetId == null && light) d.quoteAssetId = light.quoteAssetId;
        if (d.baseAssetId == null && light) d.baseAssetId = light.baseAssetId;
        st.symCache.set(p.symbolId, d);
      } catch (e) { continue; }
    }
    const d = st.symCache.get(p.symbolId);
    if (!st.posConv.has(p.symbolId) && d) st.posConv.set(p.symbolId, C.findConvPath(st.symbols, d.quoteAssetId, st.depAsset));
    for (const h of (st.posConv.get(p.symbolId) || [])) ids.add(h.symbolId);
  }
  const key = Array.from(ids).sort((a, b) => a - b).join(',');
  if (key === st.posKey) return;
  st.posKey = key;
  if (st.posUnsub) { try { st.posUnsub(); } catch (e) { /* подписки уже нет */ } st.posUnsub = null; }
  if (ids.size) st.posUnsub = st.api.subscribe(Array.from(ids), onQuote);
  renderPositions();
}

function posNet(p) {
  if (p.net != null) return p.net;
  const sym = st.symCache.get(p.symbolId);
  const q = st.quotes.get(p.symbolId);
  if (!sym || !q || p.entry == null) return null;
  const path = posConvFor(p);
  if (path == null) return null;
  let cv = 1;
  if (path.length) { const mids = new Map(); for (const h of path) mids.set(h.symbolId, mid(h.symbolId)); cv = C.convRate(path, mids); }
  if (cv == null) return null;
  const px = p.side === 'buy' ? q.bid : q.ask;
  if (!(px > 0)) return null;
  return (p.side === 'buy' ? px - p.entry : p.entry - px) * p.volume * st.unitsPerVol * cv;
}

function posLots(p) {
  if (p.lots != null) return p.lots;
  const sym = st.symCache.get(p.symbolId);
  return sym && sym.lotSize > 0 ? p.volume / sym.lotSize : null;
}

function renderPositions() {
  chartLines();
  const list = $('posList');
  const active = document.activeElement;
  if (active && list.contains(active) && active.tagName === 'INPUT') return;
  let total = 0, hasTotal = false;
  if (!st.positions.length) list.innerHTML = '<div class="empty">' + esc(t('noPos')) + '</div>';
  else {
    list.innerHTML = st.positions.map((p) => {
      const net = posNet(p);
      if (net != null) { total += net; hasTotal = true; }
      const sym = st.symCache.get(p.symbolId);
      const dg = sym ? sym.digits : 5;
      const lim = !!(p.stale || p.fromDeals);
      const editing = st.editId === p.id && !lim;
      return '<div class="pos" data-id="' + p.id + '">'
        + '<div class="h"><b>' + esc(p.symbolName) + '</b><span class="side ' + p.side + '">' + esc(t(p.side)) + '</span><span>' + esc(C.fmtLots(posLots(p))) + '</span>'
        + '<span class="pnl ' + (net == null ? '' : net >= 0 ? 'up' : 'dn') + '">' + esc(net == null ? '—' : money(net)) + '</span></div>'
        + '<div class="meta">' + esc(C.fmtPrice(p.entry, dg)) + ' · SL ' + esc(p.sl != null ? C.fmtPrice(p.sl, dg) : '—') + ' · TP ' + esc(p.tp != null ? C.fmtPrice(p.tp, dg) : '—') + (p.trailing ? ' · ' + esc(t('trailBtn')) : '') + '</div>'
        + (lim ? '<div class="hint" style="margin:0 0 8px">' + esc(t(p.fromDeals ? 'posFromDeals' : 'posStale')) + '</div>'
          + '<div class="btns"><button class="sm" data-act="p25">25%</button><button class="sm" data-act="p50">50%</button><button class="sm" data-act="p75">75%</button><button class="sm red' + (st.armed === 'c' + p.id ? ' arm' : '') + '" data-act="close">' + esc(st.armed === 'c' + p.id ? t('again') : t('close')) + '</button></div>'
          : '<div class="btns"><button class="sm" data-act="be">' + esc(t('be')) + '</button><button class="sm" data-act="p25">25%</button><button class="sm" data-act="p50">50%</button><button class="sm" data-act="p75">75%</button></div>'
          + '<div class="btns" style="margin-top:6px;grid-template-columns:repeat(3,1fr)"><button class="sm' + (p.trailing ? ' on' : '') + '" data-act="trail">' + esc(t('trailBtn')) + '</button><button class="sm" data-act="edit">' + esc(t('edit')) + '</button><button class="sm red' + (st.armed === 'c' + p.id ? ' arm' : '') + '" data-act="close">' + esc(st.armed === 'c' + p.id ? t('again') : t('close')) + '</button></div>')
        + (editing ? '<div class="edit"><input class="in" data-f="sl" type="number" inputmode="decimal" step="any" placeholder="SL" value="' + (p.sl != null ? p.sl : '') + '"><input class="in" data-f="tp" type="number" inputmode="decimal" step="any" placeholder="TP" value="' + (p.tp != null ? p.tp : '') + '"><button class="sm" data-act="save" style="padding:0 12px">' + esc(t('save')) + '</button></div>' : '')
        + '</div>';
    }).join('');
  }
  $('posTotal').textContent = hasTotal ? money(total) : '';
  renderScalpPos(total, hasTotal);
  const ca = $('closeAll');
  ca.style.display = st.positions.length > 1 ? 'block' : 'none';
  ca.textContent = st.armed === 'all' ? t('again') : t('closeAll');
  ca.className = 'sm red wide' + (st.armed === 'all' ? ' arm' : '');
  $('pendCard').style.display = st.pending.length ? 'block' : 'none';
  $('pendList').innerHTML = st.pending.map((p) => {
    const sym = st.symCache.get(p.symbolId); const dg = sym ? sym.digits : 5;
    return '<div class="pos" data-oid="' + p.id + '"><div class="h"><b>' + esc(p.symbolName) + '</b><span class="side ' + p.side + '">' + esc(t(p.side)) + '</span><span>' + esc(C.fmtLots(posLots(p))) + '</span><span class="pnl">' + esc(p.type === 'limit' ? t('limit') : p.type === 'stop' ? t('stopOrd') : String(p.type || '')) + '</span></div>'
      + '<div class="meta">' + esc(C.fmtPrice(p.entry, dg)) + ' · SL ' + esc(p.sl != null ? C.fmtPrice(p.sl, dg) : '—') + ' · TP ' + esc(p.tp != null ? C.fmtPrice(p.tp, dg) : '—') + '</div>'
      + (p.stale ? '<div class="hint" style="margin:0 0 6px">' + esc(t('pendStale')) + '</div>' : '')
      + '<div class="btns two" style="margin-top:0;grid-template-columns:' + (p.stale ? '1fr 1fr' : '1fr') + '"><button class="sm red" data-act="cancel">' + esc(t('cancel')) + '</button>' + (p.stale ? '<button class="sm" data-act="forget">' + esc(t('pendForget')) + '</button>' : '') + '</div></div>';
  }).join('');
  $('posHint').textContent = st.api && !st.api.caps.positions ? t('v1Hint') : '';
}

async function symFor(id) {
  let s = st.symCache.get(id);
  if (!s) { s = await st.api.symbol(id); st.symCache.set(id, s); }
  return s;
}

async function posAction(id, act, root) {
  const p = st.positions.find((x) => String(x.id) === String(id));
  if (!p || st.busy) return;
  if ((p.stale || p.fromDeals) && (act === 'be' || act === 'trail' || act === 'edit' || act === 'save')) return;   // стоп этой позиции панель точно не знает
  if (act === 'edit') { st.editId = st.editId === p.id ? null : p.id; renderPositions(); return; }
  if (act === 'close' && st.armed !== 'c' + p.id) { st.armed = 'c' + p.id; clearTimeout(st.armTimer); st.armTimer = setTimeout(() => { st.armed = null; renderPositions(); }, 4000); renderPositions(); return; }
  st.busy = true;
  try {
    const sym = await symFor(p.symbolId);
    if (act === 'be') {
      const price = C.breakEvenPrice({ side: p.side, entry: p.entry, offsetPips: st.s.beOffset, sym });
      const q = st.quotes.get(p.symbolId);
      if (q && ((p.side === 'buy' && q.bid > 0 && q.bid <= price) || (p.side === 'sell' && q.ask > 0 && q.ask >= price))) { toast(t('notInProfit'), true); st.busy = false; return; }
      await st.api.protect(p.id, { sl: price, tp: p.tp != null ? p.tp : undefined });
    } else if (act === 'p25' || act === 'p50' || act === 'p75') {
      const f = act === 'p25' ? 0.25 : act === 'p50' ? 0.5 : 0.75;
      const part = clean(C.partialVolume(p.volume, f, sym));
      await st.api.close(p.id, part >= p.volume ? (st.api.proto === 'v1' ? p.volume : undefined) : part);
    } else if (act === 'close') {
      disarm();
      await st.api.close(p.id, st.api.proto === 'v1' ? p.volume : undefined);
    } else if (act === 'trail') {
      if (p.sl == null) { toast(t('needSl'), true); st.busy = false; return; }
      await st.api.protect(p.id, { sl: p.sl, tp: p.tp != null ? p.tp : undefined, trailing: !p.trailing });
    } else if (act === 'save') {
      const slEl = root.querySelector('[data-f="sl"]'), tpEl = root.querySelector('[data-f="tp"]');
      const sl = parseFloat(String(slEl.value).replace(',', '.')), tp = parseFloat(String(tpEl.value).replace(',', '.'));
      const req = {};
      if (sl > 0) req.sl = C.roundPrice(sl, sym.digits);
      if (tp > 0) req.tp = C.roundPrice(tp, sym.digits);
      if (req.sl == null && p.sl != null) req.sl = p.sl;
      if (req.tp == null && p.tp != null) req.tp = p.tp;
      if (req.sl == null && req.tp == null) { st.busy = false; return; }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      await st.api.protect(p.id, req);
      st.editId = null;
    }
    toast(t('done'));
  } catch (e) {
    if (st.api.forgetPosition && /not.?found|no such|not exist|NOT_FOUND|already closed/i.test(String((e && (e.message || e.code)) || e))) { st.api.forgetPosition(p.id); toast(t('posGone')); } else fail(e);
  }
  st.busy = false;
  setTimeout(refreshAll, 500); setTimeout(refreshAll, 2000);
}

// Быстрое закрытие на вкладке «Скальп»: одно нажатие, без подтверждения (закрытие снижает риск).
function renderScalpPos(total, hasTotal) {
  const card = $('scQuick'); if (!card) return;
  card.style.display = st.positions.length ? 'block' : 'none';
  $('scPosTotal').textContent = hasTotal ? money(total) : '';
  $('scPosList').innerHTML = st.positions.map((p) => {
    const net = posNet(p);
    return '<div class="pos" data-id="' + p.id + '"><div class="h"><b>' + esc(p.symbolName) + '</b><span class="side ' + p.side + '">' + esc(t(p.side)) + '</span><span>' + esc(C.fmtLots(posLots(p))) + '</span>'
      + '<span class="pnl ' + (net == null ? '' : net >= 0 ? 'up' : 'dn') + '">' + esc(net == null ? '—' : money(net)) + '</span>'
      + '<button class="sm red" data-sc="close" style="margin-left:8px">' + esc(t('scClose')) + '</button></div></div>';
  }).join('');
}

async function closeAll() {
  if (st.armed !== 'all') { st.armed = 'all'; clearTimeout(st.armTimer); st.armTimer = setTimeout(() => { st.armed = null; renderPositions(); }, 4000); renderPositions(); return; }
  disarm(); st.busy = true;
  for (const p of st.positions.slice()) {
    try { await st.api.close(p.id, st.api.proto === 'v1' ? p.volume : undefined); } catch (e) { fail(e); }
  }
  st.busy = false; toast(t('done'));
  setTimeout(refreshAll, 500); setTimeout(refreshAll, 2000);
}

// ---------- Счёт и день ----------
async function refreshAccount() {
  if (!st.api) return;
  try { st.account = await st.api.account(); const rec = st.s.acct && st.s.acct[acctKey()]; if (rec && acctType() && st.account.balance > 0 && rec.bal !== st.account.balance) { rec.bal = st.account.balance; saveSettings(); } renderAccount(); compute(); } catch (e) { st.lastError = 'account: ' + String(e && e.message || e); }
}
function renderAccount() {
  const a = st.account; if (!a) return;
  $('acc').innerHTML = '<b>' + esc(money(a.balance)) + '</b>' + (a.equity != null ? '<br><span style="color:var(--mut)">' + esc(money(a.equity)) + '</span>' : '');
  $('riskMoneyBtn').textContent = cur() || '¤';
}

async function refreshDay() {
  if (!st.api || !st.account) return;
  const now = Date.now();
  let deals = [];
  // Если cTrader не отдал сделки, прежний итог дня остаётся: обнулять его нельзя, иначе снимется дневной лимит.
  try { deals = await st.api.deals(C.startOfLocalDay(now), now + 60000); } catch (e) { st.lastError = 'deals: ' + String(e && e.message || e); if (st.day) return; }
  let floating = st.account.unrealized;
  if (floating == null) { floating = 0; for (const p of st.positions) { const n = posNet(p); if (n != null) floating += n; } }
  let realized = 0; for (const d of deals) realized += Number(d.net) || 0;
  const startBalance = (st.account.balance || 0) - realized;
  st.day = { ...C.daySummary({ deals, floating, startBalance, limitPct: st.s.dayLimitPct }), floating, startBalance };
  renderDay(); compute();
}
function renderDay() {
  const d = st.day; if (!d) return;
  const el = $('dayTotal');
  el.textContent = money(d.total);
  el.className = d.total > 0 ? 'up' : d.total < 0 ? 'dn' : '';
  $('dayPct').textContent = d.startBalance > 0 ? (d.total >= 0 ? '+' : '−') + Math.abs(d.total / d.startBalance * 100).toFixed(2) + '%' : '';
  $('dayRealized').textContent = money(d.realized);
  $('dayFloat').textContent = money(d.floating);
  $('dayTrades').textContent = String(d.trades);
  $('dayWL').textContent = d.wins + ' / ' + d.losses;
  const bar = $('dayBar');
  const pct = Math.min(100, Math.round(d.used * 100));
  bar.style.width = pct + '%';
  bar.className = pct >= 100 ? 'bad' : pct >= 70 ? 'warn' : '';
  $('dayLimitText').textContent = d.limit > 0 ? money(d.limit) : t('limitOff');
  $('dayHint').textContent = d.limit > 0 ? t('used', { pct }) + ' · ' + st.s.dayLimitPct + '% ' + t('ofBal') : '';
}

// Сверка списка позиций с историей сделок cTrader: не чаще раза в 20 секунд.
let syncAt = 0, syncBusy = false;
async function syncPositions(force) {
  if (!st.api || !st.api.syncPositions || syncBusy || (!force && Date.now() - syncAt < 20000)) return;
  syncBusy = true; syncAt = Date.now();
  try { await st.api.syncPositions(Date.now() - 7 * 86400000); } catch (e) { st.lastError = 'sync: ' + String(e && e.message || e); }
  syncBusy = false; refreshPositions();
}
function refreshAll() { refreshPositions(); refreshAccount(); refreshDay(); }
function tick() {
  if (document.hidden) return;
  if (st.tab === 'pos' || st.api.proto === 'v1') refreshPositions();
}
let execTimer = null;
function onExec(ev) {
  if (ev && ev.kind === 'error') { const i = ev.info || {}; fail({ message: i.description || i.errorCode || 'order error' }); }
  clearTimeout(execTimer);
  execTimer = setTimeout(refreshAll, 400);
}

// ---------- Интерфейс ----------
function applyLang() {
  document.documentElement.lang = st.s.lang;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.getAttribute('data-t')); });
  const tabName = { entry: 'tEntry', scalp: 'tScalp', pos: 'tPos', day: 'tDay', scan: 'tScan' };
  Array.from($('tabs').children).forEach((b) => { const k = b.getAttribute('data-tab'); if (tabName[k]) b.textContent = t(tabName[k]); else { b.setAttribute('aria-label', t('tSet')); b.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'; } });
  renderScan();
  const ot = $('otype').children;
  ot[0].textContent = t('market'); ot[1].textContent = t('limit'); ot[2].textContent = t('stopOrd');
  $('entryPrice').placeholder = t('entryPh');
  $('dayRefresh').textContent = t('refresh');
  $('diagCopy').textContent = t('diagCopy');
  $('beta').textContent = t('beta');
  applyChartBox();
  $('helpOpen').textContent = (HELP[st.s.lang] || HELP.en).btn;
  $('helpStart').textContent = (HELP[st.s.lang] || HELP.en).title;
  renderSignal();
  $('betaNote').textContent = t('betaNote', { v: VERSION });
  renderChips();
  setSeg('setLang', st.s.lang);
  if (st.api) setConn(st.api.proto === 'sim' ? 'sim' : 'ok');
}
function setSeg(id, value) { Array.from($(id).children).forEach((b) => { b.className = b.getAttribute('data-v') === String(value) ? 'on' : ''; }); }

function renderChips() {
  const rs = st.s.riskMode === 'pct' ? [0.25, 0.5, 1, 2] : [10, 25, 50, 100];
  const curV = st.s.riskMode === 'pct' ? st.s.riskPct : st.s.riskMoney;
  $('riskChips').innerHTML = rs.map((v) => '<button class="chip' + (v === curV ? ' on' : '') + '" data-v="' + v + '">' + v + (st.s.riskMode === 'pct' ? '%' : '') + '</button>').join('');
  const tps = [['none', t('none')], ['r1', '1R'], ['r1.5', '1.5R'], ['r2', '2R'], ['r3', '3R'], ['pips', t('pips')], ['trail', t('tTrail')]];
  const curT = st.s.tpMode === 'r' ? 'r' + st.s.tpR : (st.s.tpMode === 'none' && st.s.trailing ? 'trail' : st.s.tpMode);
  $('tpChips').innerHTML = tps.map(([v, l]) => '<button class="chip' + (v === curT ? ' on' : '') + '" data-v="' + v + '"><span>' + esc(l) + '</span><small></small></button>').join('');
  $('tpPips').style.display = st.s.tpMode === 'pips' ? 'block' : 'none';
}
function isFavName(nm) { return st.s.favs.some((n) => n.toUpperCase() === String(nm).toUpperCase()); }
function toggleFav(nm) {
  const i = st.s.favs.findIndex((n) => n.toUpperCase() === String(nm).toUpperCase());
  if (i >= 0) st.s.favs.splice(i, 1); else st.s.favs.push(nm);
  saveSettings(); renderFavs();
}
function renderFavs() {
  const have = st.s.favs.map((n) => st.symbols.find((s) => s.name.toUpperCase() === n.toUpperCase())).filter(Boolean);
  $('favs').innerHTML = have.map((s) => '<button class="chip' + (st.sym && st.sym.id === s.id ? ' on' : '') + '" data-id="' + s.id + '">' + esc(s.name) + '</button>').join('') + '<button class="chip" data-add="1">+</button>';
  const isFav = !!(st.sym && isFavName(st.sym.name));
  $('favBtn').textContent = isFav ? '★' : '☆'; $('favBtn').className = isFav ? 'on' : '';
  $('setFavList').innerHTML = st.s.favs.map((n) => '<span class="chip" style="cursor:default">' + esc(n) + '</span>').join('');
  $('setFavBtn').textContent = t('setFavBtn');
  if ($('pick').className) renderSymList();
}
const PICK_MAX = 150;
function renderSymList() {
  const qy = $('symSearch').value.trim();
  const catName = { fav: 'cFav', all: 'cAll', fx: 'cFx', met: 'cMet', idx: 'cIdx', com: 'cCom', cry: 'cCry', other: 'cOther' };
  const present = new Set(st.symbols.map((s) => (s.info ? s.info.cat : 'other')));
  const cats = ['fav', 'all', ...CATS.filter((c) => present.has(c))];
  if (!cats.includes(st.pickCat)) st.pickCat = 'all';
  const cat = qy ? 'all' : st.pickCat;
  $('pickCats').innerHTML = cats.map((c) => '<button class="chip' + (c === cat ? ' on' : '') + '" data-c="' + c + '">' + esc(t(catName[c])) + '</button>').join('');
  const row = (s, opts) => '<div class="prow"><button class="pn' + (st.sym && st.sym.id === s.id ? ' cur' : '') + '" data-id="' + s.id + '">' + esc(s.name) + (s.desc ? '<small>' + esc(s.desc) + '</small>' : '') + '</button>'
    + (opts && opts.up ? '<button class="pu" data-up="' + esc(s.name) + '" aria-label="up">↑</button>' : '')
    + '<button class="pf' + (isFavName(s.name) ? ' on' : '') + '" data-fav="' + esc(s.name) + '" aria-label="favourite">' + (isFavName(s.name) ? '★' : '☆') + '</button></div>';
  let html = ''; let hint = '';
  if (cat === 'fav') {
    html = st.s.favs.map((n, i) => { const s = st.symbols.find((x) => x.name.toUpperCase() === n.toUpperCase());
      return s ? row(s, { up: i > 0 }) : '<div class="prow"><button class="pn gone" disabled>' + esc(n) + '<small>' + esc(t('pickGone')) + '</small></button><button class="pf on" data-fav="' + esc(n) + '">★</button></div>'; }).join('');
    hint = st.s.favs.length ? t('pickHow') : t('pickFavEmpty');
  } else {
    let list = qy ? searchSymbols(st.symbols, qy, st.s.favs) : st.symbols.filter((s) => cat === 'all' || (s.info && s.info.cat === cat));
    const total = list.length; list = list.slice(0, PICK_MAX);
    html = list.map((s) => row(s)).join('');
    hint = !total ? t('pickNone') : total > PICK_MAX ? t('pickMore', { n: PICK_MAX }) : t('pickHow');
  }
  $('symList').innerHTML = html; $('pickHint').textContent = hint;
}
function openPick(cat) {
  if (cat) st.pickCat = cat;
  $('pickTitle').textContent = t('pickTitle'); $('symSearch').placeholder = t('pickPh'); $('symSearch').value = '';
  $('pick').className = 'on'; $('pick').scrollTop = 0; document.body.style.overflow = 'hidden';
  renderSymList();
}
function closePick() { if (!$('pick').className) return; $('pick').className = ''; document.body.style.overflow = $('help').className ? 'hidden' : ''; try { $('symSearch').blur(); } catch (e) { /* поле уже без фокуса */ } }
function fillForm() {
  setSeg('riskMode', st.s.riskMode);
  $('riskVal').value = st.s.riskMode === 'pct' ? st.s.riskPct : st.s.riskMoney;
  $('tpPips').value = st.s.tpPips;
  setSeg('otype', st.s.otype);
  $('entryRow').style.display = st.s.otype === 'market' ? 'none' : 'flex';
  $('pendNote').style.display = st.s.otype === 'market' ? 'none' : 'block';
  $('trail').checked = !!st.s.trailing;
  $('setDayLimit').value = st.s.dayLimitPct;
  $('setBlock').checked = !!st.s.blockOnLimit;
  $('setMaxLots').value = st.s.maxLots;
  $('setBeOffset').value = st.s.beOffset;
  $('setConfirm').checked = !!st.s.confirm;
  $('setAlert').checked = !!st.s.alert; $('setSoft').checked = !!st.s.soft;
  $('setAllowLive').checked = !!st.s.allowLive;
  renderChips();
}
function renderDiag() {
  const a = st.api;
  const info = {
    version: VERSION, protocol: a ? a.proto : 'none', host: a ? a.host : '', calibration: st.calib, depositAsset: st.depAsset,
    convPath: st.convPath, account: a ? a.raw.account || st.account : null, symbol: a ? a.raw.symbol || st.sym : null,
    quote: st.sym ? st.quotes.get(st.sym.id) : null, lastError: st.lastError,
    signal: st.sig ? { tf: st.sig.tf, bars: st.sig.count, err: st.sig.err, res: st.sig.res } : null,
    chart: st.chart ? { ...st.chart.state(), key: st.cb.key, history: st.cb.more || 0 } : null,
    symbolsCount: st.symbols.length, balance: st.account ? st.account.balance : null, currency: cur(), env: st.account ? st.account.env : null,
    raw: a && a.raw && a.raw.dump ? a.raw.dump : undefined,
  };
  try { $('diag').textContent = JSON.stringify(info, null, 1); } catch (e) { $('diag').textContent = String(e); }
}

let bound = false;
function bindOnce() {
  if (bound) return; bound = true;
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.tab = b.getAttribute('data-tab');
    Array.from($('tabs').children).forEach((x) => { x.className = x === b ? 'on' : ''; });
    document.querySelectorAll('.tab').forEach((x) => { x.className = 'tab' + (x.id === 'tab-' + st.tab ? ' on' : ''); });
    if (st.tab === 'entry' && st.chart) requestAnimationFrame(() => st.chart.resize());
    if (st.tab === 'pos' || st.tab === 'scalp') { refreshPositions(); syncPositions(false); }
    if (st.tab === 'scalp') { st.scSlowAt = 0; renderScalp(); }
    if (st.tab === 'scan') { renderScan(); if (!st.scan.running && Date.now() - st.scan.at > 180000) runScan(); }
    if (st.tab === 'day') refreshDay();
    if (st.tab === 'set') renderDiag();
  });
  $('symBtn').addEventListener('click', () => openPick());
  $('manCard').addEventListener('toggle', () => { $('manSym').textContent = st.sym ? t('manSymNow', { s: st.sym.name }) : t('manSymNone'); });
  $('manAdd').addEventListener('click', async () => {
    const id = Number(String($('manId').value).replace(/\D/g, '')); const lots = Number(String($('manLots').value).replace(',', '.'));
    if (!st.sym || !st.api || !st.api.addManual) { toast(t('manSymNone')); return; }
    if (!(id > 0) || !(lots > 0)) { toast(t('manBad')); return; }
    st.api.addManual({ id, symbolId: st.sym.id, symbolName: st.sym.name, side: $('manSide').value, volume: Math.round(lots * (st.sym.lotSize || 0)), lots });
    $('manId').value = ''; $('manLots').value = ''; toast(t('manDone')); refreshPositions();
  });
  $('pickClose').addEventListener('click', closePick);
  $('symSearch').addEventListener('input', renderSymList);
  $('pickCats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.pickCat = b.getAttribute('data-c'); $('symSearch').value = ''; renderSymList(); });
  $('symList').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const fav = b.getAttribute('data-fav'); const up = b.getAttribute('data-up');
    if (fav) { toggleFav(fav); return; }
    if (up) { const i = st.s.favs.findIndex((n) => n.toUpperCase() === up.toUpperCase()); if (i > 0) { const x = st.s.favs.splice(i, 1)[0]; st.s.favs.splice(i - 1, 0, x); saveSettings(); renderFavs(); } return; }
    const id = Number(b.getAttribute('data-id')); if (id || id === 0) { $('tabs').querySelector('button[data-tab="entry"]').click(); selectSymbol(id); }
  });
  $('favs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-add')) { openPick('all'); return; } selectSymbol(Number(b.getAttribute('data-id'))); });
  $('favBtn').addEventListener('click', () => { if (st.sym) toggleFav(st.sym.name); });
  $('setFavBtn').addEventListener('click', () => openPick('fav'));
  $('indChips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.getAttribute('data-k'); const act = b.getAttribute('data-act');
    if (k) { st.s.ind[k] = !st.s.ind[k]; saveSettings(); }
    else if (act === 'add') st.addLevel = !st.addLevel;
    else if (act === 'clear' && st.sym) { delete st.s.levels[st.sym.name]; st.addLevel = false; saveSettings(); }
    applyChartBox(); showChart(); chartLines();
  });
  const nudge = (d) => { if (!st.sym) return; const q = st.quotes.get(st.sym.id) || {}; const cur = numVal('entryPrice') || q.bid || 0; if (!(cur > 0)) return;
    $('entryPrice').value = C.fmtPrice(cur + d * C.pipSize(st.sym), st.sym.digits); disarm(); compute(); };
  $('entryMinus').addEventListener('click', () => nudge(-1)); $('entryPlus').addEventListener('click', () => nudge(1));
  $('entryPrice').addEventListener('input', () => { disarm(); compute(); });
  $('riskMode').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.s.riskMode = b.getAttribute('data-v'); saveSettings(); fillForm(); compute();
  });
  $('riskVal').addEventListener('input', () => {
    const v = numVal('riskVal');
    if (st.s.riskMode === 'pct') st.s.riskPct = v; else st.s.riskMoney = v;
    saveSettings(); renderChips(); compute();
  });
  $('riskChips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = parseFloat(b.getAttribute('data-v'));
    if (st.s.riskMode === 'pct') st.s.riskPct = v; else st.s.riskMoney = v;
    $('riskVal').value = v; saveSettings(); renderChips(); compute();
  });
  const stepSl = (dir) => {
    const v = numVal('slPips');
    const step = v >= 100 ? 10 : v >= 20 ? 5 : 1;
    $('slPips').value = Math.max(1, clean(v + dir * step));
    compute();
  };
  const pickTf = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.s.tf = b.getAttribute('data-v'); saveSettings(); refreshSignal();
  };
  $('tfChips').addEventListener('click', pickTf);
  $('chartTf').addEventListener('click', pickTf);
  $('chOut').addEventListener('click', () => ensureChart().zoom(1 / 1.5));
  $('chIn').addEventListener('click', () => ensureChart().zoom(1.5));
  $('chFull').addEventListener('click', () => setChartFull($('chartBox').className.indexOf('full') < 0));
  $('chToggle').addEventListener('click', () => { st.s.chart = !st.s.chart; saveSettings(); applyChartBox(); });
  window.addEventListener('resize', () => { if (st.chart) st.chart.resize(); });
  $('sigStop').addEventListener('click', () => {
    const n = parseFloat($('sigStop').getAttribute('data-n'));
    if (n > 0) { $('slPips').value = n; if (st.sym) { st.s.sl[st.sym.name] = n; saveSettings(); } disarm(); compute(); toast(t('stopSet', { n })); }
  });
  $('fitStop').addEventListener('click', () => { const n = parseFloat($('fitStop').getAttribute('data-n')); if (n > 0) { $('slPips').value = n; if (st.sym) { st.s.sl[st.sym.name] = n; saveSettings(); } disarm(); compute(); } });
  $('useMin').addEventListener('click', () => { st.minKey = $('useMin').getAttribute('data-k') || ''; disarm(); compute(); });
  $('slMinus').addEventListener('click', () => stepSl(-1));
  $('slPlus').addEventListener('click', () => stepSl(1));
  $('slPips').addEventListener('input', compute);
  $('tpChips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = b.getAttribute('data-v');
    if (v === 'trail') { st.s.tpMode = 'none'; st.s.trailing = true; $('trail').checked = true; }
    else if (v === 'none') { st.s.tpMode = v; st.s.trailing = false; $('trail').checked = false; }
    else if (v === 'pips') st.s.tpMode = v; else { st.s.tpMode = 'r'; st.s.tpR = parseFloat(v.slice(1)); }
    saveSettings(); renderChips(); compute();
  });
  $('tpPips').addEventListener('input', () => { st.s.tpPips = numVal('tpPips'); saveSettings(); compute(); });
  $('otype').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.s.otype = b.getAttribute('data-v'); saveSettings(); fillForm();
    if (st.s.otype !== 'market' && st.sym && !numVal('entryPrice')) { const q = st.quotes.get(st.sym.id); if (q && q.bid > 0) $('entryPrice').value = C.fmtPrice(q.bid, st.sym.digits); }
    compute();
  });
  $('trail').addEventListener('change', () => { st.s.trailing = $('trail').checked; saveSettings(); renderChips(); compute(); });
  $('sellBtn').addEventListener('click', () => send('sell'));
  $('buyBtn').addEventListener('click', () => send('buy'));
  $('posList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) {   // нажатие на саму позицию: открыть её в cTrader
      const h = e.target.closest('.pos .h, .pos .meta'); const r = h && h.closest('.pos');
      if (r && st.api && st.api.openInternal) {
        const id = encodeURIComponent(r.getAttribute('data-id'));
        toast(t('openIn'));
        (async () => {
          let res = await st.api.openInternal('/positions/' + id + '/details');
          if (res && !res.ok) res = await st.api.openInternal('/positions/' + id + '/protect');   // запасной экран той же позиции
          toast(res && res.ok ? t('openOk') : t('openFail', { e: (res && res.err) || '' }), !(res && res.ok));
        })();
      }
      return;
    }
    const root = b.closest('.pos');
    posAction(root.getAttribute('data-id'), b.getAttribute('data-act'), root);
  });
  $('pendList').addEventListener('click', async (e) => {
    const fb = e.target.closest('button[data-act="forget"]');
    if (fb && st.api.forgetPending) { st.api.forgetPending(Number(fb.closest('.pos').getAttribute('data-oid'))); refreshPositions(); return; }
    const b = e.target.closest('button[data-act="cancel"]'); if (!b) return;
    const id = Number(b.closest('.pos').getAttribute('data-oid'));
    try { await st.api.cancel(id); toast(t('done')); } catch (err) {
      if (st.api.forgetPending && /not.?found|no such|unknown|not exist|NOT_FOUND|CANCEL_REJECTED/i.test(String((err && (err.message || err.code)) || err))) { st.api.forgetPending(id); toast(t('pendGone')); } else fail(err);
    }
    setTimeout(refreshAll, 500);
  });
  $('closeAll').addEventListener('click', closeAll);
  $('hxRun').addEventListener('click', runHistoryCheck);
  { const lm = $('lotsMan'); lm.placeholder = t('lotsAuto'); lm.value = st.s.lotsMan > 0 ? String(st.s.lotsMan) : '';
    lm.addEventListener('input', () => { const v = Number(String(lm.value).replace(',', '.')); st.s.lotsMan = v > 0 ? v : 0; saveSettings(); compute(); }); }
  $('scPosList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sc="close"]'); if (!b) return;
    const id = b.closest('.pos').getAttribute('data-id'); st.armed = 'c' + id; posAction(id, 'close', null);
  });
  $('scCloseAll').addEventListener('click', () => { st.armed = 'all'; closeAll(); });
  $('dayRefresh').addEventListener('click', () => { refreshAccount(); refreshPositions(); refreshDay(); });
  $('setLang').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.s.lang = b.getAttribute('data-v'); st.s.langSet = true; saveSettings(); applyLang(); compute(); renderPositions(); renderDay(); });
  const bindNum = (id, key, min) => $(id).addEventListener('input', () => { const v = numVal(id); st.s[key] = v >= (min || 0) ? v : (min || 0); saveSettings(); refreshDay(); compute(); });
  bindNum('setDayLimit', 'dayLimitPct', 0); bindNum('setMaxLots', 'maxLots', 0); bindNum('setBeOffset', 'beOffset', 0);
  const bindChk = (id, key) => $(id).addEventListener('change', () => { st.s[key] = $(id).checked; saveSettings(); refreshDay(); compute(); });
  bindChk('setBlock', 'blockOnLimit'); bindChk('setConfirm', 'confirm'); bindChk('setAllowLive', 'allowLive'); bindChk('setAlert', 'alert'); $('setSoft').addEventListener('change', () => { st.s.soft = $('setSoft').checked; saveSettings(); st.bt = null; renderBt(); if (st.sym) { const tf = curTf(); runBacktest(st.sym, tf, st.sym.id + '|' + tf); } refreshSignal(); });
  $('scVViews').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.s.domView = b.getAttribute('data-v'); saveSettings(); st.scSlowAt = 0; renderScalp(); });
  $('scanRun').addEventListener('click', runScan);
  $('scSell').addEventListener('click', () => { if (st.s.scOne !== false) send('sell', true); else $('sellBtn').click(); });
  $('scBuy').addEventListener('click', () => { if (st.s.scOne !== false) send('buy', true); else $('buyBtn').click(); });
  $('scOne').addEventListener('change', () => { st.s.scOne = $('scOne').checked; saveSettings(); disarm(); compute(); });
  $('scCenter').addEventListener('click', () => { st.lad = null; st.scSlowAt = 0; renderScalp(); });
  $('scanTfs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const tf = b.getAttribute('data-v'); const cur = scanTfs(); const i = cur.indexOf(tf);
    if (i >= 0) { if (cur.length < 2) return; cur.splice(i, 1); } else cur.push(tf);
    st.s.scanTf = G.TF_LIST.filter((x) => cur.includes(x)); saveSettings(); renderScan(); if (st.scan.running) st.scan.again = true; else runScan(); });
  $('scWin').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.scWin = Number(b.getAttribute('data-v')) || 60; st.scSlowAt = 0; renderScalp(); });
  $('scanGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !b.getAttribute('data-id')) return;
    const tf = b.getAttribute('data-tf'); if (tf) { st.s.tf = tf; saveSettings(); }
    $('tabs').querySelector('button[data-tab="entry"]').click(); selectSymbol(Number(b.getAttribute('data-id')));
  });

}

$('simBtn').addEventListener('click', () => start('sim'));

// Инструкция: отдельный экран поверх панели, свой переключатель языка.
let helpLang = null;
function renderHelp() {
  const H = HELP[helpLang] || HELP.en;
  $('helpTitle').textContent = H.title;
  $('helpClose').setAttribute('aria-label', H.close);
  $('helpToc').innerHTML = helpToc(helpLang);
  $('helpBody').innerHTML = helpHtml(helpLang, 'help/');
  setSeg('helpLang', helpLang);
}
function openHelp() {
  helpLang = HELP[st.s.lang] ? st.s.lang : 'en';
  renderHelp();
  $('help').className = 'on'; $('help').scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeHelp() { $('help').className = ''; document.body.style.overflow = ''; }
$('helpBtn').addEventListener('click', openHelp);
$('helpOpen').addEventListener('click', openHelp);
$('helpStart').addEventListener('click', openHelp);
$('helpStart').textContent = (HELP[st.s.lang] || HELP.en).title;
$('helpClose').addEventListener('click', closeHelp);
$('helpLang').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; helpLang = b.getAttribute('data-v'); renderHelp(); });
$('helpToc').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const el = document.getElementById(b.getAttribute('data-go')); if (!el) return;
  $('help').scrollTop = el.offsetTop - 56;
});
$('bannerBtn').addEventListener('click', () => setAcctType('demo'));
$('bannerBtn2').addEventListener('click', () => {
  if ($('bannerBtn2').getAttribute('data-m') === 'ask') { setAcctType('live'); return; }
  st.s.allowLive = true; saveSettings(); $('setAllowLive').checked = true; disarm(); compute();
});
$('acctReset').addEventListener('click', () => { setAcctType(null); $('tabs').querySelector('button[data-tab="entry"]').click(); window.scrollTo(0, 0); });
$('diagCopy').addEventListener('click', async () => {
  renderDiag();
  const text = $('diag').textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { /* пробуем запасной способ */ }
  if (!ok) {
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e) { ok = false; }
  }
  toast(t(ok ? 'copied' : 'copyFail'), !ok);
});
// Параметры, которые cTrader добавляет к адресу плагина: theme, lang, symbol.
const forced = params().get('proto');
const qLang = params().get('lang');
if (qLang && !st.s.langSet) st.s.lang = qLang === 'ru' ? 'ru' : 'en';
const qTheme = params().get('theme');
let light = qTheme === 'light';
if (!qTheme) { try { light = window.matchMedia('(prefers-color-scheme: light)').matches; } catch (e) { light = false; } }
document.documentElement.className = light ? 'light' : '';
const qSymbol = (params().get('symbol') || '').toUpperCase();
start(forced === '1' || forced === '2' || forced === 'sim' ? forced : undefined);

// Самообновление: cTrader и GitHub держат страницу в кэше. Сверяем версию без кэша и, если вышла новая, перезагружаемся по новому адресу.
try {
  if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) {
    fetch('version.json?ts=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((v) => {
      if (!v || !/^[0-9]{1,3}(\.[0-9]{1,3}){1,3}$/.test(String(v.version)) || v.version === VERSION) return;
      const q = params();
      if (q.get('_v') === v.version) return;
      q.set('_v', v.version);
      location.replace(location.pathname + '?' + q.toString());
    }).catch(() => {});
  }
} catch (e) { /* без самообновления */ }

// Для автоматических проверок.
window.__panel = { st, compute };
