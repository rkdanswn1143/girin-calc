/* 여섯 직업이 함께 쓰는 화면: 할 일 알림판 · 거래소 차익 · 인챈트 · 소식 */
(() => {
  const H = HUB, C = HubCore, $ = id => document.getElementById(id), N = window.NEWS || { notice: [], patch: [], wiki: [], at: '' };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => Math.round(v).toLocaleString('ko-KR'), signed = v => (v > 0 ? '+' : '') + num(v), cls = v => v >= 0 ? 'up' : 'down';
  const first = { open: '', job: '목수', tier: 3, fee: 3, kind: 'all', loss: false, rare: false, lead: 5, day: false, done: {} };
  let st = first, items = null, when = '', fired = {}, sound = null, flash = 0, alertText = '';
  try { st = Object.assign({}, first, JSON.parse(localStorage.getItem('girin-hub')) || {}); } catch { /* 처음 값 */ }
  if (!H.TRADE[st.job]) st.job = first.job;
  st.tier = Math.min(4, Math.max(1, +st.tier || 3)); st.done = st.done && typeof st.done === 'object' ? st.done : {};
  const save = () => { try { localStorage.setItem('girin-hub', JSON.stringify(st)); } catch { /* 저장이 막혀도 화면은 된다 */ } };

  /* ---------- 할 일 ---------- */
  const EVERY = { three: ['3시간마다', '변동 납품 · 상점 시세'], day: ['오늘', '일일 납품 · 일일 퀘스트 · 접속 보상'], week: ['이번 주', '영혼석 교환 · 주간 퀘스트'], month: ['이번 달', '월간 퀘스트 · 무역 랭킹'] };
  const atText = (ms, now) => {
    const k = new Date(ms + 9 * 36e5), days = Math.floor((ms + 9 * 36e5) / 864e5) - Math.floor((now + 9 * 36e5) / 864e5);
    const hm = `${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`;
    return days === 0 ? `오늘 ${hm}` : days === 1 ? (hm === '00:00' ? '오늘 밤 12시' : `내일 ${hm}`) : `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 (${'일월화수목금토'[k.getUTCDay()]}) 0시`;
  };
  const count = (c, t) => { const d = st.done[t.id]; return d && d.key === c[t.every].key ? d.n : 0; };
  function todoView() {
    const now = Date.now(), c = C.clock(now);
    $('board').innerHTML = `<p class="alert" id="alert"${flash > now ? '' : ' hidden'}>${esc(alertText)}</p>` + Object.keys(EVERY).map(k =>
      `<div class="row"><span class="what"><b>${EVERY[k][0]}</b>${EVERY[k][1]}</span><span class="at">${atText(c[k].at, now)}</span><span class="left" data-left="${k}">${C.left(c[k].at - now)}</span></div>`).join('');
    $('lists').innerHTML = [['three', 'week'], ['day', 'month']].map(col => `<div class="col">` + col.map(k => {
      const list = H.TODO.filter(t => t.every === k), done = list.filter(t => count(c, t) >= (t.max || 1)).length;
      return `<div class="card list k-${k}"><div class="head"><h2>${EVERY[k][0]}</h2><span class="muted">${done} / ${list.length} 끝냄</span></div>${list.map(t => {
        const n = count(c, t), full = n >= (t.max || 1);
        return `<div class="todo${full ? ' done' : ''}">` + (t.max
          ? `<span class="txt">${t.text}<small>${t.note}</small></span><span class="step"><button data-step="-1" data-id="${t.id}" aria-label="${t.text} 한 번 빼기"${n ? '' : ' disabled'}>−</button><output>${n}/${t.max}</output><button data-step="1" data-id="${t.id}" aria-label="${t.text} 한 번 더하기"${full ? ' disabled' : ''}>+</button></span>`
          : `<label><span class="txt">${t.text}<small>${t.note}</small></span><input type="checkbox" data-id="${t.id}"${full ? ' checked' : ''}></label>`) + `</div>`;
      }).join('')}</div>`;
    }).join('') + `</div>`).join('');
    const t = C.trade(H.TRADE[st.job], st.tier), tr = H.TRADE[st.job];
    $('tradeBox').innerHTML = `<div class="sum">${num(t.cookies)}<span class="unit"> 쿠키 / 하루 최대</span></div>
      <table><tbody>
      <tr><th>상인</th><td class="n">${tr.who}</td></tr>
      <tr><th>캐는 곳</th><td class="n">개척지 ${tr.where}</td></tr>
      <tr><th>내는 상자</th><td class="n">${t.kinds}종류 × (일반 ${t.common} + 고급 ${t.fine})</td></tr>
      <tr><th>필요한 채집물</th><td class="n">${num(t.items)}개 <span class="muted">(고급 ${num(t.kinds * t.fine * 3)}개)</span></td></tr>
      <tr><th>흥정 +20%면</th><td class="n">${num(t.cookies * 1.2)} 쿠키</td></tr>
      <tr><th>변동 납품</th><td class="n">희귀 상자당 ${num(t.rare[0])} 쿠키</td></tr>
      <tr><th>변동 납품 한도</th><td class="n">한 주문에 종류별 ${t.rare[2]}상자</td></tr>
      </tbody></table>
      <p class="muted">채집물 3개가 상자 1개입니다. 변동 납품 값은 기준값이고, 많이 납품되면 다음 주문 값이 내려갑니다.</p>`;
    $('hubJob').value = st.job; $('hubTier').value = st.tier; $('alarmRare').checked = st.rare; $('alarmLead').value = st.lead; $('alarmDay').checked = st.day;
    document.dispatchEvent(new Event('drawn')); // 숫자 굴림 같은 모션이 따라오게 알린다
  }
  function setDone(id, n) {
    const t = H.TODO.find(x => x.id === id); if (!t) return;
    st.done[id] = { key: C.clock(Date.now())[t.every].key, n: Math.max(0, Math.min(t.max || 1, n)) }; save(); todoView();
  }
  function beep() {
    try {
      sound = sound || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25].forEach(d => { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.15, sound.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + d + 0.2); o.connect(g).connect(sound.destination); o.start(sound.currentTime + d); o.stop(sound.currentTime + d + 0.2); });
    } catch { /* 소리를 못 내는 브라우저는 화면 알림만 쓴다 */ }
  }
  function ring(text) {
    beep(); flash = Date.now() + 60000; alertText = text;
    const a = $('alert'); if (a) { a.textContent = text; a.hidden = false; }
    try { if (window.Notification && Notification.permission === 'granted') new Notification('기린월드 계산기', { body: text }); } catch { /* 알림 창이 막힌 곳 */ }
  }
  let keys = '', named = ''; // named: 알림이 깜박이는 동안 기억해 둔 탭 제목
  function tick() {
    const now = Date.now(), c = C.clock(now);
    if (st.rare && now >= c.three.at - st.lead * 60000 && fired.rare !== c.three.key) { fired.rare = c.three.key; ring(`${C.left(c.three.at - now)} 뒤에 변동 납품과 상점 시세가 바뀝니다.`); }
    if (st.day && now >= c.day.at - 30 * 60000 && fired.day !== c.day.key && !count(c, H.TODO.find(t => t.id === 'trade'))) { fired.day = c.day.key; ring('자정까지 30분 남았습니다. 무역 일일 납품이 아직 남아 있습니다.'); }
    if (flash > now) { named = named || document.title; document.title = (Math.floor(now / 1000) % 2 ? '알림 · ' : '') + named; } else if (named) { document.title = named; named = ''; }
    if (document.body.dataset.hub !== 'todo') return;
    const k = Object.values(c).map(x => x.key).join();
    if (k !== keys) { keys = k; todoView(); return; }
    if ($('alert')) $('alert').hidden = !(flash > now);
    document.querySelectorAll('[data-left]').forEach(e => { e.textContent = C.left(c[e.dataset.left].at - now); });
  }

  /* ---------- 차익 ---------- */
  const KIND = { all: '전체', soul: '영혼석 교환', swap: '조각 교환', grade: '등급 올리기' };
  function dealView() {
    document.querySelectorAll('#hub-deal [data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === st.kind));
    $('dealFee').value = st.fee; $('dealLoss').checked = st.loss;
    if (!items) { $('dealTable').innerHTML = `<tbody><tr><td class="muted">거래소 시세를 받는 중입니다. 못 받으면 위의 "시세 새로 받기"를 눌러 보세요.</td></tr></tbody>`; $('dealNote').textContent = ''; return; }
    const all = C.deals(items, st.fee), list = all.filter(d => (st.kind === 'all' || d.kind === st.kind) && (st.loss || d.gain > 0)), best = all.find(d => d.kind === 'soul' && d.gain > 0);
    $('dealNote').textContent = `거래소 ${when} 평균 시세, 수수료 ${st.fee}% 뺌`;
    $('dealBest').innerHTML = best ? `<div class="sum up">${signed(best.gain * 10)}<span class="unit"> 쿠키 / 한 주</span></div><p class="muted">${esc(best.buy)}를 사서 ${esc(best.sell.replace(' 1개', ''))}으로 10번 바꿔 팔 때입니다. 시세가 나쁘면 ${signed(best.safe * 10)} 쿠키입니다.</p>` : `<p class="muted">지금은 남는 영혼석 교환이 없습니다.</p>`;
    $('dealTable').innerHTML = `<thead><tr><th>사는 것</th><th>바꿔서 파는 것</th><th class="n">드는 돈</th><th class="n">받는 돈</th><th class="n">남는 돈</th><th class="n">시세가 나쁠 때</th><th class="n">하루 팔리는 양</th><th>한도</th></tr></thead><tbody>` +
      (list.length ? list.map(d => `<tr><td><span class="tag ${d.kind}">${KIND[d.kind]}</span>${esc(d.buy)}</td><td>${esc(d.sell)}</td><td class="n">${num(d.pay)}</td><td class="n">${num(d.get)}</td><td class="n big ${cls(d.gain)}">${signed(d.gain)}</td><td class="n ${cls(d.safe)}">${signed(d.safe)}</td><td class="n">${d.sold >= 1 ? num(d.sold) + '번치' : '1번치 안 됨'}</td><td>${d.limit || '-'}</td></tr>`).join('')
        : `<tr><td colspan="8" class="muted">지금 시세로 남는 것이 없습니다.</td></tr>`) + `</tbody>`;
    document.dispatchEvent(new Event('drawn'));
  }

  /* ---------- 인챈트 ---------- */
  const tierOf = n => { const g = H.GACHA.find(x => x[1].includes(n) || x[1].includes(n + ' I')); return g ? g[0] : '-'; };
  function enchView() {
    $('customTable').innerHTML = `<thead><tr><th>직업</th><th>도구</th><th>일반 칸 (3칸)</th><th>특수 칸 (1칸)</th></tr></thead><tbody>` + H.CUSTOM.map(c =>
      `<tr><th>${c.job}</th><td>${c.tool}</td><td>${c.list.map(x => `<span class="ench"><b>${x[0]}</b>${x[1]}</span>`).join('')}</td><td><span class="ench special"><b>${c.special[0]}</b>${c.special[1]}</span></td></tr>`).join('') + `</tbody>`;
    $('armorList').innerHTML = H.ARMOR.map(a => `<li><b>${a[0]}</b> ${a[1]}</li>`).join('');
    const b = items ? C.books(items) : [], priced = b.filter(x => x.avg);
    $('bookNote').textContent = items ? `거래소 ${when} 기준, 최근 3일 거래` : '시세를 받는 중';
    $('bookTable').innerHTML = `<thead><tr><th>인챈트 북</th><th>뽑기 등급</th><th class="n">평균</th><th class="n">최저 ~ 최고</th><th class="n">거래</th></tr></thead><tbody>` +
      (priced.length ? priced.map(x => `<tr><td>${esc(x.name)}</td><td>${tierOf(x.name)}</td><td class="n big">${num(x.avg)}</td><td class="n">${num(x.min)} ~ ${num(x.max)}</td><td class="n">${num(x.trades)}번</td></tr>`).join('')
        : `<tr><td colspan="5" class="muted">${items ? '거래된 책이 없습니다.' : '시세를 받는 중입니다.'}</td></tr>`) + `</tbody>`;
    const thin = b.filter(x => !x.avg).slice(0, 12).map(x => esc(x.name));
    $('bookThin').textContent = thin.length ? `거래가 적어 시세가 없는 책: ${thin.join(', ')}${b.filter(x => !x.avg).length > 12 ? ' 등' : ''}` : '';
    const m = C.merges(b);
    $('mergeTable').innerHTML = `<thead><tr><th>합치기</th><th class="n">2권 값</th><th class="n">윗단계 1권</th><th class="n">차이</th></tr></thead><tbody>` +
      (m.length ? m.map(x => `<tr><td>${esc(x.from.name)} 2권 → ${esc(x.to.name)}</td><td class="n">${num(x.pay)}</td><td class="n">${num(x.to.avg)}</td><td class="n ${cls(x.gain)}">${signed(x.gain)}</td></tr>`).join('')
        : `<tr><td colspan="4" class="muted">견줄 수 있는 시세가 없습니다.</td></tr>`) + `</tbody>`;
    $('gachaTable').innerHTML = `<tbody>` + H.GACHA.map(g => `<tr><th>${g[0]}</th><td>${g[1].join(', ')}</td></tr>`).join('') + `</tbody>`;
    $('anvilTable').innerHTML = `<thead><tr><th>직업</th><th>도구</th><th>옮길 수 있는 바닐라 도구</th></tr></thead><tbody>` + H.ANVIL.map(a => `<tr><th>${a[0]}</th><td>${a[1]}</td><td>${a[2] || '<span class="muted">위키에 안내 없음</span>'}</td></tr>`).join('') + `</tbody>`;
  }

  /* ---------- 소식 ---------- */
  function newsView() {
    $('changes').innerHTML = H.CHANGES.map(c => `<article class="change${c.soon ? ' soon' : ''}"><div class="when">${c.when}${c.soon ? '<span class="tag soul">예정</span>' : ''}</div><div><h3>${c.title}</h3>
      <table><tbody>${c.rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table>
      <p class="muted">${c.note ? c.note + ' ' : ''}출처: ${c.src.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join(', ')}</p></div></article>`).join('');
    const rows = (list, f) => list.length ? list.map(f).join('') : `<li class="muted">목록을 받지 못했습니다.</li>`;
    $('noticeList').innerHTML = rows(N.notice, x => `<li><a href="https://giraffemc.com/notice/${x.id}" target="_blank" rel="noopener">${esc(x.title)}</a><span class="muted">${x.day}</span></li>`);
    $('patchList').innerHTML = rows(N.patch, x => `<li><a href="https://giraffemc.com/patch/${x.id}" target="_blank" rel="noopener">${esc(x.title)}</a><span class="muted">${x.day}</span></li>`);
    $('wikiList').innerHTML = rows(N.wiki.slice(0, 18), x => `<li><a href="https://giraffemc.com/wiki-history/${x.id}" target="_blank" rel="noopener">${esc(x.doc)}</a><span class="muted">${esc(x.size)}</span><span class="muted">${x.day} ${x.time}</span></li>`);
    $('newsAt').textContent = N.at ? `목록은 ${N.at}에 받아 둔 것입니다.` : '';
  }

  const views = { todo: todoView, deal: dealView, ench: enchView, news: newsView, week: () => Week.draw() };
  function show() {
    const on = document.body.dataset.hub || '';
    document.querySelectorAll('button[data-hub]').forEach(b => b.setAttribute('aria-selected', b.dataset.hub === on));
    Object.keys(views).forEach(k => { $('hub-' + k).hidden = k !== on; });
    if (st.open !== on) { st.open = on; save(); }
    if (views[on]) { keys = Object.values(C.clock(Date.now())).map(x => x.key).join(); views[on](); }
    document.dispatchEvent(new Event('drawn'));
  }
  function open(name) { document.body.dataset.hub = name; document.dispatchEvent(new Event('hub')); }
  document.querySelectorAll('button[data-hub]').forEach(b => { b.onclick = () => open(b.dataset.hub); });
  document.addEventListener('hub', show);

  $('lists').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) { const t = H.TODO.find(x => x.id === b.dataset.id); setDone(b.dataset.id, count(C.clock(Date.now()), t) + +b.dataset.step); } });
  $('lists').addEventListener('change', e => { if (e.target.type === 'checkbox') setDone(e.target.dataset.id, e.target.checked ? 1 : 0); });
  $('hubJob').innerHTML = Object.keys(H.TRADE).map(j => `<option>${j}</option>`).join('');
  $('hubJob').onchange = e => { st.job = e.target.value; save(); todoView(); };
  $('hubTier').onchange = e => { st.tier = +e.target.value; save(); todoView(); };
  const ask = () => { beep(); try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch { /* 알림 창이 없는 곳 */ } };
  $('alarmRare').onchange = e => { st.rare = e.target.checked; if (st.rare) ask(); save(); };
  $('alarmDay').onchange = e => { st.day = e.target.checked; if (st.day) ask(); save(); };
  $('alarmLead').onchange = e => { st.lead = +e.target.value; fired.rare = ''; save(); };
  $('alarmTest').onclick = () => ring('알림 시험입니다. 소리가 들리면 됩니다.');
  $('resetTodo').onclick = () => { st.done = {}; save(); todoView(); };
  document.querySelectorAll('#hub-deal [data-kind]').forEach(b => { b.onclick = () => { st.kind = b.dataset.kind; save(); dealView(); }; });
  $('dealFee').onchange = e => { st.fee = +e.target.value; save(); dealView(); };
  $('dealLoss').onchange = e => { st.loss = e.target.checked; save(); dealView(); };

  // app.js가 거래소 시세를 받을 때마다 넘겨준다
  window.Hub = { market(m) { if (!m || !m.raw) return; items = m.raw; when = m.when; const on = document.body.dataset.hub; Week.take(m); if (on === 'deal' || on === 'ench' || on === 'week') views[on](); } };
  setInterval(tick, 1000);
  if (views[st.open]) open(st.open); else show();
})();
