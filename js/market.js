/* 거래소 시세 JSON → 재료값. 안내: giraffemc.com/market-prices (CORS 허용, 1분에 60번까지) */
(function (root) {
  // 거래가 부족한 품목은 값이 0으로 오므로 뺀다
  function parse(j) {
    const prices = {}, sales = {}; // sales: 완성품 이름 → {p: [일반, 고급, 희귀] 시세, day: 서버 하루 거래량}
    for (const i of j.items) {
      if (/^nx:gf_(elixir|dish)_/.test(i.namespace) && i.currencyId === 'cookie') {
        const n = i.name.replace('의 비약', ''), x = sales[n] = sales[n] || { p: [null, null, null], d: [0, 0, 0], day: 0 };
        const g = /_gold(en)?_star$/.test(i.namespace) ? 2 : /_silver_star$/.test(i.namespace) ? 1 : 0;
        x.p[g] = i.avgPrice > 0 ? i.avgPrice : null; x.d[g] += (i.volume || 0) / 3;
        x.day += (i.volume || 0) / 3; // 시세는 최근 3일 거래로 계산된다
      }
      if (!(i.avgPrice > 0) || i.currencyId !== 'cookie') continue;
      const id = i.namespace, gold = /_gold(en)?_star$/.test(id), silver = /_silver_star$/.test(id), fish = i.name.replace(/^(최상급|신선한) /, '');
      let key = null;
      if (/^nx:crop_/.test(id)) key = gold ? '희귀 ' + i.name : null;
      else if (/^nx:gf_/.test(id) && fish !== i.name) key = gold ? '희귀 ' + fish : silver ? '고급 ' + fish : null;
      else if (/_heartwood_gold_star$/.test(id) || /^nx:gf_mineral_(pure|alchemized|hardened)_/.test(id) || /^nx:gf_(piece|soul)_|^nx:gf_protect_stone$|^nx:custom_enchant_|^nx:gf_spell_ink_|^nx:oam_/.test(id) || !id.includes(':')) key = i.name;
      if (key) prices[key] = i.avgPrice;
    }
    const t = new Date(new Date(j.updatedAt).getTime() + 9 * 36e5).toISOString(); // 한국 시각
    return { prices, sales, raw: j.items, at: j.updatedAt, when: `${+t.slice(5, 7)}/${+t.slice(8, 10)} ${t.slice(11, 16)}` };
  }
  async function load() {
    const r = await fetch('https://giraffemc.com/market-prices.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
    return parse(await r.json());
  }
  root.Market = { parse, load };
})(typeof window === 'undefined' ? globalThis : window);
