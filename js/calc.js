/* 연금술사 계산식. 화면과 분리해 테스트할 수 있게 둔다. */
(function (root) {
  const D = root.ALCH;
  const tier = lv => lv >= 30 ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1;
  const stands = lv => D.stands.find(s => lv >= s[0])[1];

  // 커스텀 인챈트. list: 칸마다 '이름:단계'(빈 칸은 ''). 칸은 도구 강화 +5 · +10 · +15, 특수 칸은 +18에서 열린다
  // 같은 효과는 한 도구에 하나만 붙는다. 돌려주는 값은 {이름: 단계}
  const SLOT = [5, 10, 15, 18];
  function enchant(list, plus, table) {
    const on = {};
    (list || []).forEach((x, i) => { const [n, l] = String(x).split(':'), e = table[n]; if (e && plus >= SLOT[i] && !!e.special === (i === 3) && +l >= 1 && +l <= 5 && !on[n]) on[n] = +l; });
    return on;
  }
  const rate = (on, table, k = 'v') => n => on[n] ? table[n][k][on[n] - 1] / 100 : 0;

  // 숙련도 효과: 위키의 "한 레벨마다 붙는 값" 표를 누적
  function skill(lv) {
    let time = 0, up = 0, save = 0;
    for (let l = 1; l <= lv; l++) {
      time += l === 1 ? 33.57 : l < 10 ? 0 : l === 10 ? 23.93 : l <= 20 ? 1.2 : l <= 40 ? .265 : .085;
      up += l <= 10 ? .25 : l <= 20 ? .375 : l <= 30 ? .75 : l <= 40 ? 0 : l <= 50 ? .375 : .6;
      save += l <= 10 ? .05 : l <= 20 ? .1 : l <= 30 ? .15 : l <= 40 ? .3 : l <= 50 ? .5 : .9;
    }
    return { time: Math.min(time, 76.5) / 100, up: up / 100, save: Math.min(save, 13) / 100 };
  }

  // 시세가 없는 재료의 어림값을 플리마켓에 맞춘다. 심재는 시세가 있는 희귀 심재들의 가운데 값,
  // 순수한 광물은 시세가 있는 광물들이 어림값보다 비싼 만큼(가운데 값) 똑같이 올린다. 둘 이상 있어야 쓴다
  function guesses(mk) {
    const mid = a => { a = a.filter(v => v > 0).sort((x, y) => x - y); return a.length < 2 ? null : a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    const g = D.guess, wood = mid(D.woods.map(w => mk[w + ' 심재'])), up = mid(D.ores.map(n => mk['순수한 ' + n] / g.순수한[n])), pure = Object.assign({}, g.순수한);
    if (up) for (const n in pure) pure[n] = Math.round(pure[n] * up);
    return Object.assign({}, g, { 심재: wood || g.심재, 순수한: pure });
  }
  // 재료비. 재료마다 입력한 값 > 거래소 시세 > 어림값 순으로 쓴다. 어림값은 거래소 시세를 받았는데 그 재료만 없을 때 쓴다
  function cost(p, o) {
    const pr = o.prices || {}, mk = o.market || {}, mode = oreMode(p, o), parts = [], gs = guesses(mk);
    const add = (label, n, key, guess) => {
      const known = pr[key] ?? mk[key] ?? null, est = known == null && !!o.market && guess > 0;
      parts.push({ label, n, key, price: est ? guess : known, typed: pr[key] != null, est, floor: null });
    };
    if (p.wood) add((p.name === '활력' ? '' : '희귀 ') + p.wood + ' 심재', p.woodN, p.wood + ' 심재', gs.심재);
    if (p.ore) add(mode + ' ' + p.ore, p.oreN * { 순수한: 1, 연금된: 3, 강화된: 6 }[mode], mode + ' ' + p.ore, gs[mode][p.ore]);
    p.extra.forEach(([n, c]) => add(n, c, n));
    add('물병', 1, '물병');
    if (parts.every(x => x.price != null)) return { value: parts.reduce((t, x) => t + x.n * x.price, 0), from: parts.every(x => x.typed) ? '입력' : parts.some(x => x.est) ? '어림' : '시세', parts };
    return { value: null, from: '없음', parts };
  }
  function oreMode(p, o) {
    if (p.pureOnly) return '순수한';
    const m = o.ore || '순수한';
    return m === '강화된' && p.midOnly ? '연금된' : m;
  }

  function grades(p, o, sk, add, stone) {
    if (p.sure && oreMode(p, o) === '순수한') return [0, 0, 1];
    const g = D.grade, q = g.toRare[tier(o.lv)];
    const u = Math.min(.9, sk.up + D.pestle[o.plus][0] / 100 + (o.bookUp || 0) / 100);
    let n = 1 - g.high - g.rare, a = g.high, r = g.rare;
    r += n * q; n *= 1 - q;
    [n, a, r] = [n * (1 - u), a * (1 - u) + n * u, r + a * u];
    if (add) { const s = n + a, k = Math.max(0, (s - add) / s); n *= k; a *= k; r = 1 - n - a; }
    if (stone) [n, a, r] = [n * (1 - stone), a * (1 - stone) + n * stone, r + a * stone];
    return [n, a, r];
  }

  // o: {lv, plus, powder, thoth, stone, fever, thirst, twin, ore, bookTime, bookUp, bookSave, prices, thothCost, sell(이름) → [일반,고급,희귀]}
  function profit(p, o) {
    if (o.lv < p.lv) return { locked: true };
    const sk = skill(o.lv), t = tier(o.lv), pe = D.pestle[o.plus];
    const sure = p.sure && oreMode(p, o) === '순수한';
    let kinds = 0;
    if (o.powder && p.wood && p.name !== '활력') kinds++;
    if (o.powder && p.ore && oreMode(p, o) === '순수한') kinds++;
    const thoth = !!o.thoth && !sure;
    // enchOn을 주면 칸과 상관없이 그 인챈트가 붙은 것으로 본다 (비교표). 콤보는 늘 10으로 가득 찼다고 본다
    const en = rate(o.enchOn || enchant(o.ench, o.plus, D.enchant), D.enchant);
    // 초 단위 올림은 인챈트 전 시간에만 한다. 인챈트까지 올림하면 낮은 단계의 효과가 0으로 사라진다
    const long = Math.ceil(D.seconds[p.kind] * (1 - sk.time) * (1 - .05 * kinds) * (o.thirst ? .955 : 1) * (1 - (o.bookTime || 0) / 100) - 1e-9) * (1 - en('지혜의 선물')) * (1 - 10 * en('멈추지 않는 증류'));
    const sec = Math.max(5, long), up = o.stone && pe[3] ? pe[4] / Math.max(pe[5], pe[7] / 3 * 60) : 0; // up: 현자의 돌이 켜져 있는 시간 비율. 마나 자연 회복(분당 3)으로 쓸 수 있는 만큼만
    const fast = Math.max(5, long * (1 - en('현자의 깨달음'))), calm = (1 - up) / sec, quick = up / fast;
    // 바로 완성된 비약은 시간이 안 들고, 쌍둥이 플라스크는 대기열의 한 병을 함께 끝낸다
    const made = 3600 * (calm + quick) / (1 - en('고운 가루')) * (1 + en('쌍둥이 플라스크')) * (+o.stands > 0 ? +o.stands : stands(o.lv)); // 제작대 수를 직접 넣었으면 그 수로
    const add = .05 * kinds + (thoth ? D.thothRare : 0);
    let dist = grades(p, o, sk, add, 0);
    if (up && !sure) {
      const on = grades(p, o, sk, add, pe[3] / 100), part = quick / (calm + quick); // 만든 것 중 현자의 돌이 켜져 있을 때 만든 비율
      dist = dist.map((x, i) => x * (1 - part) + on[i] * part);
    }
    const twin = o.twin ? D.twin[t] : 0, bless = (pe[1] / 100 + en('지혜의 부름')) * (o.fever ? 1.2 : 1);
    const glow = dist[2] * en('영롱한 빛깔'), out = 1 + twin + bless + glow; // glow: 희귀가 나올 때 하나 더
    const asked = o.sell ? o.sell(p.name) : null, sell = asked === false ? null : asked || p.price; // false: 그곳에서 팔 수 없음
    const c = cost(p, o), save = Math.min(1, sk.save + (o.bookSave || 0) / 100);
    // grade(0 일반, 1 고급, 2 희귀)를 주면 나온 것이 모두 그 등급이라고 치고 판다. 나올 수 없는 등급이면 none
    const g = o.grade ?? null, none = g != null && !(dist[g] > 1e-9);
    const avg = none || !sell ? null : g != null ? (sell[g] > 0 ? sell[g] : null) : dist.every((x, i) => x < 1e-9 || sell[i] > 0) ? (sell.reduce((s, v, i) => s + v * dist[i], 0) * (1 + twin + bless) + (glow && sell[2] * glow)) / out : null;
    const thothHour = thoth ? 6 * (o.thothCost == null ? D.thothCost : o.thothCost) : 0;
    const res = { sec, made, kinds, out, dist, none, avg, cost: c, spend: c.value == null ? null : c.value * (1 - save), sure, thoth, thothHour,
      exp: D.expPer[p.kind] * (1 + twin + bless) };
    if (res.spend != null) res.unit = (res.spend + thothHour / made) / out; // 1병 원가: 아낀 재료와 덤으로 나온 병까지 나눈 값
    if (avg != null) {
      res.revenue = avg * out;
      res.maxCost = (res.revenue - thothHour / made) / (1 - save);
      if (res.spend != null) { res.per = res.revenue - res.spend - thothHour / made; res.hour = res.per * made; }
    }
    return res;
  }

  // 강화 기대값. 하락하면 아래 단계의 연속 실패 횟수는 0부터 다시 센다고 본다.
  // protect: true/false 또는 단계마다 보호의 돌을 쓰는지 담은 배열
  function enhanceStep(protect) {
    const E = [];
    D.enhance.forEach(([ok, cookie, drop, pity], i) => {
      const on = Array.isArray(protect) ? protect[i] : protect, p = ok / 100, d = on ? 0 : drop / 100;
      const unit = { tries: 1, cookie, stone: on && drop ? 1 : 0 }, sum = {};
      for (const k of ['tries', 'cookie', 'stone']) {
        const lower = i ? (E[i - 1] || {})[k] || 0 : 0;
        // x = a + b·E0 형태로 연속 실패 상태를 뒤에서부터 접는다
        if (pity) {
          let a = k === 'stone' ? 0 : unit[k], b = 0; // 확정 시도에는 보호의 돌이 쓰이지 않는다
          for (let f = pity - 1; f >= 0; f--) { a = unit[k] + (1 - p) * (d * lower + (1 - d) * a); b = (1 - p) * (d + (1 - d) * b); }
          sum[k] = a / (1 - b);
        } else sum[k] = (unit[k] + (1 - p) * d * lower) / p;
      }
      E.push(sum);
    });
    return E;
  }
  // essence: 정수 1개 값
  function enhanceCost(from, to, protect, essence, stonePrice) {
    const s = enhanceStep(protect).slice(from, to).reduce((a, x) => ({ tries: a.tries + x.tries, cookie: a.cookie + x.cookie, stone: a.stone + x.stone }), { tries: 0, cookie: 0, stone: 0 });
    s.total = s.cookie + s.tries * essence + s.stone * stonePrice;
    return s;
  }

  // 단계마다 보호의 돌을 쓰는 쪽과 안 쓰는 쪽 중 싼 쪽을 고른다. 아래 단계가 쌀수록 위 단계도 싸므로 아래부터 정하면 된다
  function enhanceGuard(essence, stonePrice) {
    const g = D.enhance.map(() => false);
    D.enhance.forEach(([, , drop], i) => {
      if (!drop) return;
      const total = on => { g[i] = on; const x = enhanceStep(g)[i]; return x.cookie + x.tries * essence + x.stone * stonePrice; };
      g[i] = total(true) < total(false);
    });
    return g;
  }
  // 보호의 돌을 어느 단계부터 쓸지: 하락이 있는 단계마다 돌 없이 · 돌 쓰고 올리는 평균 비용과, 돌 값이 얼마 이하면 이득인지
  function enhanceGuardPlan(essence, stonePrice) {
    const guard = enhanceGuard(essence, stonePrice), rows = [];
    D.enhance.forEach(([ok, , drop], i) => {
      if (!drop) return;
      const at = on => { const g = guard.slice(); g[i] = on; return enhanceStep(g)[i]; }, cost = x => x.cookie + x.tries * essence + x.stone * stonePrice;
      const a = at(false), b = at(true), off = cost(a), on = cost(b);
      rows.push({ i, ok, drop, off, on, save: off - on, stones: b.stone, even: b.stone > a.stone ? stonePrice + (off - on) / (b.stone - a.stone) : null, use: guard[i] });
    });
    return { guard, rows, first: guard.indexOf(true) };
  }
  // 정수 1개에 드는 재료. 제작 성공률이 50%라 평균 2번 만든다
  const ESSENCE = { piece: 10, soul: 2, emerald: 10, cookie: 3000 };
  // 운에 따른 총비용: 여러 번 굴려 절반 · 열에 아홉이 들어오는 값을 잰다. 너무 오래 걸리는 단계는 null
  function enhanceLuck(from, to, guard, craft, stonePrice) {
    const avg = enhanceCost(from, to, guard, 0, 0).tries, runs = Math.min(4000, Math.floor(2e6 / avg));
    if (runs < 300) return null;
    let seed = 20261228; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const all = [];
    for (let r = 0; r < runs; r++) {
      let sum = 0;
      for (let l = from, f = 0; l < to;) {
        const [ok, cookie, drop, pity] = D.enhance[l], sure = pity && f >= pity, on = drop && guard[l] && !sure;
        sum += cookie + (on ? stonePrice : 0); do sum += craft; while (rnd() < .5);
        if (sure || rnd() * 100 < ok) { l++; f = 0; } else if (!on && rnd() * 100 < drop) { l--; f = 0; } else f++;
      }
      all.push(sum);
    }
    all.sort((a, b) => a - b);
    return { half: all[Math.floor(runs * .5)], most: all[Math.floor(runs * .9)], mean: all.reduce((a, b) => a + b) / runs };
  }

  function levelPlan(p, o, from, to, bonus, job) {
    const run = job ? job.profit : profit, table = job ? job.exp : D.exp;
    let hours = 0, made = 0, net = 0, known = true, need = 0;
    for (let l = from; l < to; l++) {
      const r = run(p, Object.assign({}, o, { lv: l }));
      if (r.locked) return { locked: l };
      const n = table[l - 1] / (r.exp * (1 + bonus / 100));
      need += table[l - 1]; made += n; hours += n / r.made;
      if (r.per == null) known = false; else net += n * r.per;
    }
    return { hours, made, need, net: known ? net : null };
  }
  // 만드는 시간. 작업대마다 한 개씩 차례로 만들므로 가장 많이 맡은 작업대가 끝나는 때가 전체가 끝나는 때다
  const SLOTS = [[60, 9], [55, 8], [50, 7], [40, 6], [30, 5], [20, 4], [5, 3], [1, 2]], PER_JOB = [0, 1, 3, 4, 6];
  const PREP = [0, [1.5, 1], [1.38, 2], [1.16, 3], [.75, 4]]; // 차수별 손질 · 분쇄: [한 개 초, 한 번에 개수]
  function timing(r, lv, stands, count) {
    const each = 3600 * stands / r.made, slots = SLOTS.find(x => lv >= x[0])[1] * PER_JOB[tier(lv)], [slow, batch] = PREP[tier(lv)], sec = slow * (1 - (r.handy || 0)), pieces = count * (r.kinds || 0);
    return { each, total: Math.ceil(count / stands) * each, full: slots * stands, fullSec: slots * each, hour: Math.floor(3600 / each) * stands,
      pieces, prepMin: Math.ceil(pieces / batch) * sec, prepMax: pieces * sec };
  }
  root.Calc = { guesses, SLOT, enchant, rate, timing, tier, stands, skill, cost, oreMode, profit, enhanceStep, enhanceCost, enhanceGuard, enhanceGuardPlan, enhanceLuck, ESSENCE, levelPlan };
})(typeof window === 'undefined' ? globalThis : window);
