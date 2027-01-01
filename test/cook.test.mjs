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
