// Поиск инструментов «на любом языке»: по имени из cTrader, по описанию, по словам на русском,
// украинском, польском и английском, и по буквам, набранным в русской раскладке.

const CUR = {
  EUR: 'евро євро euro', USD: 'доллар долар dolar dollar бакс америка', GBP: 'фунт funt pound стерлинг sterling британия',
  JPY: 'йена иена єна jen yen япония', CHF: 'франк frank franc швейцария', AUD: 'австралийский австралійський австралия aussie оззи',
  CAD: 'канадский канадський канада canadian', NZD: 'новозеландский новозеландський новая зеландия kiwi киви',
  SEK: 'шведская крона швеция', NOK: 'норвежская крона норвегия', DKK: 'датская крона дания', PLN: 'злотый злотий zloty złoty польша',
  CZK: 'чешская крона чехия', HUF: 'форинт венгрия', TRY: 'лира турция', ZAR: 'рэнд ранд rand юар', MXN: 'песо мексика',
  SGD: 'сингапур', HKD: 'гонконг', CNH: 'юань yuan китай', CNY: 'юань yuan китай', ILS: 'шекель израиль', THB: 'бат таиланд',
};
const METAL = { XAU: 'золото gold złoto zloto', XAG: 'серебро срібло srebro silver', XPT: 'платина platinum platyna', XPD: 'палладий паладій palladium pallad' };
const CRYPTO = {
  BTC: 'биткоин біткоїн bitcoin биток', ETH: 'эфир ефір эфириум ethereum', LTC: 'лайткоин litecoin', XRP: 'рипл ripple', SOL: 'солана solana',
  DOGE: 'доги догикоин dogecoin', ADA: 'кардано cardano', BNB: 'бинанс binance', DOT: 'полкадот polkadot', LINK: 'чейнлинк chainlink',
  BCH: 'биткоин кэш bitcoin cash', AVAX: 'аваланч avalanche', XLM: 'стеллар stellar', MATIC: 'полигон polygon', TRX: 'трон tron', UNI: 'юнисвоп uniswap', EOS: 'еос',
};
// [шаблон имени, слова, раздел]
const PAT = [
  [/^(US500|SPX500|SP500|SPX|US500CASH|USA500)/, 'сп500 сп 500 s&p sp500 эсэнпи сипи америка сша', 'idx'],
  [/^(NAS100|USTEC|NDX|US100|NASDAQ|USTECH)/, 'насдак наздак nasdaq америка сша', 'idx'],
  [/^(US30|DJ30|WS30|DOW|WALLSTREET)/, 'доу джонс dow jones америка сша', 'idx'],
  [/^(US2000|RUSSELL|RTY)/, 'рассел russell америка сша', 'idx'],
  [/^(GER40|GER30|DE40|DE30|DAX)/, 'дакс dax германия німеччина niemcy germany', 'idx'],
  [/^(UK100|FTSE)/, 'футси ftse британия англия', 'idx'],
  [/^(FRA40|F40|CAC)/, 'как cac франция france', 'idx'],
  [/^(EUSTX50|STOXX50|EU50|EUR50|EUSTX)/, 'евростокс eurostoxx европа', 'idx'],
  [/^(JPN225|JP225|NIKKEI|JAP225)/, 'никкей nikkei япония', 'idx'],
  [/^(AUS200|AU200)/, 'австралия asx', 'idx'],
  [/^(HK50|HSI|HKG)/, 'гонконг ханг сенг hang seng', 'idx'],
  [/^(CN50|CHINA50|CHINAA50|CHINAH)/, 'китай china', 'idx'],
  [/^(ESP35|SPA35|IBEX)/, 'испания ibex', 'idx'],
  [/^(IT40|ITA40)/, 'италия italy', 'idx'],
  [/^(NETH25|NED25|AEX)/, 'нидерланды голландия', 'idx'],
  [/^(SWI20|SUI20|SMI)/, 'швейцария', 'idx'],
  [/^(VIX|VOLX)/, 'викс волатильность страх', 'idx'],
  [/^(USDX|DXY|DX)/, 'индекс доллара dollar index', 'idx'],
  [/(WTI|USOIL|XTI|CRUDE|^CL$|SPOTCRUDE)/, 'нефть нафта ropa oil wti', 'com'],
  [/(BRENT|UKOIL|XBR)/, 'нефть нафта ropa oil брент brent', 'com'],
  [/(NATGAS|XNG|NGAS|^NG$)/, 'газ gas gaz', 'com'],
  [/(COPPER|XCU)/, 'медь мідь miedź copper', 'com'],
  [/COFFEE/, 'кофе кава kawa', 'com'], [/SUGAR/, 'сахар цукор cukier', 'com'], [/COTTON/, 'хлопок бавовна', 'com'],
  [/COCOA/, 'какао', 'com'], [/WHEAT/, 'пшеница пшениця pszenica', 'com'], [/CORN/, 'кукуруза кукурудза', 'com'], [/SOYBEAN/, 'соя', 'com'],
  [/^(GOLD)/, 'золото gold złoto zloto', 'met'], [/^(SILVER)/, 'серебро срібло srebro silver', 'met'],
];

const RU = 'йцукенгшщзхъфывапролджэячсмитьбюіїє';
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.s]'";
export function layoutSwap(s) {
  let out = '';
  for (const ch of String(s).toLowerCase()) { const i = RU.indexOf(ch); out += i >= 0 ? EN[i] : ch; }
  return out;
}
const squash = (s) => String(s).toLowerCase().replace(/[\s/._\-&]+/g, '');

export function symbolInfo(name, desc) {
  const up = String(name).toUpperCase();
  const core = up.replace(/[^A-Z0-9]/g, '');
  let words = ''; let cat = 'other';
  const a = core.slice(0, 3), b = core.slice(3, 6);
  const head4 = Object.keys(CRYPTO).find((k) => core.startsWith(k));
  if (METAL[a]) { cat = 'met'; words = METAL[a] + ' ' + (CUR[b] || ''); }
  else if (head4 && (core.length <= head4.length + 4)) { cat = 'cry'; words = CRYPTO[head4] + ' крипта crypto ' + (CUR[core.slice(head4.length, head4.length + 3)] || ''); }
  else if (CUR[a] && CUR[b] && /^[A-Z]{6}/.test(core)) { cat = 'fx'; words = CUR[a] + ' ' + CUR[b]; }
  else {
    for (const [re, w, c] of PAT) { if (re.test(core)) { words = w; cat = c; break; } }
    if (cat === 'other' && /^[A-Z]{2,7}\d{2,4}$/.test(core)) cat = 'idx';
  }
  if (cat === 'idx') words += ' индекс index indeks';
  if (cat === 'met') words += ' металл metal';
  if (cat === 'fx') words += ' валюта форекс forex waluta';
  const hay = [up.toLowerCase(), core.toLowerCase(), String(desc || '').toLowerCase(), words].join(' ');
  return { cat, words, hay, flat: squash(hay) };
}

// list: [{id, name, desc, info}]; возвращает подходящие, лучшие сверху.
export function searchSymbols(list, query, favNames) {
  const q = String(query || '').trim().toLowerCase();
  const fav = new Set((favNames || []).map((n) => String(n).toUpperCase()));
  const rank = (s, score) => ({ s, score: score + (fav.has(s.name.toUpperCase()) ? 0.5 : 0) });
  if (!q) return list.slice();
  const terms = q.split(/[\s,/]+/).filter(Boolean);
  const out = [];
  for (const s of list) {
    const info = s.info || symbolInfo(s.name, s.desc);
    const nm = s.name.toLowerCase();
    let score = 0; let all = true;
    const whole = squash(q); const wholeSw = squash(layoutSwap(q));
    if (nm === whole || nm === wholeSw) score = 100;
    else if (nm.startsWith(whole) || nm.startsWith(wholeSw)) score = 60;
    else if (nm.includes(whole) || nm.includes(wholeSw)) score = 40;
    else {
      for (const term of terms) {
        const sw = layoutSwap(term);
        const hit = info.hay.includes(term) || info.flat.includes(squash(term)) || (sw !== term && (nm.includes(sw) || info.flat.includes(squash(sw))));
        if (!hit) { all = false; break; }
        score += info.hay.split(' ').some((w) => w.startsWith(term)) ? 12 : 6;
      }
      if (!all) continue;
    }
    out.push(rank(s, score));
  }
  out.sort((x, y) => y.score - x.score || x.s.name.localeCompare(y.s.name));
  return out.map((x) => x.s);
}

export const CATS = ['fx', 'met', 'idx', 'com', 'cry', 'other'];
