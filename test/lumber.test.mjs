import '../js/lumber-core.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const L = globalThis.Lumber, { at, val, G } = L;
const getter = a => (x, y, z) => L.inside(x, y, z) ? a[at(x, y, z)] : 0;
const plant = (a, k, x, z, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a[at(x + i, G, z + j)] = val(k + '_sapling'); };

test('저장했다 읽으면 똑같다', () => { const a = L.sample(); assert.deepEqual(L.unpack(JSON.parse(JSON.stringify(L.pack(a)))), a); });
test('엉뚱한 파일은 거절한다', () => {
  assert.throws(() => L.unpack({}), /저장 파일/); const p = L.pack(L.empty()); p.runs[2] = 1; assert.throws(() => L.unpack(p), /깨졌/);
});
test('빈 땅은 재료가 0, 놓은 만큼만 센다', () => {
  const a = L.empty(); assert.deepEqual(L.materials(a), []);
  a[at(3, G, 3)] = val('spruce_slab', 2); a[at(4, G, 3)] = val('spruce_slab');
  assert.deepEqual(L.materials(a).map(m => [m.key, m.n]), [['spruce_slab', 3]]); assert.deepEqual(L.materials(a, G + 1), []);
});
test('4그루 묶음은 큰 나무 하나, 짙은 참나무 1그루는 안 자란다', () => {
  const a = L.empty(); plant(a, 'spruce', 10, 10, 2); plant(a, 'dark_oak', 30, 30, 1); plant(a, 'oak', 20, 20, 1);
  const g = L.grow(a); assert.deepEqual(g.trees.map(t => [t.type, t.big, !!t.alone]).sort(), [['dark_oak', false, true], ['oak', false, false], ['spruce', true, false]]);
  assert.ok(g.trees.find(t => t.type === 'spruce').logs >= 52); assert.equal(a[at(10, G, 10)], val('spruce_sapling'));
});
test('줄기 자리에 블록이 있으면 막힌 나무로 알린다', () => {
  const a = L.empty(); plant(a, 'jungle', 10, 10, 2); a[at(11, G + 5, 11)] = val('stone');
  const g = L.grow(a); assert.equal(g.trees[0].blocked, '위가 막힘'); assert.equal(g.logs, 0);
});
test('큰 나무 평균 원목이 바닐라 어림값과 맞는다', () => {
  const avg = t => { let s = 0; for (let i = 0; i < 400; i++) s += L.treeShape(t, true, i * 977).logs.length; return s / 400; };
  assert.ok(Math.abs(avg('spruce') - 84) < 6, avg('spruce')); assert.ok(Math.abs(avg('dark_oak') - 40) < 8, avg('dark_oak')); assert.ok(avg('jungle') > 78 && avg('jungle') < 105, avg('jungle'));
});
test('바라보는 블록과 면을 찾는다', () => {
  const a = L.empty(), hit = L.ray(getter(a), [5.5, 8, 5.5], [0, -1, 0], 10); assert.deepEqual([hit.cell, hit.n, hit.t], [[5, 3, 5], [0, 1, 0], 4]);
  a[at(5, G, 5)] = val('spruce_slab'); assert.equal(L.ray(getter(a), [5.5, 8, 5.5], [0, -1, 0], 10).p[1], 4.5);
  assert.equal(L.ray(getter(a), [5.5, 8, 5.5], [0, 1, 0], 10), null);
});
const check = a => { const g = L.grow(a), V = L.merge(a, g); return { g, V, b: L.bundles(V, g) }; };
test('다른 나무를 딱 붙이면 한 번에 베이고, 떨어뜨리면 따로 베인다', () => {
  const a = L.empty(); plant(a, 'dark_oak', 30, 30, 2); plant(a, 'pale_oak', 32, 30, 2); let r = check(a); assert.equal(r.b.length, 1); assert.equal(r.b[0].trees.length, 2); assert.equal(r.b[0].left, 0);
  const c = L.empty(); plant(c, 'dark_oak', 30, 30, 2); plant(c, 'dark_oak', 50, 30, 2); r = check(c); assert.equal(r.b.length, 2); assert.ok(r.b.every(b => !b.left));
});
test('잎에 닿은 장식 원목은 잎을 남긴다. 6칸까지만', () => {
  const a = L.empty(); plant(a, 'dark_oak', 30, 30, 2); const r = check(a); let x = 0; for (let i = 0; i < L.N; i++) if (r.g.over[i] && L.kind(r.g.over[i]).shape === 'leaves') x = Math.max(x, i % L.W);
  let i = 0; while (!(r.g.over[i] && L.kind(r.g.over[i]).shape === 'leaves' && i % L.W === x)) i++; a[i + 1] = val('spruce_log', 1); const q = check(a); assert.ok(q.b[0].left > 0); assert.equal(q.b[0].decor, 0);
  const f = L.fell(q.V, q.g.over, at(30, G, 30)); assert.equal(f.logs, q.b[0].logs); assert.equal(q.b[0].leaves - f.gone, q.b[0].left);
});
test('큰 가문비는 북서쪽이 막히면 안 자라고 동쪽은 괜찮다', () => {
  const a = L.empty(); plant(a, 'spruce', 30, 30, 2); a[at(29, G, 30)] = val('stone_slab'); assert.equal(L.grow(a).trees[0].blocked, '북서쪽이 막힘');
  a[at(29, G, 30)] = 0; a[at(32, G, 30)] = val('stone_slab'); assert.equal(L.grow(a).trees[0].blocked, '');
});
test('견본: 어떤 크기로 자라도 줄마다 묶음이 따로 베이고 잎과 장식 피해가 없다', () => {
  const a = L.sample(), want = L.LINES.flatMap(l => l.x.map(() => l.type)).sort();
  for (let salt = 0; salt < 12; salt++) {
    const g = L.grow(a, salt), b = L.bundles(L.merge(a, g), g); assert.deepEqual(g.trees.filter(t => t.blocked || t.alone).map(t => [t.type, t.x, t.z, t.blocked]), []);
    assert.deepEqual(b.filter(q => q.left || q.decor).map(q => [q.trees[0].type, q.trees[0].x, q.trees[0].z, q.left, q.decor]), []);
    const many = b.filter(q => q.trees.length > 1); assert.deepEqual(many.map(q => q.trees[0].type).sort(), want); assert.ok(many.every(q => q.trees.every(t => t.type === q.trees[0].type) && q.trees.length === L.SHAPES[q.trees[0].type].at.length));
  }
});
test('묶음 평균 원목이 적어 둔 값과 맞고 160개를 넘는다', () => {
  for (const [k, p] of Object.entries(L.SHAPES)) { const a = L.empty(); for (const [x, z] of L.cells4(k)) a[at(50 + x, G, 50 + z)] = val(k + '_sapling'); let s = 0; const n = 40; for (let i = 0; i < n; i++) { const g = L.grow(a, i), b = L.bundles(L.merge(a, g), g); assert.equal(b.length, 1, k); s += b[0].logs; } assert.ok(Math.abs(s / n - p.mean) < 12, k + s / n); assert.ok(p.mean >= 160); }
});
test('달리는 길에는 걸리는 블록이 없다', () => {
  const a = L.sample(), g = L.grow(a), V = L.merge(a, g); for (const { lane } of L.LINES) for (let x = 1; x < L.W - 1; x++) for (let k = -1; k <= 1; k++) for (let y = G; y < G + 2; y++) assert.equal(V[at(x, y, lane + k)], 0, `${x},${y},${lane + k}`);
});
test('넓히기 전 80×80 저장 파일도 읽는다', () => {
  const n = 80 * 80, a = L.unpack({ app: 'girin-lumber', size: [80, 40, 80], names: ['dirt', '', 'stone'], runs: [0, 0, n * 4, 2, 0, 1, 1, 0, n * 36 - 1] }); assert.equal(a[at(16, G, 16)], val('stone')); assert.equal(a[at(0, G - 1, 0)], val('grass'));
});
test('폴버니언: 5강 18.4초, 묶음당 2초면 9묶음. 기다림은 마나가 정한다', () => {
  const p = L.plan(5, 2, 160); assert.deepEqual([p.cuts, p.wait], [9, 600]); const s = p.rows.find(r => r.type === 'spruce'); assert.deepEqual([s.trees, s.saplings, s.uses, s.bone], [2, 8, 1, 9]);
  assert.ok(p.rows.find(r => r.type === 'oak').uses > 3); assert.equal(L.plan(20, 2, 160).wait, 880); assert.equal(L.plan(5, 2, 160, true).wait, 1200);
});

test('40자리 틀: 일곱 나무가 모두 자라고, 다 베면 잎이 안 남고, 한 번에 터지는 양이 작다', () => {
  for (const [t] of L.WOODS) for (let salt = 0; salt < 4; salt++) {
    const a = L.empty(), q = L.slots(t); assert.equal(q.length, L.FRAME.wide.includes(t) ? 20 : 40);
    for (const s of q) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) a[at(24 + s.x + i, G, 32 + s.z + j)] = val(t + '_sapling');
    const g = L.grow(a, salt); assert.ok(g.trees.every(k => !k.blocked && !k.alone), t); let V = L.merge(a, g); const b = L.bundles(V, g); assert.ok(b.length >= q.length * .85, t + b.length); assert.ok(Math.max(...b.map(k => k.logs)) <= 400, t + Math.max(...b.map(k => k.logs)));
    for (const k of b) V = L.fell(V, g.over, k.cells[0]).after; for (let i = 0; i < L.N; i++) if (g.over[i]) assert.equal(V[i], 0, t);
  }
});
test('렉이 크면 벨 수 있는 자리가 줄어든다', () => {
  assert.equal(L.lap('dark_oak', 29.8, 2.5, 0).n, 40); assert.ok(L.lap('dark_oak', 20, 2.5, .2).n < 40); assert.ok(L.lap('dark_oak', 20, 1.8, 0).time >= 19.4);
  assert.ok(L.lap('spruce', 29.8, 2.5, 0).n < 40); // 원목이 많은 나무는 초당 80칸에 걸린다
});
test('폴버니언 지속 시간 (R 1.1.1)', () => {
  assert.deepEqual([5, 14, 15, 20].map(k => L.AXE[k][0]), [18.4, 32, 33.4, 44.1]); assert.equal(Object.keys(L.AXE).length, 16); near2(L.plan(14, 2.5, 160).wait, 880);
  function near2(a, b) { assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`); }
});
