/* 기린 도움말: 간추린 자료와 지금 시세에서 답을 찾는다. HELP.ai에 중계 서버 주소가 있으면 AI가 문장으로 답한다 */
(() => {
  const $ = id => document.getElementById(id), C = HubCore, H = HELP, panel = $('chat'); if (!panel) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => Math.round(v).toLocaleString('ko-KR'), flat = s => s.toLowerCase().replace(/[\s?!.,~·]+/g, '');
  const SHOP = { COOK_SHOP: ['cook', '요리사'], ALCHEMIST_SHOP: ['alchemist', '연금술사'] };
  let shop = null, market = null, busy = false;
  const log = $('chatLog'), box = $('chatIn');
  const rare = () => shop ? shop.items.filter(i => SHOP[i.shopId] && i.gradeId === 'rare' && i.price > 0) : [];

  // ---------- 자료에서 답 찾기 ----------
  function live(q) {
    const out = [];
    if (/뭐팔|팔때|팔까|상한가|비싼|뭘팔/.test(q)) for (const id in SHOP) { const hot = rare().filter(i => i.shopId === id && C.band(i.price, i.basePrice).pos >= 0.85).map(i => `${i.baseName} ${num(i.price)}`);
      out.push({ t: `${SHOP[id][1]} 상점, 지금 팔 때`, a: hot.length ? `상한가 근처인 것: ${hot.slice(0, 8).join(', ')}${hot.length > 8 ? ` 외 ${hot.length - 8}개` : ''} (희귀, 쿠키).` : '지금 상한가 근처인 것이 없습니다. 급하지 않으면 다음 변동을 기다리세요.', go: [SHOP[id][0], 'trend'] }); }
    if (/언제바뀌|다음변동|몇시에/.test(q) && shop) out.push({ t: '다음 시세 변동', a: shop.shops.filter(s => SHOP[s.shopId]).map(s => `${s.name} ${s.nextChangeClock}`).join(', ') + '에 바뀝니다.', go: ['cook', 'trend'] });
    for (const i of rare()) if (q.includes(flat(i.baseName))) { const b = C.band(i.price, i.basePrice);
      out.push({ t: `${i.baseName} (희귀), ${SHOP[i.shopId][1]} 상점`, a: `지금 ${num(i.price)}쿠키입니다. 기준가 ${num(i.basePrice)}쿠키보다 ${(b.pct > 0 ? '+' : '') + b.pct.toFixed(1)}%이고, 범위 ${num(b.floor)} ~ ${num(b.cap)} 가운데 ${b.label}입니다.`, go: [SHOP[i.shopId][0], 'trend'] }); }
    if (market && market.raw) { const hit = market.raw.filter(i => i.avgPrice > 0 && i.currencyId === 'cookie' && q.includes(flat(i.name))).sort((a, b) => flat(b.name).length - flat(a.name).length || b.volume - a.volume).slice(0, 3);
      for (const i of hit) out.push({ t: `${C.label(i)}, 거래소`, a: `최근 사흘 평균 ${num(i.avgPrice)}쿠키 (최저 ${num(i.minPrice)}, 최고 ${num(i.maxPrice)}), 거래 ${num(i.volume)}개입니다. 팔 때는 수수료 3%가 빠집니다.`, go: [null, 'week'] }); }
    return out;
  }
  function find(text) {
    const q = flat(text), score = x => x.k.reduce((s, k) => s + (q.includes(k) ? k.length * 2 : 0), 0) + (q.includes(flat(x.t)) ? 6 : 0);
    const notes = H.items.map(x => [score(x), x]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    return live(q).slice(0, 4).concat(notes.slice(0, 2));
  }

  // ---------- 화면 ----------
  const go = g => { panel.hidden = true; if (g[0]) document.querySelector(`.rail [data-job="${g[0]}"]`).click(); const b = document.querySelector(g[0] ? `nav.pills [data-tab="${g[1]}"]:not([hidden])` : `[data-hub="${g[1]}"]`); if (b) b.click(); };
  const links = x => `${x.go ? `<button class="lnk" data-go="${esc(JSON.stringify(x.go))}">화면 열기</button>` : ''}${x.w ? `<a class="lnk" href="${H.wiki}${x.w}" target="_blank" rel="noopener">위키 원문</a>` : ''}`;
  function add(who, html) { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; }
  const card = x => `<b>${esc(x.t)}</b><p>${esc(x.a)}</p><span class="row">${links(x)}</span>`;
  async function ask(text) {
    text = text.trim().slice(0, 300); if (!text || busy) return;
    add('me', esc(text)); box.value = '';
    const found = find(text);
    if (H.ai) {
      busy = true; const wait = add('bot', '<i class="dots"><s></s><s></s><s></s></i>');
      try {
        const r = await fetch(H.ai, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text, ctx: (found.length ? found : H.items.slice(0, 0)).map(x => `[${x.t}] ${x.a}`).join('\n').slice(0, 6000) }) });
        const j = await r.json(); if (!r.ok || !j.answer) throw new Error(j.error || r.status);
        wait.innerHTML = `<p>${esc(j.answer)}</p><small>AI가 쓴 답이라 틀릴 수 있습니다. 수치는 아래 자료와 위키에서 확인하세요.</small>${found.slice(0, 2).map(x => `<span class="row"><em>${esc(x.t)}</em>${links(x)}</span>`).join('')}`;
        busy = false; log.scrollTop = log.scrollHeight; return;
      } catch { wait.remove(); busy = false; } // AI가 안 되면 자료에서 찾은 답을 그대로 보여 준다
    }
    if (found.length) found.forEach(x => add('bot', card(x)));
    else add('bot', `<p>제가 가진 자료에서는 찾지 못했어요. 낱말을 바꿔 보거나 아래에서 골라 보세요.</p><span class="row"><a class="lnk" href="${H.wiki}" target="_blank" rel="noopener">기린월드 위키</a></span><small>위키에는 디스코드로 로그인하면 쓸 수 있는 공식 AI 질문 기능도 있습니다.</small>`);
  }
  const TRY = ['지금 뭐 팔까?', '칠색 떡밥 효과', '달무리 미끼 어종', '다음 변동 언제?', '보호의 돌 몇 강부터'];
  $('chatTry').innerHTML = TRY.map(t => `<button>${t}</button>`).join('');
  $('chatTry').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') ask(e.target.textContent); });
  $('chatForm').addEventListener('submit', e => { e.preventDefault(); ask(box.value); });
  log.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(JSON.parse(b.dataset.go)); });
  $('chatX').onclick = () => { panel.hidden = true; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) panel.hidden = true; });
  function open() {
    panel.hidden = !panel.hidden; if (panel.hidden) return;
    if (!log.children.length) add('bot', `<p>안녕하세요, 기린이에요. 품목 이름을 넣으면 지금 값을 알려 드리고, 미끼나 떡밥 같은 것도 물어보세요.</p><small>${H.ai ? 'AI가 자료를 바탕으로 답합니다.' : '제가 간추려 둔 자료에서 찾아 답합니다. 모르는 건 모른다고 할게요.'}</small>`);
    box.focus();
  }
  const t0 = Trend.take, w0 = Week.take;
  Trend.take = j => { t0(j); shop = j; }; Week.take = m => { w0(m); market = m; };
  window.Chat = { open, find };
})();
