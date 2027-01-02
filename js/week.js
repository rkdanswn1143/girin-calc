/* 요일 시세: 거래소(플리마켓) 값을 날짜별로 쌓아 요일끼리 견준다. 상점 값은 시세 흐름 기록을 쓴다 */
(() => {
  const C = HubCore, $ = id => document.getElementById(id), WD = ['월', '화', '수', '목', '금', '토', '일'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => v >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
  let log = (window.MARKET_LOG || []).slice(), src = 'market', find = '', pics = {};
  try { for (const s of JSON.parse(localStorage.getItem('girin-days')) || []) log = C.trackDay(log, s); } catch { /* 처음 값 */ }
  function take(m) {
    if (!m || !m.raw || !m.at) return; for (const i of m.raw) if (C.pic(i.icon)) pics[C.label(i)] = i.icon;
    const snap = C.daySnap(m.raw, m.at); log = C.trackDay(C.trackDay(log, C.prevSnap(m.raw, m.at)), snap);
    try { localStorage.setItem('girin-days', JSON.stringify(C.trackDay(JSON.parse(localStorage.getItem('girin-days')) || [], snap, 42))); } catch { /* 저장이 막혀도 화면은 나온다 */ }
  }
  // 품목마다 [{d, v}]와 거래량. 상점은 그날 받은 값들의 평균을 하루 값으로 친다
  // 2027-01-01에 시세가 초기화된 품목은 그 전날까지의 기록을 쓰지 않는다
  const reset = k => /\((희귀|고급)\)$|^(최상급|신선한|순수한|연금된|강화된) /.test(k);
  const again = k => /( 심재|의 비약) \(|^(순수한|연금된|강화된) /.test(k) && !k.startsWith('활력'); // 2027-01-02에 한 번 더 초기화된 품목
  function series() {
    const out = {};
    if (src === 'market') for (const s of log) for (const k in s.v) if (s.d >= (again(k) ? HUB.RESET2 : HUB.RESET.slice(0, 10)) || !reset(k)) { const x = out[k] = out[k] || { pts: [], vol: 0 }; x.pts.push({ d: s.d, v: s.v[k][0] }); x.vol = s.v[k][1]; }
    else { const day = {}; for (const s of window.Trend ? Trend.log() : []) for (const k in s.v) { const [shop, name, g] = k.split('|'), n = `${name} (${['일반', '고급', '희귀'][g]})`, d = s.at.slice(0, 10), x = (day[n] = day[n] || {})[d] = (day[n][d] || [0, 0]); x[0] += s.v[k]; x[1]++; }
      for (const n in day) out[n] = { pts: Object.keys(day[n]).sort().map(d => ({ d, v: day[n][d][0] / day[n][d][1] })), vol: 0 }; }
    return out;
  }
  function draw() {
    document.querySelectorAll('[data-ws]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ws === src));
    const img = n => { const u = src === 'market' ? pics[n] : window.Trend && Trend.pics()[n]; return u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ''; };
    const S = series(), all = Object.keys(S).map(n => ({ n, vol: S[n].vol, w: C.weekdays(S[n].pts) })), today = (new Date(Date.now() + 9 * 3600000).getUTCDay() + 6) % 7;
    const rows = all.filter(x => !find || x.n.includes(find)).sort((a, b) => b.vol - a.vol || a.n.localeCompare(b.n, 'ko')).slice(0, 80);
    const dates = [...new Set(Object.values(S).flatMap(x => x.pts.map(p => p.d)))].sort(), filled = new Set(dates.map(d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
    const est = src === 'market' ? log.filter(x => x.est).length : 0;
    $('weekNote').textContent = `${src === 'market' ? '거래 많은 순' : '상점 품목'} ${rows.length}개, 기록 ${dates.length}일${est ? ` (그중 ${est}일은 되짚은 값)` : ''}`;
    $('weekTable').innerHTML = `<thead><tr><th>품목</th>${WD.map((d, i) => `<th class="wd ${i === today ? 'today' : ''}">${d}</th>`).join('')}<th>비싼 요일</th><th>싼 요일</th><th class="n">차이</th></tr></thead><tbody>` + (rows.length ? rows.map(({ n, w }) => {
      const vs = w.days.filter(Boolean).map(x => x.avg), lo = Math.min(...vs), hi = Math.max(...vs);
      return `<tr><td><div class="name">${img(n)}${esc(n)}</div></td>${w.days.map(x => `<td class="wd">${x ? `<span class="cell" style="--heat:${hi > lo ? ((x.avg - lo) / (hi - lo)).toFixed(2) : 0}" title="${x.n}일 평균">${num(x.avg)}</span>` : '<span class="cell none">·</span>'}</td>`).join('')}<td>${w.hi == null ? '-' : WD[w.hi] + '요일'}</td><td>${w.lo == null ? '-' : WD[w.lo] + '요일'}</td><td class="n ${w.spread > 0 ? 'up' : ''}">${w.spread == null ? '-' : '+' + w.spread.toFixed(1) + '%'}</td></tr>`; }).join('') : `<tr><td colspan="11" class="muted">${find ? '검색 결과 없음' : '아직 기록 없음'}</td></tr>`) + '</tbody>';
    $('weekDots').innerHTML = WD.map((d, i) => `<span class="${filled.has(i) ? 'on' : ''}">${d}</span>`).join('');
    $('weekSayTop').textContent = $('weekSay').textContent = filled.size >= 7 ? `일주일 다 쌓임. 기록 ${dates.length}일` : filled.size > 1 ? `${filled.size}개 요일 쌓임. 나머지는 날이 지나면 채워짐` : filled.size ? '아직 한 요일뿐이라 비교 불가. 내일부터 차이가 보임' : '아직 기록 없음';
    const top = all.filter(x => x.w.spread != null && (src !== 'market' || x.vol > 300)).sort((a, b) => b.w.spread - a.w.spread).slice(0, 6);
    $('weekTop').innerHTML = top.map(x => `<tr><th>${esc(x.n)}</th><td class="n">${WD[x.w.hi]} &gt; ${WD[x.w.lo]} <small>+${x.w.spread.toFixed(1)}%</small></td></tr>`).join('');
    $('weekTopNote').textContent = top.length ? '비싼 요일과 싼 요일의 차이. 3일 거래량 300개 넘는 것만.' : '요일이 둘 이상 쌓이면 순위가 나옴';
    document.dispatchEvent(new Event('drawn'));
  }
  document.querySelectorAll('[data-ws]').forEach(b => { b.onclick = () => { src = b.dataset.ws; draw(); }; });
  $('weekFind').oninput = e => { find = e.target.value.trim(); draw(); };
  window.Week = { take, draw };
})();
