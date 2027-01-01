/* 많이 팔리는 것: 플리마켓 거래량을 품목끼리 묶어 많이 팔린 순서로 보여 준다 */
(() => {
  const $ = id => document.getElementById(id), KIND = ['요리', '비약', '작물', '물고기', '심재', '광물', '강화 · 인챈트', '그 밖'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => v > 0 && v < 1 ? '1 미만' : Math.round(v).toLocaleString('ko-KR');
  let raw = null, when = '', kind = '전체', by = 'day', find = '';
  const own = [...COOK.dishes.map(p => ({ kind: '요리', name: p.name })), ...ALCH.potions.map(p => ({ kind: '비약', name: p.name + '의 비약' }))]; // 한 번도 안 팔린 것도 보여 주려고 이름을 넣어 둔다
  function draw() {
    document.querySelectorAll('[data-sk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sk === kind));
    document.querySelectorAll('[data-sb]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sb === by));
    if (!raw) { $('sellNote').textContent = '거래소 시세 받는 중'; return; }
    const all = Market.sold(raw, own).sort((a, b) => b[by] - a[by] || b.day - a.day || a.name.localeCompare(b.name, 'ko'));
    const group = all.filter(x => kind === '' ? x.kind === '요리' || x.kind === '비약' : kind === '전체' || x.kind === kind), total = group.reduce((s, x) => s + x[by], 0);
    const rows = group.filter(x => !find || x.name.includes(find));
    // 고른 종류 전체에서 차지하는 비율. 막대 길이도 같은 퍼센트다
    const gauge = (a, b) => { const v = b ? a / b * 100 : 0; return v ? `<div class="share"><u><s style="width:${v.toFixed(2)}%"></s></u><b>${v < .1 ? '0.1% 미만' : v.toFixed(1) + '%'}</b></div>` : '-'; }, share = x => gauge(x[by], total);
    // 종류별 비율: 플리마켓 전체에서 그 종류가 차지하는 몫. 누르면 그 종류만 본다
    const sum = KIND.map(k => ({ k, v: all.reduce((s, x) => s + (x.kind === k ? x[by] : 0), 0) })).sort((a, b) => b.v - a.v), whole = sum.reduce((s, x) => s + x.v, 0);
    $('sellSum').innerHTML = sum.map(x => `<button data-sum="${x.k}" aria-pressed="${x.k === kind}"><span>${x.k}</span>${gauge(x.v, whole)}<small class="muted">${num(x.v)}${by === 'cash' ? '쿠키' : '개'}</small></button>`).join('');
    const star = rows.some(x => x.star);
    $('sellNote').textContent = `${when} 기준, 하루 평균, ${rows.length}개 품목`;
    $('sellTable').innerHTML = `<thead><tr><th>품목</th><th class="n">하루 판매</th><th class="n">${by === 'cash' ? '거래액' : '판매'} 비율</th>${star ? '<th class="n star">무별</th><th class="n star">은별</th><th class="n star">금별</th>' : ''}<th class="n">1개 시세</th><th class="n cash">하루 거래액</th><th class="n deal">거래 횟수</th></tr></thead><tbody>` + (rows.length ? rows.map(x => {
      const pic = HubCore.pic(x.icon), g = x.d.indexOf(Math.max(...x.d)), price = x.p[g];
      return `<tr class="${x.day ? '' : 'off'}"><td><div class="name">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : '<i></i>'}${esc(x.name)}</div></td><td class="n big">${x.day ? (x.day < 1 ? '1개 미만' : num(x.day) + '개') : '<span class="muted">안 팔림</span>'}</td><td class="n">${share(x)}</td>${star ? x.d.map(v => `<td class="n star">${v && x.star ? num(v) : '-'}</td>`).join('') : ''}<td class="n">${price ? `${x.star ? `<span class="muted">${['무별', '은별', '금별'][g]}</span> ` : ''}${price.toLocaleString('ko-KR')}` : x.day ? '<span class="muted">거래 부족</span>' : '-'}</td><td class="n cash">${x.cash ? num(x.cash) : '-'}</td><td class="n deal">${x.deals ? num(x.deals) : '-'}</td></tr>`;
    }).join('') : `<tr><td colspan="9" class="muted">${find ? '검색 결과 없음' : '거래 없음'}</td></tr>`) + '</tbody>';
    document.dispatchEvent(new Event('drawn'));
  }
  $('sellKind').innerHTML = `<button data-sk="전체">전체</button><button data-sk="">요리 · 비약</button>${KIND.map(k => `<button data-sk="${k}">${k}</button>`).join('')}`;
  $('sellSum').onclick = e => { const b = e.target.closest('[data-sum]'); if (b) { kind = kind === b.dataset.sum ? '전체' : b.dataset.sum; draw(); } };
  document.querySelectorAll('[data-sk]').forEach(b => { b.onclick = () => { kind = b.dataset.sk; draw(); }; });
  document.querySelectorAll('[data-sb]').forEach(b => { b.onclick = () => { by = b.dataset.sb; draw(); }; });
  $('sellFind').oninput = e => { find = e.target.value.trim(); draw(); };
  window.Sell = { take(m) { raw = m.raw; when = m.when; }, draw };
})();
