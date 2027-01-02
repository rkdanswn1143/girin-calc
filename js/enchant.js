/* 커스텀 인챈트: 도구와 방어구 효과, 단계별 비용(지금 시세), 꼭 알아둘 것 */
(() => {
  const $ = id => document.getElementById(id), E = ENCH, num = v => Math.round(v).toLocaleString('ko-KR'), won = (v, est) => v == null ? '<span class="muted">시세 없음</span>' : (est ? '약 ' : '') + num(v);
  const PART = ['투구', '흉갑', '레깅스', '부츠'], TABS = [...Object.keys(E.TOOL), '방어구'];
  const TIP = {
    목수: '3개를 붙인다면 나무의 심장 + 숲의 부름 + 천년목이 심재 수입이 가장 큼. 폴버니언을 주로 쓰면 숲의 부름 대신 무르익은 나뭇결. 직접 베면서 IV부터 붙인다면 나무의 심장 대신 숲의 선물.',
    요리사: '왼쪽에서 요리사를 고르고 커스텀 인챈트를 넣으면 내 상태에서 얼마나 더 버는지 바로 나옴.',
    연금술사: '왼쪽에서 연금술사를 고르고 커스텀 인챈트를 넣으면 내 상태에서 얼마나 더 버는지 바로 나옴.',
    방어구: '투구와 흉갑, 레깅스와 부츠는 책을 서로 나눠 쓸 수 있음. 두 부위에 같은 효과를 붙이면 높은 단계 하나만 적용됨.',
  };
  let pick = '', mk = {}, when = '', ready = false;
  const effects = (title, list) => (title ? `<tr class="part"><th colspan="8">${title} 책</th></tr>` : '') + list.map(([n, d, v, p, special]) =>
    `<tr><td><b>${n}</b>${special ? '<em>특수 칸</em>' : ''}${E.DEAR.includes(n) ? '<em>비용 더 듦</em>' : ''}<small class="muted">${d}</small></td>${v.map((x, i) => `<td class="n" data-lv="${E.ROMAN[i]}">${x}</td>`).join('')}<td class="n muted odds">${p}%</td></tr>`).join('');
  function costTable(title, kind, price) {
    return `${title ? `<h3 class="muted">${title}</h3>` : ''}<div class="scroll"><table class="encost"><thead><tr><th>단계</th><th class="n">성공 확률</th><th class="n">책 마련</th><th class="n">붙이기</th><th class="n">합계</th><th class="n">추출</th></tr></thead><tbody>` + E.costs(kind, price).map(c =>
      `<tr><td><b>${c.lv}</b></td><td class="n">${c.step ? `${c.step.rate}%<small class="muted">${c.step.sure}번째 확정</small>` : '-'}</td><td class="n">${won(c.book, c.est)}<small class="muted">${c.step ? `합성제 ${c.step.agent}개, ${num(c.step.cookie)}쿠키${c.step.shard ? `, 책 조각 ${c.step.shard}개` : ''}` : '거래소 시세'}</small></td><td class="n">${won(c.put, c.est)}<small class="muted">${c.inkName} 잉크 ${c.ink}개, ${num(c.fee)}쿠키</small></td><td class="n big">${won(c.total, c.est)}</td><td class="n">${num(c.pull)}</td></tr>`).join('') + '</tbody></table></div>';
  }
  function draw() {
    const now = document.querySelector('.rail [data-job][aria-pressed=true]'), job = pick || (now && TABS.includes(now.title) ? now.title : TABS[0]), tool = E.TOOL[job];
    document.querySelectorAll('[data-en]').forEach(b => b.setAttribute('aria-pressed', b.dataset.en === job));
    $('enTitle').textContent = tool ? `${job} ${tool} 인챈트` : '방어구 인챈트';
    $('enTable').innerHTML = `<thead><tr><th>효과</th>${E.ROMAN.map(r => `<th class="n">${r}</th>`).join('')}<th class="n odds">나올 확률</th></tr></thead><tbody>${tool ? effects('', E.EFFECTS[job]) : PART.map(p => effects(p, E.EFFECTS[p])).join('')}</tbody>`;
    $('enTip').textContent = TIP[job] || ''; $('enTip').hidden = !TIP[job];
    const price = E.buyPrice(mk, ready), a = E.appraise(job, price);
    $('enNote').textContent = when ? `${when} 시세` : '거래소 시세 받는 중';
    $('enCost').innerHTML = tool ? costTable('', 'tool', price) : costTable('대부분의 방어구 책', 'armor', price) + costTable(E.DEAR.join(' · '), 'dear', price);
    $('enDraw').innerHTML = `<tr><td>무작위 감정<small class="muted">책 조각 10개. 도구 6종, 방어구 4부위가 각각 10%</small></td><td class="n big">${won(a.any)}</td></tr>` + (tool ? `<tr><td>${tool} 골라서 감정<small class="muted">책 조각 10개, ${E.PICK[job][0]} 1개, ${E.PICK[job][1]} 10개. ${tool} 책이 반드시 나옴</small></td><td class="n big">${won(a.pick)}</td></tr>` : '');
    document.dispatchEvent(new Event('drawn'));
  }
  $('enPick').innerHTML = TABS.map(t => `<button data-en="${t}">${t}</button>`).join('');
  document.querySelectorAll('[data-en]').forEach(b => { b.onclick = () => { pick = b.dataset.en; draw(); }; });
  window.Enchant = { take(m) { mk = m.prices; when = m.when; ready = true; }, draw };
})();
