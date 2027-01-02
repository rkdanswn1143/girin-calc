import '../js/data.js'; import '../js/calc.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const { ALCH: D, Calc: C } = globalThis, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} ≠ ${b}`);
const get = n => D.potions.find(p => p.name === n);
// 이미지는 12/26 값으로 만든 것이라 그때의 기준가 · 재료비 · 토트의 축복으로 견준다. 재료비는 첫 재료 하나에 몰아 넣는다
const old = k => { const [price, cost] = D.image.old[k], p = { ...get(k), price }, keys = C.cost(p, {}).parts; return [p, { thothCost: 147.5, prices: Object.fromEntries(keys.map((x, i) => [x.key, i ? 0 : cost / x.n])) }]; };
const bless26 = f => { const now = [15, 20].map(i => D.pestle[i][1]); [D.pestle[15][1], D.pestle[20][1]] = [16.6, 28.5]; try { f(); } finally { [D.pestle[15][1], D.pestle[20][1]] = now; } };
test('이미지 1: 차수별 순수익 재현', () => {
  let n = 0;
  for (const [k, row] of Object.entries(D.image.tier)) row.forEach((v, i) => {
    const [p, o] = old(k), r = C.profit(p, { ...o, lv: [1, 10, 20, 30][i], plus: 0 });
    if (v == null) return assert.ok(r.locked, k); n++; near(r.hour, v, 80, `${k} ${i + 1}차`);
  });
  console.log('차수별 일치', n);
});
test('이미지 2: 막자 강화별 순수익 재현', () => {
  let n = 0;
  bless26(() => { for (const [k, row] of Object.entries(D.image.pestle)) row.forEach((v, i) => {
    const [p, o] = old(k); n++; near(C.profit(p, { ...o, lv: 30, plus: [0, 5, 10, 15, 20][i], powder: true, thoth: true }).hour, v, 80, `${k} ${i}`);
  }); });
  console.log('강화별 일치', n);
});
test('위키 숙련도 표', () => {
  for (const [l, t, u, s] of [[1, 33.57, .25, .05], [9, 33.57, 2.25, .45], [10, 57.5, 2.5, .5], [20, 69.5, 6.25, 1.5], [30, 72.15, 13.75, 3], [40, 74.8, 13.75, 6], [50, 75.65, 17.5, 11], [60, 76.5, 23.5, 13]]) {
    const k = C.skill(l); near(k.time * 100, t, 1e-6); near(k.up * 100, u, 1e-6); near(k.save * 100, s, 1e-6);
  }
});
test('위키 Lv60 · 20강 희귀 32.6%, 토트 희귀까지 78.1%', () => {
  near(C.profit(get('볼칸'), { lv: 60, plus: 20 }).dist[2], .326, .001);
  near(C.profit(get('볼칸'), { lv: 60, plus: 20, thoth: true }).dist[2], .781, .001);
});
test('강화 기대값을 모의 실험과 비교', () => {
  let s = 7; const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 | 0) >>> 0) / 2 ** 32;
  for (const protect of [false, true]) {
    const e = C.enhanceCost(0, 16, protect, 0, 0), N = 20000; let tries = 0, cookie = 0, stone = 0;
    for (let i = 0; i < N; i++) for (let l = 0, f = 0; l < 16;) {
      const [ok, c, drop, pity] = D.enhance[l], sure = pity && f >= pity; tries++; cookie += c; if (protect && drop && !sure) stone++;
      if (sure || rnd() * 100 < ok) { l++; f = 0; } else if (!protect && rnd() * 100 < drop) { l--; f = 0; } else f++;
    }
    near(tries / N / e.tries, 1, .02); near(cookie / N / e.cookie, 1, .02); if (protect) near(stone / N / e.stone, 1, .02);
  }
});
test('재료값을 다 넣으면 입력값을 쓴다', () => {
  const r = C.cost(get('숲'), { prices: { '참나무 심재': 30, '순수한 레드스톤': 40, 뼛가루: 1, 물병: 1 } });
  assert.equal(r.value, 119); assert.equal(r.from, '입력');
});
test('R 1.1.0: 줄어든 재료, 오른 토트의 축복, 시세 없는 재료는 어림값', () => {
  const need = n => { const p = get(n); return [p.woodN, p.oreN]; };
  assert.deepEqual(['활력', '화덕', '흐름', '파도', '미식', '토트'].map(need), [[1, 2], [1, 1], [4, 2], [4, 1], [4, 1], [5, 1]]);
  assert.deepEqual([10, 11, 15, 20].map(i => D.pestle[i][1]), [11.6, 13, 25.4, 45.5]);
  const zero = { 뼛가루: 0, 물병: 0 }, none = C.cost(get('숲'), { prices: {} }), est = C.cost(get('숲'), { market: zero }), part = C.cost(get('숲'), { market: { ...zero, '참나무 심재': 20 } });
  assert.deepEqual([none.value, none.from], [null, '없음']); assert.deepEqual([est.value, est.from], [18 + 2 * 63, '어림']); assert.deepEqual([part.value, part.from], [20 + 2 * 63, '어림']);
  assert.equal(C.cost(get('숲'), { market: { ...zero, '참나무 심재': 20, '순수한 레드스톤': 50 } }).from, '시세');
});
test('확률 합 1, 숙련도 범위', () => {
  for (const p of D.potions) for (const lv of [1, 15, 30, 60]) for (const plus of [0, 7, 20]) {
    const r = C.profit(p, { lv, plus, powder: true, thoth: true, stone: true, twin: true }); if (!r.locked) near(r.dist.reduce((a, b) => a + b), 1, 1e-9);
  }
});

test('강화비: 운 모의 실험 평균이 기대값과 같고, 자동은 두 방법보다 비싸지 않다', () => {
  const craft = 5 * 240 + 18000 + 5 * 410 + 1500, stone = 55000, none = Array(20).fill(false), all = D.enhance.map(x => x[2] > 0), auto = C.enhanceGuard(craft * 2, stone);
  for (const g of [none, all, auto]) near(C.enhanceLuck(0, 15, g, craft, stone).mean / C.enhanceCost(0, 15, g, craft * 2, stone).total, 1, .03);
  for (let to = 11; to <= 20; to++) { const f = g => C.enhanceCost(0, to, g, craft * 2, stone).total; assert.ok(f(auto) <= Math.min(f(none), f(all)) * (1 + 1e-9)); }
});
test('보호의 돌: 싸면 하락 단계마다 쓰고, 비싸면 안 쓴다', () => {
  const free = Calc.enhanceGuardPlan(20000, 1), dear = Calc.enhanceGuardPlan(20000, 1e12), mid = Calc.enhanceGuardPlan(20000, 30000);
  assert.ok(free.rows.length > 0 && free.rows.every(r => r.use && r.save > 0)); assert.ok(dear.rows.every(r => !r.use) && dear.first === -1);
  assert.equal(free.first, free.rows[0].i);
  for (const r of mid.rows) { assert.equal(r.use, mid.guard[r.i]); assert.equal(r.use, r.save > 0); if (r.even != null) assert.equal(r.use, r.even > 30000); }
});
test('제작대 수를 직접 넣으면 그 수로 1시간 값을 계산한다', () => {
  const p = get('이슬'), o = { lv: 30, plus: 0, market: { '수박 조각': 0, 물병: 0 } }, auto = C.profit(p, o), four = C.profit(p, { ...o, stands: '4' });
  near(four.made, auto.made / 2, 1e-9); near(four.hour, auto.hour / 2, 1e-6); // 30은 8대, 4대면 절반
  near(C.profit(p, { ...o, stands: '' }).hour, auto.hour, 1e-9); near(C.profit(p, { ...o, stands: 0 }).hour, auto.hour, 1e-9);
});
test('별 기준: 나온 비약이 모두 그 별이라고 치고 계산', () => {
  const o = { lv: 30, plus: 10, twin: true }, mix = D.potions.find(p => !p.sure && p.price), sure = D.potions.find(p => p.sure && p.price);
  mix.price.forEach((v, g) => { const r = C.profit(mix, { ...o, grade: g }); near(r.revenue, v * r.out, 1e-9); });
  assert.equal(C.profit(sure, { ...o, grade: 0 }).none, true); near(C.profit(sure, { ...o, grade: 2 }).revenue, C.profit(sure, o).revenue, 1e-9);
});
test('막자 커스텀 인챈트: 손계산과 같음', () => {
  const o = { lv: 30, plus: 20, twin: true }, mix = D.potions.find(p => !p.sure && p.price), at = (enchOn, x) => C.profit(mix, { ...o, enchOn, ...x }), b = at({});
  near(at({ '지혜의 부름': 5 }).out, b.out + .11, 1e-9); near(at({ '고운 가루': 5 }).made, b.made / .855, 1e-6); near(at({ '쌍둥이 플라스크': 5 }).made, b.made * 1.14, 1e-6);
  const g = at({ '영롱한 빛깔': 5 }); near(g.revenue, b.revenue + b.dist[2] * .18 * mix.price[2], 1e-6); near(g.exp, b.exp, 1e-9);
  near(at({ '지혜의 선물': 1 }).sec, b.sec * .994, 1e-9); near(at({ '멈추지 않는 증류': 5 }).sec, b.sec * .875, 1e-9);
  assert.equal(at({ '현자의 깨달음': 5 }).made, b.made); // 현자의 돌을 안 쓰면 효과가 없다
  const s = at({}, { stone: true }), k = at({ '현자의 깨달음': 5 }, { stone: true }); assert.equal(s.made, b.made); assert.ok(k.made > s.made && k.dist[2] >= s.dist[2]);
});
