/* 벌목장 건축: 블록 · 땅 · 나무 · 견본. 화면과 무관한 계산만 둔다 */
(function (root) {
  // 7×7청크 = 112×112칸. G는 땅 위 첫 칸
  const W = 112, H = 40, D = 112, G = 4, N = W * H * D;
  const at = (x, y, z) => x + z * W + y * W * D;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;

  /* 블록. 칸 하나는 id + meta * 256 */
  const defs = [null], id = {};
  function add(key, name, cat, shape, tex, more) {
    id[key] = defs.length;
    defs.push(Object.assign({ key, name, cat, shape, tex, opaque: shape === 'cube' || shape === 'log', solid: !['cross', 'water'].includes(shape) }, more));
  }
  const WOODS = [['spruce', '가문비나무'], ['dark_oak', '짙은 참나무'], ['jungle', '정글나무'], ['oak', '참나무'], ['birch', '자작나무'], ['cherry', '벚나무'], ['pale_oak', '창백한 참나무']];
  for (const [w, n] of WOODS) {
    add(w + '_log', n + ' 원목', '나무', 'log', [w + '_top', w + '_log', w + '_top']);
    add(w + '_planks', n + ' 판자', '나무', 'cube', [w + '_planks']);
    add(w + '_stairs', n + ' 계단', '나무', 'stair', [w + '_planks']);
    add(w + '_slab', n + ' 반 블록', '나무', 'slab', [w + '_planks']);
    add(w + '_fence', n + ' 울타리', '나무', 'fence', [w + '_planks']);
    add(w + '_leaves', n + ' 잎', '식물', 'leaves', [w + '_leaves']);
    add(w + '_sapling', n + ' 묘목', '식물', 'cross', [w + '_sapling'], { sapling: w });
  }
  for (const [k, n] of [['stone', '돌'], ['cobble', '조약돌'], ['mossy', '이끼 낀 조약돌'], ['bricks', '석재 벽돌']]) {
    add(k, n, '돌', 'cube', [k]);
    add(k + '_stairs', n + ' 계단', '돌', 'stair', [k]);
    add(k + '_slab', n + ' 반 블록', '돌', 'slab', [k]);
    if (k !== 'stone') add(k + '_wall', n + ' 담장', '돌', 'wall', [k]);
  }
  add('grass', '잔디 블록', '땅', 'cube', ['grass_top', 'grass_side', 'dirt']);
  add('dirt', '흙', '땅', 'cube', ['dirt']);
  add('coarse', '거친 흙', '땅', 'cube', ['coarse']);
  add('podzol', '회백토', '땅', 'cube', ['podzol_top', 'podzol_side', 'dirt']);
  add('path', '흙 길', '땅', 'path', ['path_top', 'path_side', 'dirt']);
  add('gravel', '자갈', '땅', 'cube', ['gravel']);
  add('moss', '이끼 블록', '땅', 'cube', ['moss']);
  add('water', '물', '땅', 'water', ['water']);
  add('lily', '수련잎', '식물', 'flat', ['lily'], { solid: false });
  add('lantern', '랜턴', '장식', 'lantern', ['lantern'], { light: 15 });
  add('campfire', '모닥불', '장식', 'campfire', ['spruce_log', 'spruce_log', 'spruce_log'], { light: 15 });
  add('glass', '유리', '장식', 'glass', ['glass']);
  add('barrel', '통', '장식', 'cube', ['barrel_top', 'barrel_side', 'barrel_top']);
  add('table', '제작대', '장식', 'cube', ['table_top', 'table_side', 'oak_planks']);
  add('hay', '건초 더미', '장식', 'log', ['hay_top', 'hay_side', 'hay_top']);
  add('books', '책장', '장식', 'cube', ['oak_planks', 'books', 'oak_planks']);
  for (const [k, n] of [['tuft', '잔디'], ['fern', '고사리'], ['poppy', '양귀비'], ['dandelion', '민들레'], ['cornflower', '수레국화'], ['daisy', '데이지']])
    add(k, n, '식물', 'cross', [k], { replace: k === 'tuft' || k === 'fern' });

  const kind = v => defs[v & 255], meta = v => v >> 8;
  const val = (key, m = 0) => { if (!id[key]) throw new Error('없는 블록: ' + key); return id[key] | m << 8; };
  const opaque = v => v !== 0 && (kind(v).opaque || kind(v).shape === 'slab' && meta(v) === 2);

  /* 모양: 1칸을 16으로 나눈 상자들. 계단 방향 0 북(-z) 1 동(+x) 2 남(+z) 3 서(-x)는 높은 쪽, +4면 뒤집힘 */
  const FULL = [[0, 0, 0, 16, 16, 16]], DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const HALF = [[0, 0, 16, 8], [8, 0, 16, 16], [0, 8, 16, 16], [0, 0, 8, 16]];
  function joins(v, n) {
    if (!n) return false;
    const a = kind(v).shape, b = kind(n).shape;
    return opaque(n) || a === b;
  }
  function boxes(v, get, x, y, z) {
    const d = kind(v), m = meta(v);
    switch (d.shape) {
      case 'slab': return m === 2 ? FULL : m === 1 ? [[0, 8, 0, 16, 16, 16]] : [[0, 0, 0, 16, 8, 16]];
      case 'stair': { const [a, b, c, e] = HALF[m & 3], up = m & 4; return [up ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16], up ? [a, 0, b, c, 8, e] : [a, 8, b, c, 16, e]]; }
      case 'fence': case 'wall': {
        const f = d.shape === 'fence', p = f ? 6 : 4, out = [[p, 0, p, 16 - p, 16, 16 - p]], q = f ? 7 : 5, bars = f ? [[6, 9], [12, 15]] : [[0, 14]];
        DIR.forEach(([dx, dz], i) => {
          if (get ? !joins(v, get(x + dx, y, z + dz)) : i % 2 === 0) return;
          for (const [lo, hi] of bars) out.push(i === 0 ? [q, lo, 0, 16 - q, hi, p] : i === 1 ? [16 - p, lo, q, 16, hi, 16 - q] : i === 2 ? [q, lo, 16 - p, 16 - q, hi, 16] : [0, lo, q, p, hi, 16 - q]);
        });
        return out;
      }
      case 'flat': return [[1, 0, 1, 15, 1, 15]];
      case 'path': return [[0, 0, 0, 16, 15, 16]];
      case 'water': return [[0, 0, 0, 16, get && get(x, y + 1, z) && kind(get(x, y + 1, z)).shape === 'water' ? 16 : 14, 16]];
      case 'lantern': return m ? [[5, 1, 5, 11, 8, 11], [6, 8, 6, 10, 10, 10], [7, 10, 7, 9, 16, 9]] : [[5, 0, 5, 11, 7, 11], [6, 7, 6, 10, 9, 10]];
      case 'campfire': return [[1, 0, 0, 5, 4, 16], [11, 0, 0, 15, 4, 16], [0, 3, 1, 16, 7, 5], [0, 3, 11, 16, 7, 15]];
      case 'cross': return [[3, 0, 3, 13, 13, 13]];
      default: return FULL;
    }
  }

  /* 땅 */
  function empty() {
    const a = new Uint16Array(N);
    for (let y = 0; y < G; y++) a.fill(val(y === G - 1 ? 'grass' : 'dirt'), at(0, y, 0), at(0, y + 1, 0));
    return a;
  }

  /* 바라보는 곳에서 가장 가까운 블록. 없으면 null */
  function ray(get, o, d, max) {
    let c = o.map(Math.floor), step = d.map(v => v > 0 ? 1 : -1);
    const dt = d.map(v => v ? Math.abs(1 / v) : Infinity), t = o.map((v, i) => d[i] ? (d[i] > 0 ? c[i] + 1 - v : v - c[i]) * dt[i] : Infinity);
    for (let far = 0; far <= max;) {
      const v = get(...c);
      if (v && kind(v).shape !== 'water') {
        let best = null;
        for (const b of boxes(v, get, ...c)) {
          let lo = -Infinity, hi = Infinity, n = null;
          for (let i = 0; i < 3; i++) {
            const a = c[i] + b[i] / 16, e = c[i] + b[i + 3] / 16;
            if (!d[i]) { if (o[i] < a || o[i] > e) hi = -Infinity; continue; }
            const t0 = ((d[i] > 0 ? a : e) - o[i]) / d[i], t1 = ((d[i] > 0 ? e : a) - o[i]) / d[i];
            if (t0 > lo) { lo = t0; n = [0, 0, 0]; n[i] = -step[i]; }
            hi = Math.min(hi, t1);
          }
          if (lo <= hi && lo >= 0 && lo <= max && (!best || lo < best.t)) best = { t: lo, n, cell: c.slice(), v, p: o.map((q, i) => q + d[i] * lo) };
        }
        if (best) return best;
      }
      const i = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2;
      far = t[i]; t[i] += dt[i]; c[i] += step[i];
    }
    return null;
  }

  /* 나무. 크기 범위는 바닐라 마인크래프트를 따른 어림값이고 자리마다 늘 같은 모양이 나온다 */
  function random(seed) { let s = seed | 0; return n => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; const r = ((t ^ t >>> 14) >>> 0) / 4294967296; return n ? Math.floor(r * n) : r; }; }
  const BIG = ['spruce', 'dark_oak', 'jungle', 'pale_oak'], NEED4 = ['dark_oak', 'pale_oak'];
  function treeShape(type, big, seed) {
    const r = random(seed), logs = [], leaves = [], L = (x, y, z, a = 0) => logs.push([x, y, z, a]);
    const mid = big ? .5 : 0;
    const disc = (cx, y, cz, rad, rough = .35) => {
      const k = Math.ceil(rad + 1);
      for (let x = Math.floor(cx - k); x <= cx + k; x++) for (let z = Math.floor(cz - k); z <= cz + k; z++) {
        const e = Math.hypot(x - cx, z - cz); if (e <= rad - .5 || e <= rad + .25 && r() > rough) leaves.push([x, y, z]);
      }
    };
    const trunk = h => { for (let y = 0; y < h; y++) for (let x = 0; x <= (big ? 1 : 0); x++) for (let z = 0; z <= (big ? 1 : 0); z++) L(x, y, z); };
    let h;
    if (type === 'spruce') {
      h = big ? 13 + r(3) + r(15) : 6 + r(4); trunk(h);
      const crown = big ? Math.min(h - 3, 13 + r(5)) : h - 2, max = big ? 4.6 : 2.6;
      for (let i = -1; i < crown; i++) { const t = (i + 1) / crown; disc(mid, h - i - 1 + (i < 0 ? 0 : 0), mid, Math.max(big ? 1.2 : .6, max * t * (i % 3 === 0 ? .62 : i % 3 === 1 ? .84 : 1) + .5), .3); }
      disc(mid, h, mid, big ? 1 : .5, 0);
    } else if (NEED4.includes(type)) {
      h = 6 + r(3) + r(2); trunk(h);
      for (let x = -1; x <= 2; x++) for (let z = -1; z <= 2; z++) if ((x < 0 || x > 1 || z < 0 || z > 1) && !r(3)) { const n = 2 + r(3); for (let k = 0; k < n; k++) L(x, h - 2 - k, z); disc(x, h - 1, z, 1.8); }
      disc(.5, h - 2, .5, 3.6); disc(.5, h - 1, .5, 4.4); disc(.5, h, .5, 3.6); disc(.5, h + 1, .5, 1.8);
    } else if (type === 'jungle') {
      h = big ? 10 + r(3) + r(20) : 5 + r(6); trunk(h);
      if (big) {
        for (let y = h - 3 - r(3); y > h / 2; y -= 3 + r(4)) {
          const a = r() * 6.283; let x = 0, z = 0;
          for (let k = 1; k <= 4; k++) { x = Math.round(.5 + Math.cos(a) * (k + .6)); z = Math.round(.5 + Math.sin(a) * (k + .6)); L(x, y - 2 + (k >> 1), z, Math.abs(Math.cos(a)) > .7 ? 1 : 2); }
          disc(x, y, z, 2.6); disc(x, y + 1, z, 1.6);
        }
        disc(.5, h - 2, .5, 3.4); disc(.5, h - 1, .5, 4.8); disc(.5, h, .5, 3.8); disc(.5, h + 1, .5, 2);
      } else { disc(0, h - 2, 0, 2.4); disc(0, h - 1, 0, 2.2); disc(0, h, 0, 1.3); }
    } else if (type === 'cherry') {
      h = 7 + r(2); trunk(h);
      const a = r(4), [dx, dz] = DIR[a];
      for (const s of [1, -1]) { for (let k = 1; k <= 3; k++) L(dx * s * k, h - 3 + (s > 0 ? 0 : 1), dz * s * k, dx ? 1 : 2); L(dx * s * 3, h - 2 + (s > 0 ? 0 : 1), dz * s * 3); const X = dx * s * 3, Z = dz * s * 3; disc(X, h - 2, Z, 2.4); disc(X, h - 1, Z, 3); disc(X, h, Z, 2.4); }
      disc(0, h - 1, 0, 3.6); disc(0, h, 0, 3); disc(0, h + 1, 0, 1.6);
    } else {
      h = (type === 'birch' ? 5 : 4) + r(3); trunk(h);
      disc(0, h - 2, 0, 2.4); disc(0, h - 1, 0, 2.4); disc(0, h, 0, 1.4, .5); disc(0, h + 1, 0, .8, 0);
    }
    const seen = new Set(); // 가지가 겹친 칸은 한 번만 센다
    return { h, logs: logs.filter(l => { const k = l.slice(0, 3).join(); return !seen.has(k) && seen.add(k); }), leaves };
  }

  // 자라는 데 비어 있어야 하는 칸(minecraft.wiki Sapling, 자바판). 북서쪽 묘목 기준 [옆으로 몇 칸, 위로 몇 칸, 몇 칸 위부터]
  const ROOM = { spruce: [2, 7, 2], jungle: [1, 5, 1], oak: [1, 5, 1], birch: [1, 6, 1], cherry: [2, 8, 1], dark_oak: [1, 7, 1], pale_oak: [1, 7, 1] }, ROOM4 = { spruce: [2, 14, 1], jungle: [2, 11, 1] };
  const SOIL = ['grass', 'dirt', 'podzol', 'coarse', 'moss'];
  // 원목 · 잎 · 풀은 성장을 막지 않는다(자바판)
  const soft = v => !v || ['cross', 'leaves', 'log'].includes(kind(v).shape) && kind(v).key !== 'hay';
  // 심은 묘목이 다 자라면 어떤 모습인지. 땅은 바꾸지 않고 덧그릴 칸(over)과 그 칸이 몇 번째 나무 것인지(own)를 돌려준다
  function grow(world, salt = 0) { // salt를 바꾸면 다른 크기로 자란다
    const over = new Uint16Array(N), own = new Int16Array(N).fill(-1), used = new Set(), trees = [], saps = [];
    for (let i = W * D; i < N; i++) if (world[i] && kind(world[i]).sapling) saps.push(i);
    const w = (x, y, z) => inside(x, y, z) ? world[at(x, y, z)] : 0;
    const sap = (x, y, z) => { const v = w(x, y, z); return v && !used.has(at(x, y, z)) ? kind(v).sapling || '' : ''; };
    const plant = (x, y, z, type, big) => {
      const s = treeShape(type, big, x * 7919 + z * 104729 + y * 31 + salt * 1299709), cells = big ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]], no = trees.length;
      cells.forEach(([a, b]) => used.add(at(x + a, y, z + b)));
      let why = cells.every(([a, b]) => { const v = w(x + a, y - 1, z + b); return v && SOIL.includes(kind(v).key); }) ? '' : '바닥이 흙이 아님';
      const [side, tall, from] = big && ROOM4[type] || ROOM[type];
      for (let b = from; b <= tall; b++) for (let a = -side; a <= side; a++) for (let c = -side; c <= side; c++) if (!soft(w(x + a, y + b, z + c))) why = why || '위가 막힘';
      if (big && ROOM4[type]) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { // 큰 가문비 · 정글은 북서쪽 묘목 둘레가 비어야 한다
        if (a >= 0 && c >= 0) continue; const v = w(x + a, y, z + c); if (v && !(type === 'jungle' && ['log', 'leaves'].includes(kind(v).shape) && kind(v).key !== 'hay')) why = why || '북서쪽이 막힘';
      }
      const t = { x, y, z, type, big, h: s.h, logs: 0, blocked: why }; trees.push(t); if (why) return;
      const free = ([a, b, c]) => { if (!inside(x + a, y + b, z + c)) return false; const v = w(x + a, y + b, z + c); return !v || ['cross', 'leaves'].includes(kind(v).shape); };
      for (const l of s.logs) if (free(l)) { const i = at(x + l[0], y + l[1], z + l[2]); if (over[i] && kind(over[i]).shape === 'log') continue; over[i] = val(type + '_log', l[3]); own[i] = no; t.logs++; }
      for (const l of s.leaves) { const i = at(x + l[0], y + l[1], z + l[2]); if (free(l) && !world[i] && !over[i]) { over[i] = val(type + '_leaves'); own[i] = no; } }
    };
    const each = f => { for (const i of saps) { const y = i / (W * D) | 0, z = (i % (W * D)) / W | 0, x = i % W, k = sap(x, y, z); if (k) f(x, y, z, k); } };
    each((x, y, z, k) => { if (BIG.includes(k) && sap(x + 1, y, z) === k && sap(x, y, z + 1) === k && sap(x + 1, y, z + 1) === k) plant(x, y, z, k, true); });
    each((x, y, z, k) => { if (NEED4.includes(k)) { used.add(at(x, y, z)); trees.push({ x, y, z, type: k, big: false, h: 0, logs: 0, alone: true }); } else plant(x, y, z, k, false); });
    return { over, own, trees, logs: trees.reduce((n, t) => n + t.logs, 0) };
  }

  /* 폴버니언: 맞닿은(대각선 포함) 원목은 종류가 달라도 함께 베인다. 잎은 남은 원목까지 잎을 타고 6칸을 넘으면 사라진다 */
  const isLog = v => v !== 0 && kind(v).shape === 'log' && kind(v).key !== 'hay', isLeaf = v => v !== 0 && kind(v).shape === 'leaves';
  const NEAR = []; for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) if (x || y || z) NEAR.push([x, y, z]);
  const SIX = NEAR.filter(n => Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) === 1);
  const around = (i, list, f) => { const y = i / (W * D) | 0, z = (i % (W * D)) / W | 0, x = i % W; for (const [a, b, c] of list) if (inside(x + a, y + b, z + c)) f(at(x + a, y + b, z + c)); };
  const merge = (world, g) => { const V = world.slice(); for (let i = 0; i < N; i++) if (g.over[i]) V[i] = g.over[i]; return V; };
  // 한 번에 이어지는 원목 묶음마다: 나무, 원목 수, 딸려 베이는 장식 원목, 베어도 남는 잎
  function bundles(V, g) {
    const label = new Int32Array(N).fill(-1), out = [];
    for (let s = 0; s < N; s++) if (label[s] < 0 && isLog(V[s])) {
      const b = { trees: new Set(), cells: [s], logs: 0, decor: 0, left: 0, leaves: 0 }, no = out.length; label[s] = no; out.push(b);
      for (let q = 0; q < b.cells.length; q++) { const i = b.cells[q]; if (g.over[i]) { b.logs++; b.trees.add(g.own[i]); } else b.decor++; around(i, NEAR, j => { if (label[j] < 0 && isLog(V[j])) { label[j] = no; b.cells.push(j); } }); }
    }
    // 잎마다 6칸 안에서 닿는 서로 다른 묶음을 가까운 순서로 두 개까지 기억한다
    const a = new Int32Array(N).fill(-1), c = new Int32Array(N).fill(-1); let line = [];
    out.forEach((b, no) => { for (const i of b.cells) line.push([i, no]); });
    for (let d = 1; d <= 6; d++) { const next = []; for (const [i, no] of line) around(i, SIX, j => { if (!isLeaf(V[j]) || a[j] === no || c[j] === no) return; if (a[j] < 0) a[j] = no; else if (c[j] < 0) c[j] = no; else return; next.push([j, no]); }); line = next; }
    const of = new Map(); out.forEach((b, no) => b.trees.forEach(t => of.set(t, no)));
    for (let i = 0; i < N; i++) if (g.over[i] && isLeaf(g.over[i])) { const no = of.get(g.own[i]); if (no == null) continue; out[no].leaves++; if (a[i] >= 0 && a[i] !== no || c[i] >= 0 && c[i] !== no) out[no].left++; }
    return out.filter(b => b.trees.size).map(b => Object.assign(b, { trees: [...b.trees].map(t => g.trees[t]) }));
  }
  // start 칸을 폴버니언으로 벴을 때 남는 모습
  function fell(V, over, start) {
    const after = V.slice(), cells = [start], keep = new Uint8Array(N); after[start] = 0;
    for (let q = 0; q < cells.length; q++) around(cells[q], NEAR, j => { if (isLog(after[j])) { after[j] = 0; cells.push(j); } });
    let line = []; for (let i = 0; i < N; i++) if (isLog(after[i])) line.push(i);
    for (let d = 1; d <= 6; d++) { const next = []; for (const i of line) around(i, SIX, j => { if (isLeaf(after[j]) && !keep[j]) { keep[j] = 1; next.push(j); } }); line = next; }
    let gone = 0; for (let i = 0; i < N; i++) if (isLeaf(after[i]) && over[i] && !keep[i]) { after[i] = 0; gone++; } // 직접 놓은 잎은 사라지지 않는다
    return { after, logs: cells.length, decor: cells.filter(i => !over[i]).length, gone };
  }

  /* 재료표: 처음 땅과 달라진 칸만 센다. layer를 주면 그 층만 */
  function materials(world, layer) {
    const base = empty(), m = {};
    for (let i = layer == null ? 0 : at(0, layer, 0), e = layer == null ? N : at(0, layer + 1, 0); i < e; i++) {
      const v = world[i]; if (!v || (v & 255) === (base[i] & 255)) continue;
      const d = kind(v); m[d.key] = (m[d.key] || 0) + (d.shape === 'slab' && meta(v) === 2 ? 2 : 1);
    }
    return Object.entries(m).map(([key, n]) => ({ key, name: defs[id[key]].name, n })).sort((a, b) => b.n - a.n);
  }

  /* 저장: 같은 칸이 이어진 길이로 줄인다. 블록 이름을 같이 넣어 목록이 바뀌어도 읽을 수 있다 */
  function pack(world) {
    const names = [], idx = {}, runs = [];
    for (let i = 0; i < N;) {
      const v = world[i]; let j = i; while (j < N && world[j] === v) j++;
      const k = v ? kind(v).key : ''; if (!(k in idx)) { idx[k] = names.length; names.push(k); }
      runs.push(idx[k], meta(v), j - i); i = j;
    }
    return { app: 'girin-lumber', v: 1, size: [W, H, D], names, runs };
  }
  function unpack(o) {
    if (!o || o.app !== 'girin-lumber' || !Array.isArray(o.names) || !Array.isArray(o.runs) || !Array.isArray(o.size) || !(o.size[0] > 0 && o.size[0] <= W && o.size[1] === H && o.size[2] > 0 && o.size[2] <= D)) throw new Error('벌목장 저장 파일이 아닙니다');
    const [w, , d] = o.size, M = w * H * d, a = new Uint16Array(M); let i = 0;
    for (let r = 0; r < o.runs.length; r += 3) {
      const k = o.names[o.runs[r]], m = o.runs[r + 1], n = o.runs[r + 2];
      if (typeof k !== 'string' || !(m >= 0 && m < 8) || !(n > 0) || i + n > M) throw new Error('저장 파일이 깨졌습니다');
      a.fill(k && id[k] ? val(k, m) : 0, i, i + n); i += n;
    }
    if (i !== M) throw new Error('저장 파일이 깨졌습니다');
    if (M === N) return a;
    const b = empty(), ox = (W - w) >> 1, oz = (D - d) >> 1; // 땅이 넓어지기 전 파일은 가운데에 놓는다
    for (let y = 0; y < H; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) b[at(x + ox, y, z + oz)] = a[x + z * w + y * w * d];
    return b;
  }

  /* 폴버니언(R 1.1.0, 2027-01-01): 도끼 강화별 [지속 초, 마나]. 마나는 분당 3, 재사용은 지속이 끝나고 300초. 원목은 초당 80칸까지 벤다 */
  const AXE = { 5: [12.9, 30], 6: [14.5, 31], 7: [16.1, 32], 8: [17.7, 33], 9: [19.3, 35], 10: [20.9, 37], 11: [22.5, 39], 12: [24.2, 41], 13: [25.8, 42], 14: [27.4, 44], 15: [27.8, 44], 16: [28.2, 44], 17: [28.6, 44], 18: [29, 44], 19: [29.4, 44], 20: [29.8, 44] }, SPEED = 80;
  const means = {};
  function meanLogs(type) { // 바닐라 크기 어림값의 평균
    if (means[type]) return means[type];
    let s = 0; for (let i = 0; i < 500; i++) s += treeShape(type, BIG.includes(type), i * 977 + 5).logs.length;
    return means[type] = s / 500;
  }
  // plus: 도끼 강화, sec: 한 그루 베고 다음 나무로 가는 시간(어림), goal: 한 번에 얻고 싶은 원목
  // both: 되심기까지 같이 켜서 마나를 두 배로 쓴다
  function plan(plus, sec, goal, both) {
    const last = AXE[plus][0], mana = AXE[plus][1] * (both ? 2 : 1); sec = Math.max(sec, goal / SPEED); // 한 묶음을 다 베는 시간보다 빨리 넘어갈 수 없다
    const cuts = Math.max(1, Math.floor(last / sec + 1e-9));
    return { last, mana, wait: Math.max(last + 300, mana / 3 * 60), cuts, rows: WOODS.map(([type, name]) => {
      const big = BIG.includes(type), mean = meanLogs(type), trees = Math.ceil(goal / mean - 1e-9);
      return { type, name, big, mean, trees, logs: trees * mean, saplings: trees * (big ? 4 : 1), bone: Math.ceil(trees * 2 / .45), time: trees * sec, uses: Math.ceil(trees / cuts), full: cuts * mean };
    }) };
  }

  /* 같은 나무끼리 잇는 묶음. at은 북서쪽 묘목 자리, mean은 키워 보고 잰 평균 원목, reach는 잎이 밑동 밖으로 뻗는 칸 */
  const diag = n => Array.from({ length: n }, (_, i) => [(n - 1 - i) * 2, i * 2]), step = n => Array.from({ length: n }, (_, i) => [i % 2, i * 2]), rows = (w, n) => Array.from({ length: n }, (_, i) => [i % w, Math.floor(i / w)]);
  const SHAPES = {
    spruce: { at: diag(2), mean: 174, reach: 4 }, jungle: { at: diag(2), mean: 187, reach: 6 }, // 북서쪽이 비어야 해서 북동-남서 대각선으로만 잇는다
    dark_oak: { at: step(5), mean: 190, reach: 4 }, pale_oak: { at: step(5), mean: 190, reach: 4 }, // 한 칸씩 어긋나게 맞붙이면 엉뚱한 네 그루가 묶이지 않는다
    oak: { at: rows(3, 33), mean: 164, reach: 2 }, birch: { at: rows(3, 27), mean: 161, reach: 2 }, cherry: { at: rows(2, 14), mean: 169, reach: 6 }
  };
  const cells4 = type => SHAPES[type].at.flatMap(([x, z]) => BIG.includes(type) ? [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]] : [[x, z]]);
  // 한 줄에 한 나무. lane은 달리는 길의 가운데 줄이고 묶음은 길 북쪽에 선다. go는 달리는 쪽(-1 서, 1 동)
  const LINES = [
    { type: 'spruce', lane: 50, go: -1, x: [2, 16, 30, 44] }, { type: 'jungle', lane: 50, go: 1, x: [61, 79, 97] },
    { type: 'dark_oak', lane: 72, go: -1, x: [4, 17, 30, 43] }, { type: 'pale_oak', lane: 72, go: 1, x: [61, 74, 87, 100] },
    { type: 'birch', lane: 95, go: -1, x: [30, 39, 48] }, { type: 'oak', lane: 95, go: -1, x: [2, 11, 20] }, { type: 'cherry', lane: 95, go: 1, x: [62, 80, 98] }
  ];
  /* 어떤 나무든 바꿔 심는 40자리 틀(4×3청크). rows는 2×2 자리의 북쪽 줄, lanes는 달리는 길 가운데 줄.
     가지가 넓은 나무는 옆과 이어져 한꺼번에 터지므로 한 자리씩 건너 심는다 */
  const FRAME = { W: 64, D: 48, x: 8, step: 5, n: 10, rows: [11, 20, 26, 35], lanes: [16, 31], wide: ['jungle', 'cherry'] };
  // 베는 차례대로. 첫 길은 동쪽으로, 둘째 길은 서쪽으로 달린다
  function slots(type) {
    const o = []; for (const l of [0, 1]) for (let k = 0; k < FRAME.n; k++) for (const r of [0, 1]) { const i = l ? FRAME.n - 1 - k : k, row = l * 2 + r; if (!FRAME.wide.includes(type) || (i + row) % 2 === 0) o.push({ x: FRAME.x + i * FRAME.step, z: FRAME.rows[row], lane: l, i }); }
    return o;
  }
  // 렉으로 잃는 시간(lag, 0~1)을 빼고 몇 자리까지 베는지. rate는 초당 베는 그루, 달리기는 초당 5.6칸
  function lap(type, sec, rate, lag) {
    const len = (FRAME.n - 1) * FRAME.step, turn = FRAME.lanes[1] - FRAME.lanes[0]; rate = Math.min(rate, SPEED / meanLogs(type)); let t = -1 / rate, n = 0;
    for (const s of slots(type)) { const k = s.lane ? FRAME.n - 1 - s.i : s.i, far = k * FRAME.step + s.lane * (len + turn); t = Math.max(t + 1 / rate, far / 5.6); if (t <= sec * (1 - lag) + 1e-9) n++; }
    return { n, all: slots(type).length, time: t };
  }
  function sample() {
    const a = empty(), r = random(20261229), F = G - 1; let ox = 0, oz = 0;
    const set = (x, y, z, k, m) => { x += ox; z += oz; if (inside(x, y, z)) a[at(x, y, z)] = k ? val(k, m) : 0; };
    const key = (x, y, z) => { x += ox; z += oz; const v = inside(x, y, z) ? a[at(x, y, z)] : 0; return v ? kind(v).key : ''; };
    const box = (x0, y0, z0, x1, y1, z1, k, m) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, typeof k === 'function' ? k() : k, m); };
    const mix = (...ks) => () => ks[r(ks.length)];
    const pile = (x, z, len, n, k) => { for (let l = 0; l < n; l++) box(x, G + l, z + l, x + len - 1, G + l, z + 2 * n - 2 - l, k, 1); };
    const sapNear = (x, z, d) => { for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (key(x + i, G, z + j).endsWith('_sapling')) return true; return false; };
    const lamp = (x, z, y = G) => { set(x, y, z, 'mossy_wall'); box(x, y + 1, z, x, y + 2, z, 'spruce_fence'); set(x, y + 3, z, 'lantern'); };
    const grid = Array.from({ length: 1600 }, () => r()), wave = (x, z, s) => { const X = x / s + 3, Z = z / s + 3, i = Math.floor(X), j = Math.floor(Z), f = t => t * t * (3 - 2 * t), u = f(X - i), v = f(Z - j), q = (p, o) => grid[(p % 40) + (o % 40) * 40]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
    const lake = (x, z) => Math.hypot((x - 21) / 15, (z - 22) / 8.5) + (wave(x, z, 6) - .5) * .5;
    const flow = (x, z) => z < 22 ? Math.abs(x - 46) <= 1 : x > 30 && x <= 47 && Math.abs(z - 23 - Math.sin(x / 4)) <= 1.6;
    const top = new Uint8Array(W * D); // 땅 높이(잔디보다 몇 칸 위인지)

    // 가장자리 언덕
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const e = Math.min(z, x > 44 && x < 68 ? 99 : (D - 1 - z) * 1.8, z < 34 ? x : 99, z < 34 ? W - 1 - x : 99), h = Math.round(Math.max(0, 1 - e / 15) * 3.4 * (.35 + wave(x, z, 9)) - .35);
      if (h > 0 && lake(x, z) > 1.5 && Math.abs(x - 46) > 4) { top[x + z * W] = h; for (let k = 0; k <= h; k++) set(x, F + k, z, k === h ? 'grass' : 'dirt'); }
    }
    const high = (x, z) => G + (x >= 0 && z >= 0 && x < W && z < D ? top[x + z * W] : 0);

    // 호수와 개울
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const q = lake(x, z), wet = q < 1 || flow(x, z);
      if (wet) { for (let y = F + 1; y < F + 5; y++) set(x, y, z, ''); set(x, F, z, 'water'); set(x, F - 1, z, q < .7 ? 'water' : 'gravel'); set(x, F - 2, z, mix('gravel', 'moss', 'gravel')()); }
    }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (key(x, F, z) !== 'water' && !top[x + z * W] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => key(x + i, F, z + j) === 'water')) set(x, F, z, mix('moss', 'mossy', 'gravel', 'grass', 'moss')());
    for (let i = 0; i < 40; i++) { const x = 6 + r(30), z = 14 + r(17); if (key(x, F, z) === 'water' && lake(x, z) > .45) set(x, G, z, 'lily'); }

    // 굽은 길
    const trail = (pts, w) => {
      for (let i = 0; i < pts.length - 1; i++) { const p = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
        for (let t = 0; t < 1; t += .02) { const c = k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t), X = c(0), Z = c(1);
          for (let z = Math.floor(Z - w - 1); z <= Z + w + 1; z++) for (let x = Math.floor(X - w - 1); x <= X + w + 1; x++) { const e = Math.hypot(x + .5 - X, z + .5 - Z) + (wave(x, z, 2) - .5) * 1.1; if (e < w && inside(x, F, z) && !top[x + z * W] && ['grass', 'moss'].includes(key(x, F, z))) set(x, F, z, e > w - .7 ? mix('coarse', 'path', 'grass', 'gravel')() : mix('path', 'path', 'path', 'path', 'path', 'coarse', 'gravel')()); } } }
    };
    const X0 = 56, P = { x: 56, z: 32 };
    const road = mix('path', 'path', 'path', 'path', 'coarse', 'gravel');
    // 가운데 큰길과 광장
    for (let z = 23; z < D; z++) for (let x = X0 - 3; x <= X0 + 3; x++) if (Math.abs(x - X0) < 3 || r() < .4) set(x, F, z, Math.abs(x - X0) === 2 ? mix('bricks', 'mossy', 'cobble', 'path')() : road());
    for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) { const e = Math.hypot(x, z); if (e < 7.6) set(P.x + x, F, P.z + z, e < 2.2 ? 'cobble' : e < 3.3 ? 'bricks' : e < 6.3 ? mix('mossy', 'cobble', 'gravel', 'bricks', 'path')() : 'bricks'); }
    set(P.x, G, P.z, 'campfire'); for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) set(P.x + x, G, P.z + z, 'cobble_slab');
    for (const [i, dx] of [[1, 5], [3, -5]]) for (let k = -1; k <= 1; k++) set(P.x + dx, G, P.z + k, 'spruce_stairs', i);
    trail([[50, 32], [42, 33], [34, 32], [28, 30]], 1.7); trail([[62, 31], [72, 29], [82, 27], [92, 27]], 1.9); trail([[58, 25], [66, 23], [72, 21]], 1.6);

    // 달리는 길: 턱도 장애물도 없는 5칸 폭 직선. 묶음은 길 북쪽에 같은 나무끼리 늘어선다
    for (const lane of [50, 72, 95]) for (let x = 1; x < W - 1; x++) for (let k = -2; k <= 2; k++) set(x, F, lane + k, Math.abs(k) === 2 ? (x % 4 ? 'bricks' : 'mossy') : mix('path', 'path', 'path', 'path', 'path', 'path', 'coarse')());
    for (const { type, lane, x: xs } of LINES) {
      const cells = cells4(type), wide = Math.max(...cells.map(c => c[0])) + 1, deep = Math.max(...cells.map(c => c[1])) + 1, z0 = lane - 3 - deep;
      for (const x0 of xs) {
        for (let z = -2; z < deep; z++) for (let x = -2; x < wide + 2; x++) { const out = x < 0 || z < 0 || x >= wide; if (inside(x0 + x, F, z0 + z)) set(x0 + x, F, z0 + z, out && r() < .35 ? 'grass' : { spruce: mix('podzol', 'podzol', 'coarse'), jungle: mix('moss', 'moss', 'podzol'), dark_oak: mix('podzol', 'moss', 'coarse'), pale_oak: mix('moss', 'moss', 'gravel'), oak: mix('moss', 'grass'), birch: mix('moss', 'grass'), cherry: mix('moss', 'grass', 'moss') }[type]()); }
        for (const [x, z] of cells) { set(x0 + x, F, z0 + z, 'grass'); set(x0 + x, G, z0 + z, type + '_sapling'); }
        for (let x = 0; x < wide; x++) set(x0 + x, F, lane - 3, 'bricks'); // 여기 앞에서 벤다
        for (const x of [x0 - 1, x0 + wide]) if (inside(x, F, lane + 3)) { set(x, G, lane + 3, 'mossy_wall'); set(x, G + 1, lane + 3, 'lantern'); }
        for (let x = x0; x < x0 + wide; x++) set(x, G, lane + 3, 'oak_leaves');
      }
    }
    for (const lane of [50, 72, 95]) for (const x of [X0 - 4, X0 + 4]) if (!key(x, G, lane + 4)) { set(x, G, lane + 4, 'mossy_wall'); box(x, G + 1, lane + 4, x, G + 2, lane + 4, 'spruce_fence'); set(x, G + 3, lane + 4, 'lantern'); }

    // 여기부터 제재소와 부속 건물 (자리를 옮겨 짓는다)
    ox = 32; oz = 3;
    // 제재소 본채
    box(17, G, 5, 30, G, 14, 'bricks'); box(18, G, 6, 29, G, 13, 'spruce_planks');
    for (let y = G + 1; y <= G + 4; y++) { for (const z of [5, 14]) box(17, y, z, 30, y, z, 'spruce_planks'); for (const x of [17, 30]) box(x, y, 5, x, y, 14, 'spruce_planks'); }
    box(17, G + 1, 5, 30, G + 1, 5, 'cobble'); for (const x of [17, 30]) box(x, G + 1, 5, x, G + 1, 14, 'cobble'); box(17, G + 1, 14, 30, G + 1, 14, 'cobble');
    for (const x of [17, 21, 26, 30]) for (const z of [5, 14]) box(x, G, z, x, G + 4, z, 'dark_oak_log');
    for (const x of [17, 30]) box(x, G, 9, x, G + 4, 9, 'dark_oak_log');
    box(23, G + 1, 14, 24, G + 3, 14, ''); box(22, G + 4, 14, 25, G + 4, 14, 'dark_oak_log', 1);
    for (const z of [5, 14]) { box(18, G + 2, z, 20, G + 3, z, 'glass'); box(27, G + 2, z, 29, G + 3, z, 'glass'); }
    box(22, G + 2, 5, 25, G + 3, 5, 'glass');
    for (const x of [17, 30]) box(x, G + 2, 11, x, G + 3, 12, 'glass');
    for (const [x0, x1] of [[18, 20], [27, 29]]) for (let x = x0; x <= x1; x++) { set(x, G + 1, 15, 'spruce_slab', 1); set(x, G + 2, 15, ['poppy', 'daisy', 'cornflower'][x % 3]); }
    // 지붕: 용마루가 동서로 뻗은 맞배지붕
    for (let k = 0; k <= 5; k++) for (let x = 16; x <= 31; x++) {
      const w = x === 16 || x === 31 ? 'spruce' : 'dark_oak';
      set(x, G + 4 + k, 4 + k, w + '_stairs', 2); set(x, G + 4 + k, 15 - k, w + '_stairs', 0);
      if (k && (x === 17 || x === 30)) for (const z of [4 + k, 15 - k]) for (let y = G + 5; y < G + 4 + k; y++) set(x, y, z, 'spruce_planks');
    }
    box(16, G + 10, 9, 31, G + 10, 10, 'dark_oak_slab');
    for (const x of [17, 30]) box(x, G + 6, 9, x, G + 7, 10, 'glass');
    // 굴뚝
    box(27, G + 1, 7, 28, G + 10, 7, mix('cobble', 'cobble', 'mossy', 'bricks')); box(27, G + 1, 8, 28, G + 1, 8, 'bricks_slab'); box(27, G + 11, 7, 28, G + 11, 7, 'cobble_wall');
    set(27, G + 11, 7, 'campfire');
    // 안쪽
    for (const x of [21, 26]) { box(x, G + 4, 6, x, G + 4, 13, 'dark_oak_log', 2); set(x, G + 3, 9, 'lantern', 1); }
    box(18, G + 1, 6, 18, G + 2, 8, 'barrel'); box(19, G + 1, 6, 20, G + 1, 6, 'barrel'); set(29, G + 1, 12, 'table'); box(29, G + 1, 10, 29, G + 2, 11, 'books');
    // 현관
    box(20, G, 15, 27, G, 17, 'spruce_planks'); box(22, G, 18, 25, G, 18, 'spruce_stairs', 0);
    box(20, G + 3, 16, 27, G + 3, 18, 'dark_oak_slab', 1);
    for (const x of [20, 27]) { box(x, G + 1, 17, x, G + 3, 17, 'dark_oak_log'); set(x, G + 1, 16, 'spruce_fence'); }
    for (const x of [21, 26]) { set(x, G + 1, 17, 'spruce_fence'); set(x, G + 2, 16, 'lantern', 1); }

    // 물레방아와 축
    for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
      const e = Math.hypot(y, z); if (e > 4.5) continue;
      if (e >= 3.5) set(14, G + 3 + y, 9 + z, 'dark_oak_planks'); else if (!y || !z) set(14, G + 3 + y, 9 + z, 'spruce_log', !y && !z ? 1 : !y ? 2 : 0);
    }
    box(15, G + 3, 9, 16, G + 3, 9, 'spruce_log', 1);

    // 원목 헛간
    for (const x of [34, 39, 44]) { box(x, G, 5, x, G + 3, 5, 'dark_oak_log'); box(x, G, 12, x, G + 4, 12, 'dark_oak_log'); }
    box(33, G + 4, 4, 45, G + 4, 6, 'dark_oak_slab'); box(33, G + 4, 7, 45, G + 4, 9, 'dark_oak_slab', 1); box(33, G + 5, 10, 45, G + 5, 13, 'dark_oak_slab');
    box(34, F, 5, 44, F, 12, mix('coarse', 'gravel', 'podzol'));
    pile(35, 6, 4, 3, 'dark_oak_log'); pile(40, 6, 4, 3, 'spruce_log'); box(35, G + 2, 5, 43, G + 2, 5, 'spruce_planks');
    set(39, G + 3, 11, 'lantern', 1); set(39, G + 4, 11, 'dark_oak_slab', 1);
    box(31, G, 8, 32, G, 9, 'hay'); set(31, G + 1, 8, 'hay', 1);

    ox = oz = 0;
    for (const [x, z] of [[50, 24], [62, 24], [50, 38], [62, 38], [51, 60], [61, 60], [51, 83], [61, 83], [51, 103], [61, 103], [40, 35], [74, 26], [68, 25]]) if (!key(x, G, z) && !top[x + z * W] && !sapNear(x, z, 4)) lamp(x, z);

    // 호숫가 선착장
    box(24, G, 23, 27, G, 31, 'spruce_slab'); box(21, G, 21, 29, G, 23, 'spruce_slab');
    for (const [x, z] of [[21, 21], [29, 21], [21, 23], [29, 23], [24, 28], [27, 28]]) { set(x, F, z, 'spruce_planks'); set(x, G, z, 'spruce_planks'); set(x, G + 1, z, 'spruce_fence'); } for (const [x, z] of [[21, 21], [29, 21]]) set(x, G + 2, z, 'lantern');
    set(22, G + 1, 22, 'barrel');
    // 야적장
    box(84, F, 12, 97, F, 27, mix('coarse', 'gravel', 'path', 'podzol', 'grass')); box(84, G, 12, 97, G + 2, 27, '');
    pile(89, 13, 6, 3, 'spruce_log'); pile(89, 20, 6, 3, 'dark_oak_log'); box(86, G, 13, 86, G + 1, 14, 'barrel'); set(86, G + 2, 13, 'lantern'); set(86, G, 16, 'table'); box(86, G, 23, 87, G, 24, 'hay'); set(86, G + 1, 23, 'hay', 1);

    // 입구
    for (const x of [X0 - 6, X0 + 5]) { box(x, G, 107, x + 1, G + 3, 108, mix('mossy', 'cobble', 'bricks')); box(x, G + 4, 107, x + 1, G + 4, 108, 'spruce_fence'); }
    box(X0 - 8, G + 5, 107, X0 + 8, G + 5, 108, 'dark_oak_planks'); box(X0 - 9, G + 5, 106, X0 + 9, G + 5, 106, 'dark_oak_stairs', 2); box(X0 - 9, G + 5, 109, X0 + 9, G + 5, 109, 'dark_oak_stairs', 0); box(X0 - 9, G + 6, 107, X0 + 9, G + 6, 107, 'dark_oak_stairs', 2); box(X0 - 9, G + 6, 108, X0 + 9, G + 6, 108, 'dark_oak_stairs', 0);
    for (const x of [X0 - 3, X0, X0 + 3]) set(x, G + 4, 107, 'lantern', 1);

    // 풍경 나무는 북쪽 언덕과 물가에만. 줄에 닿지 않는다
    const lone = [], put = (x, z, k, gap) => { const y = high(x, z); if (key(x, y, z) || !SOIL.includes(key(x, y - 1, z)) || key(x, F, z) === 'water' || lone.some(q => Math.hypot(q[0] - x, q[1] - z) < Math.max(gap, q[2]))) return; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (high(x + i, z + j) > y + 1) return; lone.push([x, z, gap]); set(x, y - 1, z, 'grass'); set(x, y, z, k + '_sapling'); };
    put(40, 28, 'cherry', 15);
    for (let i = 0; i < 700; i++) { const x = 3 + r(W - 6), z = 3 + r(28); if (lake(x, z) > 1.35 && !(x > 40 && x < 82 && z < 28) && !(x > 78 && x < 102 && z > 7)) put(x, z, 'spruce', 8); }

    // 덤불 · 바위 · 풀꽃. 묘목 옆 2칸은 비워 둔다
    const near = (x, z) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (key(x + i, high(x + i, z + j), z + j).endsWith('_sapling')) return true; return false; };
    for (let i = 0; i < 90; i++) { const x = 3 + r(W - 6), z = i % 2 ? 3 + r(33) : 100 + r(9), y = high(x, z); if (key(x, y - 1, z) !== 'grass' || key(x, y, z) || Math.abs(x - X0) < 11 || lone.some(q => Math.hypot(q[0] - x, q[1] - z) < 7)) continue; set(x, y, z, i % 3 ? 'oak_leaves' : 'mossy'); if (i % 3 === 0) set(x + 1, high(x + 1, z), z, 'mossy_slab'); }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const y = high(x, z); if (!['grass', 'moss', 'podzol'].includes(key(x, y - 1, z)) || key(x, y, z) || near(x, z)) continue;
      const q = r(), bed = wave(x, z, 7); if (bed > .66 && q < .34) set(x, y, z, ['poppy', 'cornflower', 'daisy', 'dandelion'][Math.floor(wave(x + 40, z, 11) * 7.9) % 4]); else if (q < .12) set(x, y, z, 'tuft'); else if (q < .155) set(x, y, z, 'fern');
    }
    return a;
  }

  root.Lumber = { W, H, D, G, N, WOODS, DIR, defs, id, at, inside, kind, meta, val, opaque, boxes, empty, ray, random, treeShape, grow, materials, AXE, meanLogs, plan, SHAPES, LINES, cells4, FRAME, slots, lap, isLog, merge, bundles, fell, pack, unpack, sample };
})(typeof window === 'undefined' ? globalThis : window);
