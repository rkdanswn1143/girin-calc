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
  // 누르면 지금 쓸모 있는 말을 하나씩 돌아가며 한다
  const lines = () => {
    const out = [], hot = document.querySelector('#trendBest tr th, #trendBest li b'), next = $('trendNext');
    const sayTop = document.querySelector('main section:not([hidden]) .say, #trendSay');
    if (sayTop && sayTop.textContent.trim()) out.push(sayTop.textContent.trim().replace(/\s*\(.*?기준\)\s*$/, ''));
    if (next && /\d/.test(next.textContent)) out.push(`다음 상점 시세는 ${next.textContent.trim()} 뒤에 바뀌어요.`);
    out.push('Ctrl+K를 누르면 품목을 바로 찾을 수 있어요. 초성만 넣어도 돼요.', '왼쪽 아래 종을 켜 두면 시세가 바뀔 때 알려 줄게요.', '기록이 쌓일수록 평균이랑 요일 시세가 정확해져요.');
    void hot; return out;
  };
  pet.addEventListener('click', () => { if (window.Chat) { pet.classList.remove('says'); hop(); Chat.open(); return; } const l = lines(); say(l[n++ % l.length], 6000); });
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
  setTimeout(() => say('안녕하세요! 저를 누르면 궁금한 걸 물어볼 수 있어요.', 5000), 1800);
})();
