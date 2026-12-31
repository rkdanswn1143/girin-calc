/* 벌목장 도면: 어떤 나무든 바꿔 심는 40자리 틀을 위에서 내려다본 그림 */
(() => {
  const L = Lumber, X = LumberDraw, F = L.FRAME, { G, at, kind, val } = L, $ = id => document.getElementById(id), KEY = 'girin-lumber-map';
  const COLOR = { spruce: '#2f6b5c', jungle: '#3f9b1f', dark_oak: '#6b4423', pale_oak: '#6d7780', birch: '#a5861a', oak: '#5f8f2e', cherry: '#c94f86' };
  const nameOf = t => L.WOODS.find(w => w[0] === t)[1], num = n => Math.round(n).toLocaleString('ko-KR');
  const set = { type: 'dark_oak', sec: 20, rate: 2.5, lag: 20 }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch { /* 저장이 막힌 상태 */ } if (!COLOR[set.type]) set.type = 'dark_oak';
  const S = 22, M = 30, OX = 24, OZ = 32, map = $('map'), g = map.getContext('2d'), lo = F.x - 4, hi = F.x + F.step * (F.n - 1) + 5; map.width = F.W * S + M * 2; map.height = F.D * S + M * 2;
  const inLane = (x, z) => x >= lo - 3 && x <= hi + 3 && F.lanes.some(l => Math.abs(z - l) <= 2) || z >= F.lanes[0] - 2 && z <= F.lanes[1] + 2 && (x >= lo - 3 && x <= lo + 1 || x >= hi - 1 && x <= hi + 3);
  const light = (x, z) => F.lanes.includes(z) && (x - F.x) % 10 === 3 && x > lo && x < hi;

  // 네 가지 크기로 키워 평균을 낸다
  const memo = {};
  function measure(type) {
    if (memo[type]) return memo[type]; const a = L.empty(), q = L.slots(type); for (const s of q) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) a[at(OX + s.x + i, G, OZ + s.z + j)] = val(type + '_sapling');
    let logs = 0, leaves = 0, max = 0, cover; const n = 4;
    for (let k = 0; k < n; k++) { const w = L.grow(a, k); logs += w.logs; for (const b of L.bundles(L.merge(a, w), w)) max = Math.max(max, b.logs); const c = new Uint8Array(F.W * F.D); for (let i = 0; i < L.N; i++) if (w.over[i] && !L.isLog(w.over[i])) { leaves++; const x = i % L.W - OX, z = (i % (L.W * L.D)) / L.W - OZ | 0; if (x >= 0 && z >= 0 && x < F.W && z < F.D) c[x + z * F.W] = 1; } if (!k) cover = c; }
    return memo[type] = { q, logs: logs / n, leaves: leaves / n, max, cover, bone: Math.ceil(q.length * (L.cells4(type).length > L.SHAPES[type].at.length ? 1 : 4) * 2 / .45) };
  }
  const FONT = px => `600 ${px}px Pretendard,"Malgun Gothic",sans-serif`;
  function tag(text, x, y, px, bg) { g.font = FONT(px); const w = g.measureText(text).width + px, h = px * 1.6; g.fillStyle = bg; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#fff'; g.fillText(text, x, y + 1); }
  function arrow(pts) { g.strokeStyle = g.fillStyle = '#13263f'; g.lineWidth = 6; g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x * S, z * S)); g.stroke(); const [x1, z1] = pts.at(-1), s = Math.sign(x1 - pts.at(-2)[0]); g.beginPath(); g.moveTo((x1 + s * 1.1) * S, z1 * S); g.lineTo(x1 * S, (z1 - .7) * S); g.lineTo(x1 * S, (z1 + .7) * S); g.fill(); }

  function draw() {
    const t = set.type, m = measure(t), r = L.lap(t, set.sec, set.rate, set.lag / 100), used = new Set(m.q.map(s => s.x + ',' + s.z));
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#fff'; g.fillRect(0, 0, map.width, map.height); g.translate(M, M); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let z = 0; z < F.D; z++) for (let x = 0; x < F.W; x++) g.drawImage(X.tileImage(L.defs[L.id[inLane(x, z) ? 'bricks' : 'grass']].tex[0]), x * S, z * S, S, S);
    g.fillStyle = '#ffffff8c'; g.fillRect(0, 0, F.W * S, F.D * S);
    g.fillStyle = '#0000001a'; for (let i = 0; i <= F.W; i++) g.fillRect(i * S, 0, 1, F.D * S); for (let i = 0; i <= F.D; i++) g.fillRect(0, i * S, F.W * S, 1);
    if ($('leaf').checked) for (let z = 0; z < F.D; z++) for (let x = 0; x < F.W; x++) { if (!m.cover[x + z * F.W]) continue; g.fillStyle = COLOR[t] + '3d'; g.fillRect(x * S, z * S, S, S); g.fillStyle = COLOR[t] + 'b0'; for (const [dx, dz, a, b, w, h] of [[-1, 0, 0, 0, 2, S], [1, 0, S - 2, 0, 2, S], [0, -1, 0, 0, S, 2], [0, 1, 0, S - 2, S, 2]]) if (!m.cover[x + dx + (z + dz) * F.W]) g.fillRect(x * S + a, z * S + b, w, h); }
    g.fillStyle = '#c0392b99'; for (let i = 0; i <= F.W; i += 16) g.fillRect(i * S - 1, 0, 2, F.D * S); for (let i = 0; i <= F.D; i += 16) g.fillRect(0, i * S - 1, F.W * S, 2);
    for (let z = 0; z < F.D; z++) for (let x = 0; x < F.W; x++) if (light(x, z)) { g.fillStyle = '#f5b921'; g.fillRect(x * S + 2, z * S + 2, S - 4, S - 4); }
    const [a, b] = F.lanes.map(l => l + .5); arrow([[F.x - 2, a], [hi + 1.5, a], [hi + 1.5, b], [F.x - 2, b]]);
    for (const s of L.slots('oak')) if (!used.has(s.x + ',' + s.z)) { g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeStyle = '#5a6a80'; g.strokeRect(s.x * S + 2, s.z * S + 2, 2 * S - 4, 2 * S - 4); g.setLineDash([]); }
    m.q.forEach((s, i) => { const ok = i < r.n; g.fillStyle = '#fff'; g.fillRect(s.x * S - 1, s.z * S - 1, 2 * S + 2, 2 * S + 2); g.fillStyle = ok ? COLOR[t] : '#fff'; g.fillRect(s.x * S + 1, s.z * S + 1, 2 * S - 2, 2 * S - 2); if (!ok) { g.strokeStyle = COLOR[t]; g.lineWidth = 3; g.strokeRect(s.x * S + 3, s.z * S + 3, 2 * S - 6, 2 * S - 6); } g.fillStyle = ok ? '#fff' : COLOR[t]; g.font = FONT(21); g.fillText(i + 1, (s.x + 1) * S, (s.z + 1) * S + 1); });
    tag('여기서 시작', (F.x - 3.4) * S, (a - 3.2) * S, 17, '#13263f'); tag('묘목·뼛가루 상자', (F.x - 3.4) * S, (b + 3.4) * S, 17, '#13263f');
    g.fillStyle = '#5a6a80'; g.font = FONT(15); for (let i = 0; i <= F.W; i += 16) g.fillText(i, i * S, -15); for (let i = 16; i <= F.D; i += 16) g.fillText(i, -15, i * S);
    g.font = FONT(18); g.fillStyle = '#13263f'; g.fillText('북쪽', 2.2 * S, 1.2 * S);
    const once = m.logs * r.n / r.all;
    $('sum').textContent = `${nameOf(t)} ${r.all}자리 중 ${r.n}자리를 베어 원목 약 ${num(once)}개를 얻습니다.` + (r.n < r.all ? ` 테두리만 있는 ${r.all - r.n}자리는 다음 기술 때 벱니다.` : ` 렉이 없으면 ${r.time.toFixed(1)}초에 끝납니다.`) + `\n묘목 ${r.all * 4}개, 뼛가루 약 ${m.bone}개. 한 번 벨 때 원목은 많아야 ${m.max}개쯤, 사라지는 잎은 평균 ${num(m.leaves / r.all)}개입니다.`;
    document.querySelectorAll('#woods button').forEach(e => e.setAttribute('aria-pressed', e.value === t)); zoom();
  }
  // 자리 두 쌍과 길을 확대한 그림
  function zoom() {
    const C = 24, l = 44, u = 24, o = [], c = COLOR[set.type], w = 7, h = 11, rect = (x, z, a, b, f) => o.push(`<rect x="${l + x * C}" y="${u + z * C}" width="${a * C}" height="${b * C}" fill="${f}"/>`), text = (x, y, v, k = '') => o.push(`<text x="${x}" y="${y}" ${k}>${v}</text>`);
    rect(0, 0, w, h, '#eaf3dd'); rect(0, 3, w, 5, '#cfd4db'); const half = F.wide.includes(set.type), skip = (x, z) => half && (x > 0) !== (z > 0); for (const x of [0, 5]) for (const z of [0, 9]) if (!skip(x, z)) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rect(x + i, z + j, 1, 1, c);
    for (let i = 0; i <= w; i++) o.push(`<path d="M${l + i * C} ${u}v${h * C}" stroke="#0003"/>`); for (let i = 0; i <= h; i++) o.push(`<path d="M${l} ${u + i * C}h${w * C}" stroke="#0003"/>`);
    for (const [a, b, v] of [[0, 2, '2칸'], [2, 5, '3칸 비움'], [5, 7, '2칸']]) { o.push(`<path d="M${l + a * C} 16v6M${l + b * C} 16v6M${l + a * C} 19h${(b - a) * C}" stroke="#1b2b42"/>`); text(l + (a + b) / 2 * C, 12, v); }
    for (const [a, b, v] of [[0, 2, '2칸'], [2, 3, '1칸'], [3, 8, '길 5칸'], [8, 9, '1칸'], [9, 11, '2칸']]) { o.push(`<path d="M36 ${u + a * C}h6M36 ${u + b * C}h6M39 ${u + a * C}v${(b - a) * C}" stroke="#1b2b42"/>`); text(17, u + (a + b) / 2 * C + 4, v); }
    for (const x of [0, 5]) for (const z of [0, 9]) if (skip(x, z)) { o.push(`<rect x="${l + x * C + 1}" y="${u + z * C + 1}" width="${2 * C - 2}" height="${2 * C - 2}" fill="none" stroke="#5a6a80" stroke-width="2" stroke-dasharray="5 4"/>`); text(l + (x + 1) * C, u + (z + 1) * C + 4, '비움'); }
    text(l + w * C + 86, u + 1 * C + 4, half ? '한 자리씩 건너 심기' : '색칠한 네 칸에 묘목'); text(l + w * C + 86, u + 5.5 * C + 4, '비우고 평평하게');
    $('zoom').innerHTML = `<svg viewBox="0 0 ${l + w * C + 170} ${u + h * C + 2}" role="img" aria-label="한 자리는 묘목 네 칸이고 옆자리와 세 칸, 길과 한 칸 띄운다">${o.join('')}</svg>`;
  }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* 저장이 막힌 상태 */ } };
  for (const t of ['dark_oak', 'pale_oak', 'spruce', 'jungle', 'cherry', 'birch', 'oak']) { const b = document.createElement('button'); b.value = t; b.textContent = nameOf(t); b.style.setProperty('--c', COLOR[t]); b.onclick = () => { set.type = t; keep(); draw(); }; $('woods').append(b); }
  for (const k of ['sec', 'rate', 'lag']) { const e = $(k); e.value = set[k]; e.oninput = () => { const v = +e.value; if (e.value === '' || v < +e.min || v > +e.max) return; set[k] = v; keep(); draw(); }; e.onblur = () => { e.value = set[k]; }; }
  $('leaf').onchange = draw;
  map.onmousemove = e => { const r = map.getBoundingClientRect(), k = map.width / r.width, x = Math.floor(((e.clientX - r.left) * k - M) / S), z = Math.floor(((e.clientY - r.top) * k - M) / S); if (x < 0 || z < 0 || x >= F.W || z >= F.D) return; const i = L.slots(set.type).findIndex(s => x >= s.x && x < s.x + 2 && z >= s.z && z < s.z + 2); $('cell').textContent = `서쪽에서 ${x + 1}칸, 북쪽에서 ${z + 1}칸: ${i >= 0 ? `${i + 1}번 자리 묘목` : light(x, z) ? '바닥에 묻은 조명' : inLane(x, z) ? '달리는 길' : '잔디'}`; };
  $('save').onclick = () => map.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `벌목장-도면-${nameOf(set.type)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  draw(); if (document.fonts) document.fonts.load(FONT(20), '벌목장').then(draw, () => {});
})();
