import '../js/data.js'; import '../js/calc.js'; import '../js/cook-data.js'; import '../js/cook-calc.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const { COOK: D, CookCalc: K, Calc: C } = globalThis, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} ≠ ${b}`);
const get = n => D.dishes.find(p => p.name === n);
test('위키 숙련도 표', () => {
  for (const [l, t, u, s] of [[9, .9, 2.25, 3.4], [10, 39, 2.5, 4.2], [20, 40.5, 6.25, 5], [30, 41.25, 13.75, 6], [40, 42, 15.75, 6], [50, 45, 28.15, 11], [60, 48, 34.35, 13]]) {
    const k = K.skill(l); near(k.time * 100, t, .01); near(k.up * 100, u, .01); near(k.save * 100, s, .01);
  }
});
test('위키 예시: 전부 손질하면 51.4 / 21.4 / 20.2 / 7.0', () => {
  const up = K.skill(10).up * 100; // 숙련도 등급 상승을 빼서 "처음 요리사" 조건을 만든다
  const d = K.profit(get('옥수수전'), { lv: 10, plus: 0, prep: true, bookUp: -up }).dist;
  [51.4, 21.4, 20.2, 7].forEach((v, i) => near(d[i] * 100, v, .05));
  const e = K.profit(get('옥수수전'), { lv: 10, plus: 0, bookUp: -up }).dist; [60, 25, 5, 10].forEach((v, i) => near(e[i] * 100, v, .01));
});
test('Lv60 86초 요리는 44.7초(올림 45초)', () => assert.equal(K.profit(get('옥수수전'), { lv: 60, plus: 0 }).sec, 45));
test('손계산: Lv30 강화 없음 옥수수전', () => {
  const r = K.profit(get('옥수수전'), { lv: 30, plus: 0, twin: true });
  assert.equal(r.sec, 51); near(r.made, 494.12, .01);
  const n = .6 * .8625, a = .25 * .8625 + .6 * .1375, x = .05 + .25 * .1375;
  near(r.revenue, (n * 318 + a * 330 + x * 352) * 1.141 + .2, 1e-6); near(r.spend, (4 * 30 + 12 * 15) * .94, .01);
});
test('1단계는 물고기 등급대로, 희귀는 안 나옴', () => {
  assert.deepEqual(K.profit(get('무조림'), { lv: 1, plus: 0, fish1: '고급' }).dist, [.9, 0, 0, .1]);
  assert.deepEqual(K.profit(get('무조림'), { lv: 1, plus: 0, fish1: '희귀' }).dist, [0, .9, 0, .1]);
});
test('식칼 기술 기대값을 모의 실험과 비교', () => {
  let s = 11; const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 | 0) >>> 0) / 2 ** 32;
  const [, inst, , dur, cd, feast, max, mana] = D.knife[20], N = 400000; let slots = 0, done = 0;
  while (done < N) { if (rnd() * 100 >= inst) slots++; done += rnd() * 100 < feast ? max : 1; }
  const up = dur / Math.max(cd, mana * 40), o = { lv: 30, plus: 20 }, p = get('옥수수전');
  near(K.profit(p, { ...o, skills: true }).made / K.profit(p, o).made, 1 - up + up * done / slots, .01);
});
test('R 1.1.0: 2 · 3단계 20종은 작물 6개씩, 물고기 2마리씩', () => {
  const big = D.dishes.filter(d => d.kind === 's2' || d.kind === 's3'); assert.equal(big.length, 20);
  for (const d of big) { assert.deepEqual([...d.crops, ...d.fish].map(x => x[1]), [6, 6, 2, 2], d.name); assert.ok([318, 330].includes(d.price[0]), d.name); }
  assert.deepEqual(D.twin, [0, .076, .141, .141, .141]); // 핫픽스: 2 · 3차도 14.1%
  const c = K.cost(get('옥수수전'), { strict: true, market: { 밀: 0 } }); assert.deepEqual([c.value, c.from], [12 * 16 + 4 * 33, '어림']);
});
test('모든 요리: 확률 합 1, 강화할수록 이득', () => {
  for (const p of D.dishes) for (const lv of [1, 10, 30, 60]) {
    let last = -1e9;
    for (let plus = 0; plus <= 20; plus++) { const r = K.profit(p, { lv, plus, prep: true, twin: true, skills: true }); if (r.locked) break; near(r.dist.reduce((a, b) => a + b), 1, 1e-9); if (r.revenue != null) { assert.ok(r.revenue >= last, p.name); last = r.revenue; } }
  }
});
test('레벨 계획은 요리사 경험치표를 쓴다', () => {
  const r = C.levelPlan(get('감자 수프'), { plus: 0 }, 1, 2, 0, { profit: K.profit, exp: D.exp }); near(r.made, 1021 / 74, 1e-6);
});
test('재료값이 비면 순수익을 내지 않고, 손익분기 재료비를 넣으면 0이 된다', () => {
  const { COOK: K, CookCalc: C } = globalThis, p = K.dishes.find(d => d.name === '쑤기미 매운탕'), o = { lv: 30, plus: 10, strict: true, twin: true, hearth: true, gourmet: true, hearthCost: 84, gourmetCost: 170 };
  const a = C.profit(p, o); assert.equal(a.hour, undefined); assert.equal(a.spend, null);
  const v = a.maxCost / 32; // 재료 32개에 똑같이 나눔
  const prices = Object.fromEntries(C.cost(p, o).parts.map(x => [x.key, v]));
  assert.ok(Math.abs(C.profit(p, { ...o, prices }).hour) < 1e-6);
});

test('만드는 시간: 작업대마다 나눠 만들고 가장 늦은 작업대가 끝나는 때까지', () => {
  const p = get('쑤기미 매운탕'), r = K.profit(p, { lv: 30, plus: 0, prep: true }), t = C.timing(r, 30, 7, 100);
  assert.equal(r.sec, 43); assert.equal(t.total, 15 * 43); // 100번을 7대에 나누면 많은 곳이 15번
  assert.equal(t.full, 210); assert.equal(t.fullSec, 30 * 43); assert.equal(t.pieces, 300); near(t.prepMin, 56.25, 1e-9); near(t.prepMax, 225, 1e-9);
  assert.equal(C.timing(K.profit(p, { lv: 20, plus: 0 }), 20, 4, 1).full, 64);
});
test('별 기준: 나온 요리가 모두 그 별이라고 치고 계산', () => {
  const o = { lv: 30, plus: 0, twin: true }, at = (n, grade) => K.profit(get(n), { ...o, grade }), all = at('옥수수전', null);
  [318, 330, 352].forEach((v, g) => { const r = at('옥수수전', g); near(r.revenue, v * all.out, 1e-9); assert.deepEqual(r.dist, all.dist); near(r.per, r.revenue - r.spend, 1e-9); });
  const s1 = at('무조림', 2); assert.equal(s1.none, true); assert.equal(s1.hour, undefined); assert.equal(at('무조림', 1).none, false);
  const sell = () => [null, null, 400]; near(K.profit(get('옥수수전'), { ...o, grade: 2, sell }).revenue, 400 * all.out, 1e-9); // 다른 등급 시세가 없어도 계산된다
});
test('커스텀 인챈트: 칸은 식칼 +5 · +10 · +15 · +18에서 열리고 같은 효과는 하나만', () => {
  const e = (l, p) => C.enchant(l, p, D.enchant), four = ['풍요의 부름:5', '장인의 손맛:2', '물오른 손길:3', '두 개의 냄비:4'];
  assert.deepEqual(e(four, 4), {}); assert.deepEqual(e(four, 10), { '풍요의 부름': 5, '장인의 손맛': 2 }); assert.equal(Object.keys(e(four, 18)).length, 4);
  assert.deepEqual(e(['풍요의 부름:1', '풍요의 부름:5', '두 개의 냄비:5', '장인의 손맛:5'], 20), { '풍요의 부름': 1 });
});
test('커스텀 인챈트: 손계산과 같음', () => {
  const o = { lv: 30, plus: 15, twin: true }, p = get('옥수수전'), at = (enchOn, x) => K.profit(p, { ...o, enchOn, ...x }), b = at({});
  near(at({ '풍요의 부름': 5 }).out, b.out + .08, 1e-9); near(at({ '풍요의 부름': 5 }, { fever: true }).out, 1 + .141 * .9 + (.15 + .08) * 1.2, 1e-9);
  const f = at({ '장인의 손맛': 5 }); near(f.dist[2], b.dist[2] + (b.dist[0] + b.dist[1]) * .89, 1e-9); near(f.dist[3], .1, 1e-9);
  const w = at({ '물오른 손길': 5 }); near(w.sec, 51 * .845, 1e-9); near(w.out, b.out + .14 * .9, 1e-9); near(w.spend, b.spend + b.cost.value * .14 * .9, 1e-6); near(w.exp, b.exp, 1e-9);
  near(at({ '두 개의 냄비': 5 }).made, b.made * 1.14, 1e-6); near(at({ '두 개의 냄비': 5 }).spend, b.spend, 1e-9);
  assert.equal(at({ '번개 조리': 5, '풍요의 선물': 5 }).made, b.made); // 기술을 안 쓰면 효과가 없다
  const k = D.knife[15], up = k[3] / Math.max(k[4], 2 * k[7] / 3 * 60), s = at({ '번개 조리': 5 }, { skills: true });
  near(s.made, b.made * (1 - up) + b.made * up * (1 + k[5] / 100 * (k[6] - 1)) / (1 - k[1] / 100 - .22), 1e-6);
  const one = K.profit(get('무조림'), { ...o, fish1: '고급', enchOn: { '장인의 손맛': 5 } }); near(one.dist[1], .9 * .89, 1e-9); assert.equal(one.dist[2], 0);
  const t = C.timing(at({ '춤추는 칼날': 5 }, { prep: true }), 30, 7, 100), t0 = C.timing(at({}, { prep: true }), 30, 7, 100); near(t.prepMax, t0.prepMax * .86, 1e-9);
  near(at({ '춤추는 칼날': 5 }).sec, 51 * .953, 1e-9); // R 1.1.1: 요리 시간도 줄어든다
});
test('1개 원가: 판매금에서 원가를 빼면 순이익', () => {
  const o = { lv: 30, plus: 15, twin: true, skills: true, hearth: true, hearthCost: 113, gourmetCost: 0, enchOn: { '물오른 손길': 3 } };
  for (const p of D.dishes) { const r = K.profit(p, o); if (r.per != null) near(r.unit * r.out, r.revenue - r.per, 1e-6, p.name); }
  const r = C.profit(globalThis.ALCH.potions.find(p => !p.sure && p.price), { lv: 30, plus: 15, twin: true, thoth: true, market: {}, prices: { 물병: 0 } });
  if (r.per != null) near(r.unit * r.out, r.revenue - r.per, 1e-6);
});
