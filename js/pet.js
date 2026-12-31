/* 귀여운 것들: 직접 그린 픽셀 기린, 직업 도구, 말풍선, 누르면 튀는 블록 */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), $ = id => document.getElementById(id);
  const INK = { y: '#f2b632', o: '#8a5a22', e: '#d99a1c', b: '#a8641f', p: '#fbe6b8', k: '#22201c', w: '#ffffff', g: '#aeb6c2', s: '#8a5a22', c: '#49d6d0', f: '#4f9be8', d: '#5b616d', m: '#d36bd8', r: '#e8574a', l: '#6cc04a' };
  // 글자 한 칸이 픽셀 하나. 눈(k)은 깜빡이게 따로 표시한다
  const pix = (rows, cls = '') => `<svg class="pix ${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rows.map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${INK[c]}"${c === 'k' && cls === 'face' && y < 6 ? ' class="eye"' : ''}/>`).join('')).join('')}</svg>`;
  const FACE = ['..o....o..', '..y....y..', 'e.yyyyyy.e', 'eyyyyyyyye', '.ywkyywky.', '.yyyyyyyy.', '.ybyyyyby.', '..pppppp..', '..pkppkp..', '..pppppp..'];
  const BODY = ['...yyby...', '...ybyy...', '..yyyyyy..', '.yybyyyby.', '.yyyybyyy.', '.yyyyyyyy.', '.yy.yy.yy.', '.oo.oo.oo.'];
  const TOOL = {
    farmer: ['....ggg.', '.....sg.', '....s...', '...s....', '..s.....', '.s......', 'sl......', '.l......'],
    fisher: ['........', '..fff..f', '.fffffff', 'fkffffff', '.fffffff', '..fff..f', '........', '........'],
    carpenter: ['...gg...', '..gggs..', '..ggs...', '...s....', '..s.....', '.s......', 's.......', '........'],
    miner: ['.cccc...', 'c...sc..', '...s.c..', '..s..c..', '.s......', 's.......', '........', '........'],
    cook: ['..w.w...', '...w....', 'gggggggg', '.dddddd.', '.drrrrd.', '.dddddd.', '..dddd..', '........'],
    alchemist: ['...ss...', '...gg...', '...gg...', '..g..g..', '.gmmmmg.', '.gmmmmg.', '.gmmmmg.', '..gggg..'],
  };
  const mark = document.querySelector('.rail .mark'); if (mark) { mark.innerHTML = pix(FACE, 'face'); mark.classList.add('has-pix'); }
  const pet = $('pet'); if (!pet) return;
  pet.innerHTML = `<span class="talk" id="petTalk" role="status"></span><span class="who">${pix(FACE, 'face')}${pix(BODY, 'body')}</span><span class="tool" id="petTool"></span>`;
  const talk = $('petTalk'), tool = $('petTool'), jobNow = () => { const b = document.querySelector('.rail [data-job][aria-pressed=true]'); return b ? b.dataset.job : 'cook'; };
  let shown = '', hide = 0, n = 0;
  const hop = () => { if (still.matches) return; pet.classList.remove('hop'); void pet.offsetWidth; pet.classList.add('hop'); };
  function say(text, ms = 4500) { talk.textContent = text; pet.classList.add('says'); clearTimeout(hide); hide = setTimeout(() => pet.classList.remove('says'), ms); hop(); }
  function dress() { const j = jobNow(); if (j === shown) return; const first = !shown; shown = j; tool.innerHTML = pix(TOOL[j], 'item'); if (!first) hop(); }
  // 누르면 지금 시세와 자료에서 뽑은 말을 하나씩 한다. 한 바퀴 돌 때까지 같은 말은 안 한다
  const C = window.HubCore, H = window.HUB, num = v => Math.round(v).toLocaleString('ko-KR'), one = v => v.toLocaleString('ko-KR', { maximumFractionDigits: 1 }), pc = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  let shop = null, market = null; const said = new Set();
  if (window.Trend) { const t0 = Trend.take; Trend.take = j => { t0(j); shop = j; }; }
  if (window.Week) { const w0 = Week.take; Week.take = m => { w0(m); if (m && m.raw) market = m; }; }
  const lines = () => {
    const out = [], id = jobNow(), job = (window.JOBS || {})[id] || {}, now = Date.now(), add = (...a) => a.forEach(x => x && out.push(x));
    const sayTop = document.querySelector('main section:not([hidden]) .say');
    if (sayTop && sayTop.textContent.trim()) add(sayTop.textContent.trim().replace(/\s*\(.*?기준\)\s*$/, ''));
    const raw = market ? market.raw.filter(i => i.avgPrice > 0 && i.currencyId === 'cookie') : [], byName = n => raw.filter(i => i.name === n).sort((a, b) => b.volume - a.volume)[0];
    // 요리사 · 연금술사: 상점 희귀 시세
    if (job.shopId && shop) {
      const rare = shop.items.filter(i => i.shopId === job.shopId && i.gradeId === 'rare' && i.price > 0).map(i => ({ n: i.baseName, v: i.price, b: C.band(i.price, i.basePrice) }));
      const hi = rare.slice().sort((a, b) => b.v - a.v)[0], up = rare.slice().sort((a, b) => b.b.pct - a.b.pct), sell = rare.filter(x => x.b.pos >= .85), wait = rare.filter(x => x.b.pos <= .15);
      const s = shop.shops.find(x => x.shopId === job.shopId), ms = s ? new Date(s.nextChangeAt) - now : NaN;
      add(hi && `지금 상점에서 제일 비싼 희귀는 ${hi.n} ${num(hi.v)}쿠키`,
        up[0] && `기준가보다 제일 오른 건 ${up[0].n} (${pc(up[0].b.pct)})`,
        up.length > 1 && `제일 내린 건 ${up[up.length - 1].n} (${pc(up[up.length - 1].b.pct)})`,
        sell.length ? `상한가 근처 ${sell.length}개: ${sell.slice(0, 3).map(x => x.n).join(', ')}` : '지금 상한가 근처인 희귀는 없음',
        wait.length && `${wait.slice(0, 3).map(x => x.n).join(', ')}은(는) 바닥 근처. 기다리는 게 나음`,
        ms > 0 && `상점 시세는 ${C.left(ms)} 뒤에 바뀜`);
      if (market && market.sales) {
        const live = job.live || (n => n), flea = rare.map(x => { const f = market.sales[live(x.n)]; return f && f.p[2] ? { n: x.n, gap: f.p[2] * .97 - x.v, day: f.d ? f.d[2] : 0 } : null; }).filter(Boolean).sort((a, b) => b.gap - a.gap);
        add(flea[0] && flea[0].gap > 0 && `${flea[0].n} 희귀는 플리마켓이 상점보다 ${num(flea[0].gap)}쿠키 더 줌`,
          flea.length && flea[flea.length - 1].gap < 0 && `${flea[flea.length - 1].n} 희귀는 상점이 플리마켓보다 ${num(-flea[flea.length - 1].gap)}쿠키 더 줌`,
          flea.length && (f => f.day > 0 && `플리마켓에서 제일 잘 팔리는 희귀는 ${f.n} (하루 ${num(f.day)}개)`)(flea.slice().sort((a, b) => b.day - a.day)[0]));
      }
    }
    // 농부 · 어부 · 목수 · 광부: 거래소와 상점
    const G = H && H.GATHER[id];
    if (G && raw.length) {
      const by = C.grades(market.raw), top = G.grades[2], rows = Object.keys(by).filter(n => by[n].kind === G.kind && by[n].g[2] && by[n].g[2].avgPrice > 0).map(n => ({ n, i: by[n].g[2], r: C.sell((G.shop[n] || [])[2] ?? null, by[n].g[2]) }));
      const gap = rows.slice().sort((a, b) => b.r.gap - a.r.gap)[0], vol = rows.slice().sort((a, b) => b.i.volume - a.i.volume)[0], chg = rows.filter(x => x.i.avgChangePercent).sort((a, b) => b.i.avgChangePercent - a.i.avgChangePercent);
      const low = [0, 1].flatMap(g => Object.keys(by).filter(n => by[n].kind === G.kind && by[n].g[g] && by[n].g[g].avgPrice > 0).map(n => `${G.grades[g]} ${n}`));
      add(gap && gap.r.gap > 0 ? `${top} ${gap.n}: 거래소가 상점보다 ${one(gap.r.gap)}쿠키 더 줌` : gap && `${top} ${G.thing}은 지금 전부 상점이 나음`,
        vol && `거래소에서 제일 많이 팔리는 ${G.thing}은 ${vol.n} (하루 ${num(vol.i.volume / 3)}개)`,
        chg[0] && chg[0].i.avgChangePercent > 0 && `${chg[0].n} ${top}, 어제보다 ${pc(chg[0].i.avgChangePercent)}`,
        chg.length && chg[chg.length - 1].i.avgChangePercent < 0 && `${chg[chg.length - 1].n} ${top}, 어제보다 ${pc(chg[chg.length - 1].i.avgChangePercent)}`,
        low.length ? `${top} 말고 거래되는 건 ${low.slice(0, 3).join(', ')}${low.length > 3 ? ` 외 ${low.length - 3}개` : ''}` : `${G.grades[0]}, ${G.grades[1]} 등급은 거래소 거래가 없음. 상점행`);
      G.facts.forEach(f => add(f));
    }
    // 모든 직업
    const stone = byName('보호의 돌'), soul = job.soul && byName(job.soul), hot = raw.filter(i => i.volume > 300 && i.avgChangePercent).sort((a, b) => b.avgChangePercent - a.avgChangePercent);
    add(stone && `보호의 돌 거래소 평균 ${num(stone.avgPrice)}쿠키 (${num(stone.minPrice)} ~ ${num(stone.maxPrice)})`,
      soul && `${job.soul} 거래소 평균 ${num(soul.avgPrice)}쿠키`,
      hot[0] && hot[0].avgChangePercent > 0 && `거래소 급등: ${C.label(hot[0])} ${pc(hot[0].avgChangePercent)}`,
      hot.length && hot[hot.length - 1].avgChangePercent < 0 && `거래소 급락: ${C.label(hot[hot.length - 1])} ${pc(hot[hot.length - 1].avgChangePercent)}`);
    if (C && H) {
      const c = C.clock(now), hour = new Date(now + 9 * 3600000).getUTCHours(), tr = H.TRADE[job.name] && C.trade(H.TRADE[job.name], 3);
      add(`일일 초기화까지 ${C.left(c.day.at - now)}`, `주간 초기화까지 ${C.left(c.week.at - now)}`, `변동 납품은 ${C.left(c.three.at - now)} 뒤에 바뀜`,
        tr && `${job.name} 3차 무역 일일 납품, 하루 최대 ${num(tr.cookies)}쿠키`,
        hour >= 20 && hour < 23 ? '지금 피버 타임! 축복 1.2배 (23시까지)' : '피버 타임은 매일 20~23시 (축복 1.2배)');
    }
    const N = window.NEWS;
    if (N) add(N.notice && N.notice[0] && `최근 공지 (${N.notice[0].day}): ${N.notice[0].title}`, N.patch && N.patch[0] && `최근 패치: ${N.patch[0].title} (${N.patch[0].day})`);
    add('Ctrl+K 누르면 바로 검색. 초성도 됨', '왼쪽 아래 종 켜 두면 시세 바뀔 때 알려 줌', '요일 시세 탭에서 요일별로 비싼 날을 볼 수 있음');
    return out;
  };
  // 시세 얘기와 나머지를 번갈아 고른다. 아직 안 한 말 중에서 무작위
  pet.addEventListener('click', () => {
    const l = [...new Set(lines())]; let left = l.filter(x => !said.has(x)); if (!left.length) { said.clear(); left = l; }
    const pick = left[Math.floor(Math.random() * left.length)]; said.add(pick); say(pick, 7000);
  });
  // 눈이 커서를 따라간다
  if (matchMedia('(hover: hover)').matches && !still.matches) {
    let tick = 0, ev = null;
    addEventListener('pointermove', e => { ev = e; if (tick) return; tick = requestAnimationFrame(() => { tick = 0; const r = pet.getBoundingClientRect(), dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + 20);
      pet.style.setProperty('--ex', Math.max(-1, Math.min(1, dx / 260)).toFixed(2)); pet.style.setProperty('--ey', Math.max(-1, Math.min(1, dy / 260)).toFixed(2)); pet.classList.toggle('flip', dx > 40); }); }, { passive: true });
  }
  // 직업 단추를 누르면 작은 블록이 튄다
  document.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('.rail [data-job], #bell, #theme') : null; if (!b || still.matches || !b.animate) return;
    const r = b.getBoundingClientRect(), cols = ['var(--accent)', '#f2b632', '#6cc04a', '#49d6d0'];
    for (let i = 0; i < 7; i++) { const s = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 26;
      s.className = 'bit'; s.style.cssText = `left:${r.left + r.width / 2 - 3}px;top:${r.top + r.height / 2 - 3}px;background:${cols[i % cols.length]}`; document.body.append(s);
      s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px) rotate(${(Math.random() - .5) * 240}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 22}px) rotate(${(Math.random() - .5) * 400}deg)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove(); }
  }, true);
  document.addEventListener('drawn', dress); dress();
  // 시세가 바뀌었다는 알림이 뜨면 같이 뛴다
  const isle = $('isle'); if (isle && window.MutationObserver) new MutationObserver(() => { if (isle.classList.contains('on')) hop(); }).observe(isle, { attributes: true, attributeFilter: ['class'] });
  setTimeout(() => say('눌러 보세요', 5000), 1800);
})();
