import '../js/data.js'; import '../js/calc.js'; import '../js/cook-data.js'; import '../js/cook-calc.js'; import '../js/market.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const row = (namespace, name, avgPrice) => ({ namespace, name, avgPrice, currencyId: 'cookie' });
const m = Market.parse({ updatedAt: '2026-12-28T03:30:00.000Z', items: [row('nx:gf_stonefish_golden_star', '최상급 쑤기미', 35), row('nx:gf_stonefish_silver_star', '신선한 쑤기미', 0),
  row('nx:gf_red_king_crab_golden_star', '최상급 왕게', 35), row('nx:crop_pepper_gold_star', '고추', 16), row('nx:crop_radish_gold_star', '무', 16), row('nx:crop_radish', '무', 3),
  row('nx:oak_heartwood', '참나무 심재', 2), row('nx:oak_heartwood_gold_star', '참나무 심재', 17), row('nx:gf_mineral_pure_copper', '순수한 구리', 35), row('nx:gf_dish_lemonade', '레몬에이드', 50)] });
test('거래소 이름을 재료 등급에 맞춘다', () => {
  assert.equal(m.when, '12/28 12:30');
  assert.deepEqual(m.prices, { '희귀 쑤기미': 35, '희귀 왕게': 35, '희귀 고추': 16, '희귀 무': 16, '참나무 심재': 17, '순수한 구리': 35 });
});
test('재료값 우선순위: 입력 > 시세 > 하한', () => {
  const p = COOK.dishes.find(d => d.name === '쑤기미 매운탕'), c = o => CookCalc.cost(p, o), market = m.prices;
  assert.deepEqual([c({}).value, c({}).from], [300, '하한']);
  for (const strict of [false, true]) assert.deepEqual([c({ market, strict }).value, c({ market, strict }).from], [332, '시세']);
  assert.equal(c({ market, prices: { '희귀 왕게': 50 } }).value, 362);
  assert.equal(c({ strict: true }).value, null);
  assert.equal(CookCalc.cost(COOK.dishes[0], { market }).from, '하한');
  assert.equal(CookCalc.cost(COOK.dishes[0], { market, strict: true }).value, null);
});

test('플리마켓 판매가: 등급별 시세, 거래 부족이면 순수익 없음', () => {
  const e = (n, id, v) => ({ namespace: 'nx:gf_elixir_' + id, name: n + '의 비약', avgPrice: v, volume: 300, currencyId: 'cookie' });
  const { sales } = Market.parse({ updatedAt: '2026-12-28T03:30:00.000Z', items: [e('파도', 'wave_golden_star', 320), e('파도', 'wave', 0), e('볼칸', 'vulcan_golden_star', 203)] });
  assert.deepEqual(sales.파도, { p: [null, null, 320], d: [100, 0, 100], day: 200 });
  const run = n => Calc.profit(ALCH.potions.find(p => p.name === n), { lv: 30, plus: 0, twin: true, sell: x => sales[x] ? sales[x].p : false });
  assert.ok(Math.abs(run('파도').avg - 320) < 1e-9); // 희귀 확정이라 희귀 시세만 있으면 된다
  assert.equal(run('볼칸').avg, null); assert.equal(run('물결').avg, null);
});
