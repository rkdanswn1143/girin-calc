// 상점 변동 시세를 받아 js/price-log.js에 쌓는다. 사이트는 지금 값만 주므로, 지난 값은 이렇게 모아야 남는다
// 쓰는 법: node tools/prices.mjs            (지금 시세를 받아 더함)
//          node tools/prices.mjs 상점.json [거래소.json]  (받아 둔 파일을 더함)
import { readFile, writeFile } from 'node:fs/promises';
import '../js/hub-core.js';
const out = new URL('../js/price-log.js', import.meta.url), gi = { 일반: 0, 고급: 1, 희귀: 2 };
// 받다가 끊기면 두 번 더 해 본다. 그래도 안 되면 null
async function get(url) {
  for (let n = 1; n <= 3; n++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    catch (e) { console.log(`${url} ${n}번째 실패: ${e.message}`); if (n < 3) await new Promise(f => setTimeout(f, n * 5000)); }
  }
  return null;
}
let log = [];
try { await import(out.href + '?' + Date.now()); log = globalThis.PRICE_LOG || []; } catch { /* 첫 기록 */ }
const j = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : await get('https://giraffemc.com/prices.json');
if (j) { // 상점과 거래소는 따로 쌓는다. 한쪽을 못 받아도 다른 쪽은 남는다
  const v = {}; for (const i of j.items) if (i.grade in gi && i.price > 0) v[`${i.shopId}|${i.baseName}|${gi[i.grade]}`] = i.price;
  log = globalThis.HubCore.track(log, { at: j.updatedAt.slice(0, 16), v }, 400);
}
// 거래소 시세도 하루에 하나씩 쌓는다 (요일 시세 화면용). 둘째 인자로 받아 둔 파일을 줄 수 있다
let days = globalThis.MARKET_LOG || [];
const m = process.argv[3] ? JSON.parse(await readFile(process.argv[3], 'utf8')) : process.argv[2] ? null : await get('https://giraffemc.com/market-prices.json');
if (m) days = globalThis.HubCore.trackDay(globalThis.HubCore.trackDay(days, globalThis.HubCore.prevSnap(m.items, m.updatedAt), 400), globalThis.HubCore.daySnap(m.items, m.updatedAt), 400);
const G = "(typeof window === 'undefined' ? globalThis : window)";
await writeFile(out, `/* tools/prices.mjs가 만든 시세 기록. 손으로 고치지 않는다 */\n${G}.PRICE_LOG = ${JSON.stringify(log)};\n${G}.MARKET_LOG = ${JSON.stringify(days)};\n`);
console.log(`상점 기록 ${log.length}회 (마지막 ${log.length ? log[log.length - 1].at : '없음'}), 거래소 기록 ${days.length}일`);
if (!j || (!m && !process.argv[2])) process.exitCode = 1; // 못 받은 게 있으면 실행 기록에 표시된다
