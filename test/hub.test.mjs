import '../js/hub-data.js'; import '../js/hub-core.js';
import test from 'node:test'; import assert from 'node:assert/strict';
const at = s => Date.parse(s + '+09:00'), kst = ms => new Date(ms + 9 * 36e5).toISOString().slice(0, 16);
const row = (namespace, name, avgPrice, minPrice = avgPrice, maxPrice = avgPrice, volume = 300) => ({ namespace, name, avgPrice, minPrice, maxPrice, volume, tradeCount: 10, currencyId: 'cookie' });

test('다음 초기화 시각은 한국 시각 기준이다', () => {
  const c = HubCore.clock(at('2026-12-30T13:20:00')); // 수요일
  assert.equal(kst(c.three.at), '2026-12-30T15:00');
  assert.equal(kst(c.day.at), '2026-12-31T00:00');
  assert.equal(kst(c.week.at), '2027-01-04T00:00'); // 다음 월요일
  assert.equal(kst(c.month.at), '2027-01-01T00:00');
});
test('월요일 0시와 3시간 경계에서 구간이 바뀐다', () => {
  const k = t => HubCore.clock(at(t));
  assert.equal(kst(k('2027-01-04T00:00:00').week.at), '2027-01-11T00:00');
  assert.notEqual(k('2027-01-03T23:59:59').week.key, k('2027-01-04T00:00:00').week.key);
  assert.equal(k('2026-12-28T00:00:00').week.key, k('2027-01-03T23:59:59').week.key);
  assert.notEqual(k('2026-12-30T14:59:59').three.key, k('2026-12-30T15:00:00').three.key);
  assert.equal(kst(k('2026-12-30T23:30:00').three.at), '2026-12-31T00:00');
  assert.notEqual(k('2026-12-31T23:59:59').month.key, k('2027-01-01T00:00:00').month.key);
});
test('남은 시간 표기', () => {
  assert.equal(HubCore.left(3 * 864e5 + 4 * 36e5 + 5), '3일 4시간');
  assert.equal(HubCore.left(2 * 36e5 + 14 * 6e4), '2시간 14분');
  assert.equal(HubCore.left(65e3), '1분 05초');
  assert.equal(HubCore.left(-5), '0분 00초');
});
test('무역 하루치: 목수 3차는 원목 288개에 24,072쿠키', () => {
  const t = HubCore.trade(HUB.TRADE.목수, 3);
  assert.deepEqual([t.kinds, t.boxes, t.items, t.cookies], [4, 96, 288, 24072]);
  assert.equal(HubCore.trade(HUB.TRADE.목수, 4).items, 600);
});
test('조각 15개 → 영혼석 차익은 수수료를 뺀다', () => {
  const d = HubCore.deals([row('nx:gf_piece_taste', '미식의 조각', 240, 200, 290), row('nx:gf_soul_demeter', '데메테르의 영혼석', 18000, 16000, 23000, 129), row('GOLD_BLOCK', '금 블록', 43, 30, 55, 6000)]);
  const s = d.find(x => x.kind === 'soul');
  assert.equal(s.pay, 3600); assert.equal(s.get, 17460); assert.equal(s.gain, 13860);
  assert.equal(s.safe, 16000 * 0.97 - 15 * 290); assert.equal(s.sold, 43);
  const g = d.find(x => x.kind === 'swap');
  assert.equal(g.sell, '금 블록 5개'); assert.equal(Math.round(g.gain), Math.round(5 * 43 * 0.97 - 240));
  assert.equal(d[0], s); // 많이 남는 것부터
});
test('등급 올리기: 작물은 고급 27개, 물고기는 36개로 희귀 9개', () => {
  const d = HubCore.deals([row('GOLD_BLOCK', '금 블록', 40), row('nx:crop_lemon', '레몬', 1), row('nx:crop_lemon_silver_star', '레몬', 3), row('nx:crop_lemon_gold_star', '레몬', 16),
    row('nx:gf_stonefish_silver_star', '신선한 쑤기미', 5), row('nx:gf_stonefish_golden_star', '최상급 쑤기미', 35), row('nx:gf_elixir_dew_silver_star', '이슬의 비약', 90), row('nx:gf_elixir_dew_gold_star', '이슬의 비약', 120)], 0);
  assert.deepEqual(d.map(x => [x.buy, x.sell, x.gain]), [
    ['고급 쑤기미 36개 + 금 블록 1개', '희귀 쑤기미 9개', 315 - 220],
    ['고급 레몬 27개 + 금 블록 1개', '희귀 레몬 9개', 144 - 121],
    ['레몬 18개 + 금 블록 1개', '고급 레몬 9개', 27 - 58],
  ]);
});
test('거래가 부족한(값 0) 품목은 차익에서 뺀다', () => {
  assert.deepEqual(HubCore.deals([row('nx:gf_piece_taste', '미식의 조각', 240), row('nx:gf_soul_demeter', '데메테르의 영혼석', 0)]), []);
});
test('인챈트 북: 한 가지 인챈트만 든 책을 모으고 합치기 값을 견준다', () => {
  const v = (options, avgPrice, tradeCount) => ({ options, avgPrice, minPrice: avgPrice - 100, maxPrice: avgPrice + 100, tradeCount });
  const b = HubCore.books([{ namespace: 'ENCHANTED_BOOK', variants: [v('효율 V', 4500, 21), v('효율 V', 4875, 21), v('효율 IV', 3000, 19), v('효율 IV, 내구성 III', 9000, 3), v('섬세한 손길', 0, 8), v('내구성 III', 6500, 107), v('내구성 II', 1000, 2)] }]);
  assert.deepEqual(b.map(x => x.name), ['내구성 III', '효율 V', '효율 IV', '섬세한 손길', '내구성 II']);
  const e = b.find(x => x.name === '효율 V');
  assert.deepEqual([e.base, e.lv, e.avg, e.min, e.max, e.trades], ['효율', 5, 4688, 4400, 4975, 42]);
  assert.equal(b.find(x => x.name === '섬세한 손길').avg, null);
  assert.deepEqual(HubCore.merges(b).map(x => [x.from.name, x.to.name, x.gain]), [['내구성 II', '내구성 III', 4500], ['효율 IV', '효율 V', -1312]]);
});
test('자료: 뽑기 책은 39종, 직업은 여섯', () => {
  assert.equal(HUB.GACHA.reduce((n, g) => n + g[1].length, 0), 39);
  assert.equal(Object.keys(HUB.TRADE).length, 6); assert.equal(HUB.BENCH.length, 10);
});
test('거래소 품목을 직업 재료와 등급으로 묶는다', () => {
  const g = HubCore.grades([row('nx:crop_lemon_gold_star', '레몬', 16), row('nx:crop_lemon', '레몬', 1), row('nx:gf_trout_golden_star', '최상급 송어', 40), row('nx:gf_trout_silver_star', '신선한 송어', 5), row('nx:gf_trout', '송어', 2),
    row('nx:gf_mineral_pure_copper', '순수한 구리', 30), row('nx:gf_mineral_alchemized_copper', '연금된 구리', 6), row('nx:cherry_heartwood_gold_star', '벚나무 심재', 27), row('nx:gf_dish_trout', '송어 버터구이', 99), row('nx:gf_piece_sea', '바다의 조각', 400)]);
  assert.deepEqual(Object.keys(g).sort(), ['구리', '레몬', '벚나무 심재', '송어']);
  assert.deepEqual(g.송어.g.map(i => i && i.avgPrice), [2, 5, 40]); assert.equal(g.송어.kind, 'fish');
  assert.deepEqual(g.구리.g.map(i => i && i.avgPrice), [null, 6, 30]);
  assert.deepEqual(g.레몬.g.map(i => i && i.avgPrice), [1, null, 16]);
});
test('어디에 팔지: 거래소는 수수료를 빼고 견준다', () => {
  const a = HubCore.sell(15, row('x', '레몬', 16, 5, 17, 300));
  assert.deepEqual([a.where, a.net, a.best, a.day], ['거래소', 15.52, 15.52, 100]); assert.ok(Math.abs(a.gap - 0.52) < 1e-9);
  assert.equal(HubCore.sell(30, row('x', '송어', 30)).where, '상점'); // 수수료를 빼면 29.1
  const none = HubCore.sell(13, row('x', '심재', 0));
  assert.deepEqual([none.where, none.net, none.best, none.gap], ['상점', null, 13, null]);
  assert.equal(HubCore.sell(13, null).best, 13);
});
test('10분에 얻은 개수로 1시간 수입을 낸다', () => {
  const rows = [HubCore.sell(1, null), HubCore.sell(3, row('x', 'a', 10)), HubCore.sell(15, row('x', 'a', 20))];
  const r = HubCore.income([100, 10, 5], rows);
  assert.equal(r.shop, (100 + 30 + 75) * 6); assert.equal(Math.round(r.market), Math.round((97 + 97) * 6)); assert.equal(Math.round(r.best), Math.round((100 + 97 + 97) * 6));
});
test('네 직업 자료: 상점표 품목 수', () => {
  const n = k => Object.keys(HUB.GATHER[k].shop).length;
  assert.deepEqual([n('farmer'), n('fisher'), n('carpenter'), n('miner')], [12, 23, 7, 6]);
  assert.ok('짙은 참나무 심재' in HUB.GATHER.carpenter.shop && '창백한 참나무 심재' in HUB.GATHER.carpenter.shop);
});
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
test('숙련도 표를 선으로 잇는다', () => {
  assert.deepEqual(HubCore.at(HUB.WORK.farmer.up, 60), [40.26, 47.87]); assert.deepEqual(HubCore.at(HUB.WORK.farmer.up, 99), [40.26, 47.87]);
  near(HubCore.at(HUB.WORK.fisher.up, 35)[0], 11.9); near(HubCore.at(HUB.WORK.miner.bake, 60).reduce((a, b) => a + b), 100);
  assert.deepEqual([1, 9, 10, 29, 30, 60].map(HubCore.tier), [1, 1, 2, 3, 4, 4]);
});
test('농부: 밭 200칸 한 번 수확과 등급 올리기', () => {
  const r = HubCore.farm(HUB.WORK.farmer, { cells: 200, green: true, lv: 30, plus: 0, share: [20, 10] }, [1, 3, 15]);
  near(r.count, 332); near(r.each, 0.7 + 0.6 + 1.5); near(r.income, 332 * 2.8); assert.equal(r.seeds, 100);
  const e = HubCore.farm(HUB.WORK.farmer, { cells: 100, green: false, lv: 30, plus: 12, share: [0, 0] }, [1, 3, 15]);
  near(e.bless, 100 * 0.219 * 2 * 1.3); near(e.count, 130 + e.bless); near(e.seeds, 78.1); // 12강: 축복 21.9%에 1~3개, 씨앗 +28.1%
  near(HubCore.farm(HUB.WORK.farmer, { cells: 1, lv: 1, plus: 20, share: [0, 0] }, [1, 3, 15]).bless, 0.4 * 3 * 1.3);
  const up = HubCore.lift(HUB.WORK.farmer.lift, [1, 3, 15.5], 43);
  near(up[0].gain, 27 - 18 - 43); near(up[1].gain, 139.5 - 81 - 43); assert.equal(HubCore.lift(HUB.WORK.fisher.lift, [1, 3, 30], null)[1].gain, null);
});
test('어부: 미끼 · 떡밥 · 강화가 시간과 마릿수를 바꾼다', () => {
  const F = HUB.WORK.fisher, bare = HubCore.fishing(F, { lv: 60, plus: 0, bait: 0, ground: 0, rest: 2 }, [1, 3, 30]);
  near(bare.wait, 17.5 * 0.7 * 0.687); near(bare.bite, 4.5 * 0.76 * 0.766); near(bare.twin, 0.284); near(bare.per, 2.3 * 1.284); near(bare.rare, 0.262);
  const full = HubCore.fishing(F, { lv: 60, plus: 20, bait: 3, ground: 3, rest: 2 }, [1, 3, 30]);
  near(full.wait, bare.wait * 0.85); near(full.bite, bare.bite * 0.88); near(full.rare, 0.793); near(full.twin, 0.424); near(full.bless, 1); near(full.per, 2.3 * 2.424);
  near(full.income, 3600 / full.cast * full.per * (0.793 * 30 + 0.207)); assert.ok(full.income > bare.income * 3);
  assert.equal(HubCore.fishing(F, { lv: 1, plus: 0, bait: 0, ground: 0, rest: 0 }, [1, 3, 30]).rod[0], '무쇠');
  assert.equal(Object.values(F.kinds).flat().length, 23); assert.ok(Object.values(F.kinds).flat().every(n => n in HUB.GATHER.fisher.shop));
});
test('목수: 숙련도 25 · 12강 짙은 참나무', () => {
  const r = HubCore.wood(HUB.WORK.carpenter, { lv: 25, plus: 12 }, '짙은 참나무', [1, 2, 17.5], 4.85);
  near(r.drop, 0.33); near(r.rare, 0.24); near(r.bless, 0.205); near(r.hearts, 0.33 * 1.205); near(r.each, 0.24 * 17.5 + 0.76);
  assert.ok(r.sellLog && r.open); // 원목 32개를 심재 1개로 바꾸는 것보다 원목을 파는 편이 낫다
  const top = HubCore.wood(HUB.WORK.carpenter, { lv: 40, plus: 20 }, '벚나무', [1, 2, 26], 0);
  near(top.rare, 0.38); near(top.bless, 0.72); near(top.drop, 0.444);
  assert.equal(HubCore.wood(HUB.WORK.carpenter, { lv: 5, plus: 0 }, '벚나무', [1, 2, 26], 0).open, false);
});
test('가공대: 사는 값과 만드는 값 가운데 싼 쪽으로 1개 재료비를 낸다', () => {
  const p = { '희귀 작물': 16, '희귀 물고기': 33, '희귀 심재': 16, '순수한 철': 87, '순수한 다이아몬드': 131, '순수한 구리': 31, '순수한 석탄': 48, '마력의 스튜': 3000 }, R = HubCore.bench(HUB.BENCH, n => p[n] ? { v: p[n] } : null), of = n => R.find(x => x.id === n);
  near(of('마력의 스튜').unit, (400 * 16 + 75 * 33) / 5); near(of('마력의 비약').unit, (240 * 16 + 20 * 87 + 7 * 131) / 4); assert.equal(of('인챈트 합성제 II').unit, null); // 원석 값을 모름
  near(of('옅은 주문 잉크').unit, (4 * 1775 + 480) / 10); assert.ok(of('옅은 주문 잉크').parts[0].make); assert.equal(of('마력의 스튜').market.v, 3000);
});
test('광부: 숙련도 30 화로 한 번', () => {
  const r = HubCore.smelt(HUB.WORK.miner, { lv: 30 }, '다이아몬드', [7, 13, 97], 654.75);
  near(r.out, 1.4 * 1.0443); assert.deepEqual([r.sec, r.batch, r.furnaces, r.need], [7, 6, 4, 1]);
  assert.deepEqual(r.merge, [true, true]); near(r.worth[1], 24.25); near(r.worth[0], 12.125);
  near(r.value, r.out * (0.072 * 12.125 + 0.425 * 24.25 + 0.503 * 97)); assert.ok(r.gain < 0); // 다이아몬드는 굽지 않고 파는 편이 낫다
  const b = HubCore.smelt(HUB.WORK.miner, { lv: 30, blocks: 64 }, '구리', [1, 2, 8], 14); assert.equal(b.runs, 21); near(b.minutes, 21 / 24 * 7 / 60); near(b.income, 21 * b.value);
  assert.equal(HubCore.smelt(HUB.WORK.miner, { lv: 1 }, '구리', [1, 2, 8], null).gain, null);
});
test('변동 시세: 범위 안 위치, 기록, 직전 대비', () => {
  const top = HubCore.band(110, 100), low = HubCore.band(81, 100), mid = HubCore.band(95, 100);
  assert.deepEqual([top.label, low.label, mid.label], ['상한가 근처', '하한가 근처', '중간']); near(mid.pos, 0.5); near(top.cap, 110); near(low.floor, 80);
  assert.equal(HubCore.band(112, 100).pos, 1);
  let log = [];
  log = HubCore.track(log, { at: '2026-12-30 09:00', v: { a: 100, b: 50 } });
  log = HubCore.track(log, { at: '2026-12-30 09:00', v: { a: 100, b: 50 } }); assert.equal(log.length, 1);
  log = HubCore.track(log, { at: '2026-12-30 10:00', v: { a: 100, b: 50 } }); assert.equal(log.length, 1); // 값이 그대로면 쌓지 않는다
  log = HubCore.track(log, { at: '2026-12-30 12:00', v: { a: 110, b: 50 } });
  log = HubCore.track(log, { at: '2026-12-30 06:00', v: { a: 90, b: 50 } }); assert.deepEqual(log.map(x => x.at.slice(11)), ['06:00', '09:00', '12:00']);
  const h = HubCore.history(log, 'a');
  assert.deepEqual([h.n, h.now, h.prev, h.diff, h.avg, h.min, h.max, h.atMax, h.atMin], [3, 110, 100, 10, 100, 90, 110, true, false]); near(h.rate, 10);
  assert.equal(HubCore.history(log, 'none').n, 0); assert.equal(HubCore.track(log, { at: '2026-12-31 00:00', v: { a: 1 } }, 2).length, 2);
});
test('요일 시세: 하루치 기록과 요일 평균', () => {
  const it = (namespace, name, avgPrice, volume) => ({ namespace, name, avgPrice, volume, currencyId: 'cookie' });
  const s = HubCore.daySnap([it('nx:crop_lemon_gold_star', '레몬', 16, 900), it('nx:crop_lemon', '레몬', 1, 50), it('nx:gf_trout_golden_star', '최상급 송어', 40, 10), it('x', '없음', 0, 5)], '2026-12-30T16:00:00.000Z');
  assert.equal(s.d, '2026-12-31'); assert.deepEqual(s.v, { '레몬 (희귀)': [16, 900], 레몬: [1, 50], '최상급 송어': [40, 10] }); // 한국 시각으로는 다음 날
  let log = HubCore.trackDay([], { d: '2026-12-30', v: {} }); log = HubCore.trackDay(log, { d: '2026-12-30', v: { a: [1, 1] } }); assert.equal(log.length, 1); assert.deepEqual(log[0].v, { a: [1, 1] });
  const one = HubCore.weekdays([{ d: '2026-12-30', v: 10 }]); assert.deepEqual([one.filled, one.hi, one.spread, one.days[2].avg], [1, null, null, 10]); // 2026-12-30은 수요일
  const w = HubCore.weekdays([{ d: '2026-12-28', v: 10 }, { d: '2027-01-04', v: 14 }, { d: '2027-01-02', v: 18 }]);
  assert.deepEqual([w.days[0].avg, w.days[0].n, w.days[5].avg, w.hi, w.lo, w.filled], [12, 2, 18, 5, 0, 2]); near(w.spread, 50);
});
test('요일 시세: 전일 대비 변동률로 하루 전 값을 되짚는다', () => {
  const items = [{ namespace: 'nx:gf_mineral_pure_copper', name: '순수한 구리', avgPrice: 30, avgChangePercent: -14.285714285714285, volume: 100, currencyId: 'cookie' }, { namespace: 'x', name: '금 블록', avgPrice: 43, avgChangePercent: 0, volume: 5, currencyId: 'cookie' }];
  const p = HubCore.prevSnap(items, '2026-12-30T01:00:00.000Z');
  assert.deepEqual([p.d, p.est, p.v['순수한 구리'][0], p.v['금 블록'][0]], ['2026-12-29', true, 35, 43]);
  const real = { d: '2026-12-29', v: { a: [1, 1] } };
  assert.equal(HubCore.trackDay([real], p)[0], real); assert.equal(HubCore.trackDay([p], real)[0], real); // 직접 받은 값이 이긴다
});
