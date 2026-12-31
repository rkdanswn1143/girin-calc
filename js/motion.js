/* 움직임과 화면 틀: 메뉴 표시 미끄러짐, 큰 숫자 굴림, 제목, 밝은 · 어두운 화면 바꾸기 */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), $ = id => document.getElementById(id);
  // 고른 메뉴 뒤의 알약이 그 자리로 미끄러진다
  function pills() {
    document.querySelectorAll('nav.pills').forEach(nav => {
      const on = nav.querySelector('button[aria-selected=true]:not([hidden])'), ind = nav.querySelector('.ind');
      if (!on) { ind.style.opacity = 0; return; }
      const l = on.offsetLeft, w = on.offsetWidth, top = on.offsetTop, was = ind._at;
      ind.style.opacity = 1; ind.style.width = w + 'px'; ind.style.top = top + 'px'; ind.style.transform = `translateX(${l}px)`; ind._at = { l, w, top };
      // 옮겨 갈 때는 두 자리를 다 덮을 만큼 늘어났다가 새 자리로 오므라든다
      if (was && was.top === top && (was.l !== l || was.w !== w) && !still.matches) { const a = Math.min(was.l, l), z = Math.max(was.l + was.w, l + w);
        ind.animate([{ transform: `translateX(${was.l}px)`, width: was.w + 'px' }, { transform: `translateX(${a}px)`, width: z - a + 'px', offset: 0.42 }, { transform: `translateX(${l}px)`, width: w + 'px' }], { duration: 480, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
    });
  }
  // 화면마다 무엇을 알려 주는지 한 줄
  const WHAT = { profit: '무엇을 만들어 팔면 가장 남는지 알려 줍니다', trend: '상점 값이 지금 비싼 편인지 싼 편인지 알려 줍니다', enhance: '도구 강화에 드는 쿠키와, 보호의 돌을 쓸 단계를 알려 줍니다', level: '숙련도를 올리는 데 걸리는 시간을 알려 줍니다', price: '계산에 쓰는 재료값을 직접 고칩니다', data: '계산에 쓴 수치와 출처입니다',
    farmer: '무엇을 길러 어디에 팔지 알려 줍니다', fisher: '낚시로 1시간에 얼마를 버는지 알려 줍니다', carpenter: '어느 나무를 베면 가장 버는지 알려 줍니다', miner: '광물을 구울지 그냥 팔지 알려 줍니다', gather: '상점과 거래소 중 어디에 팔지 알려 줍니다',
    todo: '오늘 할 일과 초기화까지 남은 시간입니다', week: '요일마다 값이 다른지 알려 줍니다', deal: '사서 바꿔 팔면 남는 것을 알려 줍니다', ench: '인챈트 북 시세와 예정된 커스텀 인챈트입니다', news: '공지, 패치, 위키 변경 소식입니다' };
  document.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (!b) return; const on = b.closest('.card').classList.toggle('open'); b.textContent = on ? '간단히' : '자세히'; b.setAttribute('aria-pressed', on); });
  function title() {
    const hub = document.body.dataset.hub, job = document.querySelector('.rail [data-job][aria-pressed=true]'), tab = document.querySelector('nav.pills button[aria-selected=true]:not([hidden])');
    const text = hub ? `<b></b>` : `<b></b> <span></span>`, key = (hub || (job && job.dataset.job)) + '|' + (tab && tab.textContent);
    document.body.dataset.job = job ? job.dataset.job : '';
    if ($('pageTitle').dataset.key === key) return;
    const h = $('pageTitle'), c = $('crumb'), fresh = h.cloneNode(false); // 새로 끼워 넣어 올라오는 움직임이 다시 돌게 한다
    fresh.dataset.key = key; fresh.innerHTML = text;
    fresh.querySelector('b').textContent = hub ? (tab ? tab.textContent : '') : (job ? job.title : '');
    fresh.querySelector('b').style.fontWeight = 'inherit';
    if (!hub) fresh.querySelector('span').textContent = tab ? tab.textContent : '';
    h.replaceWith(fresh); c.textContent = WHAT[hub || (document.body.dataset.tab === 'work' ? job && job.dataset.job : document.body.dataset.tab)] || '';
    document.title = `${fresh.textContent.trim()} · 기린월드 계산기`; $('nowAt').textContent = fresh.textContent.trim();
  }
  // 큰 숫자는 앞 값에서 새 값으로 굴러간다
  const last = new Map();
  function roll() {
    document.querySelectorAll('main section:not([hidden]) .sum').forEach(el => {
      const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.nodeValue)); if (!node) return;
      const box = el.closest('[id]'), key = (box ? box.id : '') + '|' + [...el.parentNode.children].indexOf(el), txt = node.nodeValue, m = /[\d,]+(\.\d+)?/.exec(txt);
      const to = parseFloat(m[0].replace(/,/g, '')), from = last.get(key); last.set(key, to);
      if (from == null || from === to || still.matches || document.hidden) return;
      // 숫자판: 자리마다 0~9 띠가 세로로 돌아 새 숫자에 멈춘다
      const dec = m[1] ? m[1].length - 1 : 0, f = n => n.toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec }), b = f(to), a = f(from).padStart(b.length, ' ').slice(-b.length);
      const odo = document.createElement('span'), pre = document.createTextNode(txt.slice(0, m.index)), post = document.createTextNode(txt.slice(m.index + m[0].length));
      odo.className = 'odo'; odo.setAttribute('role', 'text'); odo.setAttribute('aria-label', b);
      odo.innerHTML = [...b].map((ch, i) => /\d/.test(ch) ? `<i style="--from:${/\d/.test(a[i]) ? a[i] : 0};--to:${ch};--i:${b.length - i}"><b>0\n1\n2\n3\n4\n5\n6\n7\n8\n9</b></i>` : `<i class="p">${ch}</i>`).join('');
      node.replaceWith(pre, odo, post);
      requestAnimationFrame(() => requestAnimationFrame(() => odo.classList.add('go')));
      setTimeout(() => { if (odo.isConnected) { pre.remove(); post.remove(); odo.replaceWith(document.createTextNode(txt)); } }, 1000);
    });
  }
  let wait = 0;
  const after = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { pills(); title(); roll(); }); };
  document.addEventListener('drawn', after); addEventListener('resize', pills);
  // 직업이나 탭을 바꾸면 본문이 옆으로 밀리며 바뀐다 (View Transitions). 지원하지 않는 브라우저는 그냥 바뀐다
  let moving = false, pend = null;
  document.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('.rail [data-job], nav.pills button') : null, root = document.documentElement;
    if (!b || !e.isTrusted) return; // 코드가 누른 것은 바로 바꾼다
    if (moving) { if (pend) pend(); return; } // 넘기는 중에 또 누르면 밀린 것을 먼저 끝내고 바로 바꾼다
    if (!document.startViewTransition || still.matches || document.hidden || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true' && !document.body.dataset.hub) return;
    e.stopPropagation(); e.preventDefault(); moving = true; root.classList.add('nav');
    const done = () => { moving = false; pend = null; root.classList.remove('nav'); };
    pend = () => { if (!pend) return; pend = null; b.click(); cancelAnimationFrame(wait); pills(); title(); roll(); };
    try { document.startViewTransition(pend).finished.then(done, done); } catch { if (pend) pend(); done(); }
  }, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pills);

  // 밝은 화면, 어두운 화면: 단추 자리에서 화면의 가장 먼 모서리까지 원이 퍼지며 새 화면이 드러난다
  $('theme').onclick = e => {
    const root = document.documentElement, next = root.dataset.theme === 'dark' ? 'light' : 'dark', r = e.currentTarget.getBoundingClientRect();
    const set = () => { root.dataset.theme = next; try { localStorage.setItem('girin-theme', next); } catch { /* 저장이 막혀도 바뀐다 */ } };
    if (!document.startViewTransition || still.matches) return set();
    const x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(set).ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { /* 창이 가려져 전환이 취소돼도 테마는 바뀐다 */ });
  };

  // 따라오는 것들: 내려가면 머리줄에 지금 화면 이름, 커서 곁의 빛, 커서 쪽으로 끌리는 단추
  const onScroll = () => { document.body.classList.toggle('scrolled', scrollY > 90); document.body.classList.toggle('deep', scrollY > 700); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('toTop').onclick = () => scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
  if (matchMedia('(hover: hover)').matches && !still.matches) {
    let lit = null, pulled = null, tick = 0, ev = null;
    addEventListener('pointermove', e => { ev = e; if (tick) return; tick = requestAnimationFrame(() => {
      tick = 0; const e = ev, root = document.documentElement.style;
      root.setProperty('--px', e.clientX + 'px'); root.setProperty('--py', e.clientY + 'px');
      const card = e.target.closest ? e.target.closest('.card:not(.accent), .setup') : null;
      if (lit && lit !== card) { lit.style.removeProperty('--mx'); lit.style.removeProperty('--my'); }
      if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', e.clientX - r.left + 'px'); card.style.setProperty('--my', e.clientY - r.top + 'px'); }
      lit = card;
      const b = e.target.closest ? e.target.closest('.rail button, .tools .go') : null;
      if (pulled && pulled !== b) { pulled.style.removeProperty('--pull-x'); pulled.style.removeProperty('--pull-y'); }
      if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--pull-x', ((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1) + 'px'); b.style.setProperty('--pull-y', ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px'); }
      pulled = b;
    }); }, { passive: true });
  }
  after();
})();
