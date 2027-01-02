import '../js/data.js'; import '../js/calc.js'; import '../js/cook-data.js'; import '../js/cook-calc.js'; import '../js/hub-data.js'; import '../js/seen-data.js'; import '../js/market.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const i = (namespace, name, a, b = a, c = a) => ({ namespace, name, avgPrice: a, minPrice: b, maxPrice: c, volume: 30, currencyId: 'cookie' }), at = '2027-01-02T08:00:00.000Z';
test('공식 시세가 없는 재료는 확인해 둔 플리마켓 거래가로, 있으면 공식 시세로', () => {
  const m = Market.parse({ updatedAt: at, items: [i('BONE_MEAL', '뼛가루', 0), i('SUGAR', '설탕', 3), i('nx:gf_mineral_pure_iron', '순수한 철', 24), i('nx:gf_mineral_pure_redstone', '순수한 레드스톤', 55, 40, 63)] });
  assert.deepEqual([m.prices.뼛가루, m.low.뼛가루, m.seen.뼛가루], [9, 9, 9]);
  assert.deepEqual([m.prices.설탕, m.seen.설탕], [3, undefined]);
  assert.equal(m.prices['순수한 철'], 36); // 상점가로 온 값은 시세가 아니다
  assert.deepEqual([m.prices['순수한 레드스톤'], m.high['순수한 레드스톤']], [55, 63]);
});
test('거래가로 채우면 비약 · 요리 원가에 어림값이 남지 않는다', () => {
  const { prices } = Market.parse({ updatedAt: at, items: [i('nx:gf_mineral_pure_copper', '순수한 구리', 27, 18, 27), i('nx:birch_heartwood_gold_star', '자작나무 심재', 16, 8, 18)] });
  const c = Calc.cost(ALCH.potions.find(p => p.name === '산들바람'), { market: prices, lv: 30 });
  assert.deepEqual([c.value, c.from], [12 * 2 + 7, '시세']);
  assert.equal(CookCalc.cost(COOK.dishes.find(d => d.name === '무조림'), { market: prices, fish1: '고급' }).parts.find(x => x.key === '고급 고등어').price, 10);
});
