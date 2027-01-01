(() => {
  const D = ALCH, C = Calc, $ = id => document.getElementById(id);
  const common = ['lv', 'plus', 'priceMode', 'matPrice', 'fee', 'from', 'to', 'guard', 'matPiece', 'matSoul', 'matEmerald', 'matStone', 'target', 'expBonus', 'count', 'stands'];
  const standN = () => +s.stands > 0 ? +s.stands : job.calc.stands(s.lv); // 직접 넣은 제작대 수, 비우면 숙련도 기준
  let job, first, s, live = {}, market = { prices: {}, low: {}, high: {}, sales: {}, when: '' }, sellAt = '', nextAt = '', checked = '', feedText = '시세 받는 중';

  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장이 막혀도 계산은 된다 */ } }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const num = v => v == null ? '-' : Math.round(v).toLocaleString('ko-KR');
  const one = v => v == null ? '-' : v.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const cls = v => v == null ? '' : v >= 0 ? 'up' : 'down';
  const pc = v => (v * 100).toFixed(1).replace(/\.0$/, '') + '%';
  const large = v => v >= 1e8 ? (v / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '억' : v >= 1e6 ? num(v / 1e4) + '만' : num(v);
  const iconUrl = p => (window.ICONS || {})[job.icon + p.icon] || `https://giraffemc.com/api/prices/icon/item/nexo/${job.icon}${p.icon}`;
  const icon = p => `<img src="${iconUrl(p)}" alt="" loading="lazy">`;
  const time = h => h < 48 ? one(h) + '시간' : one(h / 24) + '일';
  const item = n => job.items.find(p => p.name === n);
  // 거래소 시세. 부재료는 시세가 없을 때만 0(직접 구한다고 봄)으로 친다
  const noSub = k => job.subs.includes(k) && !(market.prices[k] > 0) && s.prices[k] == null; // 시세도 입력도 없어 0으로 친 부재료
  const MAT = { low: ['low', '최저가'], avg: ['prices', '시세'], high: ['high', '최고가'] }; // 재료를 어느 값에 산다고 볼지
  const priceMap = () => Object.assign(Object.fromEntries(job.subs.map(k => [k, 0])), market[MAT[s.matPrice][0]]);
  // 재료값 칸에 실수로 들어간 큰 숫자를 막는다. 실제 재료값은 비싼 것도 100쿠키 안팎이다
  const TOP = 9999;
  function setPrice(e) {
    const k = e.dataset.price, v = +e.value;
    if (e.value === '' || !(v >= 0)) delete s.prices[k]; else { if (v > TOP) e.value = TOP; s.prices[k] = Math.min(v, TOP); }
  }
  // 파는 곳별 판매가. 플리마켓은 수수료를 뺀 값이고, 시세가 없으면 false
  const sellAtShop = n => live[job.shopId] && live[job.shopId][n] || null;
  const sellAtFlea = n => market.sales[n] ? market.sales[n].p.map(v => v && v * (1 - s.fee / 100)) : false;
  const sellers = { live: sellAtShop, flea: sellAtFlea, base: () => null };
  const opts = extra => { const o = base(extra); if (s.priceMode === 'best' && !(extra && extra.sell)) o.sell = n => { const b = bestOf(item(n), o).map(x => x.price); return b.some(v => v) && b; }; return o; };
  // 비싼 쪽에 팔 때의 등급별 값. 몇 개가 나오는지는 파는 값과 상관없어 먼저 센다
  const bestOf = (p, o) => { const r = job.calc.profit(p, Object.assign({}, o, { sell: () => null })), m = market.sales[p.name], n = r.locked ? 0 : r.made * r.out; return Market.best(sellAtShop(p.name) || p.price, sellAtFlea(p.name), m && m.d.map(v => s.tab === 'level' ? v / 24 : v), [0, 1, 2].map(i => r.locked ? 0 : o.grade != null ? (i === o.grade ? n : 0) : n * r.dist[i])); };
  const base = extra => Object.assign({}, s, { sell: sellers[s.priceMode] || sellAtShop, market: priceMap(), grade: s.tab === 'profit' && s.want >= 0 ? s.want : null }, job.prepare ? job.prepare(s) : null, extra);

  const STAR = ['무별', '은별', '금별'], starText = () => s.want >= 0 ? `, 전부 ${STAR[s.want]}로 나왔을 때` : ''; // 완성품 등급 기준
  // 커스텀 인챈트 칸. 직업을 열 때 한 번 그리고, 그 뒤로는 값과 잠김만 바꾼다 (고르는 중에 초점을 잃지 않게)
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  function enchBox() {
    if (!job.enchant) return;
    $('enchBox').innerHTML = C.SLOT.map((need, i) => {
      const names = Object.keys(job.enchant).filter(n => !!job.enchant[n].special === (i === 3)), what = `${i === 3 ? '특수 칸' : `일반 ${i + 1}칸`}`;
      return `<div class="en" data-slot="${i}"><span>${what} <span class="unit"></span></span><select aria-label="${what} 인챈트"><option value="">없음</option>${names.map(n => `<option value="${n}">${n}</option>`).join('')}</select><select aria-label="${what} 단계">${ROMAN.map((r, k) => `<option value="${k + 1}">${r}</option>`).join('')}</select></div>`;
    }).join('') + '<p class="muted" id="enchNote"></p>';
  }
  function enchFill() {
    if (!job.enchant) return;
    const used = s.ench.map(x => x.split(':')[0]), on = C.enchant(s.ench, +s.plus, job.enchant);
    document.querySelectorAll('#enchBox .en').forEach((row, i) => {
      const [name, lv] = row.querySelectorAll('select'), [n, l] = s.ench[i].split(':'), lock = +s.plus < C.SLOT[i];
      name.value = n; if (l) lv.value = l; name.disabled = lock; lv.disabled = lock || !n; row.querySelector('.unit').textContent = lock ? `+${C.SLOT[i]}부터` : '';
      [...name.options].forEach(o => { o.disabled = !!o.value && o.value !== n && used.includes(o.value); }); // 같은 효과는 하나만 붙는다
    });
    const idle = Object.keys(on).filter(n => job.enchant[n].skill && !s[job.enchant[n].skill]);
    $('enchNote').textContent = idle.length ? `${idle.join(', ')}: 자세한 설정에서 "${job.fields.find(f => f.id === job.enchant[idle[0]].skill).label}"을 켜야 효과가 나옴` : '';
  }
  // 인챈트 하나를 더 붙였을 때 1시간 순수익이 얼마나 달라지는지. 칸이 열려 있다고 치고 비교한다
  function enchTable(p) {
    const on = C.enchant(s.ench, +s.plus, job.enchant), rest = n => Object.fromEntries(Object.entries(on).filter(x => x[0] !== n)), at = e => job.calc.profit(p, opts({ enchOn: e })).hour;
    const rows = Object.entries(job.enchant).map(([n, e]) => {
      const base = at(rest(n)), off = e.skill && (!s[e.skill] || +s.plus < 5);
      return `<tr><td>${n}${e.special ? ' (특수)' : ''}<div class="muted">${e.text}</div></td>` + (e.hand ? '<td colspan="5" class="muted">손질하는 시간만 줄어듦</td>' : off ? `<td colspan="5" class="muted">${+s.plus < 5 ? `${job.tool} +5부터` : '자세한 설정에서 기술을 켜면 나옴'}</td>` : base == null ? '<td colspan="5" class="muted">-</td>'
        : ROMAN.map((_, k) => { const d = Math.round(at(Object.assign(rest(n), { [n]: k + 1 })) - base); return `<td class="n ${d ? cls(d) : ''}${on[n] === k + 1 ? ' now' : ''}">${d > 0 ? '+' : ''}${num(d)}</td>`; }).join('')) + '</tr>';
    }).join('');
    return `<h2>인챈트별 1시간에 더 버는 쿠키</h2><div class="scrollin"><table class="grid ench"><thead><tr><th></th>${ROMAN.map(r => `<th class="n">${r}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="muted">지금 설정에 그 인챈트 하나를 붙였을 때의 차이. 칸이 열려 있다고 치고 비교하며, 책과 합성 비용은 안 뺌.</p>`;
  }

  function profitView() {
    const o = opts(), flea = s.priceMode === 'flea', best = s.priceMode === 'best';
    const rows = job.items.map(p => ({ p, r: job.calc.profit(p, o), shop: job.calc.profit(p, opts({ sell: s.priceMode === 'base' ? sellers.base : sellAtShop })), mk: job.calc.profit(p, opts({ sell: sellAtFlea })), top: best ? job.calc.profit(p, o) : null }));
    const rank = x => x.r.locked ? -1e12 : x.r.hour == null ? -1e11 + (x.r.maxCost || 0) : x.r.hour;
    rows.sort((a, b) => rank(b) - rank(a));
    const ready = rows.filter(x => x.r.hour != null), win = ready.filter(x => x.r.hour > 0).length;
    $('warn').textContent = job.warn && !ready.length ? job.warn : '';
    $('profitTitle').textContent = ready.length ? `계산된 ${ready.length}종 중 ${win}종 흑자` : rows.some(x => x.r.spend != null) ? (flea ? '플리마켓은 아직 거래가 부족해 계산 못 함' : '이 기준으로 팔 수 있는 게 없음') : '재료값 넣으면 순수익 나옴';
    $('profitNote').textContent = `${job.stand} ${standN()}대${+s.stands > 0 ? ' (직접 입력)' : ''}${starText()}${flea ? `, 수수료 ${s.fee}% 뺌` : best ? `, 플리마켓은 하루 거래량까지만, 수수료 ${s.fee}% 뺌` : s.priceMode === 'base' ? ', 상점 기준가' : live[job.shopId] ? '' : ', 상점 시세 못 받음, 기준가로 계산'}${rows.some(x => x.r.cost && x.r.cost.from === '어림') ? ', 시세 없는 재료는 어림값' : ''}`;
    document.querySelectorAll('[data-want]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.want === s.want));
    const wins = k => rows.filter(x => x[k].hour > 0).length;
    document.querySelectorAll('[data-basis]').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.basis === s.priceMode);
      if (b.dataset.basis === 'best') { b.textContent = '비싼 쪽'; return; }
      const mk = b.dataset.basis === 'flea';
      b.textContent = `${mk ? '플리마켓' : '상점'} 현시세${s.priceMode === 'base' && !mk ? '' : ` ${wins(mk ? 'mk' : 'shop')}종 흑자`}`;
    });
    $('profitTable').className = s.priceMode;
    $('profitTable').innerHTML = `<thead><tr><th>${job.thing}</th>${best ? '<th class="n">비싼 쪽 1시간</th>' : ''}<th class="n shop">${s.priceMode === 'base' ? '상점 기준가' : '상점'} 1시간</th><th class="n flea">플리마켓 1시간</th><th class="n">1${job.unit} 원가</th><th class="n per">${job.unit}당 순이익</th><th class="n opt">${job.unit}당 매출</th><th class="n opt">1번 재료비</th><th class="n opt">1번 본전 재료비</th><th class="n opt">1시간 제작</th><th class="n day">서버 하루 거래</th></tr></thead><tbody>` +
      rows.map(({ p, r, shop, mk, top }) => {
        const name = `<td><div class="name">${icon(p)}<button data-pick="${p.name}">${p.name}</button></div></td>`, on = p.name === s.pick ? ' on' : '';
        if (r.locked) return `<tr class="off${on}" data-pick="${p.name}">${name}<td colspan="10">숙련도 ${p.lv}부터</td></tr>`;
        const cell = (x, none, main, at = '') => `<td class="n ${at} ${cls(x.hour)} ${main ? 'big' : ''}">${x.hour == null ? `<span class="muted">${x.none ? '안 나옴' : x.revenue == null ? none : '재료값 필요'}</span>` : num(x.hour)}</td>`, day = market.sales[p.name];
        return `<tr class="${on}" data-pick="${p.name}">${name}${best ? cell(top, '거래 부족', true) : ''}${cell(shop, '안 삼', !flea && !best, 'shop')}${cell(mk, '거래 부족', flea, 'flea')}<td class="n">${r.unit == null ? '<span class="muted">시세 없음</span>' : r.cost.parts.every(x => noSub(x.key)) ? '<span class="muted">부재료만</span>' : (r.cost.from === '어림' ? '<span class="muted">약</span> ' : '') + one(r.unit)}</td><td class="n per ${cls(r.per)}">${r.per == null ? '-' : one(r.per / r.out)}</td><td class="n opt">${r.revenue == null ? '-' : one(r.revenue / r.out)}</td><td class="n opt">${one(r.cost.value)}</td><td class="n opt">${one(r.maxCost)}</td><td class="n opt">${num(r.made * r.out)}${job.unit}</td><td class="n day">${day ? num(day.day) + job.unit : '-'}</td></tr>`;
      }).join('') + '</tbody>';
    detailView();
  }

  const priceInput = (key, label, guess) => `<input type="number" min="0" max="${TOP}" step="0.1" data-price="${esc(key)}" value="${esc(s.prices[key] ?? '')}" placeholder="${(job.avgOf && job.avgOf(key, s)) || (priceMap()[key] ?? guess ?? '')}" aria-label="${esc(label)} 1개 값">`;

  // 재료값이 어디서 왔는지. 0으로 본 부재료는 이름을 밝힌다
  const costText = c => {
    const mine = c.parts.filter(x => x.typed).map(x => `${x.label} ${x.price.toLocaleString('ko-KR')}`);
    const zero = c.value == null ? [] : c.parts.filter(x => noSub(x.key)).map(x => x.label);
    const est = c.parts.filter(x => x.est).map(x => `${x.label} ${x.price.toLocaleString('ko-KR')}`);
    return (c.from === '시세' || c.from === '어림' ? `플리마켓 ${MAT[s.matPrice][1]} (${market.when}). ${mine.length ? `직접 넣은 값: ${mine.join(', ')}.` : ''}${est.length ? ` 아직 시세가 없어 어림한 값: ${est.join(', ')}.` : ''}` : job.costFrom[c.from]) + (zero.length ? ` 부재료(${zero.join(', ')})는 플리마켓 거래가 부족해 0쿠키로 침.` : '');
  };

  const clock = sec => { const t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = t % 60; return [h && h + '시간', m && m + '분', (x || !t) && !h && x + '초'].filter(Boolean).join(' '); };
  const until = sec => {
    const now = new Date(), end = new Date(now.getTime() + sec * 1000), days = Math.round((new Date(end).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
    return `${days ? (days === 1 ? '내일 ' : days + '일 뒤 ') : ''}${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
  };
  // 고른 항목을 정한 개수만큼 만들 때 걸리는 시간과 재료. 한 번에 평균 r.out개가 나온다. 숫자칸은 그대로 두고 결과만 다시 쓴다
  function timeView() {
    const p = item(s.pick), r = job.calc.profit(p, opts()), n = standN(), k = r.locked ? 0 : Math.max(1, Math.ceil(s.count / r.out - 1e-9));
    document.querySelectorAll('[data-count]').forEach(b => { b.disabled = !!r.locked; });
    if (r.locked) { $('timeBox').innerHTML = `<p>${job.full(p)}: 숙련도 ${p.lv}부터 제작 가능</p>`; return; }
    const t = C.timing(r, s.lv, n, k), row = (a, b, note = '') => `<tr><td>${a}${note && `<div class="muted">${note}</div>`}</td><td class="n">${b}</td></tr>`;
    $('timeBox').innerHTML = `${unitView(r)}<h2>걸리는 시간</h2><div class="sum">${clock(t.total)}</div><p class="muted">${job.full(p)} ${num(s.count)}${job.unit}, 평균 ${num(k)}번 제작. 지금 시작하면 <b>${until(t.total)}</b>에 끝남</p>
      <table><tbody>${row('1번 만드는 시간', clock(t.each), Math.abs(t.each - r.sec) > .01 ? '기술 효과를 넣은 평균' : '')}${row(`${job.stand} ${n}대로 1시간`, num(r.made) + '번')}
      ${row('대기열이 비는 시간', clock(t.fullSec), `가득 올리면 ${num(t.full)}번. ${k > t.full ? '중간에 다시 올려야 함' : '한 번에 다 올라감'}`)}
      ${t.pieces ? row(`${job.prepWord}하는 시간`, t.prepMin === t.prepMax ? clock(t.prepMax) : `${clock(t.prepMin)}~${clock(t.prepMax)}`, `${num(t.pieces)}개, 직접 하는 시간 (위 시간과 별도)`) : ''}</tbody></table>${needView(r, k)}`;
  }
  // 지금 시세로 1개 만드는 값과 남는 값. 시세를 받을 때마다 다시 그려진다
  function unitView(r) {
    const only = r.cost.parts.every(x => noSub(x.key)), gain = r.per == null ? null : r.per / r.out;
    return `<div class="unitnow"><div><span class="muted">지금 1${job.unit} 원가</span><b>${r.unit == null ? '-' : only ? '부재료만' : (r.cost.from === '어림' ? '약 ' : '') + one(r.unit) + '<small>쿠키</small>'}</b></div><div><span class="muted">1${job.unit} 순이익</span><b class="${cls(gain)}">${gain == null ? '-' : (gain > 0 ? '+' : '') + one(gain) + '<small>쿠키</small>'}</b></div></div><p class="muted">${market.when ? `플리마켓 ${MAT[s.matPrice][1]} ${market.when}${checked ? `, ${checked} 확인` : ''}` : '플리마켓 시세 받는 중'}</p>`;
  }
  // 그만큼 만들 때 준비할 재료와 돈. 1개당 값은 상세의 원가와 같은 값이다
  function needView(r, k) {
    const c = r.cost, n = s.count, known = r.unit != null, rough = c.from === '어림' ? '약 ' : '', save = known && c.value > 0 ? 1 - r.spend / c.value : 0, sell = r.revenue == null ? null : r.revenue / r.out;
    const line = (a, all, each, k = '') => `<tr><td>${a}</td><td class="n ${k}">${all}</td><td class="n ${k}">${each}</td></tr>`;
    return `<h2>${num(n)}${job.unit} 만들 때</h2><table class="need"><thead><tr><th>재료</th><th class="n">준비할 개수</th><th class="n">값</th></tr></thead><tbody>${c.parts.map(x => `<tr><td>${x.label}</td><td class="n">${num(x.n * k)}개</td><td class="n">${x.price == null ? '-' : noSub(x.key) ? '<span class="muted">거래 부족</span>' : num(x.n * k * x.price)}</td></tr>`).join('')}</tbody></table>${save > .001 ? `<p class="muted">재료 미소모로 평균 ${pc(save)}는 남음. 아래 원가에는 뺐음.</p>` : ''}
      <table class="need"><thead><tr><th></th><th class="n">${num(n)}${job.unit}</th><th class="n">1${job.unit}당</th></tr></thead><tbody>${line('원가', known ? rough + num(r.unit * n) : '-', known ? rough + one(r.unit) : '-')}${line('판매금', sell == null ? '-' : num(sell * n), sell == null ? '-' : one(sell))}${r.per == null ? line('순수익', '-', '-') : line('<b>순수익</b>', num(r.per / r.out * n), one(r.per / r.out), cls(r.per))}</tbody></table>`;
  }
  const setCount = kind => { const r = job.calc.profit(item(s.pick), opts()); if (r.locked) return; const t = C.timing(r, s.lv, standN(), 1); s.count = Math.max(1, Math.floor((kind === 'hour' ? t.hour : t.full) * r.out)); $('count').value = s.count; timeView(); save(job.key, s); };

  function detailView() {
    const p = item(s.pick), o = opts(), r = job.calc.profit(p, o), c = job.calc.cost(p, o);
    const shopSell = (s.priceMode !== 'base' && sellAtShop(p.name)) || p.price, fleaSell = market.sales[p.name], flea = s.priceMode === 'flea';
    const from = costText(c);
    let h = `<div class="name">${icon(p)}${job.full(p)}</div>`;
    if (r.locked) h += `<p>숙련도 ${p.lv}부터 제작 가능</p>`;
    else h += `<div class="sum ${cls(r.hour)}">${r.hour == null ? '-' : num(r.hour) + '쿠키'}</div><p class="muted">1시간 순수익 (${flea ? `플리마켓, 수수료 ${s.fee}% 뺌` : s.priceMode === 'best' ? '상점과 플리마켓 중 비싼 쪽' : s.priceMode === 'base' ? '상점 기준가' : '상점'}${starText()})</p>${flea && fleaSell ? `<p class="muted">서버 전체 하루 거래가 약 ${num(fleaSell.day)}${job.unit}. 1시간에 ${num(r.made * r.out)}${job.unit} 만드니까 ${r.made * r.out > fleaSell.day ? '다 팔리긴 어려움.' : `${one(fleaSell.day / (r.made * r.out))}시간이면 하루 거래량을 넘음.`}</p>` : ''}` + (r.hour == null ? '' : `<table><tbody><tr><td>판매금 (${num(r.made * r.out)}${job.unit})</td><td class="n">${num(r.revenue * r.made)}</td></tr><tr><td>재료비 (${num(r.made)}번)</td><td class="n">${num(-r.spend * r.made || 0)}</td></tr>${(r.revenue - r.spend - r.per) * r.made > .5 ? `<tr><td>마신 비약</td><td class="n">${num(-(r.revenue - r.spend - r.per) * r.made)}</td></tr>` : ''}</tbody></table>`);
    // 원가: 재료마다 개수 × 1개 값. 값은 거래소에서 30초마다 새로 받는다
    h += `<h2>원가 <span class="muted">${market.when ? `플리마켓 ${MAT[s.matPrice][1]}, ${market.when}` : ''}</span></h2><table class="cost"><thead><tr><th>재료</th><th class="n">개수</th><th class="n">1개 값</th><th class="n">합계</th></tr></thead><tbody>` +
      c.parts.map(x => { const v = x.price ?? (c.value == null ? null : x.floor); return `<tr><td>${x.label} <span class="muted">${x.typed ? '직접 입력' : x.est ? '거래 부족, 어림' : noSub(x.key) ? '거래 부족, 0으로 침' : x.price == null ? '' : '플리마켓'}</span></td><td class="n">${x.n}</td><td class="n">${priceInput(x.key, x.label, x.est ? x.price : null)}</td><td class="n">${one(v == null ? null : v * x.n)}</td></tr>`; }).join('') +
      `<tr><td>1번 만드는 재료비</td><td></td><td></td><td class="n" id="costNow">${one(c.value)}</td></tr>${r.unit == null ? '' : `<tr><td><b>1${job.unit} 원가</b><div class="muted">재료 미소모, 덤으로 나온 것, 마신 비약까지 넣은 값</div></td><td></td><td></td><td class="n"><b>${one(r.unit)}</b></td></tr>`}</tbody></table><p class="muted" id="costFrom">${from}</p>`;
    // 재료값을 모르면 시간당 순수익 대신 손익분기 재료비를 보여 준다
    const known = c.value != null, show = e => { const x = job.calc.profit(p, opts(e)); return x.locked || x.revenue == null ? ['-', ''] : known ? [num(x.hour), cls(x.hour)] : [one(x.maxCost), '']; };
    const what = known ? '1시간 순수익' : '손익분기 재료비', ups = [...new Set([0, 5, 10, 15, 20, +s.plus])].sort((a, b) => a - b), lvs = [...new Set([1, 10, 20, 30, 40, 50, 60, s.lv])].sort((a, b) => a - b);
    h += `<h2>숙련도와 ${job.tool} 강화별 ${what}</h2><div class="scrollin"><table class="grid"><thead><tr><th></th>${ups.map(u => `<th class="n">${u}강</th>`).join('')}</tr></thead><tbody>` +
      lvs.map(lv => `<tr><td>${lv}</td>${ups.map(u => { const [t, k] = show({ lv, plus: u }); return `<td class="n ${k}${lv === s.lv && u === +s.plus ? ' now' : ''}">${t}</td>`; }).join('')}</tr>`).join('') + '</tbody></table></div>';
    h += `<h2>비약을 먹으면</h2><table><tbody>${job.potions.map(([n, e]) => { const [t, k] = show(e); return `<tr><td>${n}</td><td class="n ${k}">${t}</td></tr>`; }).join('')}</tbody></table>`;
    if (!r.locked) h += enchTable(p);
    h += `<table><thead><tr><th></th>${job.grades.map(g => `<th class="n">${g}</th>`).join('')}</tr></thead><tbody>
      <tr><td>상점가</td>${job.grades.map((g, i) => `<td class="n">${i === 3 ? COOK.burntPrice : shopSell && shopSell[i] || '-'}</td>`).join('')}</tr>
      <tr><td>플리마켓 시세</td>${job.grades.map((g, i) => `<td class="n">${fleaSell && fleaSell.p[i] || '-'}</td>`).join('')}</tr>
      ${r.locked || s.priceMode !== 'best' ? '' : `<tr><td>파는 곳</td>${[...bestOf(p, o), null].slice(0, job.grades.length).map(x => `<td class="n">${!x ? '상점' : !x.price ? '-' : x.part >= 1 ? '플리마켓' : x.part > 0 ? `플리마켓 ${x.part < .01 ? '1% 미만' : Math.round(x.part * 100) + '%'}` : '상점'}</td>`).join('')}</tr>`}
      ${r.locked ? '' : `<tr><td>나올 확률${job.gradeNote(r)}</td>${r.dist.map(x => `<td class="n">${pc(x)}</td>`).join('')}</tr>`}</tbody></table>`;
    h += `<p class="muted">${job.extra(p)}</p>`;
    $('detail').innerHTML = h;
    timeView();
  }

  // 계산 탭: 고르기 → 들어가는 재료 → 결과
  // 강화에 드는 재료와 쿠키만 다룬다. 정수 제작 실패(50%)와 단계 하락까지 넣은 평균값이다
  function enhanceView() {
    const names = { matPiece: job.piece, matSoul: job.soul, matEmerald: '에메랄드', matStone: '보호의 돌' }, val = {}, miss = [];
    for (const id in names) { const mk = market.prices[names[id]]; $(id).placeholder = mk ?? '값 필요'; val[id] = s[id] !== '' ? +s[id] : mk ?? 0; if (s[id] === '' && mk == null) miss.push(names[id]); }
    $('pieceName').textContent = job.piece; $('soulName').textContent = job.soul;
    const E = C.ESSENCE, craft = 5 * val.matPiece + val.matSoul + 5 * val.matEmerald + 1500, essence = craft * 2;
    const guard = s.guard === 'auto' ? C.enhanceGuard(essence, val.matStone) : D.enhance.map(x => s.guard === 'all' && x[2] > 0), step = C.enhanceStep(guard);
    const few = v => v < 100 ? one(v) : large(v);
    // 보호의 돌: 지금 시세와, 단계마다 쓰는 편이 싼지
    const plan = C.enhanceGuardPlan(essence, val.matStone), sm = (market.raw || []).filter(i => i.name === '보호의 돌' && i.avgPrice > 0).sort((a, b) => b.tradeCount - a.tradeCount)[0], pay = v => v >= 1e8 ? large(v) : num(v);
    $('stoneNote').textContent = sm ? `거래소 평균 ${num(sm.avgPrice)}쿠키 (최저 ${num(sm.minPrice)} ~ 최고 ${num(sm.maxPrice)}), 서버 하루 ${num((sm.volume || 0) / 3)}개 거래` : '거래소에 보호의 돌 시세 없음. 오른쪽에 값 입력';
    $('stoneSay').innerHTML = !val.matStone ? `<div class="sum">값 필요</div><p class="muted">오른쪽 재료 칸에 보호의 돌 값을 넣으면 단계별로 비교됨</p>` : plan.first < 0 ? `<div class="sum">안 쓰기</div><p class="muted">보호의 돌이 ${num(val.matStone)}쿠키면 어느 단계든 그냥 올리는 게 쌈</p>`
      : `<div class="sum">+${plan.first}부터</div><p class="muted">보호의 돌이 ${num(val.matStone)}쿠키일 때, +${plan.first}에서 +${plan.first + 1}부터 쓰는 게 쌈.${plan.rows.some(r => !r.use && r.i > plan.first) ? ' 표에서 빠진 단계는 건너뛰기.' : ''}</p>`;
    $('stoneTable').innerHTML = `<thead><tr><th>단계</th><th class="n">돌 없이</th><th class="n">돌 쓰고</th><th>판단</th><th class="n x">성공</th><th class="n x">하락</th><th class="n x">아끼는 쿠키</th><th class="n x">돌이 이 값 아래면 이득</th></tr></thead><tbody>` +
      plan.rows.map(r => `<tr class="${r.use ? 'on' : ''}"><td>+${r.i} → +${r.i + 1}</td><td class="n">${pay(r.off)}</td><td class="n">${pay(r.on)}</td><td><span class="tag ${r.use ? 'soul' : ''}">${r.use ? '쓰기' : '안 쓰기'}</span></td><td class="n x">${r.ok}%</td><td class="n x">${r.drop}%</td><td class="n x ${r.save > 0 ? 'up' : 'down'}">${r.save > 0 ? '+' : '-'}${pay(Math.abs(r.save))}</td><td class="n x">${r.even == null ? '-' : pay(Math.max(0, r.even))}</td></tr>`).join('') + '</tbody>';
    let cum = 0;
    $('enhTable').innerHTML = `<thead><tr><th>단계</th><th class="n">성공</th><th class="n">하락</th><th class="n">확정</th><th class="n">1회 쿠키</th><th class="n">평균 시도</th><th class="n">강화 쿠키</th><th class="n">조각</th><th class="n">영혼석</th><th class="n">에메랄드</th><th class="n">보호의 돌</th><th class="n">이 단계 비용</th><th class="n">0강부터 비용</th></tr></thead><tbody>` +
      D.enhance.map(([ok, cookie, drop, pity], i) => {
        const x = step[i], cost = x.cookie + x.tries * essence + x.stone * val.matStone; cum += cost;
        return `<tr class="${i >= s.from && i < s.to ? 'on' : ''}"><td>+${i} → +${i + 1}</td><td class="n">${ok}%</td><td class="n">${drop ? (guard[i] ? '막음' : drop + '%') : '-'}</td><td class="n">${pity ? pity + '번 실패 뒤' : '없음'}</td><td class="n">${num(cookie)}</td><td class="n">${few(x.tries)}</td><td class="n">${large(x.cookie)}</td><td class="n">${few(x.tries * E.piece)}</td><td class="n">${few(x.tries * E.soul)}</td><td class="n">${few(x.tries * E.emerald)}</td><td class="n">${x.stone ? few(x.stone) : '-'}</td><td class="n big">${large(cost)}</td><td class="n">${large(cum)}</td></tr>`;
      }).join('') + '</tbody>';
    $('enhNote').innerHTML = `<ul class="rules"><li>강화 1번에 정수 1개 + 쿠키. 정수는 조각 5 · 영혼석 1 · 에메랄드 5 · 1,500쿠키에 성공률 50%라 1개에 평균 2배(${num(essence)}쿠키어치) 듦.</li><li>정수 제작 실패 시 재료 전부 소멸, 단계가 떨어지면 윗단계 실패 횟수 초기화로 가정. 둘 다 위키에 설명 없음.</li><li>영혼석은 교환 상인한테 조각 15개로도 바꿀 수 있음(주 10회). 증폭석은 계산에 없음.</li></ul>`;
    if (+s.to <= +s.from) { $('enhResult').innerHTML = '<p>목표를 지금보다 높게 골라 주세요</p>'; return; }
    const c = C.enhanceCost(+s.from, +s.to, guard, essence, val.matStone), luck = miss.length ? null : C.enhanceLuck(+s.from, +s.to, guard, craft, val.matStone);
    const cookies = v => v >= 1e8 ? large(v) : num(v), row = (n, q, v) => `<tr><td>${n}</td><td class="n">${q}</td><td class="n">${cookies(v)}</td></tr>`, used = guard.map((g, i) => g && i >= s.from && i < s.to ? `+${i}` : '').filter(Boolean);
    $('enhResult').innerHTML = `<div class="sum">${cookies(c.total)}쿠키</div><p class="muted">+${s.from}에서 +${s.to}까지 평균 비용. 시도 평균 ${few(c.tries)}번</p>${miss.length ? `<p class="warn">${miss.join(', ')} 값이 없어서 0쿠키로 계산함. 아래에 입력</p>` : ''}
      <table><thead><tr><th>드는 것</th><th class="n">평균 개수</th><th class="n">쿠키</th></tr></thead><tbody>${row('강화 쿠키', '', c.cookie)}${row('정수 제작 쿠키', '', c.tries * E.cookie)}${row(job.piece, few(c.tries * E.piece) + '개', c.tries * E.piece * val.matPiece)}${row(job.soul, few(c.tries * E.soul) + '개', c.tries * E.soul * val.matSoul)}${row('에메랄드', few(c.tries * E.emerald) + '개', c.tries * E.emerald * val.matEmerald)}${c.stone ? row('보호의 돌', few(c.stone) + '개', c.stone * val.matStone) : ''}</tbody></table>
      ${luck ? `<table><thead><tr><th>운에 따라</th><th class="n">쿠키</th></tr></thead><tbody><tr><td>절반은 이 안에 끝남</td><td class="n">${cookies(luck.half)}</td></tr><tr><td>열에 아홉은 이 안에 끝남</td><td class="n">${cookies(luck.most)}</td></tr></tbody></table>` : ''}
      ${s.guard === 'auto' ? `<p class="muted">${used.length ? `보호의 돌은 ${used.join(', ')}에서 쓰는 게 쌈.` : '이 구간은 보호의 돌 안 쓰는 게 쌈.'}</p>` : ''}`;
  }

  function levelView() {
    const from = s.lv, to = s.target;
    $('lvTitle').textContent = to > from ? `숙련도 ${from}에서 ${to}까지` : '목표 숙련도를 지금보다 높게';
    if (to <= from) { $('lvTable').innerHTML = ''; }
    else {
      const rows = job.items.map(p => ({ p, r: C.levelPlan(p, opts(), from, to, s.expBonus, { profit: job.calc.profit, exp: job.exp }) }));
      rows.sort((a, b) => (a.r.locked ? 1e9 : a.r.net == null ? 1e8 : -a.r.net / a.r.hours) - (b.r.locked ? 1e9 : b.r.net == null ? 1e8 : -b.r.net / b.r.hours));
      $('lvTable').innerHTML = `<thead><tr><th>${job.thing}</th><th class="n">걸리는 시간</th><th class="n">제작</th><th class="n">그동안 순수익</th></tr></thead><tbody>` + rows.map(({ p, r }) =>
        `<tr><td><div class="name">${icon(p)}${p.name}</div></td>${r.locked ? `<td class="muted" colspan="3">숙련도 ${p.lv}부터</td>` : `<td class="n">${time(r.hours)}</td><td class="n">${num(r.made)}${job.unit}</td><td class="n ${cls(r.net)}">${r.net == null ? `<span class="muted">${s.priceMode === 'flea' ? '거래 부족' : p.price ? '재료값 필요' : '상점에서 팔지 않음'}</span>` : num(r.net)}</td>`}</tr>`).join('') + '</tbody>';
    }
    $('skillTable').innerHTML = `<thead><tr><th>숙련도</th><th class="n">시간</th><th class="n">등급</th><th class="n">손실 방지</th><th class="n">${job.stand}</th></tr></thead><tbody>` +
      [...new Set([1, 10, 20, 30, 40, 50, 60, s.lv])].sort((a, b) => a - b).map(l => { const k = job.calc.skill(l); return `<tr class="${l === s.lv ? 'on' : ''}"><td>${l}</td><td class="n">-${pc(k.time)}</td><td class="n">${pc(k.up)}</td><td class="n">${pc(k.save)}</td><td class="n">${job.calc.stands(l)}대</td></tr>`; }).join('') + '</tbody>';
  }

  function priceView() {
    $('priceNote').textContent = job.priceNote;
    $('priceGroups').innerHTML = job.priceGroups(s).map(([name, list]) => `<h2>${name}</h2><div class="prices">${list.map(([label, key]) => `<label>${label}${priceInput(key, key)}</label>`).join('')}</div>`).join('');
  }

  // 부재료 값은 모든 화면에 쓰이므로 위쪽 설정줄에서 바로 고친다. 입력 중에는 다시 그리지 않는다
  function subsView() {
    const set = job.subs.filter(k => s.prices[k] > 0).length, mk = job.subs.filter(k => s.prices[k] == null && market.prices[k] > 0).length;
    $('subsTitle').textContent = set || mk ? `부재료 값 (${[set && `${set}개 입력`, mk && `${mk}개 플리마켓 시세`].filter(Boolean).join(', ')}, 나머지 0쿠키)` : '부재료 값 (모두 0쿠키)';
    if (!$('subsBox').contains(document.activeElement)) $('subsBox').innerHTML = job.subs.map(k => `<label>${k} ${priceInput(k, k)}</label>`).join('') + '<span class="muted">1개 값(쿠키). 비워 두면 플리마켓 시세, 거래가 부족하면 0</span>';
  }

  // 가공대 재료비. 희귀 작물 · 물고기 · 심재는 거래소에서 가장 싼 종류로, 시세가 없으면 어림값으로 친다
  function benchView() {
    const mk = market.prices, H = HUB, low = names => { const v = names.map(n => mk[n]).filter(x => x > 0); return v.length ? { v: Math.min(...v) } : null; }, guess = v => v > 0 && market.raw ? { v, est: true } : null;
    const price = n => {
      if (n === '희귀 작물') return low(Object.keys(H.GATHER.farmer.shop).map(x => '희귀 ' + x)) || guess(COOK.guess.작물);
      if (n === '희귀 물고기') return low(Object.keys(H.GATHER.fisher.shop).map(x => '희귀 ' + x)) || guess(COOK.guess.희귀물고기);
      if (n === '희귀 심재') return low(Object.keys(H.GATHER.carpenter.shop)) || guess(C.guesses(mk).심재);
      if (mk[n] > 0) return { v: mk[n] };
      if (n.startsWith('순수한 ')) return guess(C.guesses(mk).순수한[n.slice(4)]);
      const ore = / 원석$/.test(n) && n.slice(0, -3), bar = ore && mk[ore + ' 주괴'];
      return bar > 0 ? { v: bar * H.INGOT[ore], est: true } : null;
    };
    const t = v => v < 60 ? v + '초' : `${Math.floor(v / 60)}분${v % 60 ? ` ${v % 60}초` : ''}`;
    $('benchTable').innerHTML = `<thead><tr><th>만드는 것</th><th>재료 (1번)</th><th class="n">나오는 개수</th><th class="n">시간</th><th class="n">1개 재료비</th><th class="n">거래소 1개</th></tr></thead><tbody>` + HubCore.bench(H.BENCH, price).map(r =>
      `<tr><td>${r.name}</td><td>${r.parts.map(x => `${x.m} ${x.c}`).join(', ')}</td><td class="n">${r.n}개</td><td class="n">${t(r.sec)}</td><td class="n big">${r.unit == null ? '-' : (r.est ? '약 ' : '') + num(r.unit)}</td><td class="n">${r.market ? num(r.market.v) : '-'}</td></tr>`).join('') + '</tbody>';
  }

  function dataView() {
    $('recipeTitle').textContent = `${job.thing} ${job.items.length}종 재료와 가격`;
    $('recipeTable').innerHTML = `<thead><tr><th>${job.thing}</th><th class="n">숙련도</th><th class="n">일반</th><th class="n">고급</th><th class="n">희귀</th>${job.recipeHead.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>` + job.items.map(p =>
      `<tr><td><div class="name">${icon(p)}${p.name}</div></td><td class="n">${p.lv}</td>${[0, 1, 2].map(i => `<td class="n">${p.price && p.price[i] || '-'}</td>`).join('')}${job.recipe(p).map(x => `<td>${x}</td>`).join('')}</tr>`).join('') + '</tbody>';
    benchView();
    const t = job.trade;
    $('trade').innerHTML = `<h2>${t.name} 무역 (하루 최대)</h2><table><thead><tr><th>차수</th><th>종류마다 하루 수량</th><th class="n">쿠키</th></tr></thead><tbody>${t.rows.map(([q, c], i) => `<tr><td>${i + 1}차</td><td>${q}</td><td class="n">${num(c)}</td></tr>`).join('')}</tbody></table>
      <p class="muted">채집물 3개 = 1상자. 희귀 상자는 3시간마다 열리는 변동 납품에서 상자당 ${t.rare}까지.</p>`;
    $('costs').innerHTML = `<h2>그 밖의 비용</h2><table><thead><tr><th>항목</th><th class="n">쿠키</th></tr></thead><tbody>${job.costs.map(([n, c]) => `<tr><td class="wrap">${n}</td><td class="n wrap">${c}</td></tr>`).join('')}</tbody></table>`;
    $('quest').innerHTML = `<h2>직업 퀘스트 1개 보상</h2><div class="scrollin"><table><thead><tr><th>기간</th><th class="n">쿠키</th>${[1, 2, 3, 4].map(i => `<th class="n">${i}차 경험치</th>`).join('')}</tr></thead><tbody>${job.quest.map(([n, c, e]) => `<tr><td>${n}</td><td class="n">${num(c)}</td>${e.map(x => `<td class="n">${num(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <h2 class="gap">공개되지 않은 값</h2><ul class="rules">${job.unknown.map(x => `<li>${x}</li>`).join('')}</ul>`;
    $('rules').innerHTML = `<h2>계산 기준</h2><ul class="rules">${[...job.rules, '많이 팔아서 상점가 내려가는 건 계산에 없음.', '플리마켓 값은 거래소 3일 평균에서 수수료 뺀 값. 만든 게 다 팔렸을 때 기준.', '비싼 쪽: 별마다 더 비싼 곳에 팖. 플리마켓에는 1시간에 만든 것 중 그 별의 서버 하루 거래량만큼만(며칠씩 만드는 숙련도 화면은 24로 나눠서) 팔리고 나머지는 상점에 판다고 봄. 이미 그날 판 것이 있으면 실제로는 더 적게 벎.'].map(x => `<li>${x}</li>`).join('')}</ul>
      <p class="muted">출처: <a href="${job.wiki}" target="_blank" rel="noopener">기린월드 위키</a> · 패치노트 R 1.1.0 (2027-01-01), <a href="https://giraffemc.com/prices" target="_blank" rel="noopener">변동 시세</a>. 비공식 도구</p>`;
  }

  const views = { profit: profitView, enhance: enhanceView, level: levelView, price: priceView, data: dataView, gather: () => Gather.draw(job, market), work: () => Gather.work(job, market), trend: () => Trend.draw(job, market) };
  function draw() {
    $('tier').textContent = C.tier(s.lv) + '차'; $('stands').parentNode.hidden = !job.stand; if (job.stand) { $('standName').textContent = job.stand + ' 수'; $('stands').placeholder = `자동 ${job.calc.stands(s.lv)}`; } $('feed').textContent = feedText;
    const hub = document.body.dataset.hub; // 할 일 · 차익 같은 공통 화면이 열려 있으면 직업 화면은 숨긴다
    document.querySelectorAll('[data-tab]').forEach(b => { b.setAttribute('aria-selected', !hub && b.dataset.tab === s.tab); $('tab-' + b.dataset.tab).hidden = !!hub || b.dataset.tab !== s.tab; });
    // 직업 종류에 안 맞는 화면 단추는 숨긴다 (만드는 직업 · 캐는 직업)
    document.querySelectorAll('button[data-tab][data-kind]').forEach(b => { b.hidden = b.dataset.kind !== (job.gather ? 'gather' : 'craft'); });
    document.body.dataset.kind = job.gather ? 'gather' : 'craft'; document.body.dataset.tab = s.tab;

    enchFill();
    if (!hub) views[s.tab]();
    subsView(); save(job.key, s);
    document.dispatchEvent(new Event('drawn'));
  }

  const steps = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}">${a + i ? '+' + (a + i) : '강화 없음'}</option>`).join('');
  $('plus').innerHTML = $('from').innerHTML = steps(0, 20); $('to').innerHTML = steps(1, 20);

  const ids = () => [...common, ...job.fields.map(f => f.id)];
  const fill = () => ids().forEach(f => { const e = $(f); if (e.type === 'checkbox') e.checked = s[f]; else e.value = s[f]; });
  function bind(f) {
    const e = $(f);
    e.addEventListener(e.type === 'number' ? 'input' : 'change', () => {
      if (e.type === 'checkbox') s[f] = e.checked;
      else if (typeof first[f] !== 'number') { if (e.type === 'number' && e.value !== '') e.value = Math.min(+e.max || TOP, Math.max(0, +e.value)); s[f] = e.value; }
      else {
        if (e.value === '') return;
        let v = +e.value; if (e.min) v = Math.max(+e.min, v); if (e.max) v = Math.min(+e.max, v);
        s[f] = ['lv', 'target', 'count'].includes(f) ? Math.round(v) : v;
      }
      if (f === 'count') { timeView(); save(job.key, s); } else draw();
    });
    e.addEventListener('blur', fill);
  }
  const fieldHtml = f => f.type === 'check' ? `<label class="chk"><input type="checkbox" id="${f.id}"> ${f.label}</label>`
    : f.type === 'avg' ? `<label>${f.label} <input type="number" id="${f.id}" min="0" max="${TOP}" step="0.1" placeholder="시세"></label>`
    : f.type === 'select' ? `<label>${f.label} <select id="${f.id}">${f.options.map(x => `<option>${x}</option>`).join('')}</select></label>`
    : `<label><span>${f.label} <span class="unit">${f.unit}</span></span><input type="number" id="${f.id}" min="${f.min}"max="${f.max ?? TOP}" step="${f.step}"></label>`;

  function openJob(name, tab) {
    job = JOBS[name];
    first = { tab: 'profit', count: 100, lv: 30, plus: 0, priceMode: 'live', matPrice: 'avg', fee: 3, want: -1, pick: job.first, from: 0, to: 10, guard: 'auto', matPiece: '', matSoul: '', matEmerald: '', matStone: '', target: 40, expBonus: 0, stands: '' };
    job.fields.forEach(f => { first[f.id] = f.init; });
    s = Object.assign({}, first, { prices: {} }, read(job.key), { tab: tab || 'profit' });
    if (job.gather ? !['gather', 'enhance'].includes(s.tab) : ['work', 'gather'].includes(s.tab) || s.tab === 'trend' && !job.shopId) s.tab = job.gather ? 'gather' : 'profit'; // 그 직업에 없는 화면이면 첫 화면으로
    if (!MAT[s.matPrice]) s.matPrice = 'avg';
    if (![-1, 0, 1, 2].includes(s.want)) s.want = -1;
    s.ench = C.SLOT.map((_, i) => { const x = Array.isArray(s.ench) ? String(s.ench[i] || '') : '', [n, l] = x.split(':'), e = job.enchant && job.enchant[n]; return e && !!e.special === (i === 3) && +l >= 1 && +l <= 5 ? x : ''; });
    for (const k in s.prices) if (!(s.prices[k] >= 0 && s.prices[k] <= TOP)) delete s.prices[k]; // 전에 저장된 잘못된 값은 버린다
    job.fields.forEach(f => { if (f.was != null && +s[f.id] === f.was) s[f.id] = f.init; }); // 패치 전 기본값
    job.fields.forEach(f => { if (f.type !== 'check' && f.type !== 'select' && !(+s[f.id] >= 0 && +s[f.id] <= (f.max ?? TOP))) s[f.id] = f.init; });
    $('fields').innerHTML = job.fields.filter(f => !f.more).map(fieldHtml).join(''); $('moreFields').innerHTML = job.fields.filter(f => f.more).map(fieldHtml).join('');
    job.fields.forEach(f => bind(f.id)); enchBox();
    $('toolName').textContent = job.tool;
    $('lvNote').textContent = `숙련도 10 · 20 · 30에서 바로 승급, 축복이랑 ${job.twinWord}로 나온 ${job.thing}도 경험치 준다고 가정.`;
    document.querySelectorAll('.rail [data-job]').forEach(b => b.setAttribute('aria-pressed', b.dataset.job === name));
    save('girin-job', name); fill(); draw();
  }
  if (innerWidth <= 800) $('subs').open = false; // 휴대폰에서는 접어 둔다
  common.forEach(bind);
  document.querySelectorAll('.rail [data-job]').forEach(b => { b.onclick = () => { openJob(b.dataset.job, s.tab); if (document.body.dataset.hub) { delete document.body.dataset.hub; document.dispatchEvent(new Event('hub')); } }; });
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { s.tab = b.dataset.tab; delete document.body.dataset.hub; document.dispatchEvent(new Event('hub')); });
  document.addEventListener('hub', () => draw());
  document.querySelectorAll('[data-basis]').forEach(b => { b.onclick = () => { s.priceMode = b.dataset.basis; fill(); draw(); }; });
  document.querySelectorAll('[data-want]').forEach(b => { b.onclick = () => { s.want = +b.dataset.want; draw(); }; });
  $('enchBox').addEventListener('change', e => {
    const row = e.target.closest('.en'), [name, lv] = row.querySelectorAll('select');
    s.ench = s.ench.map((x, i) => i === +row.dataset.slot ? (name.value ? `${name.value}:${lv.value}` : '') : x); draw();
  });
  $('profitTable').onclick = e => { const t = e.target.closest('[data-pick]'); if (t) { s.pick = t.dataset.pick; draw(); } };
  $('subsBox').addEventListener('input', e => {
    if (!e.target.dataset.price) return;
    setPrice(e.target);
    draw();
  });
  for (const box of ['detail', 'priceGroups']) $(box).addEventListener('change', e => {
    if (!e.target.dataset.price) return;
    setPrice(e.target);
    if (box === 'detail') draw(); else { subsView(); save(job.key, s); } // 재료값 탭은 다시 그리지 않아야 이어서 입력할 수 있다
  });
  document.querySelectorAll('[data-count]').forEach(b => { b.onclick = () => setCount(b.dataset.count); });
  setInterval(() => { if (s.tab === 'profit') timeView(); }, 20000); // 끝나는 시각을 지금 시각에 맞춘다
  $('clearPrices').onclick = () => { if (confirm(`${job.name} 재료값을 모두 지울까요?`)) { s.prices = {}; draw(); } };
  // 재료값을 고치면 표가 다시 그려지므로 다음 입력칸으로 초점을 옮겨 준다
  $('detail').addEventListener('keydown', e => {
    if (!e.target.dataset.price || !['Enter', 'Tab'].includes(e.key) || e.shiftKey) return;
    const all = [...$('detail').querySelectorAll('[data-price]')], i = all.indexOf(e.target) + 1;
    if (i >= all.length && e.key === 'Tab') return;
    e.preventDefault(); e.target.blur();
    const next = $('detail').querySelectorAll('[data-price]')[i]; if (next) { next.focus(); next.select(); }
  });
  $('reset').onclick = () => { s = Object.assign({}, first, { ench: ['', '', '', ''], prices: s.prices, tab: s.tab }); fill(); draw(); };
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.replaceWith(document.createElement('i')); }, true);

  async function loadShop() {
      const r = await fetch('https://giraffemc.com/prices.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      const j = await r.json(), all = {}, gi = { 일반: 0, 고급: 1, 희귀: 2 };
      Trend.take(j); // 시세 흐름 화면이 쓸 기록에 더한다
      for (const x of Object.values(JOBS).filter(x => x.shopId)) {
        const m = {};
        j.items.filter(i => i.shopId === x.shopId && i.grade in gi).forEach(i => { const n = x.live(i.baseName); (m[n] = m[n] || [null, null, null])[gi[i.grade]] = i.price; });
        // 기준가가 있는 등급이 하나라도 빠졌으면 그 항목은 기준가로 계산한다
        x.items.forEach(p => { if (m[p.name] && p.price && p.price.some((v, i) => v && !(m[p.name][i] > 0))) delete m[p.name]; });
        if (Object.keys(m).length) all[x.shopId] = m;
      }
      if (!Object.keys(all).length) throw new Error('시세 없음');
      live = all; sellAt = j.updatedAt.slice(5, 16); nextAt = j.shops[0] ? j.shops[0].nextChangeClock : '-';
  }
  // 상점 판매가와 거래소 재료값을 같이 받는다. 한쪽이 실패해도 다른 쪽은 쓴다
  async function load() {
    const [a, b] = await Promise.allSettled([loadShop(), Market.load()]);
    if (b.status === 'fulfilled') { market = b.value; if (window.Hub) Hub.market(market); }
    checked = new Date().toTimeString().slice(0, 8);
    const say = (r, at, none) => r.status === 'fulfilled' ? at : at ? `${at} (갱신 실패)` : none;
    feedText = `판매가 ${say(a, sellAt, '못 받음, 기준가')}, 재료값 ${say(b, market.when, '못 받음')}${nextAt ? `, 다음 변동 ${nextAt}` : ''} (${checked} 확인, 30초마다)`;
    $('feed').textContent = feedText;
    if (!(document.activeElement && document.activeElement.dataset.price)) draw();
    return a.status === 'fulfilled' && b.status === 'fulfilled';
  }
  let start = 'cook'; try { start = localStorage.getItem('girin-job') ? JSON.parse(localStorage.getItem('girin-job')) : start; } catch { /* 처음 값 */ }
  openJob(JOBS[start] ? start : 'cook'); load(); setInterval(load, 30000); // 30초마다 저절로 새로 받는다
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); // 다른 창을 보다 돌아오면 바로 받는다
})();
