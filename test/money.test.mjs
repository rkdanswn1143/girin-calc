import '../js/money-core.js'; import { gzipSync } from 'node:zlib';
import test from 'node:test'; import assert from 'node:assert/strict';
const line = s => `[10:00:00] [Render thread/INFO]: [System] [CHAT] [10:00] ${s}\n`, today = Money.dayOf(Date.now());
const folder = files => ({ async *entries() { for (const n in files) yield [n, this.at(n)]; }, at: n => ({ getFile: async () => new File([files[n].b], n, { lastModified: files[n].t ?? Date.now() }) }), async getFileHandle(n) { return this.at(n); } });
const sum = b => [b.got, b.paid, b.left];

test('상점 판매, 구매, 플리마켓 구매를 세고 남의 말과 눈꽃은 뺀다', () => {
  const b = new Money.Book();
  for (const s of ['500 쿠키 (이)가 입금되었습니다. 잔액 1,500', '[상점] 짙은 참나무 심재(을)를 1,000개 판매하여 2,000 쿠키(이)가 입금되었습니다. 잔액 3,500', '[상점] 모두 판매 · 1종 1,000개를 판매하여 2,000 쿠키(이)가 입금되었습니다.',
    '[플리마켓] \u{20010} 레몬에이드 99개를 구매했습니다.', '   · 개당 5 쿠키 · 합계 495 쿠키', '   · 남은 잔액 3,005 쿠키', '[상점] 비행 쿠폰(을)를 1개 구매하여 100 쿠키(이)가 출금되었습니다. 잔액 2,905',
    '누구 » 9,999 쿠키 (이)가 입금되었습니다. 잔액 99,999', '5 눈꽃 (이)가 입금되었습니다. 잔액 9']) b.feed(line(s).trimEnd());
  assert.deepEqual(sum(b), [2500, 595, 2905]); assert.deepEqual(b.rows[2].slice(1), ['레몬에이드 99개', -495]);
});
test('채팅에 안 뜬 돈은 잔액 차이로 넣는다', () => {
  const b = new Money.Book(1000); b.feed(line('100 쿠키 (이)가 입금되었습니다. 잔액 800').trimEnd()); assert.deepEqual(sum(b), [100, 300, 800]);
});
test('늘어난 부분만 읽고, 게임을 다시 켜도 지난 날과 이어진다', async () => {
  const enc = s => new TextEncoder().encode(s), F = { '2026-12-30-1.log.gz': { b: gzipSync(line('10 쿠키 (이)가 입금되었습니다. 잔액 1,000')) }, 'latest.log': { b: enc(line('500 쿠키 (이)가 입금되었습니다. 잔액 1,500')) } }, d = new Money.Diary(folder(F));
  await d.tick(); assert.deepEqual(sum(d.book), [500, 0, 1500]); assert.equal(d.days.get('2026-12-30').got, 10);
  const more = enc(line('200 쿠키 (이)가 출금되었습니다. 잔액 1,300')), old = F['latest.log'].b, join = n => Buffer.concat([old, more.slice(0, n)]);
  F['latest.log'].b = join(70); await d.tick(); assert.equal(d.book.paid, 0); F['latest.log'].b = join(); await d.tick(); await d.tick(); assert.deepEqual(sum(d.book), [500, 200, 1300]);
  F[today + '-1.log.gz'] = { b: gzipSync(F['latest.log'].b) }; F['latest.log'] = { b: enc(line('70 쿠키 (이)가 입금되었습니다. 잔액 1,370').replace('10:00:00', '11:00:00')) };
  await d.tick(); assert.deepEqual(sum(d.book), [570, 200, 1370]);
});
test('오늘 게임을 안 켰으면 어제 기록은 어제로 들어간다', async () => {
  const t = Date.now() - 864e5, d = new Money.Diary(folder({ 'latest.log': { b: line('500 쿠키 (이)가 입금되었습니다. 잔액 1,500'), t } })); await d.tick();
  assert.deepEqual(sum(d.book), [0, 0, 1500]); assert.equal(d.days.get(Money.dayOf(t)).got, 500);
});
test('위쪽 폴더를 골라도 기린월드에 쓰는 프로필의 logs를 찾는다', async () => {
  const miss = async () => { throw Object.assign(new Error(), { name: 'NotFoundError' }); };
  const dir = (name, o) => ({ kind: 'directory', name, async *entries() { for (const n in o) yield [n, typeof o[n] === 'number' ? { kind: 'file' } : dir(n, o[n])]; }, getDirectoryHandle: n => o[n] && typeof o[n] === 'object' ? Promise.resolve(dir(name + '/' + n, o[n])) : miss(), getFileHandle: n => typeof o[n] === 'number' ? Promise.resolve({ getFile: async () => ({ lastModified: o[n] }) }) : miss() });
  const inst = { 딴서버: { logs: { 'latest.log': 9 } }, 옛것: { logs: { 'latest.log': 1, giraffe: {} } }, 기린: { mods: {}, logs: { 'latest.log': 5, giraffe: {} } } };
  const name = async o => { const d = await Money.find(dir('', o)); return d && d.name; };
  assert.match(await name(inst), /기린\/logs$/); assert.match(await name({ minecraft: { Install: { logs: { 'latest.log': 99 } }, Instances: inst } }), /logs$/);
  assert.equal((await Money.find(dir('x', inst.기린.logs))).name, 'x'); assert.equal(await name({ 사진: { a: 1 } }), null);
});
