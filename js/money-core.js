/* 내 돈: 마인크래프트 채팅 기록(logs 폴더)에서 번 돈 · 쓴 돈을 센다. 화면과 떨어져 있어 node로 시험한다 */
(function (root) {
  // 기록 줄 → 번 돈 · 쓴 돈. 앞뒤 잔액이 안 맞으면 그 차이도 넣어서 잔액과 늘 맞춘다
  const LINE = /^\[(\d\d:\d\d:\d\d)\] \[[^\]]*\]: \[System\] \[CHAT\] (?:\[\d\d:\d\d\] )?(.*)$/, N = '([\\d,]+(?:\\.\\d+)?)';
  const MOVE = new RegExp(`^(?:\\[상점\\] (.+?)\\(을\\)를 ([\\d,]+)개 (?:판매|구매)하여 )?${N} 쿠키 ?\\(이\\)가 (입금|출금)되었습니다\\. 잔액 ${N}`);
  const BUY = /^\[플리마켓\] (.+?) ([\d,]+)개를 구매했습니다/, SUM = new RegExp(`^\\s*· 개당 .+ 쿠키 · 합계 ${N} 쿠키`), REST = new RegExp(`^\\s*· 남은 잔액 ${N} 쿠키`);
  const val = s => +s.replace(/,/g, ''), clean = s => s.replace(/[^\p{L}\p{N} ·()+.\-]|[\u{10000}-\u{10ffff}]/gu, '').trim();
  class Book {
    constructor(left = null) { Object.assign(this, { left, got: 0, paid: 0, rows: [], buy: null, cost: null }); }
    add(t, what, v) { if (Math.abs(v) < .5) return; if (v > 0) this.got += v; else this.paid -= v; this.rows.push([t, what, v]); }
    point(t, what, v, left) { if (this.left != null) this.add(t, '그 밖 (거래, 송금 등)', left - v - this.left); this.add(t, what, v); this.left = left; }
    feed(line) {
      const m = LINE.exec(line.replace(/\r$/, '')); if (!m) return; const [, t, s] = m; let k;
      if ((k = MOVE.exec(s))) this.point(t, k[1] ? `${clean(k[1])} ${k[2]}개` : k[4], val(k[3]) * (k[4] === '입금' ? 1 : -1), val(k[5]));
      else if ((k = BUY.exec(s))) { this.buy = `${clean(k[1])} ${k[2]}개`; this.cost = null; }
      else if ((k = SUM.exec(s))) this.cost = val(k[1]);
      else if ((k = REST.exec(s))) { this.point(t, this.buy || '플리마켓 구매', -(this.cost || 0), val(k[1])); this.buy = this.cost = null; }
    }
  }
  const dayOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // 폴더의 기록 전부를 날짜별로 센다. tick()은 새로 늘어난 부분만 읽는다
  class Diary {
    constructor(dir) { this.dir = dir; }
    async start(f) {
      this.day = dayOf(Date.now()); this.pos = 0; this.rest = new Uint8Array(); this.days = new Map(); const files = []; let left = null;
      for await (const [name, h] of this.dir.entries()) { const m = /^(\d{4}-\d\d-\d\d)-(\d+)\.log\.gz$/.exec(name); if (m && m[1] <= this.day) files.push([m[1], +m[2], h]); }
      files.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
      const read = async h => { try { return (await new Response((await h.getFile()).stream().pipeThrough(new DecompressionStream('gzip'))).text()).split('\n'); } catch { return []; } };
      const on = d => { if (!this.days.has(d)) this.days.set(d, new Book(left)); return this.days.get(d); };
      for (const [d, , h] of files) { const b = on(d); (await read(h)).forEach(l => b.feed(l)); left = b.left; }
      const last = dayOf(f.lastModified); if (last < this.day) { const b = on(last); await this.more(f, b); left = b.left; } // 오늘은 아직 게임을 안 켬
      this.book = on(this.day); this.head = await f.slice(0, 64).text();
    }
    async more(f, book) {
      const b = new Uint8Array(await f.slice(this.pos).arrayBuffer()), all = new Uint8Array(this.rest.length + b.length); all.set(this.rest); all.set(b, this.rest.length);
      this.pos += b.length; const end = all.lastIndexOf(10) + 1; this.rest = all.slice(end);
      new TextDecoder().decode(all.subarray(0, end)).split('\n').forEach(l => book.feed(l));
    }
    async tick() {
      const f = await (await this.dir.getFileHandle('latest.log')).getFile();
      if (!this.book || dayOf(Date.now()) !== this.day || f.size < this.pos || !(await f.slice(0, 64).text()).startsWith(this.head)) await this.start(f); // 처음, 자정, 게임을 다시 켬
      if (f.size > this.pos) await this.more(f, this.book);
    }
  }
  // 고른 폴더 아래에서 마인크래프트 logs 폴더를 찾는다. 여러 개면 기린월드 필수 모드의 giraffe 폴더가 있는 것, 그중 가장 최근에 켠 것
  const SKIP = /^(install|assets|libraries|versions|mods|config|saves|resourcepacks|shaderpacks|screenshots|runtime|crash-reports|node_modules|windows|program files.*)$/i;
  async function find(dir) {
    const sub = (d, n) => d.getDirectoryHandle(n).catch(() => null), found = []; let left = 400; // 엉뚱하게 큰 폴더를 골라도 오래 걸리지 않게
    async function look(d, logs) {
      const h = logs && await logs.getFileHandle('latest.log').catch(() => null); if (!h) return false;
      found.push({ dir: logs, girin: !!await sub(logs, 'giraffe'), at: (await h.getFile()).lastModified }); return true;
    }
    async function walk(d, deep) {
      if (left-- < 1 || await look(d, d) || await look(d, await sub(d, 'logs')) || !deep) return;
      const next = []; try { for await (const [n, h] of d.entries()) if (h.kind === 'directory' && !SKIP.test(n)) next.push(h); } catch { return; }
      for (const h of next) await walk(h, deep - 1);
    }
    await walk(dir, 4); found.sort((a, b) => b.girin - a.girin || b.at - a.at); return found.length ? found[0].dir : null;
  }
  root.Money = { Book, Diary, dayOf, find };
})(typeof window === 'undefined' ? globalThis : window);
