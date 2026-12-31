/* 벌목장 건축: 조작과 창 */
(() => {
  const L = Lumber, X = LumberDraw, { W, H, D, G, at, inside, kind, meta, val, boxes } = L, $ = id => document.getElementById(id);
  const canvas = $('view'), gfx = X.create(canvas); if (!gfx) { $('fail').hidden = false; $('menu').hidden = true; return; }
  const KEY = 'girin-lumber', calm = matchMedia('(prefers-reduced-motion:reduce)'), coarse = matchMedia('(pointer:coarse)').matches;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  const set = Object.assign({ bar: ['spruce_log', 'spruce_planks', 'dark_oak_stairs', 'dark_oak_slab', 'spruce_fence', 'lantern', 'path', 'spruce_sapling', 'dark_oak_sapling'], slot: 0, when: 'day', grown: true, plus: 5, goal: 160, sec: 2.5 }, read(KEY + '-set'));
  set.bar = set.bar.map(k => L.id[k] ? k : 'spruce_log'); if (!L.AXE[set.plus]) set.plus = 5;
  // 땅을 넓히기 전에 짓던 것은 크기별로 옮겨 두고 새 견본을 연다
  const OLD = { 80: KEY + '-old', 96: KEY + '-old96' };
  { const o = read(KEY); if (o && o.size && o.size[0] < W && store(OLD[o.size[0]] || OLD[80], o)) { try { localStorage.removeItem(KEY); } catch { /* 저장이 막힌 상태 */ } } }
  let world; try { world = L.unpack(read(KEY)); } catch { world = L.sample(); }
  let V = world, grown = null, sets = [], fallen = false, salt = 0, run = null, tour = 0, top = H - 1, floor = G, mode = 0, corner = null, undo = [], redo = [], screen = 'menu', locked = false, drag = null, hit = null, matLayer = false, cat = '나무';
  const me = { x: 56.5, y: G, z: 101, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: .02, fly: false, ground: true }, keys = new Set();
  const get = (x, y, z) => inside(x, y, z) ? V[at(x, y, z)] : y < 0 ? 1 : 0;

  /* ---------- 땅이 바뀔 때 ---------- */
  function refresh(x, z) {
    if (set.grown) { grown = L.grow(world, salt); V = L.merge(world, grown); sets = L.bundles(V, grown); } else { grown = null; V = world; sets = []; }
    if (fallen) { fallen = false; x = null; }
    gfx.light(V); gfx.touch(x, z); labels();
  }
  let timer; const later = () => { clearTimeout(timer); timer = setTimeout(save, 600); };
  function save() { clearTimeout(timer); if (!store(KEY, L.pack(world))) toast('브라우저 저장 공간이 막혀 있습니다. 메뉴에서 파일로 저장하세요.'); }
  const saveSet = () => store(KEY + '-set', set);
  // list: [칸 번호, 새 값]
  function change(list) {
    const e = list.filter(([i, v]) => world[i] !== v).map(([i, v]) => [i, world[i], v]); if (!e.length) return;
    e.forEach(([i, , v]) => { world[i] = v; }); undo.push(e); if (undo.length > 200) undo.shift(); redo = []; after(e);
  }
  function after(e) { const sap = e.some(([, a, b]) => a && kind(a).sapling || b && kind(b).sapling), one = e.length < 40 && !sap; const i = e[0][0]; one ? refresh(i % W, (i % (W * D)) / W | 0) : refresh(); later(); }
  function back(from, to, k) { const e = from.pop(); if (!e) return toast(k === 1 ? '되돌릴 것이 없습니다' : '다시 할 것이 없습니다'); e.forEach(c => { world[c[0]] = c[k]; }); to.push(e); after(e); }
  function replaceAll(w, text) { const list = []; for (let i = 0; i < w.length; i++) if (w[i] !== world[i]) list.push([i, w[i]]); change(list); corner = null; toast(text + ' Z를 누르면 되돌립니다.'); }

  /* ---------- 안내 ---------- */
  let toastT; function toast(t, ms = 2600) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
  let marks = [];
  const nameOf = type => L.WOODS.find(w => w[0] === type)[1];
  const mix = trees => { const n = {}; trees.forEach(t => { n[t.type] = (n[t.type] || 0) + 1; }); return Object.entries(n).map(([k, c]) => `${nameOf(k)} ${c}그루`).join(' + '); };
  const mid = trees => [trees.reduce((s, t) => s + t.x, 0) / trees.length + 1, Math.max(...trees.map(t => t.y)) + 5, trees.reduce((s, t) => s + t.z, 0) / trees.length + 1];
  // 이어 붙인 묶음과 문제가 있는 나무만 이름표를 띄운다
  function labels() {
    $('labels').textContent = ''; marks = [];
    const add = (text, p, bad, set) => { const e = document.createElement('div'); e.textContent = text; e.className = bad ? 'bad' : ''; $('labels').append(e); marks.push({ e, p, set, full: text, short: bad ? text : `원목 ${set.logs}개`, near: true }); };
    for (const b of sets) if (b.trees.length > 1 || b.left || b.decor) add(`${mix(b.trees)}\n한 번에 원목 ${b.logs}개` + (b.left ? `\n베어도 잎 ${b.left}개가 남음` : '') + (b.decor ? `\n장식 원목 ${b.decor}개도 같이 베임` : ''), mid(b.trees), b.left || b.decor, b);
    if (grown) for (const t of grown.trees) if (t.blocked || t.alone) add(`${nameOf(t.type)} 안 자람\n${t.alone ? '4그루를 붙여 심어야 함' : t.blocked}`, [t.x + .5, t.y + 2, t.z + .5], true);
  }
  const MODE = ['한 칸', '상자 채우기', '4그루 묶음'];
  function bar() {
    const fillBar = (el, tag) => { el.textContent = ''; set.bar.forEach((k, i) => { const b = document.createElement(tag); b.innerHTML = `<img alt="" src="${X.icon(k)}">` + (tag === 'div' ? `<i>${i + 1}</i>` : ''); if (tag === 'div') b.className = i === set.slot ? 'on' : ''; else { b.setAttribute('aria-pressed', i === set.slot); b.setAttribute('aria-label', `${i + 1}번 칸 ${L.defs[L.id[k]].name}`); b.onclick = () => pickSlot(i); } el.append(b); }); };
    fillBar($('bar'), 'div'); fillBar($('bagBar'), 'button'); $('hand').src = X.icon(set.bar[set.slot]); $('held').textContent = L.defs[L.id[set.bar[set.slot]]].name + (mode ? ` (${MODE[mode]})` : '');
  }
  function pickSlot(i) { set.slot = (i + 9) % 9; saveSet(); bar(); }
  const swing = () => { const h = $('hand'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); };

  /* ---------- 짓기 ---------- */
  const eye = () => [me.x, me.y + 1.62, me.z];
  const look = () => [Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch)];
  const cutGet = (x, y, z) => y > top ? 0 : get(x, y, z);
  const fake = c => set.grown && grown && grown.over[at(...c)] && !world[at(...c)];
  const facing = () => (Math.round(me.yaw / (Math.PI / 2)) % 4 + 4) % 4;
  function form(key, h) {
    const s = L.defs[L.id[key]].shape, upper = h.n[1] < 0 || !h.n[1] && h.p[1] - Math.floor(h.p[1]) > .5;
    if (s === 'log') return val(key, h.n[0] ? 1 : h.n[2] ? 2 : 0);
    if (s === 'stair') return val(key, facing() + (upper ? 4 : 0));
    if (s === 'slab') return val(key, upper ? 1 : 0);
    if (key === 'lantern') return val(key, h.n[1] < 0 ? 1 : 0);
    return val(key);
  }
  const range = (a, b) => { const o = [], [x0, y0, z0, x1, y1, z1] = [0, 1, 2].map(i => Math.min(a[i], b[i])).concat([0, 1, 2].map(i => Math.max(a[i], b[i]))); for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) o.push(at(x, y, z)); return o; };
  function target() { // 놓을 칸
    if (!hit) return null; const v = hit.v; if (kind(v).replace) return hit.cell; const c = hit.cell.map((a, i) => a + hit.n[i]); return inside(...c) ? c : null;
  }
  const body = (p, y = me.y) => [p.x - .3, y, p.z - .3, p.x + .3, y + 1.8, p.z + .3];
  const over = (a, b) => a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2];
  const stuck = (v, c) => kind(v).solid && !me.fly && boxes(v, null, ...c).some(b => over(body(me), [c[0] + b[0] / 16, c[1] + b[1] / 16, c[2] + b[2] / 16, c[0] + b[3] / 16, c[1] + b[4] / 16, c[2] + b[5] / 16]));
  function place() {
    const key = set.bar[set.slot], d = L.defs[L.id[key]]; if (!hit) return; swing();
    if (d.shape === 'slab' && (hit.v & 255) === L.id[key] && mode === 0 && !fake(hit.cell)) { const m = meta(hit.v); if (m === 0 && hit.n[1] > 0 || m === 1 && hit.n[1] < 0) return change([[at(...hit.cell), val(key, 2)]]); }
    let c = target(); if (!c) return;
    if (d.shape === 'path' && hit.n[1] > 0 && ['grass', 'dirt', 'podzol', 'coarse'].includes(kind(hit.v).key)) c = hit.cell; // 삽으로 다지듯 바닥을 바꾼다
    if (mode === 1) { if (!corner) { corner = c; return toast('반대쪽 모서리를 오른쪽 클릭하세요. 왼쪽 클릭은 상자 안 지우기'); } const list = range(corner, c).map(i => [i, form(key, hit)]); corner = null; change(list); return toast(`${list.length}칸 채움`); }
    if (mode === 2) {
      if (!d.sapling) return toast('4그루 묶음은 묘목을 들고 심습니다'); const [x, y, z] = c, q = [[x, y, z], [x + 1, y, z], [x, y, z + 1], [x + 1, y, z + 1]];
      if (!q.every(p => inside(...p) && (!world[at(...p)] || kind(world[at(...p)]).replace) && p[1] && L.opaque(world[at(p[0], p[1] - 1, p[2])]))) return toast('2×2칸 바닥이 비어 있어야 합니다'); return change(q.map(p => [at(...p), val(key)]));
    }
    const v = form(key, hit); if (stuck(v, c)) return;
    if (d.sapling && !(c[1] && ['grass', 'dirt', 'podzol', 'coarse', 'moss'].includes((kind(world[at(c[0], c[1] - 1, c[2])]) || {}).key))) return toast('묘목은 흙이나 잔디 위에 심습니다');
    if (world[at(...c)] && c !== hit.cell && !kind(world[at(...c)]).replace && kind(world[at(...c)]).shape !== 'water') return; change([[at(...c), v]]);
  }
  function dig() {
    if (!hit) return; swing();
    if (mode === 1 && corner) { const list = range(corner, hit.cell).filter(i => i >= W * D).map(i => [i, 0]); corner = null; change(list); return toast(`${list.length}칸 지움`); }
    if (fake(hit.cell) || grown && grown.over[at(...hit.cell)]) return run && L.isLog(hit.v) ? strike(at(...hit.cell)) : toast('다 자란 모습입니다. T를 누르면 벨 수 있고, G를 누르면 고칠 수 있습니다');
    if (!hit.cell[1]) return toast('맨 아래층은 부술 수 없습니다');
    const list = [[at(...hit.cell), 0]], up = [hit.cell[0], hit.cell[1] + 1, hit.cell[2]]; if (inside(...up) && world[at(...up)] && kind(world[at(...up)]).shape === 'cross') list.push([at(...up), 0]); change(list);
  }
  /* 폴버니언과 되심기를 같이 켠 연습. auto가 있으면 화면이 줄을 따라 달리며 벤다 */
  const RUN = 5.6; // 전력 질주, 초당 칸
  function strike(i) {
    const b = sets.find(q => q.cells.includes(i)); if (!b || run.done.has(b)) return; run.done.add(b);
    const r = L.fell(V, grown.over, i); V = r.after; let x0 = W, x1 = 0, z0 = D, z1 = 0;
    for (const c of b.cells) { const x = c % W, z = (c % (W * D)) / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (world[c] && !V[c] && kind(world[c]).sapling) { V[c] = world[c]; run.planted++; } }
    run.logs += r.logs; fallen = true; swing(); gfx.light(V); for (let z = z0 - 8; z <= z1 + 8; z += 8) for (let x = x0 - 8; x <= x1 + 8; x += 8) if (inside(x, 0, z)) gfx.touch(x, z);
    marks = marks.filter(m => m.set !== b || !m.e.remove());
  }
  function start(auto) {
    if (!set.grown) { set.grown = true; saveSet(); } if (fallen) salt++; refresh();
    run = { left: L.AXE[set.plus][0], used: 0, logs: 0, planted: 0, done: new Set(), auto }; $('run').hidden = false; if (!auto) toast('길을 따라 달리며 밑동을 왼쪽 클릭하세요');
  }
  // 견본의 줄을 차례로 보여 준다. 묘목을 치운 줄은 건너뛴다
  function watch() {
    const ok = L.LINES.filter(l => l.x.every(x => { const c = L.cells4(l.type), d = Math.max(...c.map(q => q[1])) + 1; return c.every(q => { const v = world[at(x + q[0], G, l.lane - 3 - d + q[1])]; return v && kind(v).key === l.type + '_sapling'; }); }));
    if (!ok.length) return toast('견본의 줄이 남아 있지 않습니다. 견본 벌목장을 먼저 불러오세요', 4000);
    const l = ok[tour++ % ok.length], c = L.cells4(l.type), wide = Math.max(...c.map(q => q[0])) + 1, deep = Math.max(...c.map(q => q[1])) + 1, stops = l.x.map(x => x + wide / 2).sort((a, b) => (a - b) * l.go);
    start({ name: nameOf(l.type), go: l.go, stops, z: l.lane - 4 }); me.fly = false; Object.assign(me, { x: stops[0] - l.go * 6, y: G, z: l.lane + .5, vx: 0, vy: 0, vz: 0, yaw: l.go * 1, pitch: .14 });
  }
  function running(dt) {
    run.left -= dt; run.used += dt; const a = run.auto;
    if (a) { me.x += a.go * RUN * dt; while (a.stops.length && (me.x - a.stops[0]) * a.go >= -1.5) { const x = a.stops.shift(), b = sets.find(q => q.trees.length > 1 && q.cells.some(i => { const X = i % W, Z = (i % (W * D)) / W | 0; return Math.abs(X + .5 - x) < 2.5 && Math.abs(Z - a.z) < 3 && i / (W * D) < G + 2; })); if (b) strike(b.cells[0]); } }
    $('run').textContent = `남은 시간 ${Math.max(0, run.left).toFixed(1)}초\n원목 ${run.logs}개   ${run.done.size}묶음   되심은 묘목 ${run.planted}개`;
    if (run.left <= 0 || a && !a.stops.length && (a.tail = (a.tail || 0) + dt) > .9) finish();
  }
  function finish() {
    const r = run; run = null; if (r.auto) me.yaw = r.auto.go * -.9;
    toast(`${r.auto ? r.auto.name + ' 줄 ' : ''}${r.done.size}묶음에서 원목 ${r.logs}개. ` + (r.left > 0 ? `기술 시간이 ${r.left.toFixed(1)}초 남았습니다.` : '기술 시간이 끝났습니다.') + ' T를 누르면 다시 자란 나무로 해 봅니다.', 7000);
  }
  // 폴버니언 시험: 보고 있는 원목과 이어진 원목을 베고 잎이 사라진 모습을 보여 준다. 지은 것은 그대로다
  function chop() {
    if (run) return; if (!set.grown) return toast('G를 눌러 다 자란 모습에서 시험하세요');
    aim(); if (!hit || !L.isLog(hit.v)) { if (fallen) { refresh(); return toast('나무를 다시 키웠습니다'); } return toast('나무 밑동을 바라보고 F를 누르세요'); }
    const i = at(...hit.cell), b = sets.find(q => q.cells.includes(i)), r = L.fell(V, grown.over, i); swing(); V = r.after; fallen = true; gfx.light(V); gfx.touch(); marks = marks.filter(m => m.set !== b || !m.e.remove());
    toast(`한 번에 원목 ${r.logs}개, 잎 ${r.gone}개가 사라짐.` + (r.decor ? ` 장식 원목 ${r.decor}개도 같이 베였습니다!` : '') + (b && b.left ? ` 잎 ${b.left}개는 다른 원목에 닿아 남습니다.` : '') + ' 하늘을 보고 F를 누르면 다시 자랍니다.', 5000);
  }
  function grab() { if (!hit) return; const k = kind(hit.v).key, i = set.bar.indexOf(k); if (i >= 0) return pickSlot(i); set.bar[set.slot] = k; saveSet(); bar(); }

  /* ---------- 움직임 ---------- */
  function walls(b) {
    const o = []; for (let y = Math.floor(b[1]) - 1; y <= Math.floor(b[4]); y++) for (let z = Math.floor(b[2]); z <= Math.floor(b[5]); z++) for (let x = Math.floor(b[0]); x <= Math.floor(b[3]); x++) {
      if (!inside(x, y, z)) { if (y < G) o.push([x, y, z, x + 1, y + 1, z + 1]); continue; } const v = V[at(x, y, z)]; if (!v || !kind(v).solid) continue; const s = kind(v).shape, tall = s === 'fence' || s === 'wall' ? 24 : 0;
      for (const q of boxes(v, get, x, y, z)) o.push([x + q[0] / 16, y + q[1] / 16, z + q[2] / 16, x + q[3] / 16, y + (tall || q[4]) / 16, z + q[5] / 16]);
    } return o.filter(q => over(b, q));
  }
  const free = (x, y, z) => !walls([x - .3, y, z - .3, x + .3, y + 1.8, z + .3]).length;
  function move(dt) {
    const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), l = Math.hypot(f, r) || 1, speed = me.fly ? me.run ? 22 : 11 : me.run ? 5.8 : 4.4;
    if (!f) me.run = false; const s = Math.sin(me.yaw), c = Math.cos(me.yaw), k = 1 - Math.exp(-dt * (me.fly ? 7 : 14));
    me.vx += ((s * f + c * r) / l * speed - me.vx) * k; me.vz += ((-c * f + s * r) / l * speed - me.vz) * k;
    if (me.fly) me.vy += (((keys.has('Space') ? 1 : 0) - (keys.has('ShiftLeft') ? 1 : 0)) * 9 - me.vy) * k; else { me.vy = Math.max(me.vy - 30 * dt, -50); if (keys.has('Space') && me.ground) me.vy = 8.9; }
    const inWall = !free(me.x, me.y, me.z); // 나무가 자라 몸이 끼었으면 막지 않고 빠져나오게 한다
    for (const [a, v] of [['x', me.vx], ['z', me.vz]]) {
      const was = me[a]; me[a] = Math.max(-20, Math.min(W + 20, was + v * dt)); if (inWall || free(me.x, me.y, me.z)) continue;
      if (me.ground && !me.fly && free(me.x, me.y + .6, me.z)) { let y = .6; while (y > .05 && free(me.x, me.y + y - .05, me.z)) y -= .05; me.y += y; } else me[a] = was;
    }
    const n = Math.max(1, Math.ceil(Math.abs(me.vy * dt) / .4)); me.ground = false;
    for (let i = 0; i < n; i++) { const was = me.y, step = me.vy * dt / n; me.y = Math.min(H + 30, was + step); if (inWall && step > 0 || free(me.x, me.y, me.z)) continue; me.y = was; if (step < 0) { for (const b of walls([me.x - .3, was + step, me.z - .3, me.x + .3, was, me.z + .3])) if (b[4] <= was + .001) me.y = Math.max(was + step, b[4]); me.ground = true; if (me.fly) me.fly = false; } me.vy = 0; break; }
    if (inWall && me.y < G) me.y = G;
  }
  function overview() { me.fly = true; Object.assign(me, { x: 56.5, y: 44, z: 124, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -.62 }); }

  /* ---------- 창 ---------- */
  function show(name) {
    if (name) run = null; $('run').hidden = !run; screen = name; for (const s of ['menu', 'bag', 'plan', 'map']) $(s).hidden = s !== name; keys.clear(); drag = null; $('labels').hidden = !!name; $('hud').hidden = !!name && name !== 'menu';
    if (name) { if (document.pointerLockElement) document.exitPointerLock(); if (name === 'plan') planView(); if (name === 'map') mapView(); if (name === 'bag') { bag(); $('find').value = ''; } if (name === 'menu') $('play').focus(); }
    else { canvas.focus(); grabMouse(); }
  }
  function grabMouse() { if (coarse || !canvas.requestPointerLock) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* 마우스 고정이 막히면 끌어서 둘러본다 */ } }
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && !screen) show('menu'); });

  function bag() {
    const cats = ['나무', '식물', '돌', '땅', '장식'], q = $('find').value.trim(); $('cats').textContent = '';
    for (const c of cats) { const b = document.createElement('button'); b.textContent = c; b.setAttribute('aria-pressed', !q && c === cat); b.onclick = () => { cat = c; $('find').value = ''; bag(); }; $('cats').append(b); }
    const list = L.defs.filter(d => d && (q ? d.name.replace(/ /g, '').includes(q.replace(/ /g, '')) : d.cat === cat)); $('blocks').textContent = ''; $('blockName').textContent = list.length ? '블록을 누르면 아래에서 고른 칸에 들어갑니다' : '찾는 블록이 없습니다. 다른 이름을 넣어 보세요.';
    for (const d of list) { const b = document.createElement('button'); b.innerHTML = `<img alt="" src="${X.icon(d.key)}">`; b.setAttribute('aria-label', d.name); b.onmouseenter = b.onfocus = () => { $('blockName').textContent = d.name; }; b.onclick = () => { set.bar[set.slot] = d.key; saveSet(); bar(); }; $('blocks').append(b); }
  }
  $('find').oninput = bag;

  const mm = s => s % 60 ? `${Math.floor(s / 60)}분 ${Math.round(s % 60)}초` : `${s / 60}분`;
  for (const k of Object.keys(L.AXE)) $('plus').add(new Option(k + '강', k));
  function planView() {
    $('plus').value = set.plus; if (document.activeElement !== $('goal')) $('goal').value = set.goal; if (document.activeElement !== $('sec')) $('sec').value = set.sec;
    const p = L.plan(set.plus, set.sec, set.goal, true), list = grown && !fallen ? sets : (g => L.bundles(L.merge(world, g), g))(L.grow(world, salt)), many = list.filter(b => b.trees.length > 1), one = list.filter(b => b.trees.length === 1), g = {};
    for (const b of many) (g[mix(b.trees)] = g[mix(b.trees)] || []).push(b);
    const sum = q => q.reduce((s, b) => s + b.logs, 0), hold = { 5: 128, 10: 256, 15: 512, 20: 1024 }[set.plus - set.plus % 5], bag = q => q.slice(0, p.cuts).reduce((s, b) => s + b.trees.reduce((n, t) => n + (t.big ? 4 : 1), 0), 0);
    $('planSum').textContent = `${set.plus}강은 ${p.last}초 동안 약 ${p.cuts}묶음을 벱니다. 폴버니언과 되심기를 같이 켜면 마나 ${p.mana}이 들고, 다시 차는 데 ${mm(Math.round(p.mana / 3 * 60))} 걸립니다.\n마나 200을 채워 두면 ${Math.floor(200 / p.mana)}번 쓸 수 있고, 도끼에는 묘목이 ${hold}개까지 담깁니다.`;
    $('setTable').innerHTML = `<thead><tr><th>같은 나무 묶음</th><th class="n">묶음</th><th class="n">한 번에 원목</th><th class="n">기술 1번에</th><th class="n">되심을 묘목</th><th class="n">벤 뒤 잎</th><th class="n">같이 베이는 장식</th></tr></thead><tbody>` + Object.entries(g).map(([n, q]) => { const v = q.map(b => b.logs), left = q.reduce((s, b) => s + b.left, 0), decor = q.reduce((s, b) => s + b.decor, 0); return `<tr class="${sum(q) / q.length >= set.goal && !left && !decor ? 'good' : ''}"><td>${n}</td><td class="n">${q.length}개</td><td class="n">${Math.min(...v)}~${Math.max(...v)}개</td><td class="n">${sum(q.slice(0, p.cuts))}개</td><td class="n">${bag(q)}개</td><td class="n">${left ? left + '개 남음' : '모두 사라짐'}</td><td class="n">${decor ? decor + '개' : '없음'}</td></tr>`; }).join('') + `<tr><td>따로 선 풍경 나무</td><td class="n">${one.length}그루</td><td class="n">합계 ${sum(one)}개</td><td></td><td></td><td></td><td></td></tr></tbody>`;
    const how = { spruce: '2×2 두 개를 북동쪽과 남서쪽 대각선으로 맞댄다', jungle: '2×2 두 개를 북동쪽과 남서쪽 대각선으로 맞댄다', dark_oak: '2×2 다섯 개를 한 칸씩 어긋나게 한 줄로 맞댄다', pale_oak: '2×2 다섯 개를 한 칸씩 어긋나게 한 줄로 맞댄다', oak: '3칸 폭으로 33그루를 빈틈없이', birch: '3칸 폭으로 27그루를 빈틈없이', cherry: '2칸 폭으로 14그루를 빈틈없이' };
    $('planTable').innerHTML = '<thead><tr><th>나무</th><th class="n">평균 원목</th><th class="n">묘목</th><th class="n">뼛가루</th><th>심는 모양</th></tr></thead><tbody>' + L.WOODS.map(([t, name]) => { const s = L.SHAPES[t]; return `<tr><td><img alt="" src="${X.icon(t + '_log')}">${name}</td><td class="n">약 ${s.mean}개</td><td class="n">${L.cells4(t).length}개</td><td class="n">약 ${Math.ceil(s.at.length * 2 / .45)}개</td><td>${how[t]}</td></tr>`; }).join('') + '</tbody>';
  }
  for (const [id, lo, hi] of [['plus', 5, 20], ['goal', 10, 2000], ['sec', .5, 10]]) { $(id).oninput = () => { const v = +$(id).value; if (!(v >= lo && v <= hi)) return; set[id] = v; saveSet(); planView(); }; $(id).onblur = planView; }

  const S = 1792 / W;
  function mapView() {
    const g = $('sheet').getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#e9e4d2'; g.fillRect(0, 0, 1792, 1792);
    for (const [y, a] of [[floor - 1, .28], [floor, 1]]) { if (y < 0) continue; g.globalAlpha = a; for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const v = world[at(x, y, z)]; if (!v) continue; const d = kind(v), px = x * S, pz = z * S, s = S / 16, t = X.tileImage(d.shape === 'log' && meta(v) ? d.tex[1] : d.tex[0]);
      if (['cross', 'flat', 'lantern', 'campfire'].includes(d.shape)) { if (a === 1) { const im = pics[d.key]; if (im && im.complete) g.drawImage(im, px, pz, S, S); } continue; }
      for (const b of boxes(v, (a, b, c) => inside(a, b, c) ? world[at(a, b, c)] : 0, x, y, z)) g.drawImage(t, b[0], b[2], b[3] - b[0], b[5] - b[2], px + b[0] * s, pz + b[2] * s, (b[3] - b[0]) * s, (b[5] - b[2]) * s);
      if (d.shape === 'stair' && a === 1) { const f = meta(v) & 3, [q, w, e, r] = [[0, 0, 1, .3], [.7, 0, .3, 1], [0, .7, 1, .3], [0, 0, .3, 1]][f]; g.fillStyle = '#fff9'; g.fillRect(px + q * S, pz + w * S, e * S, r * S); }
    } }
    g.globalAlpha = 1; for (let i = 0; i <= W; i++) { g.fillStyle = i % 16 ? '#0002' : '#c0392bcc'; const w = i % 16 ? 1 : 2; g.fillRect(i * S, 0, w, 1792); g.fillRect(0, i * S, 1792, w); }
    $('floor').textContent = floor < G ? `땅속 ${G - floor}번째 층${floor === G - 1 ? ' (바닥)' : ''}` : `땅 위 ${floor - G + 1}층`; $('cut').checked = top < H - 1;
    const list = L.materials(world, matLayer ? floor : null); $('matAll').setAttribute('aria-pressed', !matLayer); $('matOne').setAttribute('aria-pressed', matLayer);
    const pack = n => n >= 64 ? `${Math.floor(n / 64)}세트${n % 64 ? ' ' + n % 64 : ''}` : '';
    $('mats').innerHTML = list.length ? list.map(m => `<tr><td><img alt="" src="${X.icon(m.key)}">${m.name}</td><td class="n">${m.n.toLocaleString('ko-KR')}개</td><td class="n">${pack(m.n)}</td></tr>`).join('') : '<tr><td>이 층에는 놓은 블록이 없습니다</td></tr>';
    if (!$('cell').textContent) $('cell').textContent = '위쪽이 북쪽이고 빨간 선은 청크 경계입니다. 계단의 밝은 쪽이 높은 쪽입니다.';
  }
  const pics = {}; for (const d of L.defs) if (d && ['cross', 'flat', 'lantern', 'campfire'].includes(d.shape)) { pics[d.key] = new Image(); pics[d.key].src = X.icon(d.key); }
  $('sheet').onmousemove = e => { const r = $('sheet').getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), z = Math.floor((e.clientY - r.top) / r.height * D); if (!inside(x, floor, z)) return; const v = world[at(x, floor, z)]; $('cell').textContent = `서쪽에서 ${x + 1}칸, 북쪽에서 ${z + 1}칸: ${v ? kind(v).name : '빈칸'}`; };
  const setTop = () => { const t = $('cut').checked ? floor : H - 1; if (t !== top) { top = t; gfx.touch(); } };
  const level = d => { floor = Math.max(0, Math.min(H - 1, floor + d)); if (top < H - 1) { top = floor; gfx.touch(); } mapView(); $('cut').checked = top < H - 1; };
  $('up').onclick = () => level(1); $('down').onclick = () => level(-1); $('cut').onchange = setTop; $('matAll').onclick = () => { matLayer = false; mapView(); }; $('matOne').onclick = () => { matLayer = true; mapView(); };

  /* ---------- 메뉴 ---------- */
  const TIME = { day: '낮', dusk: '노을', night: '밤' }, timeText = () => { $('time').textContent = `시간: ${TIME[set.when]}`; };
  $('play').onclick = () => show(''); $('over').onclick = () => { overview(); show(''); };
  $('time').onclick = () => { set.when = { day: 'dusk', dusk: 'night', night: 'day' }[set.when]; saveSet(); timeText(); };
  $('toPlan').onclick = () => show('plan'); $('toMap').onclick = () => show('map');
  $('watch').onclick = () => { show(''); watch(); };
  for (const [n, k] of Object.entries(OLD)) { const b = $('old' + n); b.hidden = !read(k); b.onclick = () => { try { replaceAll(L.unpack(read(k)), '이전에 짓던 벌목장을 열었습니다.'); show(''); } catch { toast('이전 저장을 읽지 못했습니다'); } }; }
  $('loadSample').onclick = () => { replaceAll(L.sample(), '견본 벌목장을 불러왔습니다.'); show(''); }; $('loadEmpty').onclick = () => { replaceAll(L.empty(), '빈 땅으로 바꿨습니다.'); show(''); };
  $('saveFile').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(L.pack(world))], { type: 'application/json' })); a.download = '벌목장.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('openFile').onclick = () => $('file').click(); $('file').onchange = async () => { const f = $('file').files[0]; $('file').value = ''; if (!f) return; try { replaceAll(L.unpack(JSON.parse(await f.text())), '파일을 열었습니다.'); show(''); } catch { toast('벌목장 저장 파일이 아닙니다. 이 화면에서 저장한 json 파일을 골라 주세요.'); } };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => show(''); });

  /* ---------- 입력 ---------- */
  let lastSpace = 0, lastW = 0;
  addEventListener('keydown', e => {
    const typing = e.target.matches('input:not([type=checkbox]),select'); if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (screen) { if (typing && e.code !== 'Escape') return; const own = { bag: 'KeyE', plan: 'KeyP', map: 'KeyB' }[screen]; if (e.code === 'Escape' && screen !== 'menu') { e.preventDefault(); show('menu'); } else if (e.code === own) { e.preventDefault(); show(''); } else if (screen === 'map' && ['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown'].includes(e.code)) { e.preventDefault(); level(e.code.endsWith('Up') ? 1 : -1); } else if (screen === 'bag' && /^Digit[1-9]$/.test(e.code)) pickSlot(+e.code[5] - 1); return; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; keys.add(e.code); const t = performance.now();
    if (e.code === 'Space') { if (t - lastSpace < 300) { me.fly = !me.fly; me.vy = 0; lastSpace = 0; } else lastSpace = t; }
    else if (e.code === 'KeyW') { if (t - lastW < 300) me.run = true; lastW = t; }
    else if (/^Digit[1-9]$/.test(e.code)) pickSlot(+e.code[5] - 1);
    else if (e.code === 'KeyE') show('bag'); else if (e.code === 'KeyP') show('plan'); else if (e.code === 'KeyB') show('map'); else if (e.code === 'Escape') show('menu');
    else if (e.code === 'KeyR') { mode = (mode + 1) % 3; corner = null; bar(); toast(MODE[mode]); }
    else if (e.code === 'KeyT') start(); else if (e.code === 'KeyV') watch();
    else if (e.code === 'KeyG') { run = null; set.grown = !set.grown; saveSet(); refresh(); toast(set.grown ? '다 자란 모습' : '묘목 모습'); }
    else if (e.code === 'KeyF') chop();
    else if (e.code === 'KeyZ') back(undo, redo, 1); else if (e.code === 'KeyY') back(redo, undo, 2);
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const act = b => { aim(); b === 0 ? dig() : b === 2 ? place() : b === 1 && grab(); };
  const turn = (dx, dy, k) => { me.yaw = (me.yaw + dx * k) % (Math.PI * 2); me.pitch = Math.max(-1.55, Math.min(1.55, me.pitch - dy * k)); };
  // 마우스가 고정되면 게임처럼, 고정이 안 되면 끌어서 둘러보고 제자리 클릭으로 짓는다
  canvas.addEventListener('pointerdown', e => { if (screen) return; e.preventDefault(); canvas.focus(); if (locked) return; canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, far: 0, b: e.button }; });
  canvas.addEventListener('mousedown', e => { if (!screen && locked) { e.preventDefault(); act(e.button); } });
  canvas.addEventListener('pointermove', e => { if (locked || !drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; turn(-dx, -dy, .005); });
  canvas.addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; if (d.far < 5) act(d.b); });
  document.addEventListener('mousemove', e => { if (locked) turn(e.movementX, e.movementY, .0024); });
  canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { if (screen) return; e.preventDefault(); pickSlot(set.slot + Math.sign(e.deltaY)); }, { passive: false });
  addEventListener('beforeunload', save);

  /* ---------- 매 화면 ---------- */
  function aim() { hit = L.ray(cutGet, eye(), look(), me.fly ? 24 : 7); }
  let last = performance.now(), infoT = 0, whole = true; const fov = 70 * Math.PI / 180;
  function frame(now) {
    const real = Math.min(.5, (now - last) / 1000), dt = Math.min(.05, real); last = now; if (!screen) { if (run) running(real); if (!run || !run.auto) move(dt); $('run').hidden = !run; aim(); } else hit = null;
    const e = eye(), lines = []; gfx.build(V, top, e, whole ? 99 : 3); whole = false;
    if (hit) { const c = hit.cell, m = .003; for (const b of boxes(hit.v, get, ...c)) lines.push({ box: [c[0] + b[0] / 16 - m, c[1] + b[1] / 16 - m, c[2] + b[2] / 16 - m, c[0] + b[3] / 16 + m, c[1] + b[4] / 16 + m, c[2] + b[5] / 16 + m], color: [0, 0, 0, .55] }); }
    if (mode === 1 && corner) { const c = target() || corner; lines.push({ box: [0, 1, 2].map(i => Math.min(corner[i], c[i]) - .01).concat([0, 1, 2].map(i => Math.max(corner[i], c[i]) + 1.01)), color: [1, .9, .2, 1] }); }
    if (mode === 2 && hit) { const c = target(); if (c) lines.push({ box: [c[0], c[1], c[2], c[0] + 2, c[1] + 1, c[2] + 2], color: [.4, 1, .4, 1] }); }
    gfx.draw({ eye: e, yaw: me.yaw, pitch: me.pitch, fov, when: set.when, time: calm.matches ? 0 : now / 1000, lines, dpr: Math.min(devicePixelRatio || 1, 2) });
    if (!screen) {
      const f = look(), cw = canvas.clientWidth, ch = canvas.clientHeight, cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), up = [-sy * Math.sin(me.pitch), Math.cos(me.pitch), cy * Math.sin(me.pitch)], k = ch / 2 / Math.tan(fov / 2);
      for (const k0 of marks) { const { e: el, p } = k0, d = p.map((v, i) => v - e[i]), z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; const near = Math.hypot(...d) < 24; if (near !== k0.near) { k0.near = near; el.textContent = near ? k0.full : k0.short; } if (z < 1) { el.style.visibility = 'hidden'; continue; } el.style.visibility = ''; el.style.transform = `translate(${(cw / 2 + (d[0] * cy + d[2] * sy) / z * k).toFixed(1)}px,${(ch / 2 - (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / z * k).toFixed(1)}px) translate(-50%,-50%)`; }
      if (now - infoT > 200) { infoT = now; $('info').textContent = `동 ${Math.floor(me.x) + 1} 북에서 ${Math.floor(me.z) + 1} 높이 ${Math.floor(me.y + .1) - G + 1}${me.fly ? ' (나는 중)' : ''}\n` + (hit ? kind(hit.v).name : '') + (grown ? `\n다 자라면 원목 ${grown.logs}개` : '\n묘목 모습 (G로 나무 보기)'); }
    }
    requestAnimationFrame(frame);
  }
  timeText(); bar(); refresh(); show('menu'); if (coarse) toast('짓기는 키보드와 마우스가 있는 컴퓨터에서 할 수 있습니다'); requestAnimationFrame(frame);
})();
