import '../js/data.js'; import '../js/calc.js'; import '../js/cook-data.js'; import '../js/hub-data.js'; import '../js/hub-core.js'; import '../js/enchant-data.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('효과는 도구마다 일반 6개와 특수 1개, 단계는 5개, 나올 확률은 모두 더해 100%', () => {
  assert.equal(Object.keys(ENCH.EFFECTS).length, 10);
  for (const [k, list] of Object.entries(ENCH.EFFECTS)) {
    list.forEach(x => assert.equal(x[2].filter(Boolean).length, 5, x[0]));
    near(list.reduce((s, x) => s + x[3], 0), 100, .05);
    if (ENCH.TOOL[k]) assert.deepEqual([list.length, list.filter(x => x[4]).length], [7, 1], k);
  }
});
test('요리사 · 연금술사 계산기에 쓰는 수치와 같다', () => {
  for (const [job, D] of [['연금술사', ALCH], ['요리사', COOK]]) for (const [n, e] of Object.entries(D.enchant)) {
    const row = ENCH.EFFECTS[job].find(x => x[0] === n); assert.ok(row, n);
    assert.deepEqual(row[2].map(parseFloat), e.v, n); assert.equal(!!row[4], !!e.special, n);
  }
});
test('평균 합성 횟수와 드는 책', () => {
  near(ENCH.tries(1).n, 1.24); near(ENCH.tries(1).books, 2.24); near(ENCH.tries(2).n, 1.875);
  near(ENCH.tries(3).n, (1 - .8 ** 10) / .2); near(ENCH.tries(4).books, 2);
});
test('단계별 비용: 책값 + 합성 + 붙이기', () => {
  const p = n => ({ v: { '도구용 인챈트 북 I': 25000, '인챈트 합성제 II': 1000, '옅은 주문 잉크': 1500 }[n] }), ok = n => p(n).v ? p(n) : null, c = ENCH.costs('tool', ok);
  near(c[0].total, 25000 + 15000 + 50000); near(c[1].book, 25000 * 2.24 + 1.24 * 50000); near(c[1].put, 290000); assert.equal(c[2].total, null);
  assert.equal(ENCH.costs('dear', ok)[4].step.shard, 200); assert.equal(ENCH.costs('armor', ok)[0].fee, 25000);
});
test('시세 없는 합성제는 만드는 값으로, 잉크는 단계가 붙은 거래소 이름으로 찾는다', () => {
  const b = ENCH.buyPrice({ '마력의 스튜': 3000, '마력의 비약': 3000, '루미나이트 주괴': 9000, '옅은 주문 잉크 (I·II)': 1500 }, true);
  assert.equal(b('옅은 주문 잉크').v, 1500); near(b('인챈트 합성제 V').v, (12 * 3000 + 2 * 3000 + 1000) / 15); assert.equal(b('인챈트 합성제 V').est, true);
});
test('도구를 고른 감정은 책 조각에 직업 재료와 조각이 더 든다', () => {
  const a = ENCH.appraise('목수', n => ({ v: { '인챈트 책 조각': 700, '마력의 비약': 3400, '풀의 조각': 340 }[n] }));
  assert.deepEqual([a.any, a.pick], [7000, 13800]); assert.equal(ENCH.appraise('방어구', () => ({ v: 1 })).pick, null);
});
