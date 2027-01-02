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
test('둘 중 비싼 쪽: 플리마켓은 하루 거래량까지만, 나머지는 상점', () => {
  const b = globalThis.Market.best([100, 110, null], [90, 210, 300], [50, 20, 10], [100, 80, 40]);
  assert.deepEqual(b, [{ price: 100, part: 0 }, { price: 210 * .25 + 110 * .75, part: .25 }, { price: 75, part: .25 }]);
  assert.deepEqual(globalThis.Market.best(null, false, null, [1, 1, 1]).map(x => x.price), [null, null, null]);
});
test('많이 팔리는 것: 별끼리 묶고 하루 평균, 안 팔린 것도 남긴다', () => {
  const r = (namespace, name, avgPrice, volume, tradeCount, currencyId = 'cookie') => ({ namespace, name, avgPrice, volume, tradeCount, currencyId });
  const got = Market.sold([r('nx:gf_dish_lemonade', '레몬에이드', 45, 300, 30), r('nx:gf_dish_lemonade_golden_star', '레몬에이드', 0, 60, 3), r('nx:gf_koi_golden_star', '최상급 비단잉어', 33, 30, 3), r('nx:gf_koi_silver_star', '신선한 비단잉어', 10, 3, 3), r('GOLD_BLOCK', '금 블록', 43, 9, 3), r('nx:gf_dish_x', '다른 화폐', 1, 9, 3, 'gem')], [{ kind: '비약', name: '숲의 비약' }, { kind: '요리', name: '레몬에이드' }]);
  const at = n => got.find(x => x.name === n);
  assert.equal(got.length, 4);
  assert.deepEqual([at('레몬에이드').d, at('레몬에이드').day, at('레몬에이드').cash, at('레몬에이드').deals, at('레몬에이드').p], [[100, 0, 20], 120, 4500, 11, [45, null, null]]);
  assert.deepEqual([at('비단잉어').kind, at('비단잉어').d], ['물고기', [0, 1, 10]]);
  assert.equal(Market.sold([r('nx:gf_protect_stone', '보호의 돌', 70000, 3, 3)])[0].kind, '강화 · 인챈트');
  assert.deepEqual([at('금 블록').kind, at('금 블록').star, at('숲의 비약').day], ['그 밖', false, 0]);
});
test('시세 없는 심재 · 광물은 다른 것의 플리마켓 값에 맞춰 어림하고, 부재료는 시세가 있으면 쓴다', () => {
  const market = { '자작나무 심재': 20, '정글나무 심재': 29, '벚나무 심재': 27, '순수한 다이아몬드': 165, '순수한 구리': 35, '순수한 석탄': 65, 뼛가루: 2, 물병: 0 };
  const g = Calc.guesses(market); assert.deepEqual([g.심재, g.순수한.청금석, g.순수한.레드스톤], [27, 117, 82]); // 광물은 어림값의 1.3배 안팎에 팔린다
  assert.deepEqual([Calc.guesses({}).심재, Calc.guesses({ '순수한 구리': 99 }).순수한.청금석], [18, 90]); // 하나뿐이면 원래 어림값
  const c = Calc.cost(ALCH.potions.find(p => p.name === '숲'), { market, lv: 30 });
  assert.deepEqual([c.value, c.from], [27 + 2 * 82 + 8 * 2, '어림']);
});
test('재료값은 시세 · 최저가 · 최고가를 따로 담고, 없는 값은 시세로 채운다', () => {
  const m = Market.parse({ updatedAt: '2027-01-01T10:30:00.000Z', items: [{ namespace: 'nx:gf_mineral_pure_diamond', name: '순수한 다이아몬드', avgPrice: 165, minPrice: 120, maxPrice: 170, currencyId: 'cookie' }, { namespace: 'nx:gf_mineral_pure_coal', name: '순수한 석탄', avgPrice: 65, currencyId: 'cookie' }, { namespace: 'SUGAR', name: '설탕', avgPrice: 0, minPrice: 0, maxPrice: 0, currencyId: 'cookie' }] });
  assert.deepEqual([m.prices, m.low, m.high], [{ '순수한 다이아몬드': 165, '순수한 석탄': 65 }, { '순수한 다이아몬드': 120, '순수한 석탄': 65 }, { '순수한 다이아몬드': 170, '순수한 석탄': 65 }]);
});
test('거래가 모자라 상점가로 온 심재 · 광물 · 비약은 시세가 없는 것으로 본다', async () => {
  await import('../js/data.js'); await import('../js/hub-data.js');
  const i = (namespace, name, a, b = a, c = a) => ({ namespace, name, avgPrice: a, minPrice: b, maxPrice: c, volume: 30, currencyId: 'cookie' });
  const m = Market.parse({ updatedAt: '2027-01-02T03:30:00.000Z', items: [i('nx:oak_heartwood_gold_star', '참나무 심재', 12), i('nx:birch_heartwood_gold_star', '자작나무 심재', 17, 12, 18), i('nx:gf_mineral_pure_iron', '순수한 철', 24), i('nx:gf_mineral_pure_coal', '순수한 석탄', 48), i('nx:gf_elixir_wave_golden_star', '파도의 비약', 203), i('nx:gf_elixir_ripple_golden_star', '물결의 비약', 230, 200, 250)] });
  assert.deepEqual(m.prices, { '자작나무 심재': 17, '순수한 석탄': 48 });
  assert.equal(m.sales.파도.p[2], null); assert.equal(m.sales.파도.day, 10); assert.equal(m.sales.물결.p[2], 230);
});
