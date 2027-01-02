/* 내 돈 화면: 고른 logs 폴더를 2초마다 읽는다. 탭이 뒤에 있어도 세고, 폴더는 이 브라우저에만 기억한다 */
(() => {
  const $ = id => document.getElementById(id), el = Object.fromEntries(['Drop', 'State', 'Intro', 'Pick', 'Again', 'Pip', 'Msg', 'Copied', 'Home', 'Box', 'Name', 'Mode', 'Got', 'Paid', 'Net', 'Left', 'Rows', 'Past', 'Days'].map(k => [k, $('mn' + k)])); // 작은 창으로 옮겨도 쓰게 미리 잡아 둔다
  const won = v => Math.round(v).toLocaleString('ko-KR'), sign = v => (v > 0 ? '+' : '') + won(v), say = t => { el.Msg.textContent = t; };
  const NONE = '이 폴더 안에서 마인크래프트 기록을 찾지 못했습니다. 게임을 깐 폴더를 골라 주세요.';
  let data = null, base = null, busy = false, timer = null, lost = false;
  const row = (cells, tone) => { const tr = document.createElement('tr'); cells.forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i && i >= cells.length - (cells.length > 3 ? 3 : 1)) td.className = 'n' + (i === cells.length - 1 && tone ? ' ' + tone : ''); tr.append(td); }); return tr; };
  function draw() {
    if (!data || !data.book) return;
    const b = data.book; if (base && base.day !== data.day) base = { day: data.day, got: 0, paid: 0, n: 0 }; // 자정이 지나면 그날 처음부터
    const o = base || { got: 0, paid: 0, n: 0 }, got = b.got - o.got, paid = b.paid - o.paid, rows = b.rows.slice(o.n).slice(-8).reverse();
    el.Name.textContent = base ? '지금부터' : '오늘'; el.Mode.textContent = base ? '오늘 전체 보기' : '지금부터 세기';
    el.Got.textContent = won(got); el.Paid.textContent = won(paid); el.Net.textContent = sign(got - paid); el.Net.classList.toggle('down', got < paid); el.Left.textContent = b.left == null ? '-' : won(b.left);
    el.Rows.replaceChildren(...(rows.length ? rows.map(r => row([r[0].slice(0, 5), r[1], sign(r[2])], r[2] < 0 ? 'down' : 'up')) : [row(['아직 기록 없음'])]));
    const all = [...data.days].filter(([, x]) => x.rows.length).reverse(), t = all.reduce((a, [, x]) => [a[0] + x.got, a[1] + x.paid], [0, 0]);
    el.Past.hidden = !all.length; el.Days.replaceChildren(...[['합계', ...t], ...all.map(([d, x]) => [`${+d.slice(5, 7)}월 ${+d.slice(8)}일`, x.got, x.paid])].map(x => row([x[0], won(x[1]), won(x[2]), sign(x[1] - x[2])], x[1] < x[2] ? 'down' : 'up')));
  }
  async function loop() {
    if (!data || busy) return; busy = true;
    try { await data.tick(); draw(); el.State.textContent = '연동됨, 2초마다 확인'; if (lost) say(''); lost = false; } // 다른 안내 문구는 지우지 않는다
    catch (e) { lost = true; el.State.textContent = '읽지 못함'; say(e.name === 'NotAllowedError' ? '폴더를 읽을 권한이 풀렸습니다. 다시 연동해 주세요.' : '기록을 잠깐 읽지 못했습니다. 곧 다시 읽습니다.'); }
    busy = false;
  }
  // 위쪽 폴더를 골라도 그 안에서 logs를 찾는다. 고른 폴더를 기억해서 프로필을 바꿔도 다시 찾는다
  async function open(dir) {
    say('마인크래프트 기록을 찾는 중'); const logs = await Money.find(dir); if (!logs) { say(NONE); return null; }
    const d = new Money.Diary(logs); await d.tick(); data = d; base = null;
    el.Intro.hidden = el.Again.hidden = true; el.Box.hidden = false; el.Pick.textContent = '다른 폴더'; el.Pip.hidden = !window.documentPictureInPicture; el.State.textContent = '연동됨, 2초마다 확인'; say(''); draw();
    if (!timer) { timer = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),2000)']))); timer.onmessage = loop; } // 일반 타이머는 탭이 뒤에 있으면 1분에 한 번으로 느려진다
    return dir;
  }
  const store = (mode, f) => new Promise((ok, no) => { const r = indexedDB.open('girin-money', 1); r.onupgradeneeded = () => r.result.createObjectStore('dir'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = f(r.result.transaction('dir', mode).objectStore('dir')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; });
  const keep = d => d && store('readwrite', s => s.put(d, 'dir')).catch(() => {});
  el.Pick.onclick = async () => {
    if (!window.showDirectoryPicker) return say('컴퓨터의 크롬이나 엣지에서 열어 주세요. 이 브라우저에서는 안 됩니다.');
    try { keep(await open(await showDirectoryPicker({ id: 'girin-money' }))); }
    catch (e) { say(e.name === 'AbortError' ? '폴더를 고르지 않았습니다. 막혔다면 아래 기본 마인크래프트 방법을 써 보세요.' : '폴더를 열지 못했습니다. 폴더를 이 화면으로 끌어다 놓아 보세요.'); }
  };
  // 끌어다 놓은 폴더. 고르기가 막히는 AppData 안의 폴더도 읽을 수 있는 방식이지만 다음에 열 때는 기억하지 못한다
  const miss = () => Object.assign(new Error('없음'), { name: 'NotFoundError' }), ask = f => new Promise((ok, no) => f(ok, no));
  const dropped = e => ({
    kind: 'directory',
    async *entries() { const r = e.createReader(); for (;;) { const a = await ask((ok, no) => r.readEntries(ok, no)); if (!a.length) return; for (const x of a) yield [x.name, x.isDirectory ? dropped(x) : { kind: 'file', getFile: () => ask((ok, no) => x.file(ok, no)) }]; } },
    async getFileHandle(n) { const x = await ask((ok, no) => e.getFile(n, {}, ok, no)).catch(() => { throw miss(); }); return { getFile: () => ask((ok, no) => x.file(ok, no)) }; },
    async getDirectoryHandle(n) { return dropped(await ask((ok, no) => e.getDirectory(n, {}, ok, no)).catch(() => { throw miss(); })); },
  });
  const over = on => e => { e.preventDefault(); el.Drop.classList.toggle('over', on); };
  el.Drop.ondragover = over(true); el.Drop.ondragleave = over(false);
  el.Drop.ondrop = async e => {
    over(false)(e); const it = e.dataTransfer.items[0], entry = it && it.webkitGetAsEntry && it.webkitGetAsEntry(), ask2 = it && it.getAsFileSystemHandle ? it.getAsFileSystemHandle().catch(() => null) : null;
    if (!entry || !entry.isDirectory) return say('파일이 아니라 폴더를 끌어다 놓아 주세요.');
    try { const h = await ask2; if (h && h.kind === 'directory') { const d = await open(h); if (d) keep(d); return; } } catch { /* 막힌 폴더면 아래 방식으로 */ }
    try { await open(dropped(entry)); } catch { say('폴더를 읽지 못했습니다.'); }
  };
  document.querySelectorAll('#hub-money [data-path]').forEach(b => { b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.path); el.Copied.textContent = '복사했습니다.'; } catch { el.Copied.textContent = b.dataset.path; } }; });
  el.Mode.onclick = () => { base = base ? null : { day: data.day, got: data.book.got, paid: data.book.paid, n: data.book.rows.length }; draw(); };
  el.Pip.onclick = async () => {
    try {
      const w = await documentPictureInPicture.requestWindow({ width: 300, height: 360 }); document.querySelectorAll('style, link[rel=stylesheet]').forEach(s => w.document.head.append(s.cloneNode(true)));
      w.document.documentElement.dataset.theme = document.documentElement.dataset.theme || ''; w.document.title = '내 돈'; w.document.body.className = 'mnPop'; w.document.body.append(el.Box); el.Pip.hidden = true;
      w.addEventListener('pagehide', () => { el.Home.append(el.Box); el.Pip.hidden = false; });
    } catch { say('작은 창을 띄우지 못했습니다.'); }
  };
  // 지난번 폴더: 허락이 남아 있으면 바로 이어서 센다
  store('readonly', s => s.get('dir')).then(async d => {
    if (!d) return; if (await d.queryPermission({ mode: 'read' }) === 'granted') return open(d);
    el.Again.hidden = false; el.Again.onclick = async () => { try { if (await d.requestPermission({ mode: 'read' }) === 'granted') await open(d); } catch { say('지난번 폴더를 열지 못했습니다. 다시 연동해 주세요.'); } };
  }).catch(() => {});
  window.MoneyView = { draw };
})();
