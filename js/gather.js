/* 농부 · 어부 · 목수 · 광부: 상점과 거래소 중 어디에 팔지, 10분에 얻은 양으로 1시간 수입 */
(() => {
  const H = HUB, C = HubCore, $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => v == null ? '-' : Math.round(v).toLocaleString('ko-KR'), one = v => v == null ? '-' : v.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let st = {}, job = null, market = null;
  try { st = JSON.parse(localStorage.getItem('girin-gather')) || {}; } catch { /* 처음 값 */ }
  const save = () => { try { localStorage.setItem('girin-gather', JSON.stringify(st)); } catch { /* 저장이 막혀도 계산은 된다 */ } };
  const mine = () => (st[job.id] = Object.assign({ grade: 2, pick: '', counts: ['', '', ''], tier: 3 }, st[job.id]));

  // 등급 셋을 한 줄에. rows: [{n, on, g: [{shop, net, day} × 3]}], star: 은별 · 금별 표시를 붙일지
  function gradeTable(thing, labels, rows, star) {
    const cell = (r, g) => { const m = r.net != null, shopWin = r.shop != null && (!m || r.shop >= r.net);
      return `<td class="n sh g${g} ${shopWin ? 'win' : ''}">${r.shop == null ? '-' : num(r.shop)}</td><td class="n g${g} ${m && !shopWin ? 'win' : ''}">${m ? one(r.net) : '<span class="muted">거래 없음</span>'}</td><td class="n x g${g}">${r.day ? num(r.day) + '개' : '-'}</td>`; };
    return `<thead><tr><th rowspan="2">${thing}</th>${labels.slice(0, 3).map((l, g) => `<th class="grp g${g}" colspan="2">${star && g ? `<i class="star s${g}">★</i> ` : ''}${l}</th><th class="x"></th>`).join('')}</tr><tr>${[0, 1, 2].map(g => `<th class="n sh g${g}">상점</th><th class="n g${g}">거래소</th><th class="n x g${g}">하루 거래</th>`).join('')}</tr></thead><tbody>` +
      rows.map(r => `<tr data-pick="${esc(r.n)}" class="${r.on ? 'on' : ''}"><td><div class="name">${r.icon ? `<img src="${esc(r.icon)}" alt="" loading="lazy">` : ''}${r.on == null ? esc(r.n) : `<button aria-pressed="${r.on}">${esc(r.n)}</button>`}</div></td>${r.g.map(cell).join('')}</tr>`).join('') + '</tbody>';
  }
  // 거래소 자료에 든 아이템 그림 주소. 기린월드 주소가 아니면 쓰지 않는다
  const pic = x => { const i = x && x.g.find(v => v && /^https:\/\/giraffemc\.com\/api\/prices\/icon\//.test(v.icon || '')); return i ? i.icon : ''; };
  function draw(j, m) {
    job = j || job; market = m || market; if (!job || !job.gather) return;
    const G = H.GATHER[job.id], s = mine(); s.grade = 2; const by = market && market.raw ? C.grades(market.raw) : {};
    const names = [...new Set([...Object.keys(G.shop), ...Object.keys(by).filter(n => by[n].kind === G.kind)])];
    const row = (n, g) => C.sell((G.shop[n] || [])[g] ?? null, by[n] ? by[n].g[g] : null), low = (n, g) => { const i = by[n] && by[n].g[g]; return i && i.avgPrice > 0 ? `${num(i.minPrice)} ~ ${num(i.maxPrice)}` : '-'; };
    const rows = names.map(n => ({ n, r: row(n, s.grade) })).sort((a, b) => b.r.best - a.r.best || a.n.localeCompare(b.n, 'ko'));
    if (!names.includes(s.pick)) s.pick = rows[0] ? rows[0].n : '';
    document.querySelectorAll('[data-grade]').forEach((b, i) => { b.textContent = G.grades[i]; b.setAttribute('aria-pressed', +b.dataset.grade === s.grade); });
    $('gTitle').textContent = `${G.thing} 등급별 시세`;
    $('gNote').textContent = market && market.when ? `거래소 ${market.when} 평균, 수수료 3% 뺌. 굵은 쪽이 더 받는 곳` : '거래소 시세 받는 중';
    const top = rows.find(x => x.r.where === '거래소');
    $('gTable').innerHTML = gradeTable(G.thing, G.grades, rows.map(({ n }) => ({ n, on: n === s.pick, icon: pic(by[n]), g: [0, 1, 2].map(g => row(n, g)) })), job.id !== 'miner');
    $('gBest').innerHTML = top ? `<div class="sum name">${pic(by[top.n]) ? `<img src="${esc(pic(by[top.n]))}" alt="">` : ''}${esc(top.n)}</div><p class="muted">${G.grades[s.grade]} 등급 중 지금 제일 비쌈. 거래소 수수료 빼고 ${one(top.r.net)}쿠키, 상점 ${num(top.r.shop)}쿠키</p>` : `<div class="sum">상점</div><p class="muted">${G.grades[s.grade]} 등급은 지금 상점이 낫거나 거래소 거래가 부족함</p>`;

    const sel = [0, 1, 2].map(g => row(s.pick, g)), inc = C.income(s.counts, sel), any = s.counts.some(c => +c > 0);
    $('gPick').textContent = s.pick;
    [0, 1, 2].forEach(g => { const e = $('gCount' + g); if (document.activeElement !== e) e.value = s.counts[g]; $('gLabel' + g).textContent = G.grades[g]; });
    $('gIncome').innerHTML = any ? `<div class="sum up">${num(inc.best)}<span class="unit"> 쿠키 / 1시간</span></div>
      <table><tbody><tr><th>더 받는 곳에 나눠 팔 때</th><td class="n">${num(inc.best)}</td></tr><tr><th>모두 상점에</th><td class="n">${num(inc.shop)}</td></tr><tr><th>모두 거래소에</th><td class="n">${num(inc.market)}</td></tr></tbody></table>
      <p class="muted">10분 동안 얻은 양 × 6. 거래소는 하루 거래량보다 많이 팔면 값이 내려감.</p>` : `<p class="muted">게임에서 10분 동안 얻은 ${esc(s.pick)} 개수를 등급별로 넣으면 1시간 수입이 나옴.</p>`;
    const t = C.trade(H.TRADE[job.name], s.tier);
    $('gTier').value = s.tier;
    $('gTrade').innerHTML = `<table><tbody><tr><th>일일 납품 하루 최대</th><td class="n">${num(t.cookies)} 쿠키</td></tr><tr><th>필요한 채집물</th><td class="n">${num(t.items)}개</td></tr><tr><th>변동 납품 (희귀 상자)</th><td class="n">상자당 ${num(t.rare[0])} 쿠키</td></tr></tbody></table>`;
    $('gFacts').innerHTML = G.facts.map(f => `<li>${f}</li>`).join('');
    $('gWiki').href = G.wiki;
    save(); document.dispatchEvent(new Event('drawn'));
  }
  $('gTable').addEventListener('click', e => { const r = e.target.closest('[data-pick]'); if (r) { mine().pick = r.dataset.pick; draw(); } });
  document.querySelectorAll('[data-grade]').forEach(b => { b.onclick = () => { mine().grade = +b.dataset.grade; draw(); }; });
  [0, 1, 2].forEach(g => { $('gCount' + g).oninput = e => { mine().counts[g] = e.target.value === '' ? '' : Math.max(0, Math.min(100000, +e.target.value)); draw(); }; });
  $('gTier').onchange = e => { mine().tier = +e.target.value; draw(); };

  // ================= 직업별 첫 화면: 돈 버는 방식이 달라 화면 짜임도 직업마다 다르다 =================
  const W = H.WORK, box = $('tab-work'), pct = (v, d = 1) => (v * 100).toLocaleString('ko-KR', { maximumFractionDigits: d }) + '%';
  const FIRST = { farmer: { lv: 30, plus: 0, cells: 200, green: false, b: 20, c: 10 }, fisher: { lv: 30, plus: 0, bait: 0, ground: 0, rest: 2 }, carpenter: { lv: 30, plus: 0, rate: 60 }, miner: { lv: 30, blocks: 64 } };
  const my = () => { const s = mine(); return (s.work = Object.assign({}, FIRST[job.id], s.work)); };
  const inp = (k, label, min, max, step = 1, unit = '') => `<label><span>${label}</span><span class="with"><input data-k="${k}" type="number" min="${min}" max="${max}" step="${step}" inputmode="decimal">${unit ? `<em>${unit}</em>` : ''}</span></label>`;
  const sel = (k, label, opts) => `<label><span>${label}</span><select data-k="${k}">${opts.map((o, i) => `<option value="${i}">${o}</option>`).join('')}</select></label>`;
  const out = k => box.querySelector(`[data-o="${k}"]`);
  // 거래소에서 이름이 꼭 맞는 품목의 평균값 (거래가 가장 많은 것)
  const item = name => { const r = market && market.raw ? market.raw.filter(i => i.name === name && i.avgPrice > 0).sort((a, b) => b.tradeCount - a.tradeCount)[0] : null; return r ? r.avgPrice : null; };
  const net = name => { const v = item(name); return v == null ? null : v * 0.97; };
  const prices = (G, by, n) => [0, 1, 2].map(g => C.sell((G.shop[n] || [])[g] ?? null, by[n] ? by[n].g[g] : null).best);
  const liftRows = (steps, G, p, gold) => `<table><tbody>${C.lift(steps, p, gold).map(r => `<tr><th>${G.grades[r.from]} ${r.n}개 + 금 블록 1개<br><span class="muted">${G.grades[r.to]} 9개로</span></th><td class="n ${r.gain > 0 ? 'up' : r.gain < 0 ? 'down' : ''}">${r.gain == null ? '금 블록 시세 없음' : (r.gain > 0 ? '+' : '') + one(r.gain) + ' 쿠키'}</td></tr>`).join('')}</tbody></table><p class="muted">재료 그대로 팔 때랑 비교한 차이. 금 블록은 거래소 평균 ${gold == null ? '-' : num(gold) + '쿠키'}에 산다고 가정</p>`;

  const SHELL = {
    farmer: () => `<div class="wk farm"><div class="say" data-o="say" aria-live="polite"></div><div class="col">
        <div class="card"><div class="head"><h2>희귀 작물 1개 값</h2><span class="muted" data-o="note"></span></div><div class="tiles" data-o="tiles"></div></div>
        <details class="fold"><summary>자세히: 금 블록으로 등급 올리기, 숙련도 효과</summary><div class="two"><div class="card"><h2 data-o="liftTitle"></h2><div data-o="lift"></div></div><div class="card"><h2>숙련도가 올리는 등급</h2><div data-o="curve"></div></div></div></details>
      </div><aside class="follow">
        <div class="card accent"><h2>밭 한 번 수확하면</h2><div id="wkMain" data-o="main" aria-live="polite"></div></div>
        <div class="card"><h2>내 밭</h2><div class="form">${inp('lv', '숙련도', 1, 60)}${inp('plus', '괭이 강화', 0, 20, 1, '강')}${inp('cells', '심은 칸 수', 1, 20000, 1, '칸')}${inp('c', '희귀 비율', 0, 100, 1, '%')}<label class="check"><input data-k="green" type="checkbox"> 비닐하우스 아래 (풍작 비료)</label></div><p class="muted">희귀 비율은 한 번 수확해 나온 개수로 어림해 넣으세요. 희귀가 아닌 것은 일반 값으로 셉니다.</p></div>
      </aside></div>`,
    fisher: () => `<div class="wk fish"><div class="say" data-o="say" aria-live="polite"></div>
      <div class="card hero"><div class="head"><h2>한 번 던져서 낚기까지</h2><span class="muted" data-o="rod"></span></div><div class="line" data-o="line"></div><div class="trio" id="wkMain" data-o="main" aria-live="polite"></div></div>
      <aside class="follow">
        <div class="card"><h2>내 낚시</h2><div class="form">${inp('lv', '숙련도', 1, 60)}${inp('plus', '낚싯대 강화', 0, 20, 1, '강')}${sel('bait', '미끼 등급', W.fisher.bait.map(b => b[1] ? `${b[0]} (희귀 +${b[1]}%)` : '없음'))}${sel('ground', '떡밥', W.fisher.ground.map(g => g[1] ? `${g[0]} (+${g[1]}%)` : '없음'))}${inp('rest', '던지고 걷는 시간', 0, 30, 0.5, '초')}</div><p class="muted" data-o="warn"></p></div>
        <details class="fold"><summary>자세히: 무엇이 얼마나 보탰나</summary><div class="card"><h2>마릿수와 희귀 확률</h2><div data-o="why"></div></div></details>
      </aside>
      <div class="card"><div class="head"><h2>미끼 종류별 희귀 물고기 값</h2><span class="muted" data-o="note"></span></div><div class="baits" data-o="bars"></div></div></div>`,
    carpenter: () => `<div class="wk wood"><div class="say" data-o="say" aria-live="polite"></div>
      <div class="card hero"><div class="head"><h2 data-o="title"></h2><div class="inline">${inp('lv', '숙련도', 1, 60)}${inp('plus', '도끼 강화', 0, 20, 1, '강')}${inp('rate', '1분에 베는 원목', 1, 2000, 1, '칸')}</div></div>
        <div class="funnel" data-o="funnel"></div><div class="trio" id="wkMain" data-o="main" aria-live="polite"></div></div>
      <div class="card"><div class="head"><h2>나무 7종 견주기</h2><span class="muted">원목 1,000칸 기준, 줄을 누르면 위 계산이 바뀝니다</span><button class="plain" data-more>자세히</button></div><div class="scroll"><table id="wkTrees" data-o="trees"></table></div></div>
      <aside class="follow"><div class="card accent"><h2>원목은 팔까, 심재로 바꿀까</h2><div data-o="logs"></div></div><details class="fold"><summary>자세히: 계산에 넣은 것</summary><div class="card"><ul class="rules" data-o="basis"></ul></div></details></aside></div>`,
    miner: () => `<div class="wk mine"><div class="say" data-o="say" aria-live="polite"></div>
      <div class="card hero"><div class="head"><h2 data-o="title"></h2><div class="inline">${inp('lv', '숙련도', 1, 60)}${inp('blocks', '가진 블록', 1, 100000, 1, '개')}</div></div><ol class="pipe" data-o="pipe"></ol></div>
      <div class="ores" data-o="ores"></div>
      <details class="fold"><summary>자세히: 구우면 나오는 등급</summary><div class="card"><div data-o="dist"></div></div></details>
      <div class="card accent"><h2 data-o="mainTitle"></h2><div id="wkMain" data-o="main" aria-live="polite"></div></div></div>`,
  };

  const DRAW = {
    farmer(G, by, s) {
      const names = Object.keys(G.shop), P = Object.fromEntries(names.map(n => [n, prices(G, by, n)])), max = Math.max(...names.map(n => P[n][2]));
      names.sort((a, b) => P[b][2] - P[a][2] || a.localeCompare(b, 'ko'));
      if (!names.includes(s.pick)) s.pick = names[0];
      out('note').textContent = '누르면 그 작물로 계산합니다';
      out('tiles').innerHTML = names.map(n => { const lock = s.lv < (W.farmer.open[n] || 1); return `<button class="tile ${lock ? 'lock' : ''}" data-pick="${esc(n)}" aria-pressed="${n === s.pick}"><b>${esc(n)}</b>${lock ? `<small>숙련도 ${W.farmer.open[n]}부터</small>` : ''}
        <span class="one"><em>${one(P[n][2])}</em><small>쿠키</small><span class="tag ${C.sell(G.shop[n][2], by[n] ? by[n].g[2] : null).where === '거래소' ? 'soul' : ''}">${C.sell(G.shop[n][2], by[n] ? by[n].g[2] : null).where}</span></span><u class="meter"><s style="width:${Math.max(3, P[n][2] / max * 100)}%"></s></u></button>`; }).join('');
      const r = C.farm(W.farmer, { cells: +s.cells || 0, green: s.green, lv: +s.lv || 1, plus: +s.plus || 0, share: [0, s.c] }, P[s.pick]);
      out('main').innerHTML = `<div class="sum">${num(r.income)}<span class="unit"> 쿠키</span></div><table><tbody><tr><th>${esc(s.pick)}</th><td class="n">${num(r.count)}개</td></tr><tr><th>그중 희귀</th><td class="n">약 ${num(r.count * (+s.c || 0) / 100)}개</td></tr><tr><th>돌려받는 씨앗</th><td class="n">약 ${num(r.seeds)}개</td></tr></tbody></table><p class="muted">칸마다 평균 ${s.green ? '1.66' : '1.3'}개로 셌습니다. ${+s.plus ? `가이아의 축복으로 약 ${num(r.bless)}개가 더해졌습니다.` : '괭이를 강화하면 가이아의 축복이 더해집니다.'}</p>`;
      const topCrop = names.find(n => s.lv >= (W.farmer.open[n] || 1)) || names[0], tw = C.sell(G.shop[topCrop][2], by[topCrop] ? by[topCrop].g[2] : null);
      out('say').innerHTML = `<b>${esc(topCrop)}</b>를 길러 <b>${tw.where}</b>에 파는 게 지금 가장 비쌉니다 (희귀 1개 ${one(P[topCrop][2])}쿠키). 고른 ${esc(s.pick)} ${num(s.cells)}칸을 한 번 수확하면 약 <b>${num(r.income)}쿠키</b>입니다.`;
      out('liftTitle').textContent = `${s.pick}, 금 블록으로 등급 올리기`;
      out('lift').innerHTML = liftRows(W.farmer.lift, G, P[s.pick], item('금 블록'));
      const pts = k => W.farmer.up.map(u => `${(u[0] / 60 * 280 + 10).toFixed(1)},${(96 - u[k] / 50 * 84).toFixed(1)}`).join(' '), x = Math.min(60, Math.max(1, +s.lv || 1)) / 60 * 280 + 10;
      out('curve').innerHTML = `<svg class="curve" viewBox="0 0 300 112" role="img" aria-label="숙련도별 등급 상승 확률"><line x1="10" y1="96" x2="290" y2="96" class="ax"/><polyline class="l1" points="${pts(1)}"/><polyline class="l2" points="${pts(2)}"/><line x1="${x}" y1="6" x2="${x}" y2="96" class="me"/><circle cx="${x}" cy="${96 - r.up[1] / 50 * 84}" r="4" class="dot"/>${[10, 20, 30, 40, 50, 60].map(v => `<text x="${v / 60 * 280 + 10}" y="109" text-anchor="middle">${v}</text>`).join('')}</svg>
        <table><tbody><tr><th>숙련도 ${num(s.lv)}의 고급 상승</th><td class="n">${one(r.up[0])}%</td></tr><tr><th>희귀 상승</th><td class="n">${one(r.up[1])}%</td></tr></tbody></table><p class="muted">30까지는 3% 남짓이고 40부터 가파르게 오릅니다. 60에서 희귀 상승 47.87%입니다.</p>`;
    },
    fisher(G, by, s) {
      const F = W.fisher, kinds = Object.keys(F.kinds), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
      const P = Object.fromEntries(kinds.map(k => [k, [0, 1, 2].map(g => avg(F.kinds[k].map(n => prices(G, by, n)[g])))])), max = Math.max(...kinds.map(k => P[k][2]));
      if (!kinds.includes(s.pick)) s.pick = kinds[0];
      const bare = s.pick === kinds[0], o = { lv: +s.lv || 1, plus: +s.plus || 0, bait: bare ? 0 : Math.max(1, +s.bait || 0), ground: +s.ground || 0, rest: +s.rest || 0 }, r = C.fishing(F, o, P[s.pick]);
      const best = kinds.slice(1).map(k => [k, C.fishing(F, Object.assign({}, o, { bait: Math.max(1, +s.bait || 0) }), P[k]).income]).sort((a, b) => b[1] - a[1])[0];
      out('rod').textContent = `${r.rod[0]} 낚싯대${o.plus ? ' +' + o.plus : ''}, ${bare ? '미끼 없이' : r.bait[0] + ' ' + s.pick}`;
      out('line').innerHTML = [['기척', r.wait, 'a'], ['입질', r.bite, 'b'], ['던지고 걷기', r.rest, 'c']].filter(x => x[1] > 0).map(([n, v, c]) => `<span class="${c}" style="flex:${v.toFixed(2)}"><b>${one(v)}초</b><small>${n}</small></span>`).join('');
      out('main').innerHTML = `<div><div class="sum">${one(r.cast)}<span class="unit"> 초에 한 번</span></div><p class="muted">1시간에 ${num(r.casts)}번 던집니다</p></div><div><div class="sum">${num(r.fish)}<span class="unit"> 마리 / 1시간</span></div><p class="muted">그중 희귀 약 ${num(r.rareFish)}마리 (희귀 확률 ${pct(r.rare)})</p></div><div><div class="sum up">${num(r.income)}<span class="unit"> 쿠키 / 1시간</span></div><p class="muted">한 마리 평균 ${one(r.each)}쿠키, 미끼 ${bare ? '안 씀' : num(r.casts) + '개 씀'}</p></div>`;
      out('say').innerHTML = `지금 조건이면 1시간에 약 <b>${num(r.income)}쿠키</b>를 법니다 (희귀 약 ${num(r.rareFish)}마리). ${best[0] === s.pick ? `<b>${esc(s.pick)}</b>가 지금 가장 많이 법니다.` : `<b>${esc(best[0])}</b>로 바꾸면 약 <b>${num(best[1])}쿠키</b>입니다.`}`;
      const need = [[r.bait, '미끼'], [r.ground, '떡밥']].filter(([x]) => o.lv < x[x.length - 1]).map(([x, n]) => `${x[0]} ${n === '떡밥' ? '' : n}은 숙련도 ${x[x.length - 1]}부터`.replace('  ', ' '));
      out('warn').textContent = (need.length ? need.join(', ') + ' 쓸 수 있습니다. ' : '') + '낚싯대, 숙련도, 미끼의 시간 단축을 곱해 계산한 어림값입니다. 미끼 값은 빼지 않았습니다.';
      out('why').innerHTML = `<table><tbody><tr><th>기본 한 번</th><td class="n">${F.fish}마리</td></tr><tr><th>더블 캐치 (기본 ${F.twinBase}%${r.ground[1] ? ` + 떡밥 ${r.ground[1]}%` : ''} + 숙련도)</th><td class="n">${pct(r.twin)}</td></tr><tr><th>트리톤의 축복${o.plus ? ` (+${o.plus}강)` : ''}</th><td class="n">${o.plus ? pct(r.bless) : '강화 +1부터'}</td></tr><tr><th>한 번에 평균</th><td class="n">${r.per.toFixed(2)}마리</td></tr><tr><th>희귀 확률 (낚싯대 ${r.rod[3]}%${r.bait[1] ? ` + 미끼 ${r.bait[1]}%` : ''})</th><td class="n">${pct(r.rare)}</td></tr></tbody></table><p class="muted">트리톤의 축복은 20강에서 최대 3회라 평균 2회로 셌습니다. 희귀가 아닌 것은 일반 값으로 셉니다.</p>`;
      out('note').textContent = '누르면 그 미끼로 계산합니다';
      out('bars').innerHTML = kinds.map(k => `<button class="bait" data-pick="${esc(k)}" aria-pressed="${k === s.pick}"><b>${esc(k)}</b><em>${one(P[k][2])}<small> 쿠키</small></em><u><s style="width:${P[k][2] / max * 100}%"></s></u><span>${F.kinds[k].map(n => `${esc(n)} ${one(prices(G, by, n)[2])}`).join(' · ')}</span></button>`).join('');
    },
    carpenter(G, by, s) {
      const trees = Object.keys(G.shop).map(n => n.replace(' 심재', '')), o = { lv: +s.lv || 1, plus: Math.max(0, Math.min(20, Math.round(+s.plus || 0))) };
      const R = Object.fromEntries(trees.map(t => [t, C.wood(W.carpenter, o, t, prices(G, by, t + ' 심재'), net(t + ' 원목'))])), total = t => 1000 * (R[t].perLog + R[t].logBest);
      trees.sort((a, b) => R[b].open - R[a].open || total(b) - total(a));
      if (!trees.includes(s.pick)) s.pick = trees[0];
      const r = R[s.pick], hour = (+s.rate || 0) * 60;
      const bt = trees[0], bx = R[bt];
      out('say').innerHTML = `지금은 <b>${esc(bt)}</b>를 베는 게 가장 법니다. 1분에 ${num(s.rate)}칸이면 1시간에 약 <b>${num(hour * (bx.perLog + bx.logBest))}쿠키</b>입니다. 원목은 <b>${bx.sellLog ? '거래소에 팔고' : '심재로 바꾸고'}</b>, 심재는 희귀만 값이 나갑니다.`;
      out('title').textContent = `${s.pick} 원목 1,000칸을 베면`;
      out('funnel').innerHTML = [['원목 1,000칸', `${r.axe[0]} 도끼로 벰`, 100], [`심재 ${num(1000 * r.hearts)}개`, `한 칸에 ${pct(r.drop)}${r.bless ? `, 고다마의 축복 ${pct(r.bless)}` : ''}`, 74], [`그중 희귀 ${num(1000 * r.hearts * r.rare)}개`, `희귀 확률 ${pct(r.rare)}`, 50], [`${num(1000 * r.perLog)} 쿠키`, `심재 한 개 평균 ${one(r.each)}쿠키`, 30]].map(([a, b, w], i) => `<div style="width:${w}%" class="f${i}"><b>${a}</b><small>${b}</small></div>`).join('');
      out('main').innerHTML = `<div><div class="sum up">${num(hour * (r.perLog + r.logBest))}<span class="unit"> 쿠키 / 1시간</span></div><p class="muted">1시간에 원목 ${num(hour)}칸</p></div><div><div class="sum">${num(hour * r.perLog)}<span class="unit"> 쿠키는 심재</span></div><p class="muted">심재 ${num(hour * r.hearts)}개</p></div><div><div class="sum">${num(hour * r.logBest)}<span class="unit"> 쿠키는 원목</span></div><p class="muted">${r.sellLog ? '거래소에 팔 때' : '심재로 바꿀 때'}</p></div>`;
      out('trees').innerHTML = `<thead><tr><th>나무</th><th class="n x">고다마의 축복</th><th class="n">심재</th><th class="n x">희귀 심재 값</th><th class="n x">심재 수입</th><th>원목 1,000개</th><th class="n">합계</th></tr></thead><tbody>` + trees.map(t => { const x = R[t], p = prices(G, by, t + ' 심재'); return `<tr data-pick="${esc(t)}" class="${t === s.pick ? 'on' : ''} ${x.open ? '' : 'lock'}"><td><div class="name"><button aria-pressed="${t === s.pick}">${esc(t)}</button>${x.open ? '' : `<span class="tag">숙련도 ${W.carpenter.open[t]}부터</span>`}</div></td><td class="n x">${o.plus ? pct(x.bless) : '-'}</td><td class="n">${num(1000 * x.hearts)}개</td><td class="n x">${one(p[2])}</td><td class="n x">${num(1000 * x.perLog)}</td><td>${x.sellLog ? `<span class="tag soul">팔기</span> ${num(1000 * x.log)}` : `<span class="tag">심재로</span> ${num(1000 * x.swap)}`}</td><td class="n big">${num(total(t))}</td></tr>`; }).join('') + `</tbody>`;
      out('logs').innerHTML = r.log ? `<div class="sum">${r.sellLog ? '팔기' : '바꾸기'}</div><table><tbody><tr><th>원목 32개를 거래소에</th><td class="n">${one(32 * r.log)} 쿠키</td></tr><tr><th>심재 1개로 바꾸면</th><td class="n">${one(r.each)} 쿠키</td></tr></tbody></table><p class="muted">${esc(s.pick)} 원목은 수수료를 빼고 개당 ${one(r.log)}쿠키입니다. 한꺼번에 많이 올리면 값이 내려갑니다.</p>` : `<div class="sum">바꾸기</div><p class="muted">${esc(s.pick)} 원목은 거래소 거래가 부족합니다. 32개를 심재 1개(평균 ${one(r.each)}쿠키)로 바꾸세요.</p>`;
      out('basis').innerHTML = [`심재 확률 = 도끼 ${r.axe[1]}% + 숙련도 ${one(W.carpenter.perLv * o.lv)}%`, `희귀 확률 ${pct(r.rare)} (도끼 기준, 4차는 숙련도 40에서 ${W.carpenter.rareTop}%)`, '고급 심재는 일반 값으로 쳐서 낮게 잡았습니다. 숙련도의 등급 상승은 빠져 있습니다.', '고다마의 축복은 심재가 나올 때 한 번 더 나오는 것으로 봤습니다. 20강은 평균 1.5개입니다.'].map(x => `<li>${x}</li>`).join('');
    },
    miner(G, by, s) {
      const ores = Object.keys(G.shop), o = { lv: +s.lv || 1, blocks: +s.blocks || 0 }, block = n => net(n + ' 블록') ?? net(n + ' 원석 블록') ?? (net(n) == null ? null : net(n) * 9);
      const R = Object.fromEntries(ores.map(n => [n, C.smelt(W.miner, o, n, prices(G, by, n), block(n))]));
      ores.sort((a, b) => (R[b].gain ?? -1e9) - (R[a].gain ?? -1e9));
      if (!ores.includes(s.pick)) s.pick = ores[0];
      const r = R[s.pick], pick = W.miner.pick[r.tier - 1], more = C.at(W.miner.up, o.lv);
      const bake = ores.filter(n => R[n].gain > 0), raw = ores.filter(n => R[n].gain != null && R[n].gain <= 0);
      out('say').innerHTML = (bake.length ? `구워서 팔 것: <b>${bake.join(', ')}</b>. ` : '지금은 구워서 이득인 광물이 없습니다. ') + (raw.length ? `굽지 말고 블록째 팔 것: <b>${raw.join(', ')}</b>.` : '');
      out('title').textContent = `${s.pick}, 캐서 팔기까지`;
      out('pipe').innerHTML = [['캐기', `${pick[0]} 곡괭이`, `추가 채굴 ${one(pick[1] + more[0])}%, 최대 ${pick[2]}개`], ['블록으로 묶기', `블록 ${r.need}개`, `광물 ${r.need * 9}개가 한 번 분량`], ['화로에 굽기', `${r.sec}초`, `한 번에 ${r.batch}묶음, 화로 ${r.furnaces}개`], ['합치기', r.merge[1] ? '순수한으로 합침' : '그대로 팔기', r.merge[1] ? '강화된 2 → 연금된 1, 연금된 4 → 순수한 1' : '낮은 등급도 값이 있습니다'], ['팔기', `${one(r.value)} 쿠키`, `한 번 굽기에 평균 ${r.out.toFixed(2)}개`]].map(([a, b, c], i) => `<li><i>${i + 1}</i><small>${a}</small><b>${b}</b><span>${c}</span></li>`).join('');
      out('ores').innerHTML = ores.map(n => { const x = R[n], top = Math.max(x.value, x.cost || 0); return `<button class="card ore" data-pick="${esc(n)}" aria-pressed="${n === s.pick}"><b>${esc(n)}</b><span class="tag ${x.gain > 0 ? 'soul' : ''}">${x.gain == null ? '블록 시세 없음' : x.gain > 0 ? '구워서 팔기' : '블록째 팔기'}</span>
        <span class="gr"><i>구우면</i><u><s style="width:${x.value / top * 100}%"></s></u><em>${one(x.value)}</em></span><span class="gr dim"><i>블록째</i><u><s style="width:${(x.cost || 0) / top * 100}%"></s></u><em>${x.cost == null ? '-' : one(x.cost)}</em></span>
        <small>${x.gain == null ? '견줄 값 없음' : `한 번 굽기에 ${x.gain > 0 ? '+' : ''}${one(x.gain)} 쿠키`}</small></button>`; }).join('');
      out('dist').innerHTML = `<div class="stack">${r.dist.map((d, i) => `<span class="s${i}" style="flex:${d}"><b>${pct(d)}</b><small>${G.grades[i]}</small></span>`).join('')}</div>
        <table><tbody>${[0, 1, 2].map(i => `<tr><th>${G.grades[i]} ${esc(s.pick)}</th><td class="n">${one(r.worth[i])} 쿠키${i < 2 && r.merge[i] ? ' <span class="tag">합치기</span>' : ''}</td></tr>`).join('')}<tr><th>2개가 나올 확률</th><td class="n">40%</td></tr><tr><th>추가 제련</th><td class="n">${one(r.extra * 100)}%</td></tr></tbody></table><p class="muted">숙련도 ${num(o.lv)} 기준입니다. 합치기 표시는 낮은 등급을 팔기보다 합쳐서 순수한으로 파는 편이 나을 때 붙습니다.</p>`;
      out('mainTitle').textContent = `${s.pick} 블록 ${num(o.blocks)}개를 구우면`;
      out('main').innerHTML = `<div class="sum">${num(r.income)}<span class="unit"> 쿠키</span></div><table><tbody><tr><th>굽는 횟수</th><td class="n">${num(r.runs)}번</td></tr><tr><th>걸리는 시간</th><td class="n">${r.minutes < 1 ? num(r.minutes * 60) + '초' : one(r.minutes) + '분'}</td></tr><tr><th>블록째 팔았다면</th><td class="n">${r.cost == null ? '-' : num(r.runs * r.cost) + ' 쿠키'}</td></tr></tbody></table><p class="muted">${r.gain == null ? '블록 시세가 없어 견줄 수 없습니다.' : r.gain > 0 ? `구우면 한 번에 ${one(r.gain)}쿠키 더 받습니다.` : `지금은 굽지 않고 블록째 파는 편이 한 번에 ${one(-r.gain)}쿠키 낫습니다.`} 화로 ${r.furnaces}개에 ${r.batch}묶음씩 나눠 굽는 시간입니다.</p>`;
    },
  };
  function work(j, m) {
    job = j || job; market = m || market; if (!job || !job.gather) return;
    const G = H.GATHER[job.id], w = my(), s = Object.assign({}, w, { pick: w.pick });
    if (box.dataset.job !== job.id) { box.dataset.job = job.id; box.innerHTML = SHELL[job.id](); }
    box.querySelectorAll('[data-k]').forEach(e => { if (e.type === 'checkbox') e.checked = !!w[e.dataset.k]; else if (document.activeElement !== e) e.value = w[e.dataset.k]; });
    DRAW[job.id](G, market && market.raw ? C.grades(market.raw) : {}, s); w.pick = s.pick;
    save(); document.dispatchEvent(new Event('drawn'));
  }
  box.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; const w = my(); w[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.tagName === 'SELECT' ? +e.target.value : e.target.value === '' ? '' : Math.max(+e.target.min, Math.min(+e.target.max, +e.target.value)); work(); });
  box.addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p) { my().pick = p.dataset.pick; work(); } });
  window.Gather = { gradeTable, draw, work, label: id => ({ farmer: '밭 계획', fisher: '낚시 계산', carpenter: '벌목 계산', miner: '화로 계산' }[id] || '') };

})();
