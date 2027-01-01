/* 요리사 · 연금술사: 상점 변동 시세 흐름. 직전 값과 차이, 기준가 범위(-20% ~ +10%) 안의 위치, 쌓인 기록의 평균과 최저 · 최고 */
(() => {
  const C = HubCore, $ = id => document.getElementById(id), gi = { 일반: 0, 고급: 1, 희귀: 2 }, GR = ['일반', '고급', '희귀'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => v == null ? '-' : Math.round(v).toLocaleString('ko-KR'), one = v => v.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), sign = v => (v > 0 ? '+' : '') + one(v);
  const fresh = list => (list || []).filter(s => s.at >= HUB.RESET); // 상점가가 바뀌기 전 기록은 뺀다
  let log = fresh(window.PRICE_LOG), feed = null, job = null, grade = 2, mineN = 0, view = 'flow', market = null, pics = {};
  try { const m = fresh(JSON.parse(localStorage.getItem('girin-prices'))); mineN = m.length; for (const s of m) log = C.track(log, s, 400); grade = +(localStorage.getItem('girin-trend') ?? 2); } catch { /* 처음 값 */ }
  const key = i => `${i.shopId}|${i.baseName}|${gi[i.grade]}`;

  // 새로 받은 시세를 기록에 더한다. 이 브라우저에서 받은 것만 따로 저장한다 (묶음 파일에 든 기록은 그대로)
  function take(j) {
    feed = j; const v = {}; for (const i of j.items) if (i.grade in gi && i.price > 0) { v[key(i)] = i.price; pics[`${i.baseName} (${i.grade})`] = C.pic(i.icon); }
    const snap = { at: j.updatedAt.slice(0, 16), v }; log = C.track(log, snap, 400);
    try { const m = C.track(fresh(JSON.parse(localStorage.getItem('girin-prices'))), snap, 96); mineN = m.length; localStorage.setItem('girin-prices', JSON.stringify(m)); } catch { /* 저장이 막혀도 화면은 나온다 */ }
  }
  const spark = s => { if (s.length < 2) return '<span class="muted">-</span>'; const vs = s.map(x => x.v), lo = Math.min(...vs), hi = Math.max(...vs), y = v => hi === lo ? 12 : 21 - (v - lo) / (hi - lo) * 18;
    return `<svg class="spark" viewBox="0 0 84 24" role="img" aria-label="기록 ${s.length}회의 흐름"><polyline points="${s.map((x, i) => `${(i / (s.length - 1) * 80 + 2).toFixed(1)},${y(x.v).toFixed(1)}`).join(' ')}"/><circle cx="82" cy="${y(vs[vs.length - 1]).toFixed(1)}" r="2.5"/></svg>`; };
  const when = at => `${+at.slice(5, 7)}/${+at.slice(8, 10)} ${at.slice(11, 16)}`;

  function clock() {
    const shop = feed && feed.shops.find(x => x.shopId === job.shopId), ms = shop ? new Date(shop.nextChangeAt) - Date.now() : NaN;
    if (!shop || isNaN(ms)) { $('trendNext').textContent = '-'; return; }
    $('trendSand').style.width = Math.max(0, Math.min(100, ms / 108000)) + '%'; // 3시간 가운데 남은 만큼
    const sec = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
    $('trendNext').textContent = ms <= 0 ? '곧 바뀜' : h ? `${h}시간 ${m}분` : m ? `${m}분 ${sec % 60}초` : `${sec}초`;
    $('trendAt').textContent = `${shop.nextChangeClock}에 바뀜${shop.note ? `. ${shop.note}` : ''}`;
  }
  function draw(j, m) {
    job = j || job; market = m || market; if (!job || !job.shopId) return;
    grade = 2; // 팔리는 것은 거의 희귀라 희귀만 본다
    if (!feed) { $('trendTable').innerHTML = '<tbody><tr><td class="muted">상점 시세 받는 중</td></tr></tbody>'; return; }
    const all = feed.items.filter(i => i.shopId === job.shopId && i.grade in gi && i.price > 0).map(i => ({ i, b: C.band(i.price, i.basePrice), h: C.history(log, key(i)) }));
    const rows = all.filter(x => gi[x.i.grade] === grade).sort((a, b) => b.b.pos - a.b.pos || b.i.price - a.i.price), moved = rows.filter(x => x.h.diff), up = moved.filter(x => x.h.diff > 0).length;
    document.querySelectorAll('[data-tv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tv === view));
    $('tab-trend').dataset.view = view;
    if (view === 'grade') { // 일반 · 고급 · 희귀를 한 줄에: 상점 지금 값과 플리마켓(수수료 3% 뺌)
      const names = [...new Set(all.map(x => x.i.baseName))], shop = (n, g) => { const x = all.find(x => x.i.baseName === n && gi[x.i.grade] === g); return x ? x.i.price : null; };
      const live = job.live || (n => n), list = names.map(n => { const s = market && market.sales[live(n)]; return { n, g: [0, 1, 2].map(g => ({ shop: shop(n, g), net: s && s.p[g] ? s.p[g] * .97 : null, day: s ? s.d[g] : 0 })) }; })
        .sort((a, b) => Math.max(b.g[2].shop || 0, b.g[2].net || 0) - Math.max(a.g[2].shop || 0, a.g[2].net || 0));
      $('trendNote').textContent = `플리마켓은 ${market && market.when ? market.when + ' 평균, ' : ''}수수료 3% 뺌. 굵은 쪽이 더 받는 곳`;
      $('trendTable').innerHTML = Gather.gradeTable(job.thing || '품목', GR, list, true).replace(/거래소/g, '플리마켓');
    } else {
    const last = rows[0] && rows[0].h.prevAt;
    const recN = Math.max(0, ...rows.map(x => x.h.n));
    $('trendNote').textContent = recN > 1 ? `평균은 기록 ${recN}회의 평균. 직전 기록 ${when(last)}보다 오른 것 ${up}, 내린 것 ${moved.length - up}` : '기록이 한 번뿐이라 평균 대신 기준가';
    $('trendTable').innerHTML = `<thead><tr><th>${job.thing || '품목'} (희귀)</th><th class="n">지금</th><th class="n">평균</th><th class="n">평균보다</th><th class="n">직전 대비</th><th class="n">하한가 ~ 상한가</th><th>판단</th><th class="x">범위 안 위치</th><th class="n x">기준가</th><th class="n x">기록 최저 ~ 최고</th><th class="x">흐름</th></tr></thead><tbody>` + rows.map(({ i, b, h }) => {
      const tip = h.atMax ? '기록 중 최고' : h.atMin ? '기록 중 최저' : b.label, good = b.pos >= 0.85 || h.atMax, bad = b.pos <= 0.15 || h.atMin;
      const avg = h.n > 1 ? h.avg : i.basePrice, vs = (i.price / avg - 1) * 100; // 기록이 한 번뿐이면 기준가를 평균 자리에 쓴다
      return `<tr><td><div class="name">${esc(i.baseName)}</div></td><td class="n big">${num(i.price)}</td><td class="n">${num(avg)}${h.n > 1 ? '' : ' <small>기준가</small>'}</td><td class="n ${vs > 0.05 ? 'up' : vs < -0.05 ? 'down' : ''}">${sign(vs)}%</td>
        <td class="n ${h.diff > 0 ? 'up' : h.diff < 0 ? 'down' : ''}">${h.diff == null ? '-' : h.diff === 0 ? '그대로' : `${h.diff > 0 ? '+' : ''}${num(h.diff)}`}</td><td class="n">${num(b.floor)} ~ ${num(b.cap)}</td>
        <td><span class="tag ${good ? 'soul' : ''}">${good ? '팔 때' : bad ? '기다리기' : tip}</span></td>
        <td class="x"><div class="band"><i style="left:${(b.pos * 100).toFixed(1)}%"></i></div></td><td class="n x">${num(i.basePrice)}</td><td class="n x">${h.n > 1 ? `${num(h.min)} ~ ${num(h.max)}` : '-'}</td><td class="x">${spark(h.series)}</td></tr>`; }).join('') + '</tbody>';
    }
    const sellNow = rows.filter(x => x.b.pos >= 0.85).map(x => x.i.baseName), hold = rows.filter(x => x.b.pos <= 0.15).map(x => x.i.baseName), list = a => a.slice(0, 4).join(', ') + (a.length > 4 ? ` 외 ${a.length - 4}개` : '');
    $('trendSay').innerHTML = (sellNow.length ? `지금 팔기 좋은 것: <b>${esc(list(sellNow))}</b>. ` : '상한가 근처 없음. ') + (hold.length ? `기다릴 것: <b>${esc(list(hold))}</b>.` : '') + ` <span class="muted">(${GR[grade]} 등급 기준)</span>`;
    const best = rows.slice().sort((a, b) => b.b.pos - a.b.pos || b.i.price - a.i.price).slice(0, 6), worst = all.filter(x => x.b.pos <= 0.15).length;
    $('trendBest').innerHTML = best.map(({ i, b }) => `<tr><th>${esc(i.baseName)}</th><td class="n">${num(i.price)} <small>(${sign(b.pct)}%)</small></td></tr>`).join('');
    $('trendWorst').textContent = worst ? `하한가 근처 ${worst}개. 안 급하면 다음 변동까지 기다리기.` : '하한가 근처 없음.';
    const n = log.length;
    $('trendLog').innerHTML = `<tr><th>쌓인 기록</th><td class="n">${n}회</td></tr><tr><th>처음</th><td class="n">${n ? when(log[0].at) : '-'}</td></tr><tr><th>마지막</th><td class="n">${n ? when(log[n - 1].at) : '-'}</td></tr><tr><th>이 브라우저에서 받은 것</th><td class="n">${mineN}회</td></tr>`;
    clock(); document.dispatchEvent(new Event('drawn'));
  }
  document.querySelectorAll('[data-tg]').forEach(b => { b.textContent = GR[+b.dataset.tg]; b.onclick = () => { grade = +b.dataset.tg; try { localStorage.setItem('girin-trend', grade); } catch { /* 저장 안 돼도 바뀐다 */ } draw(); }; });
  document.querySelectorAll('[data-tv]').forEach(b => { b.onclick = () => { view = b.dataset.tv; draw(); }; });
  setInterval(() => { if (job && feed && !$('tab-trend').hidden) clock(); }, 1000);
  window.Trend = { take, draw, log: () => log, pics: () => pics };
})();
