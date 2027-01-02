/* 요리사 계산식 */
(function (root) {
  const D = root.COOK, C = root.Calc;
  const stands = lv => D.stands.find(s => lv >= s[0])[1];
  function skill(lv) {
    let time = 0, up = 0, save = 0;
    for (let l = 1; l <= lv; l++) {
      time += l < 10 ? .1 : l === 10 ? 38.1 : l <= 20 ? .15 : l <= 40 ? .075 : .3;
      up += l <= 10 ? .25 : l <= 20 ? .375 : l <= 30 ? .75 : l <= 40 ? .2 : l <= 50 ? 1.24 : .62;
      save += l < 10 ? .378 : l === 10 ? .8 : l <= 20 ? .08 : l <= 30 ? .1 : l <= 40 ? 0 : l <= 50 ? .5 : .9;
    }
    return { time: Math.min(time, 48) / 100, up: up / 100, save: Math.min(save, 13) / 100 };
  }
  const rareFish = (p, o) => p.kind !== 's1' || o.fish1 !== '고급';

  // 입력한 값 > 거래소 시세 > 어림값(거래소 시세를 받았는데 그 재료만 없을 때) 순으로 쓴다. 다 없으면 물고기 · 작물은 상점 매입가(하한), 바닐라 재료는 0으로 둔다
  function cost(p, o) {
    const pr = o.prices || {}, mk = o.market || {}, g = rareFish(p, o) ? '희귀' : '고급';
    const row = (label, n, floor, guess) => {
      const known = pr[label] ?? mk[label] ?? null, est = known == null && !!o.market && guess > 0;
      return { label, n, key: label, price: est ? guess : known, typed: pr[label] != null, est, floor };
    };
    const parts = [...p.fish.map(([n, c]) => row(`${g} ${n}`, c, D.floor[g + '물고기'], D.guess[g + '물고기'])), ...p.crops.map(([n, c]) => row(`희귀 ${n}`, c, D.floor.작물, D.guess.작물)), ...p.vanilla.map(([n, c]) => row(n, c, 0))];
    // strict: 값이 하나라도 비면 하한으로 때우지 않고 '모름'으로 둔다. 단 거래소 시세를 쓸 때 거래가 없는 바닐라 재료는 0으로 본다
    if (o.strict && parts.some(x => x.price == null && (x.floor || !o.market || parts.length === p.vanilla.length))) return { parts, value: null, from: '없음' };
    return { parts, value: parts.reduce((s, x) => s + x.n * (x.price == null ? x.floor : x.price), 0), from: parts.every(x => x.typed) ? '입력' : parts.some(x => x.est) ? '어림' : parts.length > p.vanilla.length && parts.every(x => x.price != null || !x.floor) || parts.every(x => x.price != null) ? '시세' : '하한' };
  }

  // o: {lv, plus, prep, skills, fever, thirst, twin, hearth, gourmet, burnt[차수별 %], fish1, bookTime, bookUp, prices, hearthCost, gourmetCost, sell}
  function profit(p, o) {
    if (o.lv < p.lv) return { locked: true };
    const sk = skill(o.lv), t = C.tier(o.lv), kn = D.knife[o.plus];
    const kinds = o.prep ? p.crops.length + (p.fish.length && rareFish(p, o) ? 1 : 0) : 0;
    // enchOn을 주면 칸과 상관없이 그 인챈트가 붙은 것으로 본다 (비교표). 콤보는 늘 10으로 가득 찼다고 본다
    const has = o.enchOn || C.enchant(o.ench, o.plus, D.enchant), en = C.rate(has, D.enchant), again = C.rate(has, { '물오른 손길': { more: D.enchant['물오른 손길'].more } }, 'more');
    const time = sk.time + (o.hearth ? .055 : 0);
    const sec = Math.max(5, Math.ceil(p.sec * (1 - time) * (1 - .05 * kinds) * (o.thirst ? .955 : 1) * (1 - (o.bookTime || 0) / 100) - 1e-9) * (1 - 10 * en('물오른 손길')) * (1 - C.rate(has, D.enchant, 'time')('춤추는 칼날'))); // 초 단위 올림은 인챈트 전 시간에만
    const base = o.burnt && o.burnt[t] != null ? o.burnt[t] / 100 : D.grade.burnt;
    const burnt = base * (1 - .1 * kinds);
    let n, a, r;
    if (p.kind === 's1') [n, a, r] = rareFish(p, o) ? [0, 1 - burnt, 0] : [1 - burnt, 0, 0];
    else {
      const k = (1 - burnt) / (1 - D.grade.burnt), u = Math.min(.9, sk.up + (o.bookUp || 0) / 100);
      n = D.grade.normal; a = D.grade.high; r = D.grade.rare;
      [n, a, r] = [n * (1 - u) * k, (a * (1 - u) + n * u) * k, (r + a * u) * k];
      const add = .05 * kinds, m = Math.max(0, (n + a - add) / (n + a)); n *= m; a *= m; r = 1 - burnt - n - a;
    }
    // 장인의 손맛: 희귀가 아닌 요리가 희귀로. 희귀 등급이 없는 1단계 요리는 고급으로. 탄 요리는 그대로라고 본다
    const fine = en('장인의 손맛');
    if (fine) { if (p.kind === 's1') [n, a] = [n * (1 - fine), a + n * fine]; else [n, a, r] = [n * (1 - fine), a * (1 - fine), r + (n + a) * fine]; }
    // 축복으로 나온 요리는 타지 않고, 탄 요리는 2개가 되지 않는다
    const twin = o.twin ? D.twin[t] : 0, bless = (kn[0] / 100 + en('풍요의 부름')) * (o.fever ? 1.2 : 1), good = 1 - burnt;
    const extra = again('물오른 손길'); // 콤보가 가득 찼을 때 재료를 한 번 더 써서 같은 등급을 하나 더. 축복과 경험치는 안 붙는다
    const each = 1 + twin + bless / good + extra;
    const asked = o.sell ? o.sell(p.name) : null, sell = asked === false ? null : asked || p.price; // false: 그곳에서 팔 수 없음
    // grade를 주면 나온 것이 모두 그 등급이라고 치고 판다 (탄 요리도 없다고 본다). 나올 수 없는 등급이면 none
    const g = o.grade ?? null, none = g != null && !([n, a, r][g] > 1e-9);
    const mean = none || !sell ? null : g != null ? (sell[g] > 0 ? sell[g] : null) : [n, a, r].every((x, i) => x < 1e-9 || sell[i] > 0) ? [n, a, r].reduce((s, v, i) => s + (v ? v * sell[i] : 0), 0) : null;
    let save = Math.min(1, sk.save + (o.gourmet ? .16 : 0)), made = 3600 / sec * (+o.stands > 0 ? +o.stands : stands(o.lv)), use = 1 - save;
    const plain = made, pot = en('두 개의 냄비'); made = plain * (1 + pot); // 대기열의 같은 요리 하나가 함께 완성
    if (o.skills && kn[1]) { // 두 기술을 같이 쓰고, 마나 자연 회복(분당 3)으로 되는 만큼만
      const up = kn[3] / Math.max(kn[4], 2 * kn[7] / 3 * 60), fast = plain * (1 + (kn[5] / 100 + en('풍요의 선물')) * (kn[6] - 1) + pot) / (1 - kn[1] / 100 - en('번개 조리'));
      const total = made * (1 - up) + fast * up;
      use = (made * (1 - up) * (1 - save) + fast * up * (1 - save) * (1 - kn[2] / 100)) / total; made = total;
    }
    use += extra * good; // 하나 더 만든 요리의 재료. 손실 방지는 없다고 본다
    const c = cost(p, o), potion = (o.hearth ? 6 * o.hearthCost : 0) + (o.gourmet ? 6 * o.gourmetCost : 0);
    const out = 1 + (twin + extra) * good + bless;
    const res = { sec, made, kinds, out, none, dist: [n, a, r, burnt], cost: c, spend: c.value == null ? null : c.value * use, exp: D.expPer[p.kind] * (out - extra * good), handy: en('춤추는 칼날') };
    if (res.spend != null) res.unit = (res.spend + potion / made) / out; // 1개 원가: 아낀 재료와 덤으로 나온 요리까지 나눈 값
    if (mean != null) {
      res.revenue = g != null ? mean * out : mean * each + burnt * D.burntPrice;
      res.maxCost = (res.revenue - potion / made) / use;
      if (res.spend != null) { res.per = res.revenue - res.spend - potion / made; res.hour = res.per * made; }
    }
    return res;
  }
  root.CookCalc = { skill, stands, cost, profit };
})(typeof window === 'undefined' ? globalThis : window);
