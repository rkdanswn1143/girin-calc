/* 빠른 찾기(Ctrl+K), 흐르는 시세 띠, 시세가 바뀌면 알려 주는 섬 */
(() => {
  const $ = id => document.getElementById(id), C = HubCore, still = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => Math.round(v).toLocaleString('ko-KR'), sign = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  const SHOP = { cook: 'COOK_SHOP', alchemist: 'ALCHEMIST_SHOP' }, NAME = { farmer: '농부', fisher: '어부', carpenter: '목수', miner: '광부', cook: '요리사', alchemist: '연금술사' };
  const jobNow = () => { const b = document.querySelector('.rail [data-job][aria-pressed=true]'); return b ? b.dataset.job : 'cook'; };
  let shop = null, market = null;
  const rare = id => shop ? shop.items.filter(i => i.shopId === SHOP[id] && i.gradeId === 'rare' && i.price > 0).map(i => ({ n: i.baseName, v: i.price, b: C.band(i.price, i.basePrice), u: C.pic(i.icon) })) : [];
  const go = (job, tab, hub) => {
    if (job) document.querySelector(`.rail [data-job="${job}"]`).click();
    const b = document.querySelector(hub ? `[data-hub="${hub}"]` : `nav.pills [data-tab="${tab}"]:not([hidden])`); if (b) b.click();
  };

  // ---------- 흐르는 시세 띠 ----------
  const strip = $('tick'); let shown = '';
  function tick() {
    const id = jobNow(); let rows, to;
    if (SHOP[id]) { rows = rare(id).sort((a, b) => b.b.pct - a.b.pct).map(r => [r.n, num(r.v), r.b.pct, r.u]); to = 'trend'; }
    else { rows = market && market.raw ? market.raw.filter(i => i.avgPrice > 0 && i.currencyId === 'cookie').sort((a, b) => b.volume - a.volume).slice(0, 16).map(i => [C.label(i), num(i.avgPrice), i.avgChangePercent || 0, C.pic(i.icon)]) : []; to = 'gather'; }
    const key = id + JSON.stringify(rows); if (key === shown) return; shown = key;
    strip.hidden = !rows.length; if (!rows.length) return;
    const one = rows.map(([n, v, p, u]) => `<button data-to="${to}" tabindex="-1">${u ? `<img src="${esc(u)}" alt="">` : ''}<b>${esc(n)}</b> ${v} <em class="${p > 0 ? 'up' : p < 0 ? 'down' : ''}">${p ? sign(p) : '그대로'}</em></button>`).join('');
    strip.innerHTML = `<span class="lab">${SHOP[id] ? '상점 희귀, 기준가 대비' : '거래소, 전날 대비'}</span><div class="belt"><div class="run" style="animation-duration:${rows.length * 3.2}s">${one}${one}</div></div>`;
  }
  strip.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) go(null, b.dataset.to); });
  // 컴퓨터에서 애니메이션을 꺼 두면 띠가 미끄러지지 않으므로, 대신 4초마다 한 품목씩 넘긴다
  setInterval(() => {
    const belt = strip.querySelector('.belt'); if (!still.matches || !belt || strip.hidden || document.hidden || strip.matches(':hover')) return;
    const all = [...belt.querySelectorAll('[data-to]')], x0 = all[0].offsetLeft, half = all[all.length / 2].offsetLeft - x0;
    if (belt.scrollLeft >= half - 1) belt.scrollLeft -= half; // 같은 목록이 두 번 이어져 있어 티 나지 않게 되돌아간다
    const next = all.find(b => b.offsetLeft - x0 > belt.scrollLeft + 1); if (next) belt.scrollLeft = next.offsetLeft - x0;
  }, 4000);

  // ---------- 섬: 시세가 바뀌면 잠깐 펼쳐져 알려 준다 ----------
  const isle = $('isle'), bell = $('bell'); let seen = {}, hide = 0;
  const armed = () => localStorage.getItem('girin-alarm') === '1';
  function say(text, job) {
    isle.innerHTML = `<i></i><span>${text}</span>`; isle.dataset.job = job || ''; isle.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => isle.classList.remove('on'), 9000);
    if (armed()) try { if (window.Notification && Notification.permission === 'granted') new Notification('기린월드 계산기', { body: isle.textContent }); } catch { /* 알림이 막혀도 화면에는 나온다 */ }
  }
  function alarm() {
    for (const id in SHOP) {
      const hot = rare(id).filter(r => r.b.pos >= 0.85).map(r => r.n), key = rare(id).map(r => r.v).join();
      if (seen[id] != null && seen[id] !== key && (id === jobNow() || armed())) say(hot.length ? `${NAME[id]} 시세 바뀜. 지금 팔 것: <b>${esc(hot.slice(0, 3).join(', '))}</b>${hot.length > 3 ? ` 외 ${hot.length - 3}개` : ''}` : `${NAME[id]} 시세 바뀜. 상한가 근처 없음`, id);
      seen[id] = key;
    }
  }
  isle.addEventListener('click', () => { isle.classList.remove('on'); if (isle.dataset.job) go(isle.dataset.job, 'trend'); });
  const paint = () => { bell.setAttribute('aria-pressed', armed()); bell.title = armed() ? '시세 알림 켜짐 (다른 직업 시세도 알림)' : '시세 알림 꺼짐'; };
  bell.onclick = () => {
    try { localStorage.setItem('girin-alarm', armed() ? '0' : '1'); } catch { /* 저장이 막히면 이번에만 */ }
    paint(); if (!armed()) return;
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch { /* 없어도 화면 알림은 된다 */ }
    say('시세 바뀌면 여기 뜸 (요리사, 연금술사 둘 다)');
  };
  paint();

  // ---------- 빠른 찾기 ----------
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
  const flat = s => s.toLowerCase().replace(/\s+/g, '');
  const cmd = $('cmd'), box = $('cmdIn'), list = $('cmdList'); let found = [], at = 0, opener = null;
  function all() {
    const out = [];
    for (const id in NAME) {
      const tabs = SHOP[id] ? [['profit', '한눈에 보기'], ['trend', '시세 흐름'], ['enhance', '강화'], ['level', '숙련도'], ['price', '재료값'], ['data', '자료']] : [['gather', '시세'], ['enhance', '강화']];
      for (const [t, n] of tabs) out.push({ kind: '화면', text: `${NAME[id]} ${n}`, run: () => go(id, t) });
    }
    document.querySelectorAll('[data-hub]').forEach(b => out.push({ kind: '화면', text: b.textContent.trim(), run: () => go(null, null, b.dataset.hub) }));
    out.push({ kind: '설정', text: '밝은 화면, 어두운 화면 바꾸기', run: () => $('theme').click() }, { kind: '설정', text: '시세 알림 켜기, 끄기', run: () => bell.click() });
    for (const id in SHOP) for (const r of rare(id)) out.push({ kind: NAME[id], text: r.n, note: `${num(r.v)}쿠키, 기준가 대비 ${sign(r.b.pct)} (${r.b.label})`, run: () => go(id, 'trend') });
    if (market && market.raw) for (const i of market.raw.filter(i => i.avgPrice > 0 && i.currencyId === 'cookie').sort((a, b) => b.volume - a.volume)) { const n = C.label(i);
      out.push({ kind: '거래소', text: n, note: `평균 ${num(i.avgPrice)}쿠키, 사흘 거래 ${num(i.volume)}개`, run: () => { go(null, null, 'week'); const f = $('weekFind'); f.value = n.replace(/ \(.*/, ''); f.dispatchEvent(new Event('input', { bubbles: true })); } }); }
    return out;
  }
  function search() {
    const q = flat(box.value), qc = /^[ㄱ-ㅎ]+$/.test(q);
    found = all().filter(x => !q || (qc ? cho(flat(x.text)).includes(q) : flat(x.text).includes(q))).slice(0, q ? 40 : 12); at = 0; draw();
  }
  function draw() {
    list.innerHTML = found.length ? found.map((x, i) => `<li role="option" id="cmd${i}" data-i="${i}" aria-selected="${i === at}"><small>${x.kind}</small><b>${esc(x.text)}</b>${x.note ? `<span>${esc(x.note)}</span>` : ''}</li>`).join('') : '<li class="none">결과 없음. 초성도 됨 (예: ㅇㅂㅊㅉ)</li>';
    box.setAttribute('aria-activedescendant', found.length ? 'cmd' + at : ''); const on = list.querySelector('[aria-selected=true]'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  const open = () => { opener = document.activeElement; cmd.hidden = false; box.value = ''; search(); box.focus(); };
  const close = () => { cmd.hidden = true; if (opener && opener.focus) opener.focus(); };
  const pick = i => { const x = found[i]; if (!x) return; close(); x.run(); };
  $('cmdOpen').onclick = open; box.addEventListener('input', search);
  cmd.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) pick(+li.dataset.i); else if (e.target === cmd) close(); });
  list.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== at) { at = +li.dataset.i; list.querySelectorAll('[data-i]').forEach(x => x.setAttribute('aria-selected', +x.dataset.i === at)); } });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmd.hidden ? open() : close(); return; }
    if (cmd.hidden) { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } return; }
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % (found.length || 1); draw(); }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pick(at); }
  });

  // 시세가 들어올 때마다 띠와 알림을 고친다
  const t0 = Trend.take, w0 = Week.take;
  Trend.take = j => { t0(j); shop = j; tick(); alarm(); };
  Week.take = m => { w0(m); market = m; tick(); };
  document.addEventListener('drawn', tick);
  void still;
})();
