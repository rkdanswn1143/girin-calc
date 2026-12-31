/* 벌목장 건축: 블록 무늬(직접 그림)와 WebGL2 화면 */
(function () {
  const L = Lumber, { W, H, D, G, N, at, inside, kind, meta, boxes, random } = L;

  /* ---------- 무늬 16×16 ---------- */
  const tiles = {}, layer = {};
  const rgb = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  function tile(name, f) {
    const p = new Uint8ClampedArray(1024), r = random([...name].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7));
    f((x, y, c, k = 1, a = 255) => { if (x < 0 || y < 0 || x > 15 || y > 15) return; const [q, w, e] = typeof c === 'string' ? rgb(c) : c, i = (y * 16 + x) * 4; p[i] = q * k; p[i + 1] = w * k; p[i + 2] = e * k; p[i + 3] = a; }, r);
    layer[name] = Object.keys(tiles).length; tiles[name] = p;
  }
  const all = f => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) f(x, y); };
  const grain = (cs, lo = .92, hi = 1.06) => (put, r) => all((x, y) => put(x, y, cs[r(cs.length)], lo + r() * (hi - lo)));
  const speck = (put, r, n, c, w = 2) => { for (let i = 0; i < n; i++) { const x = r(16), y = r(16), l = 1 + r(w); for (let k = 0; k < l; k++) put(x + k & 15, y, c, .94 + r() * .1); } };

  const WOOD = { // 판자, 판자 줄, 껍질 밝음, 껍질 어두움, 단면
    spruce: ['7a5a34', '5a4024', '4a3420', '2f2013', '7f5f38'], dark_oak: ['4a2f17', '321e0d', '40311d', '271c0f', '4b3018'], jungle: ['a77a55', '7f5a3c', '5b481f', '423413', 'a87c56'],
    oak: ['b3925a', '8d703f', '6f5835', '4c3b22', 'b5945c'], birch: ['cabb80', 'a5955c', 'dcdad2', 'c2bfb4', 'cbbc82'], cherry: ['e5b5ad', 'c68e88', '3d2330', '291620', 'e3b0a8'], pale_oak: ['e6dad8', 'c2b3b1', '5f5852', '463f3b', 'e4d8d5']
  };
  const LEAF = { spruce: ['3b5c3a', '2c472c', '4a6e47'], dark_oak: ['3f7a26', '2f5e1b', '51932f'], jungle: ['3f9420', '2e7416', '56ad30'], oak: ['4d8a2c', '3a6d1f', '62a43a'], birch: ['6b9147', '557638', '80a859'], cherry: ['eeb2d2', 'd98fb8', 'fbd3e6'], pale_oak: ['7d8a7c', '667264', '949f91'] };
  for (const [w, [plank, line, bark, dark, end]] of Object.entries(WOOD)) {
    tile(w + '_planks', (put, r) => {
      const tone = [1.03, .96, 1.05, .98], cut = [[7], [3, 12], [9], [5, 14]];
      all((x, y) => put(x, y, plank, tone[y >> 2] * (.96 + r() * .07)));
      for (let y = 0; y < 16; y++) { if (y % 4 !== 3) for (let k = 0; k < 2; k++) { const x = r(14), l = 2 + r(4); for (let q = 0; q < l; q++) put(x + q, y, plank, tone[y >> 2] * .88); } }
      for (let x = 0; x < 16; x++) for (let b = 0; b < 4; b++) put(x, b * 4 + 3, line, .95 + r() * .12);
      cut.forEach((c, b) => c.forEach(x => { for (let y = 0; y < 3; y++) put(x, b * 4 + y, line); }));
    });
    tile(w + '_log', (put, r) => {
      if (w === 'birch') { all((x, y) => put(x, y, bark, .95 + r() * .07)); for (let i = 0; i < 9; i++) { const x = r(14), y = r(16), l = 2 + r(4); for (let k = 0; k < l; k++) put(x + k, y, '35322c'); if (!r(2)) put(x + 1, y + 1, '6b675c'); } return; }
      for (let x = 0; x < 16; x++) { let k = r(3) ? 1 : 0; for (let y = 0; y < 16; y++) { if (!r(5)) k ^= 1; put(x, y, k ? bark : dark, .92 + r() * .2); } }
      for (let i = 0; i < 5; i++) { const x = r(16), y = r(12), l = 3 + r(4); for (let k = 0; k < l; k++) put(x, y + k, bark, 1.28); }
    });
    tile(w + '_top', (put, r) => all((x, y) => { const e = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); if (e > 7) put(x, y, w === 'birch' ? bark : r(2) ? bark : dark); else put(x, y, end, (Math.floor(e) % 2 ? .84 : 1.02) * (.96 + r() * .07)); }));
    tile(w + '_leaves', (put, r) => { const [a, b, c] = LEAF[w]; all((x, y) => { const q = r(); if (q < (w === 'cherry' ? .12 : .2)) return put(x, y, b, .8, 0); put(x, y, q < .5 ? b : q < .86 ? a : c, .92 + r() * .14); }); });
    tile(w + '_sapling', (put, r) => {
      const [a, b, c] = LEAF[w]; for (let y = 9; y < 16; y++) put(7 + (y > 12 ? 0 : y & 1), y, bark, 1.1);
      const row = w === 'spruce' ? [1, 1, 2, 2, 3, 3, 4, 4, 3] : [2, 3, 4, 5, 5, 4, 5, 3, 1]; row.forEach((n, i) => { for (let x = 8 - n; x < 8 + n; x++) if (r() > .16) put(x, 2 + i, [a, b, c][r(3)]); });
    });
  }
  const DIRT = ['866043', '79553a', '966c4a', '6b4a33'], GRASS = ['7cb350', '6fa345', '88bf5b', '659a3e'];
  tile('dirt', (put, r) => { grain(DIRT)(put, r); speck(put, r, 7, '9b7a5c', 1); });
  tile('grass_top', grain(GRASS));
  const side = (cs, dirt = DIRT) => (put, r) => { grain(dirt)(put, r); for (let x = 0; x < 16; x++) { const n = 2 + r(3); for (let y = 0; y < n; y++) put(x, y, cs[r(cs.length)], y === n - 1 ? .82 : 1); } };
  tile('grass_side', side(GRASS));
  tile('coarse', (put, r) => { grain(['775539', '6a4a31', '86634a', '5c4029'])(put, r); speck(put, r, 16, '93806b', 2); });
  tile('podzol_top', (put, r) => { grain(['5c3f1c', '6b4a20', '7c5728', '4b3216'])(put, r); speck(put, r, 14, '94692f', 3); });
  tile('podzol_side', side(['5c3f1c', '6b4a20', '4b3216']));
  tile('path_top', (put, r) => { grain(['a08a50', '94803f', 'ac9659', '9a854a'], .94, 1.05)(put, r); speck(put, r, 10, '86733d', 3); });
  tile('path_side', (put, r) => { grain(DIRT)(put, r); for (let x = 0; x < 16; x++) { put(x, 1, '94803f'); put(x, 2, '94803f', .92); if (r(2)) put(x, 3, '7d6b38'); } });
  tile('gravel', (put, r) => { grain(['857f7d', '777170', '989291', '6a6462'])(put, r); speck(put, r, 14, 'a9a3a0', 2); speck(put, r, 10, '5b5553', 2); });
  tile('moss', (put, r) => { grain(['5d7430', '536a2a', '6a8238', '495f24'])(put, r); speck(put, r, 9, '7c9545', 2); });
  const STONE = ['7f7f7f', '787878', '868686', '727272'];
  tile('stone', (put, r) => { grain(STONE, .97, 1.03)(put, r); speck(put, r, 10, '6c6c6c', 5); speck(put, r, 7, '8e8e8e', 4); });
  const cobble = green => (put, r) => {
    const s = []; for (let i = 0; i < 11; i++) s.push([r() * 16, r() * 16, .8 + r() * .32]);
    const dist = (x, y, q) => { const a = Math.abs(x - q[0]), b = Math.abs(y - q[1]); return Math.hypot(Math.min(a, 16 - a), Math.min(b, 16 - b)); };
    all((x, y) => { const o = s.map(q => [dist(x, y, q), q[2], q]).sort((a, b) => a[0] - b[0]), gap = o[1][0] - o[0][0]; const moss = green && (Math.sin(x * .9 + y * .5) + Math.cos(y * .8 - x * .3) > .35); if (gap < 1) put(x, y, moss ? '465a2c' : '505050', .95 + r() * .1); else put(x, y, moss && r() < .8 ? '66803d' : '8a8a8a', o[0][1] * (.95 + r() * .1)); });
  };
  tile('cobble', cobble(false)); tile('mossy', cobble(true));
  tile('bricks', (put, r) => all((x, y) => { const b = y >> 3, q = (x + b * 8) % 16, e = y % 8; if (e === 7 || q === 15) put(x, y, '565656', .95 + r() * .1); else put(x, y, '7d7d7d', (e === 0 || q === 0 ? 1.16 : e === 6 || q === 14 ? .88 : 1) * (.95 + r() * .08)); }));
  tile('water', (put, r) => all((x, y) => put(x, y, '3f76e4', .9 + .1 * Math.sin(x * .8 + Math.sin(y * .8) * 2) + r() * .06, 178)));
  tile('glass', put => all((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15; if (e) put(x, y, 'd3e8ec'); else if ((x + y === 7 || x + y === 8) && x > 1 && y > 1 || x + y === 22 && x > 9) put(x, y, 'f2fbfc'); else put(x, y, 'd3e8ec', 1, 0); }));
  tile('lantern', (put, r) => { all((x, y) => put(x, y, '3e4350', .9 + r() * .2)); for (let y = 10; y < 15; y++) for (let x = 6; x < 10; x++) put(x, y, y === 12 || x === 7 || x === 8 ? 'ffe9a0' : 'f6a93b'); });
  tile('flame', (put, r) => { all((x, y) => put(x, y, 'ffb03b', 1, 0)); for (let x = 3; x < 13; x++) { const h = 12 - Math.abs(x - 7.5) * 1.6 - r(3); for (let y = 0; y < h; y++) put(x, 15 - y, y < h * .4 ? 'fff0a8' : y < h * .75 ? 'ffb03b' : 'e8641b'); } });
  tile('barrel_side', (put, r) => all((x, y) => put(x, y, y === 2 || y === 3 || y === 12 || y === 13 ? '56524e' : x % 4 === 3 ? '54381d' : '86623a', .93 + r() * .1)));
  tile('barrel_top', (put, r) => all((x, y) => { const e = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); put(x, y, e > 6.6 ? '5d4022' : e > 5.6 ? '3f2b16' : y % 4 === 3 ? '6a4a29' : '8f6a40', .94 + r() * .1); }));
  tile('table_top', (put, r) => all((x, y) => { const e = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); put(x, y, e > 6.6 ? '6b4a28' : x === 5 || x === 10 || y === 5 || y === 10 ? '6f4e2c' : 'b98a55', .95 + r() * .08); }));
  tile('table_side', (put, r) => { all((x, y) => put(x, y, y < 3 ? '8a6338' : y % 4 === 3 ? '7d6038' : 'b08d56', .94 + r() * .1)); for (let y = 5; y < 12; y++) { put(4, y, '5a4022'); put(11, y, '5a4022'); } for (let x = 2; x < 7; x++) put(x, 5, 'a9adb2'); for (let k = 0; k < 3; k++) put(10 + k, 5, 'a9adb2'); });
  tile('hay_side', (put, r) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) put(x, y, ['b8971a', 'a68512', 'cbae33'][(x * 7 + (y >> 2) * 3) % 3], .92 + r() * .14); for (let x = 0; x < 16; x++) for (const y of [3, 12]) put(x, y, 'a13d16', .9 + r() * .2); });
  tile('hay_top', (put, r) => all((x, y) => put(x, y, ['c7a72b', 'a68512', 'd9bd45'][r(3)], .94 + r() * .1)));
  tile('books', (put, r) => { all((x, y) => put(x, y, y % 8 === 7 || y % 8 === 0 ? 'b3925a' : '3a2a18', .95 + r() * .1)); for (const b of [1, 9]) for (let x = 0; x < 16;) { const n = 1 + r(2), c = ['8c2f26', '2f5a86', '3e7040', '84642c', '6d3b74'][r(5)], h = r(2); for (let k = 0; k < n && x < 16; k++, x++) for (let y = b + h; y < b + 6; y++) put(x, y, c, k ? .85 : 1.05); } });
  tile('tuft', (put, r) => { for (let i = 0; i < 13; i++) { let x = 1 + i + r(2); const h = 5 + r(8), s = r(3) - 1; for (let y = 0; y < h; y++) put(Math.round(x + s * y / 5), 15 - y, GRASS[r(4)], .7 + y / h * .35); } });
  tile('lily', (put, r) => all((x, y) => { const e = Math.hypot(x - 7.5, y - 7.5); const slit = x > 7 && Math.abs(y - 7.5) < (x - 7) * .4; put(x, y, r(3) ? '2f7d2b' : '27691f', e > 6 ? .8 : 1, e > 7.2 || slit ? 0 : 255); }));
  tile('fern', (put, r) => { for (let y = 2; y < 16; y++) { put(8, y, '4f7a35'); const n = y < 13 ? Math.round((y - 1) * .5) : 1; if (y % 2) for (let k = 1; k <= n; k++) { put(8 - k, y - (k > 3 ? 0 : 1), '62933f', .8 + r() * .3); put(8 + k, y - (k > 3 ? 0 : 1), '62933f', .8 + r() * .3); } } });
  const flower = (c, mid, top) => put => { for (let y = 8; y < 16; y++) put(7, y, '4a7d2f'); put(6, 13, '5a9139'); put(5, 12, '5a9139'); put(8, 12, '5a9139'); put(9, 11, '5a9139'); for (const [x, y] of top) put(x, y, c, (x + y) % 2 ? .9 : 1.05); put(7, 6, mid); };
  const ROUND = [[6, 4], [7, 4], [8, 4], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [5, 6], [6, 6], [8, 6], [9, 6], [6, 7], [7, 7], [8, 7]];
  tile('poppy', flower('d8281f', '2b1a12', ROUND)); tile('dandelion', flower('fbd934', 'e9a915', ROUND.slice(1))); tile('cornflower', flower('4a6fe3', '27409a', [...ROUND, [4, 4], [10, 4], [7, 3]])); tile('daisy', flower('f1f3f0', 'f4cf3a', ROUND));

  /* ---------- 아이콘(입체) ---------- */
  const tileCanvas = {}, iconCache = {};
  function tileImage(name, k = 1) {
    const key = name + k; if (tileCanvas[key]) return tileCanvas[key];
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), im = g.createImageData(16, 16);
    for (let i = 0; i < 1024; i++) im.data[i] = i % 4 === 3 ? tiles[name][i] : tiles[name][i] * k;
    g.putImageData(im, 0, 0); return tileCanvas[key] = c;
  }
  const texOf = (d, face) => d.tex[d.tex.length === 1 ? 0 : face === 2 ? 0 : face === 3 ? 2 : 1]; // 면 순서: +x -x +y -y +z -z
  function icon(key) {
    if (iconCache[key]) return iconCache[key];
    const d = L.defs[L.id[key]], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.imageSmoothingEnabled = false;
    if (d.shape === 'cross') g.drawImage(tileImage(d.tex[0]), 0, 0, 16, 16, 4, 4, 56, 56);
    else {
      const s = 28 / 16, P = (x, y, z) => [32 + (x - z) * s, 31 + (x + z) * s / 2 - (y - 0) * s * 1.1 + 2];
      const list = boxes(L.id[key] | (d.shape === 'stair' ? 0 : 0), null, 0, 0, 0).slice().sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
      const quad = (o, u, v, name, sx, sy, sw, sh, k) => { if (sw <= 0 || sh <= 0) return; g.save(); g.setTransform((u[0] - o[0]) / sw, (u[1] - o[1]) / sw, (v[0] - o[0]) / sh, (v[1] - o[1]) / sh, o[0], o[1]); g.drawImage(tileImage(name, k), sx, sy, sw, sh, 0, 0, sw, sh); g.restore(); };
      for (const [a, b, e, f, h, i] of list) {
        quad(P(a, h, i), P(f, h, i), P(a, b, i), texOf(d, 4), a, 16 - h, f - a, h - b, .78);
        quad(P(f, h, i), P(f, h, e), P(f, b, i), texOf(d, 0), 16 - i, 16 - h, i - e, h - b, .6);
        quad(P(a, h, e), P(f, h, e), P(a, h, i), texOf(d, 2), a, e, f - a, i - e, 1);
      }
      if (d.shape === 'campfire') g.drawImage(tileImage('flame'), 14, 2, 36, 36);
    }
    return iconCache[key] = c.toDataURL();
  }

  /* ---------- 빛 ---------- */
  const sky = new Uint8Array(N), blk = new Uint8Array(N), solid = new Uint8Array(N), Q = new Int32Array(1 << 19), QM = Q.length - 1;
  function light(V) {
    let head = 0, tail = 0; sky.fill(0); blk.fill(0);
    for (let i = 0; i < N; i++) solid[i] = L.opaque(V[i]) ? 1 : 0;
    const dim = i => { const v = V[i]; if (!v) return 0; const s = kind(v).shape; return s === 'leaves' ? 1 : s === 'water' ? 2 : 0; };
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { let l = 15; for (let y = H - 1; y >= 0 && l > 0; y--) { const i = at(x, y, z); if (solid[i]) break; l -= dim(i); if (l > 0) { sky[i] = l; Q[tail++ & QM] = i; } } }
    const spread = a => {
      while (head < tail) {
        const i = Q[head++ & QM], l = a[i], y = i / (W * D) | 0, z = (i % (W * D)) / W | 0, x = i % W; if (l < 2) continue;
        const go = j => { if (solid[j]) return; const n = l - 1 - dim(j); if (n > a[j]) { a[j] = n; Q[tail++ & QM] = j; } };
        if (x) go(i - 1); if (x < W - 1) go(i + 1); if (z) go(i - W); if (z < D - 1) go(i + W); if (y) go(i - W * D); if (y < H - 1) go(i + W * D);
      }
    };
    spread(sky); head = tail = 0;
    for (let i = 0; i < N; i++) if (V[i] && kind(V[i]).light) { blk[i] = 15; Q[tail++ & QM] = i; }
    spread(blk);
  }

  /* ---------- 면 만들기 ---------- */
  const FACE = [ // 방향, 꼭짓점(0 작은 쪽, 1 큰 쪽)
    [[1, 0, 0], [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]], .6], [[-1, 0, 0], [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]], .6],
    [[0, 1, 0], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], 1], [[0, -1, 0], [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]], .5],
    [[0, 0, 1], [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]], .8], [[0, 0, -1], [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]], .8]
  ];
  const uvOf = (f, x, y, z) => f === 0 ? [1 - z, 1 - y] : f === 1 ? [z, 1 - y] : f === 2 ? [x, z] : f === 3 ? [x, 1 - z] : f === 4 ? [x, 1 - y] : [1 - x, 1 - y];
  const AO = [.46, .64, .82, 1];
  function mesh(V, cx, cz, top) {
    const get = (x, y, z) => inside(x, y, z) && y <= top ? V[at(x, y, z)] : 0;
    const sol = (x, y, z) => y < 0 || y < G && (x < 0 || z < 0 || x >= W || z >= D) ? 1 : inside(x, y, z) && y <= top ? solid[at(x, y, z)] : 0;
    const lit = (a, x, y, z) => y > top || !inside(x, y, z) ? a === sky ? 15 : 0 : solid[at(x, y, z)] ? -1 : a[at(x, y, z)];
    const out = [[], []];
    const push = (o, q, flip) => { for (let k = 0; k < 4; k++) o.push(...q[(k + (flip ? 1 : 0)) & 3]); };
    for (let y = 0; y <= Math.min(top, H - 1); y++) for (let z = cz * 16; z < cz * 16 + 16; z++) for (let x = cx * 16; x < cx * 16 + 16; x++) {
      const v = V[at(x, y, z)]; if (!v) continue;
      const d = kind(v), m = meta(v), i = at(x, y, z), full = d.shape === 'cube' || d.shape === 'log' || d.shape === 'leaves' || d.shape === 'glass' || d.shape === 'slab' && m === 2, o = out[d.shape === 'water' ? 1 : 0];
      const cross = (name, grow) => { const s = Math.max(sky[i], 0), b = blk[i], t = layer[name], e = grow ? .1 : .15, h = grow ? 1.1 : 1; for (const [a, c] of [[[e, e], [1 - e, 1 - e]], [[1 - e, e], [e, 1 - e]]]) push(o, [[x + a[0], y + h, z + a[1], 0, 0, t, s, b, .95], [x + c[0], y + h, z + c[1], 1, 0, t, s, b, .95], [x + c[0], y, z + c[1], 1, 1, t, s, b, .95], [x + a[0], y, z + a[1], 0, 1, t, s, b, .95]]); };
      if (d.shape === 'cross') { cross(d.tex[0]); continue; }
      if (d.shape === 'campfire') cross('flame', true);
      const turn = d.shape === 'log' ? m : 0;
      for (const b of boxes(v, get, x, y, z)) for (let f = 0; f < 6; f++) {
        const [n, c, shade] = FACE[f], ax = f >> 1, edge = f % 2 ? b[ax] === 0 : b[ax + 3] === 16, nx = x + n[0], ny = y + n[1], nz = z + n[2];
        if (edge) { if (sol(nx, ny, nz)) continue; const w = get(nx, ny, nz); if (w && (w & 255) === (v & 255) && (d.shape === 'glass' || d.shape === 'water')) continue; if (d.shape === 'water' && w && kind(w).opaque) continue; }
        let face = f, swap = false;
        if (turn === 1) { face = ax === 0 ? 2 : 4; swap = ax !== 0; } else if (turn === 2) { face = ax === 2 ? 2 : 4; swap = ax === 0; }
        const t = layer[texOf(d, face)], glow = d.light ? 15 : 0, q = []; let ao = [3, 3, 3, 3];
        for (let k = 0; k < 4; k++) {
          const p = c[k], X = (p[0] ? b[3] : b[0]) / 16, Y = (p[1] ? b[4] : b[1]) / 16, Z = (p[2] ? b[5] : b[2]) / 16; let [u, w] = uvOf(f, X, Y, Z), s, g; if (swap) [u, w] = [w, u];
          if (full) {
            const e = [0, 1, 2].filter(j => j !== ax), A = [0, 0, 0], B = [0, 0, 0]; A[e[0]] = p[e[0]] ? 1 : -1; B[e[1]] = p[e[1]] ? 1 : -1;
            const s1 = sol(nx + A[0], ny + A[1], nz + A[2]), s2 = sol(nx + B[0], ny + B[1], nz + B[2]), s3 = sol(nx + A[0] + B[0], ny + A[1] + B[1], nz + A[2] + B[2]); ao[k] = s1 && s2 ? 0 : 3 - s1 - s2 - s3;
            let S = 0, T = 0, cnt = 0; for (const [a0, a1, a2] of [[0, 0, 0], A, B, s1 && s2 ? [0, 0, 0] : [A[0] + B[0], A[1] + B[1], A[2] + B[2]]]) { const l = lit(sky, nx + a0, ny + a1, nz + a2); if (l < 0) continue; S += l; T += lit(blk, nx + a0, ny + a1, nz + a2); cnt++; }
            s = cnt ? S / cnt : 0; g = cnt ? T / cnt : 0;
          } else { s = Math.max(sky[i], edge ? lit(sky, nx, ny, nz) : 0); g = Math.max(blk[i], edge ? lit(blk, nx, ny, nz) : 0, glow); }
          q.push([x + X, y + Y, z + Z, u, w, t, s, g, shade * AO[ao[k]]]);
        }
        push(o, q, ao[0] + ao[2] < ao[1] + ao[3]);
      }
    }
    return out.map(a => new Float32Array(a));
  }

  /* ---------- WebGL ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 t;layout(location=2) in vec3 l;uniform mat4 m;out vec3 uv;out vec3 li;out vec3 pos;
  void main(){uv=t;li=l;pos=p;gl_Position=m*vec4(p,1.);}`;
  const FS = `#version 300 es
  precision highp float;precision highp sampler2DArray;in vec3 uv;in vec3 li;in vec3 pos;uniform vec3 eye;uniform sampler2DArray tex;uniform vec3 sun;uniform vec3 fog;uniform float reach;uniform float time;uniform float wet;out vec4 o;
  void main(){vec3 u=uv;if(wet>.5)u.y+=time*.04;vec4 c=texture(tex,u);if(c.a<.4)discard;float s=pow(.8,15.-li.x),b=pow(.87,15.-li.y);if(li.y<.01)b=0.;
  vec3 k=max(sun*s,vec3(1.05,.84,.56)*b)+.035;vec3 q=c.rgb*k*li.z;float f=smoothstep(reach*.45,reach,length(pos-eye));o=vec4(mix(q,fog,f),wet>.5?.72:1.);}`;
  const SV = `#version 300 es
  out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,1.,1.);}`;
  const SF = `#version 300 es
  precision highp float;in vec2 q;uniform vec3 F,R,U,A,B,S,eye,sc;uniform vec2 k;uniform float time;out vec4 o;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 d=normalize(F+R*q.x*k.x+U*q.y*k.y);vec3 c=mix(B,A,smoothstep(0.,.5,d.y));
  float e=max(abs(dot(d,normalize(cross(S,vec3(0,0,1)))))/max(dot(d,S),.001),abs(d.z)/max(dot(d,S),.001));if(dot(d,S)>0.&&e<.075)c=sc;else if(dot(d,S)>0.)c+=sc*.12*pow(max(dot(d,S),0.),24.);
  if(sc.b>.85&&sc.r<.95){vec2 g=floor(vec2(atan(d.z,d.x)*90.,d.y*130.));if(d.y>.02&&h(g)>.994)c+=.5*h(g+3.);}
  if(d.y>.03){vec2 w=(eye.xz+d.xz/d.y*(120.-eye.y)+vec2(time*1.2,0.))/14.;vec2 g=floor(w);float n=h(floor(g/3.))*.6+h(g)*.4;if(n>.66)c=mix(c,mix(B,vec3(1.),.65)*max(max(A.r,A.b),.2)*1.15,.8*smoothstep(.03,.16,d.y));}
  o=vec4(c,1.);}`;
  const LV = `#version 300 es
  layout(location=0) in vec3 p;uniform mat4 m;void main(){gl_Position=m*vec4(p,1.);gl_Position.z-=.0006*gl_Position.w;}`;
  const LF = `#version 300 es
  precision highp float;uniform vec4 c;out vec4 o;void main(){o=c;}`;
  const TIMES = {
    day: { A: [.42, .63, 1], B: [.74, .85, 1], sun: [1, 1, .98], S: [.45, .85, .28], sc: [1, .98, .8] },
    dusk: { A: [.27, .3, .55], B: [.98, .6, .36], sun: [.86, .62, .5], S: [-.95, .2, .24], sc: [1, .8, .45] },
    night: { A: [.02, .03, .08], B: [.05, .07, .15], sun: [.17, .2, .33], S: [.4, .75, -.5], sc: [.85, .9, 1] }
  };
  function create(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: false }); if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    const main = prog(VS, FS), skyP = prog(SV, SF), line = prog(LV, LF), names = Object.keys(tiles);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, 16, 16, names.length);
    names.forEach((n, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 16, 16, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(tiles[n].buffer)));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    const index = gl.createBuffer(); let cap = 0;
    const need = n => { if (n <= cap) return; cap = Math.max(n, cap * 2, 20000); const a = new Uint32Array(cap * 6); for (let i = 0; i < cap; i++) a.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); };
    const part = () => { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return { vao, buf, n: 0 }; };
    const fill = (p, a) => { p.n = a.length / 36; need(p.n); gl.bindBuffer(gl.ARRAY_BUFFER, p.buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); };
    const chunks = []; for (let z = 0; z < D / 16; z++) for (let x = 0; x < W / 16; x++) chunks.push({ x, z, a: part(), b: part(), dirty: true });
    // 마을 땅 바깥으로 이어지는 잔디
    const out = part(), g = [], R = 160; for (const [x0, z0, x1, z1] of [[-R, -R, W + R, 0], [-R, D, W + R, D + R], [-R, 0, 0, D], [W, 0, W + R, D]]) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) g.push(x, G, z, x, z, layer.grass_top, 15, 0, .93);
    fill(out, new Float32Array(g));
    const lv = gl.createVertexArray(), lb = gl.createBuffer(); gl.bindVertexArray(lv); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const edges = ([a, b, c, d, e, f]) => { const P = [[a, b, c], [d, b, c], [d, b, f], [a, b, f], [a, e, c], [d, e, c], [d, e, f], [a, e, f]]; return [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7].flatMap(i => P[i]); };

    return {
      touch(x, z) { for (const c of chunks) if (x == null || Math.abs(c.x * 16 + 7.5 - x) < 24 && Math.abs(c.z * 16 + 7.5 - z) < 24) c.dirty = true; },
      // 가까운 청크부터, 한 번에 limit개까지 다시 만든다
      build(V, top, eye, limit) {
        const far = c => Math.hypot(c.x * 16 + 8 - eye[0], c.z * 16 + 8 - eye[2]);
        for (const c of chunks.filter(c => c.dirty).sort((a, b) => far(a) - far(b)).slice(0, limit)) { const [a, b] = mesh(V, c.x, c.z, top); fill(c.a, a); fill(c.b, b); c.dirty = false; }
      },
      light,
      draw({ eye, yaw, pitch, fov, when, time, lines, dpr }) {
        const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const T = TIMES[when], cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = [sy * cp, sp, -cy * cp], Rt = [cy, 0, sy], U = [-sy * sp, cp, cy * sp];
        const ky = Math.tan(fov / 2), kx = ky * w / h, n = .05, f = 420, q = (n + f) / (n - f), dot = a => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
        const m = new Float32Array([0, 1, 2].flatMap(i => [Rt[i] / kx, U[i] / ky, -F[i] * q, F[i]]).concat([-dot(Rt) / kx, -dot(U) / ky, dot(F) * q + 2 * n * f / (n - f), -dot(F)]));
        const norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
        gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
        gl.useProgram(skyP.p); const su = skyP.u; for (const [k, v] of Object.entries({ F, R: Rt, U, A: T.A, B: T.B, S: norm(T.S), sc: T.sc, eye })) gl.uniform3fv(su[k], v); gl.uniform2f(su.k, kx, ky); gl.uniform1f(su.time, time); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.DEPTH_TEST); gl.useProgram(main.p); const u = main.u; gl.uniformMatrix4fv(u.m, false, m); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.sun, T.sun); gl.uniform3fv(u.fog, T.B); gl.uniform1f(u.reach, 150); gl.uniform1f(u.time, time); gl.uniform1f(u.wet, 0);
        const show = p => { if (!p.n) return; gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.n * 6, gl.UNSIGNED_INT, 0); };
        for (const c of chunks) show(c.a); show(out);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.wet, 1); for (const c of chunks) show(c.b); gl.depthMask(true);
        gl.useProgram(line.p); gl.uniformMatrix4fv(line.u.m, false, m); gl.bindVertexArray(lv); gl.bindBuffer(gl.ARRAY_BUFFER, lb);
        for (const { box, color } of lines) { gl.uniform4fv(line.u.c, color); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(edges(box)), gl.STREAM_DRAW); gl.drawArrays(gl.LINES, 0, 24); }
        gl.bindVertexArray(null); gl.disable(gl.BLEND);
      }
    };
  }
  window.LumberDraw = { create, icon, tileImage, texOf };
})();
