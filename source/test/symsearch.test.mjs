import test from 'node:test'; import assert from 'node:assert/strict';
import { symbolInfo, searchSymbols, layoutSwap } from '../src/symsearch.js';
const names = ['EURUSD', 'GBPUSD', 'USDJPY', 'EURJPY', 'AUDCAD', 'XAUUSD', 'XAGUSD', 'XAUEUR', 'US500', 'NAS100', 'US30', 'GER40', 'UK100', 'JPN225', 'SpotCrude', 'SpotBrent', 'NatGas', 'BTCUSD', 'ETHUSD', 'AAPL.US', 'EURUSD.r', 'USDPLN'];
const list = names.map((name, i) => ({ id: i + 1, name, desc: name === 'AAPL.US' ? 'Apple Inc' : '' })); for (const s of list) s.info = symbolInfo(s.name, s.desc);
const find = (q) => searchSymbols(list, q, []).map((s) => s.name);
test('разделы', () => {
  const cat = (n) => symbolInfo(n, '').cat;
  assert.equal(cat('EURUSD'), 'fx'); assert.equal(cat('EURUSD.r'), 'fx'); assert.equal(cat('XAUUSD'), 'met'); assert.equal(cat('US500'), 'idx'); assert.equal(cat('GER40'), 'idx');
  assert.equal(cat('SpotCrude'), 'com'); assert.equal(cat('BTCUSD'), 'cry'); assert.equal(cat('AAPL.US'), 'other'); assert.equal(cat('USDPLN'), 'fx');
});
test('слова на разных языках', () => {
  assert.deepEqual(find('золото'), ['XAUEUR', 'XAUUSD']); assert.deepEqual(find('gold'), ['XAUEUR', 'XAUUSD']); assert.deepEqual(find('zloto'), ['XAUEUR', 'XAUUSD']);
  assert.deepEqual(find('серебро'), ['XAGUSD']); assert.deepEqual(find('срібло'), ['XAGUSD']);
  assert.deepEqual(find('евро йена'), ['EURJPY']); assert.deepEqual(find('фунт'), ['GBPUSD']); assert.deepEqual(find('злотый'), ['USDPLN']);
  assert.deepEqual(find('насдак'), ['NAS100']); assert.deepEqual(find('дакс'), ['GER40']); assert.deepEqual(find('доу'), ['US30']); assert.deepEqual(find('никкей'), ['JPN225']);
  assert.deepEqual(find('нефть'), ['SpotBrent', 'SpotCrude']); assert.deepEqual(find('брент'), ['SpotBrent']); assert.deepEqual(find('газ'), ['NatGas']);
  assert.deepEqual(find('биткоин'), ['BTCUSD']); assert.deepEqual(find('эфир'), ['ETHUSD']); assert.deepEqual(find('apple'), ['AAPL.US']);
});
test('имя из cTrader и русская раскладка', () => {
  assert.equal(find('eurusd')[0], 'EURUSD'); assert.deepEqual(find('EUR/USD').slice(0, 2), ['EURUSD', 'EURUSD.r']); assert.equal(find('us500')[0], 'US500');
  assert.equal(layoutSwap('угкгыв'), 'eurusd'); assert.equal(find('угкгыв')[0], 'EURUSD'); assert.equal(find('чфг')[0], 'XAUEUR'); assert.deepEqual(find('тфы'), ['NAS100']);
  assert.deepEqual(find('ъъъъ'), []); assert.equal(find('').length, list.length);
});
