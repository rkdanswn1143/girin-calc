/* 알림판 · 차익 · 인챈트 북 계산. 화면과 떨어져 있어 node로 시험한다 */
(function (root) {
  const KST = 9 * 36e5, H3 = 3 * 36e5, DAY = 24 * 36e5;
  // 다음 초기화 시각(at)과 지금 구간의 이름(key). 구간이 바뀌면 체크한 것이 풀린다
  function clock(now) {
    const k = new Date(now + KST), y = k.getUTCFullYear(), m = k.getUTCMonth(), d = k.getUTCDate(), days = Math.floor((now + KST) / DAY);
    return {
      three: { at: (Math.floor((now + KST) / H3) + 1) * H3 - KST, key: 't' + Math.floor((now + KST) / H3) },
      day: { at: Date.UTC(y, m, d + 1) - KST, key: 'd' + days },
      week: { at: Date.UTC(y, m, d + ((8 - k.getUTCDay()) % 7 || 7)) - KST, key: 'w' + Math.floor((days + 3) / 7) },
      month: { at: Date.UTC(y, m + 1, 1) - KST, key: 'm' + (y * 12 + m) },
    };
  }
  function left(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${m}분 ${String(s % 60).padStart(2, '0')}초`;
  }
  function trade(t, tier) {
    const [kinds, common, fine, cookies] = t.day[tier - 1];
    return { kinds, common, fine, cookies, boxes: kinds * (common + fine), items: kinds * (common + fine) * 3, rare: t.rare };
  }

  const SIX = [['요리사', 'taste', 'demeter'], ['광부', 'lava', 'volkan'], ['농부', 'earth', 'gaia'], ['목수', 'grass', 'kodama'], ['어부', 'sea', 'triton'], ['연금술사', 'element', 'thoth']];
  const SWAP = [['GOLD_BLOCK', 5], ['POTATO', 192], ['CARROT', 192], ['WHEAT', 192], ['BEETROOT', 192], ['SUGAR_CANE', 192], ['SWEET_BERRIES', 144], ['PUMPKIN', 48], ['SUGAR', 192], ['MELON_SLICE', 192], ['COCOA_BEANS', 96], ['GLOW_BERRIES', 96], ['HONEY_BOTTLE', 16], ['DRIED_KELP', 144], ['BONE_MEAL', 144]];
  // 거래소에서 사서 바꾼 뒤 다시 팔 때 남는 돈. pay/get은 평균 시세, safe는 비싸게 사서 싸게 판 경우
  function deals(items, fee = 3) {
    const by = {}, out = [], keep = 1 - fee / 100, ok = i => i && i.avgPrice > 0;
    for (const i of items) if (i.currencyId === 'cookie') by[i.namespace] = i;
    const add = (kind, job, buy, sell, pay, get, payHigh, getLow, limit, sold) => out.push({ kind, job, buy, sell, pay, get, gain: get - pay, safe: getLow - payHigh, limit, sold });
    for (const [job, p, s] of SIX) {
      const piece = by['nx:gf_piece_' + p], soul = by['nx:gf_soul_' + s];
      if (!ok(piece)) continue;
      if (ok(soul)) add('soul', job, `${piece.name} 15개`, `${soul.name} 1개`, 15 * piece.avgPrice, soul.avgPrice * keep, 15 * piece.maxPrice, soul.minPrice * keep, '한 주 10회', soul.volume / 3);
      for (const [id, n] of SWAP) if (ok(by[id])) add('swap', job, `${piece.name} 1개`, `${by[id].name} ${n}개`, piece.avgPrice, n * by[id].avgPrice * keep, piece.maxPrice, n * by[id].minPrice * keep, '', by[id].volume / 3 / n);
    }
    const block = by.GOLD_BLOCK, fam = {};
    for (const i of items) {
      const m = /^(nx:(crop|gf)_.+?)_(silver|gold|golden)_star$/.exec(i.namespace);
      if (m && (m[2] === 'crop' || /^(최상급|신선한) /.test(i.name))) (fam[m[1]] = fam[m[1]] || { fish: m[2] === 'gf' })[m[3] === 'silver' ? 1 : 2] = i;
    }
    if (ok(block)) for (const [base, f] of Object.entries(fam)) {
      const g = [by[base], f[1], f[2]], name = (f[2] || f[1]).name.replace(/^(최상급|신선한) /, ''), n = f.fish ? 36 : 27;
      if (ok(g[0]) && ok(g[1])) add('grade', '', `${name} 18개 + 금 블록 1개`, `고급 ${name} 9개`, 18 * g[0].avgPrice + block.avgPrice, 9 * g[1].avgPrice * keep, 18 * g[0].maxPrice + block.maxPrice, 9 * g[1].minPrice * keep, '', g[1].volume / 3 / 9);
      if (ok(g[1]) && ok(g[2])) add('grade', '', `고급 ${name} ${n}개 + 금 블록 1개`, `희귀 ${name} 9개`, n * g[1].avgPrice + block.avgPrice, 9 * g[2].avgPrice * keep, n * g[1].maxPrice + block.maxPrice, 9 * g[2].minPrice * keep, '', g[2].volume / 3 / 9);
    }
    return out.sort((a, b) => b.gain - a.gain);
  }

  const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
  // 인챈트가 하나만 든 책의 시세. 같은 책이 여러 줄로 오면 거래 수로 평균을 낸다
  function books(items) {
    const b = items.find(i => i.namespace === 'ENCHANTED_BOOK'), m = {};
    for (const v of (b && b.variants) || []) {
      if (!v.options || v.options.includes(',')) continue;
      const x = m[v.options] = m[v.options] || { name: v.options, sum: 0, n: 0, trades: 0, min: null, max: null };
      x.trades += v.tradeCount || 0;
      if (v.avgPrice > 0) { x.sum += v.avgPrice * v.tradeCount; x.n += v.tradeCount; x.min = x.min == null ? v.minPrice : Math.min(x.min, v.minPrice); x.max = Math.max(x.max || 0, v.maxPrice); }
    }
    return Object.values(m).map(x => {
      const p = /^(.*?)(?: (I|II|III|IV|V))?$/.exec(x.name);
      return { name: x.name, base: p[1], lv: ROMAN[p[2]] || 1, avg: x.n ? Math.round(x.sum / x.n) : null, min: x.min, max: x.max, trades: x.trades };
    }).sort((a, b) => b.trades - a.trades);
  }
  // 모루에서 같은 단계 2권을 합치면 다음 단계가 된다. 2권 값과 다음 단계 1권 값을 견준다
  function merges(list) {
    return list.filter(b => b.avg).map(b => { const up = list.find(u => u.base === b.base && u.lv === b.lv + 1 && u.avg); return up && { from: b, to: up, pay: 2 * b.avg, gain: up.avg - 2 * b.avg }; }).filter(Boolean).sort((a, b) => b.gain - a.gain);
  }
  // 거래소 품목을 직업 재료로 묶는다: 이름 → { kind: crop · fish · ore · wood, g: [일반, 고급, 희귀] }
  function grades(items) {
    const out = {}, fishBase = {}, put = (name, kind, g, i) => { (out[name] = out[name] || { kind, g: [null, null, null] }).g[g] = i; };
    for (const i of items) {
      if (i.currencyId !== 'cookie') continue;
      const id = i.namespace, star = /_(gold|golden)_star$/.test(id) ? 2 : /_silver_star$/.test(id) ? 1 : 0;
      const ore = /^nx:gf_mineral_(hardened|alchemized|pure)_/.exec(id), fish = /^(최상급|신선한) (.+)$/.exec(i.name);
      if (/^nx:crop_/.test(id)) put(i.name, 'crop', star, i);
      else if (ore) put(i.name.replace(/^\S+ /, ''), 'ore', { hardened: 0, alchemized: 1, pure: 2 }[ore[1]], i);
      else if (/_heartwood(_silver_star|_gold_star)?$/.test(id)) put(i.name, 'wood', star, i);
      else if (fish && /^nx:gf_/.test(id)) { put(fish[2], 'fish', star, i); fishBase[id.replace(/_(silver|golden|gold)_star$/, '')] = fish[2]; }
    }
    for (const i of items) if (fishBase[i.namespace] && i.currencyId === 'cookie') put(fishBase[i.namespace], 'fish', 0, i);
    return out;
  }
  // 한 품목을 어디에 팔지. shop: 상점가, m: 거래소 품목(없으면 null). 거래소 값은 수수료를 뺀다
  function sell(shop, m, fee = 3) {
    const net = m && m.avgPrice > 0 ? m.avgPrice * (1 - fee / 100) : null;
    return { shop, avg: net == null ? null : m.avgPrice, net, best: Math.max(shop || 0, net || 0), where: net != null && net > (shop || 0) ? '거래소' : '상점', gap: net == null ? null : net - (shop || 0), day: m ? (m.volume || 0) / 3 : 0 };
  }
  // 10분 동안 얻은 등급별 개수 → 1시간 수입 (상점에만, 거래소에만, 더 받는 곳에)
  function income(counts, rows) {
    const sum = f => counts.reduce((n, c, g) => n + (+c || 0) * 6 * f(rows[g]), 0);
    return { shop: sum(r => r.shop || 0), market: sum(r => r.net || 0), best: sum(r => r.best) };
  }
  // ---- 직업별 계산 (수치는 HUB.WORK) ----
  const tier = lv => lv >= 30 ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1;
  // 표 [[숙련도, 값...]]에서 숙련도에 맞는 줄을 곧은 선으로 이어 구한다
  function at(table, lv) {
    if (lv <= table[0][0]) return table[0].slice(1);
    for (let i = 1; i < table.length; i++) if (lv <= table[i][0]) { const a = table[i - 1], b = table[i], k = (lv - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); }
    return table[table.length - 1].slice(1);
  }
  // 등급 섞인 한 개의 값. share: [고급 %, 희귀 %], prices: [일반, 고급, 희귀]
  const blend = (share, prices) => { const b = (+share[0] || 0) / 100, c = (+share[1] || 0) / 100; return Math.max(0, 1 - b - c) * prices[0] + b * prices[1] + c * prices[2]; };
  // 금 블록으로 등급 올리기: 재료를 그냥 팔 때와 견준 차이
  function lift(steps, prices, gold) {
    return steps.map(([n, from, to]) => ({ n, from, to, keep: n * prices[from], made: 9 * prices[to], gold, gain: gold == null ? null : 9 * prices[to] - n * prices[from] - gold }));
  }
  // 농부: 밭 한 번 수확. 가이아의 축복 개수는 최대 개수까지 고르게 나온다고 본다
  function farm(W, o, prices) {
    const plus = Math.max(0, Math.min(20, o.plus | 0)), max = plus >= 20 ? 5 : plus >= 10 ? 3 : 1;
    const bless = plus ? W.bless[plus - 1] / 100 * (1 + max) / 2 * (1 + W.again) : 0;
    const count = o.cells * (W.yield + (o.green ? W.green : 0) + bless), each = blend(o.share, prices);
    return { count, each, income: count * each, bless: o.cells * bless, seeds: o.cells * Math.min(1, W.seed + (plus ? W.seedUp[plus - 1] / 100 : 0)), up: at(W.up, o.lv) };
  }
  // 어부: 한 번 던지는 시간과 1시간. 낚싯대 · 숙련도 · 미끼의 시간 단축은 곱해서 적용한다고 본다
  // o: {lv, plus, bait(0 없음 ~ 3 최상급), ground(0 없음 ~ 3 칠색), rest}, prices: 그 미끼로 낚이는 어종의 평균 [일반, 고급, 희귀]
  function fishing(W, o, prices) {
    const rod = W.rods[tier(o.lv) - 1], up = at(W.up, o.lv), bait = W.bait[o.bait | 0], ground = W.ground[o.ground | 0], plus = Math.max(0, Math.min(20, o.plus | 0));
    const wait = W.wait * (1 - rod[1] / 100) * (1 - up[0] / 100) * (1 - bait[2] / 100), bite = W.bite * (1 - rod[2] / 100) * (1 - up[1] / 100) * (1 - bait[3] / 100), cast = wait + bite + o.rest;
    const twin = (W.twinBase + ground[1] + up[2]) / 100, bless = plus ? W.bless[plus - 1] / 100 * (plus >= 20 ? 2 : 1) : 0, rare = Math.min(1, (rod[3] + bait[1]) / 100);
    const per = W.fish * (1 + twin + bless), casts = 3600 / cast, each = rare * prices[2] + (1 - rare) * prices[0];
    return { rod, bait, ground, wait, bite, rest: o.rest, cast, casts, per, fish: casts * per, rareFish: casts * per * rare, rare, each, income: casts * per * each, twin, bless };
  }
  // 목수: 원목 한 칸에서 나오는 심재. 고급 등급은 일반 값으로 쳐서 낮게 잡는다
  function wood(W, o, tree, prices, log) {
    const t = tier(o.lv), axe = W.axe[t - 1], drop = (axe[1] + W.perLv * o.lv) / 100;
    const rare = (t === 4 ? axe[2] + (W.rareTop - axe[2]) * Math.max(0, Math.min(1, (o.lv - 30) / 10)) : axe[2]) / 100;
    const b = o.plus > 0 ? W.bless[o.plus - 1][W.group[tree]] / 100 * (o.plus >= 20 ? 1.5 : 1) : 0;
    const hearts = drop * (1 + b), each = rare * prices[2] + (1 - rare) * prices[0], swap = each / W.swap;
    return { axe, drop, rare, bless: b, hearts, each, perLog: hearts * each, swap, log, logBest: Math.max(swap, log || 0), sellLog: (log || 0) > swap, open: o.lv >= (W.open[tree] || 1) };
  }
  // 광부: 화로 한 번. 낮은 등급은 팔기와 합치기(강화 2 → 연금 1, 연금 4 → 순수 1) 중 나은 쪽으로 친다
  function smelt(W, o, ore, prices, block) {
    const t = tier(o.lv), [sec, batch, furnaces] = W.tiers[t - 1], dist = at(W.bake, o.lv).map(v => v / 100), extra = at(W.up, o.lv)[1] / 100;
    const mid = Math.max(prices[1], prices[2] / 4), low = Math.max(prices[0], mid / 2), worth = [low, mid, prices[2]];
    const out = (1 + W.twin) * (1 + extra), value = out * dist.reduce((n, d, i) => n + d * worth[i], 0), need = W.need[ore], cost = block == null ? null : need * block;
    const runs = Math.floor((o.blocks || 0) / need), minutes = runs / (batch * furnaces) * sec / 60; // 가진 블록으로 굽는 횟수와 걸리는 시간
    return { tier: t, sec, batch, furnaces, dist, extra, out, worth, merge: [prices[0] < mid / 2, prices[1] < prices[2] / 4], value, need, cost, gain: cost == null ? null : value - cost, runs, minutes, income: runs * value };
  }
  // 가공대: 한 개를 만드는 재료비. price(재료)는 {v, est} 또는 null, 마력의 스튜 · 비약은 사는 값과 만드는 값 가운데 싼 쪽을 쓴다
  function bench(list, price) {
    const made = {};
    return list.map(([name, id, mats, n, sec]) => {
      const parts = mats.map(([m, c]) => { const buy = price(m), make = made[m], p = make && (!buy || make.v < buy.v) ? Object.assign({ make: true }, make) : buy; return { m, c, v: p && p.v, est: !!(p && p.est), make: !!(p && p.make) }; });
      const unit = parts.every(x => x.v != null) ? parts.reduce((t, x) => t + x.c * x.v, 0) / n : null, est = parts.some(x => x.est);
      if (unit != null) made[id] = { v: unit, est };
      return { name, id, parts, n, sec, unit, est, market: price(id) };
    });
  }
  // ---- 상점 변동 시세 기록 (요리사 · 연금술사) ----
  // 상점 값은 기준가의 -20% ~ +10% 안에서 움직인다. 지금 값이 그 범위의 어디쯤인지
  function band(price, base, low = -20, high = 10) {
    const pct = (price / base - 1) * 100, pos = Math.max(0, Math.min(1, (pct - low) / (high - low)));
    return { pct, pos, floor: base * (1 + low / 100), cap: base * (1 + high / 100), label: pos >= 0.85 ? '상한가 근처' : pos <= 0.15 ? '하한가 근처' : pos >= 0.6 ? '높은 편' : pos <= 0.4 ? '낮은 편' : '중간' };
  }
  // 받은 시세를 기록에 더한다. 같은 시각이면 덮어쓰고, 값이 하나도 안 바뀌었으면 더하지 않는다
  function track(log, snap, keep = 96) {
    const out = log.filter(x => x.at !== snap.at).concat([snap]).sort((a, b) => a.at < b.at ? -1 : 1), i = out.indexOf(snap), prev = out[i - 1];
    if (prev && Object.keys(snap.v).every(k => prev.v[k] === snap.v[k]) && Object.keys(prev.v).length === Object.keys(snap.v).length) out.splice(i, 1);
    return out.slice(-keep);
  }
  // 한 품목의 기록: 직전 값과 차이, 평균, 최저 · 최고
  function history(log, key) {
    const s = log.filter(x => x.v[key] > 0).map(x => ({ at: x.at, v: x.v[key] }));
    if (!s.length) return { n: 0, series: [] };
    const now = s[s.length - 1], prev = s[s.length - 2] || null, vs = s.map(x => x.v), min = Math.min(...vs), max = Math.max(...vs);
    return { n: s.length, series: s, now: now.v, prev: prev && prev.v, prevAt: prev && prev.at, diff: prev ? now.v - prev.v : null, rate: prev ? (now.v / prev.v - 1) * 100 : null, avg: vs.reduce((a, b) => a + b) / vs.length, min, max, atMax: s.length > 2 && now.v >= max, atMin: s.length > 2 && now.v <= min };
  }
  // ---- 요일별 시세 ----
  // 거래소 품목 이름. 등급이 이름에 없으면 붙인다
  const label = i => i.name + (/^(최상급|신선한|순수한|연금된|강화된) /.test(i.name) ? '' : /_gold(en)?_star$/.test(i.namespace) ? ' (희귀)' : /_silver_star$/.test(i.namespace) ? ' (고급)' : '');
  // 거래소 시세 하루치: 한국 날짜와 {이름: [평균값, 사흘 거래량]}
  function daySnap(items, at) {
    const v = {}; for (const i of items) if (i.avgPrice > 0 && i.currencyId === 'cookie') { const k = label(i); if (!v[k] || v[k][1] < (i.volume || 0)) v[k] = [i.avgPrice, i.volume || 0]; }
    return { d: new Date(new Date(at).getTime() + 9 * 3600000).toISOString().slice(0, 10), v };
  }
  // 서버가 주는 전일 대비 변동률로 하루 전 평균을 되짚는다 (est: 직접 받은 값이 아니라는 표시)
  function prevSnap(items, at) {
    const now = daySnap(items, at), v = {};
    for (const i of items) if (i.avgPrice > 0 && i.currencyId === 'cookie') { const k = label(i); if (now.v[k] && now.v[k][1] === (i.volume || 0)) v[k] = [Math.round(i.avgPrice / (1 + (i.avgChangePercent || 0) / 100) * 10) / 10, 0]; }
    return { d: new Date(new Date(now.d + 'T00:00:00Z').getTime() - 86400000).toISOString().slice(0, 10), v, est: true };
  }
  // 하루에 하나, 그날 마지막 값. 되짚은 값은 직접 받은 값을 덮어쓰지 않는다
  const trackDay = (log, snap, keep = 70) => snap.est && log.some(x => x.d === snap.d && !x.est) ? log : log.filter(x => x.d !== snap.d).concat([snap]).sort((a, b) => a.d < b.d ? -1 : 1).slice(-keep);
  // 날짜별 값 → 요일별 평균 (월요일이 0). 요일이 둘 이상 쌓여야 비싼 요일과 싼 요일을 말한다
  function weekdays(points) {
    const days = Array.from({ length: 7 }, () => ({ n: 0, sum: 0 }));
    for (const p of points) { const w = (new Date(p.d + 'T00:00:00Z').getUTCDay() + 6) % 7; days[w].n++; days[w].sum += p.v; }
    const out = days.map(x => x.n ? { n: x.n, avg: x.sum / x.n } : null), have = out.map((x, i) => x && i).filter(x => x !== null);
    const hi = have.length > 1 ? have.reduce((a, b) => out[b].avg > out[a].avg ? b : a) : null, lo = have.length > 1 ? have.reduce((a, b) => out[b].avg < out[a].avg ? b : a) : null;
    return { days: out, n: points.length, filled: have.length, mean: points.length ? points.reduce((a, p) => a + p.v, 0) / points.length : null, hi, lo, spread: hi == null || out[lo].avg <= 0 ? null : (out[hi].avg / out[lo].avg - 1) * 100 };
  }
  // 아이템 그림 주소. 기린월드 주소가 아니면 쓰지 않는다
  const pic = u => /^https:\/\/giraffemc\.com\/api\/prices\/icon\//.test(u || '') ? u : '';
  root.HubCore = { pic, clock, left, trade, deals, books, merges, grades, sell, income, tier, at, blend, lift, farm, fishing, wood, smelt, bench, band, track, history, label, daySnap, prevSnap, trackDay, weekdays };
})(typeof window === 'undefined' ? globalThis : window);
