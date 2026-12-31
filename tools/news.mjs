/* 소식 목록 새로 받기: node tools/news.mjs
   공지 · 패치노트 · 위키 변경 이력의 제목과 날짜만 받아 js/news.js에 적는다. 다른 사이트의 화면에서는 이 주소들을 바로 읽을 수 없어 미리 받아 둔다.
   패치노트 본문은 디스코드 로그인이 필요해서 받지 않는다. */
import { writeFileSync } from 'node:fs';
const site = 'https://giraffemc.com', get = async p => { const r = await fetch(site + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); };
const un = t => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
const parts = h => un(h.replace(/<[^>]+>/g, '\n')).split('\n').map(x => x.trim()).filter(Boolean);
const links = (html, kind) => [...html.matchAll(new RegExp(`<a [^>]*href="/${kind}/(\\d+)"[^>]*>([\\s\\S]*?)</a>`, 'g'))].map(m => ({ id: +m[1], p: parts(m[2]) }));
const [n, p, w] = await Promise.all([get('/notice'), get('/patch'), get('/wiki-history')]);

const notice = links(n, 'notice').map(({ id, p }) => {
  if (p[0] === '최신 공지') { const d = /(\d{4})\.(\d\d)\.(\d\d)/.exec(p.join(' ')); return { id, title: p[1], day: d ? `${+d[2]}/${+d[3]}` : '' }; }
  return { id, title: p[3], day: `${+p[1]}/${+p[0]}` };
}).filter(x => x.title).slice(0, 8);
const patch = links(p, 'patch').map(({ id, p }) => ({ id, title: p[0], day: (p.find(x => /^\d{4}\.\d\d\.\d\d$/.test(x)) || '').slice(5).replace('.', '/').replace(/^0|(?<=\/)0/g, '') })).slice(0, 8);
// 변경 이력은 날짜 줄과 문서 줄이 번갈아 나온다
const wiki = []; let day = '';
for (const m of w.matchAll(/>(\d{4}\.\d\d\.\d\d)<|<a [^>]*href="\/wiki-history\/(\d+)"[^>]*>([\s\S]*?)<\/a>/g)) {
  if (m[1]) { day = `${+m[1].slice(5, 7)}/${+m[1].slice(8)}`; continue; }
  const t = parts(m[3]).join(' '), x = /^(\d\d:\d\d)\s*(?:수정|추가|삭제)?\s*(?:자동 반영)?\s*(.+?)\s*((?:\+\s*\d+)?\s*(?:−\s*\d+)?)$/.exec(t);
  if (x) wiki.push({ id: +m[2], day, time: x[1], doc: x[2].replace(/^[^\p{L}\p{N}]+/u, '').trim(), size: x[3].replace(/\s+/g, '').replace('−', ' −').trim() });
}
const now = new Date(Date.now() + 9 * 36e5).toISOString();
writeFileSync(new URL('../js/news.js', import.meta.url), `/* node tools/news.mjs 로 만든 파일. 직접 고치지 않는다 */\nwindow.NEWS = ${JSON.stringify({ at: `${+now.slice(5, 7)}/${+now.slice(8, 10)} ${now.slice(11, 16)}`, notice, patch, wiki: wiki.slice(0, 40) }, null, 1)};\n`);
console.log('공지', notice.length, '패치', patch.length, '위키', wiki.length);
