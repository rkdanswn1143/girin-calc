/* 거래소 시세 JSON → 재료값. 안내: giraffemc.com/market-prices (CORS 허용, 1분에 60번까지) */
(function (root) {
  // 거래가 부족한 품목은 값이 0으로 오므로 뺀다
  // 거래가 모자라면 심재 · 광물 · 비약은 상점가가 시세로 온다. 실제로 거래된 값이 아니므로 시세가 없는 것으로 본다
  function filler(i) {
    if (!(i.avgPrice > 0) || i.minPrice !== i.avgPrice || i.maxPrice !== i.avgPrice) return false;
    const id = i.namespace, g = /_gold(en)?_star$/.test(id) ? 2 : /_silver_star$/.test(id) ? 1 : 0, G = root.HUB && root.HUB.GATHER, ore = /^nx:gf_mineral_(hardened|alchemized|pure)_/.exec(id);
    const shop = /^nx:gf_elixir_/.test(id) ? root.ALCH && (root.ALCH.potions.find(p => i.name === p.name + '의 비약') || {}).price : G && (ore ? G.miner.shop[i.name.replace(/^\S+ /, '')] : /_heartwood(_|$)/.test(id) ? G.carpenter.shop[i.name] : null);
    return !!shop && shop[ore ? { hardened: 0, alchemized: 1, pure: 2 }[ore[1]] : g] === i.avgPrice;
  }
  function parse(j) {
    const prices = {}, low = {}, high = {}, sales = {}; // sales: 완성품 이름 → {p: [일반, 고급, 희귀] 시세, day: 서버 하루 거래량}
    for (const i of j.items) {
      if (/^nx:gf_(elixir|dish)_/.test(i.namespace) && i.currencyId === 'cookie') {
        const n = i.name.replace('의 비약', ''), x = sales[n] = sales[n] || { p: [null, null, null], d: [0, 0, 0], day: 0 };
        const g = /_gold(en)?_star$/.test(i.namespace) ? 2 : /_silver_star$/.test(i.namespace) ? 1 : 0;
        x.p[g] = i.avgPrice > 0 && !filler(i) ? i.avgPrice : null; x.d[g] += (i.volume || 0) / 3;
        x.day += (i.volume || 0) / 3; // 시세는 최근 3일 거래로 계산된다
      }
      if (!(i.avgPrice > 0) || i.currencyId !== 'cookie' || filler(i)) continue;
      const id = i.namespace, gold = /_gold(en)?_star$/.test(id), silver = /_silver_star$/.test(id), fish = i.name.replace(/^(최상급|신선한) /, '');
      let key = null;
      if (/^nx:crop_/.test(id)) key = gold ? '희귀 ' + i.name : null;
      else if (/^nx:gf_/.test(id) && fish !== i.name) key = gold ? '희귀 ' + fish : silver ? '고급 ' + fish : null;
      else if (/_heartwood_gold_star$/.test(id) || /^nx:gf_mineral_(pure|alchemized|hardened)_/.test(id) || /^nx:gf_(piece|soul)_|^nx:gf_protect_stone$|^nx:custom_enchant_|^nx:gf_spell_ink_|^nx:oam_/.test(id) || !id.includes(':')) key = i.name;
      if (key) { prices[key] = i.avgPrice; low[key] = i.minPrice > 0 ? i.minPrice : i.avgPrice; high[key] = i.maxPrice > 0 ? i.maxPrice : i.avgPrice; }
    }
    // 공식 시세가 없는 재료는 눈으로 확인해 둔 플리마켓 거래가로 채운다 (js/seen-data.js)
    const seen = {}, S = root.SEEN ? root.SEEN.prices : {};
    for (const k in S) if (!(prices[k] > 0)) seen[k] = prices[k] = low[k] = high[k] = S[k];
    const t = new Date(new Date(j.updatedAt).getTime() + 9 * 36e5).toISOString(); // 한국 시각
    return { prices, low, high, seen, sales, raw: j.items, at: j.updatedAt, when: `${+t.slice(5, 7)}/${+t.slice(8, 10)} ${t.slice(11, 16)}` };
  }
  // 많이 팔리는 것: 같은 품목의 무별 · 은별 · 금별을 한 줄로 묶는다. 거래량은 최근 3일 합계라 3으로 나눠 하루 평균으로 쓴다
  // own: 거래가 없어도 넣을 [{kind, name}]. cash: 시세가 있는 등급만 센 하루 거래액
  function sold(items, own = []) {
    const out = {}, get = (kind, name, star) => out[kind + name] = out[kind + name] || { kind, name, star, p: [null, null, null], d: [0, 0, 0], day: 0, cash: 0, deals: 0, icon: '' };
    own.forEach(x => get(x.kind, x.name, true));
    for (const i of items) {
      if (i.currencyId !== 'cookie' || !(i.volume > 0)) continue;
      const id = i.namespace, g = /_gold(en)?_star$/.test(id) ? 2 : /_silver_star$/.test(id) ? 1 : 0, fish = /^nx:gf_/.test(id) && /^(최상급|신선한) /.test(i.name);
      const kind = /^nx:gf_dish_/.test(id) ? '요리' : /^nx:gf_elixir_/.test(id) ? '비약' : /^nx:crop_/.test(id) ? '작물' : fish ? '물고기' : /_heartwood(_|$)/.test(id) ? '심재' : /^nx:(gf_mineral_|oam_)/.test(id) ? '광물' : /^nx:(gf_(piece|soul)_|gf_protect_stone|gf_spell_ink|custom_enchant_)|^ENCHANTED_BOOK$/.test(id) ? '강화 · 인챈트' : '그 밖';
      const x = get(kind, fish ? i.name.replace(/^\S+ /, '') : i.name, !['광물', '강화 · 인챈트', '그 밖'].includes(kind)), v = i.volume / 3;
      if (i.avgPrice > 0) { x.p[g] = i.avgPrice; x.cash += v * i.avgPrice; }
      x.d[g] += v; x.day += v; x.deals += (i.tradeCount || 0) / 3; x.icon = x.icon || i.icon || '';
    }
    return Object.values(out);
  }
  // 등급마다 상점과 플리마켓 중 비싼 쪽에 판다. 플리마켓은 그 등급의 서버 하루 거래량(day)까지만 팔리고 나머지는 상점에 판다
  // shop · flea: [일반, 고급, 희귀] 값(없으면 null), count: 1시간에 나오는 등급별 개수. 돌려주는 값은 등급마다 {price: 평균 판매가, part: 플리마켓에 파는 비율}
  function best(shop, flea, day, count) {
    return [0, 1, 2].map(i => {
      const a = shop && shop[i] || 0, b = flea && flea[i] || 0;
      if (!(b > a)) return { price: a || null, part: 0 };
      const part = count[i] > 0 ? Math.min(1, (day && day[i] || 0) / count[i]) : 1;
      return { price: b * part + a * (1 - part) || null, part };
    });
  }
  async function load() {
    const r = await fetch('https://giraffemc.com/market-prices.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
    return parse(await r.json());
  }
  root.Market = { parse, sold, best, load };
})(typeof window === 'undefined' ? globalThis : window);
