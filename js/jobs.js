/* 직업별 화면 구성. 직업을 추가할 때는 여기에 항목 하나를 더한다. */
(() => {
  const D = ALCH, K = COOK;
  const chk = (id, label, more, init = false) => ({ id, label, more, type: 'check', init });
  const val = (id, label, init, max, unit, step = 1, min = 0) => ({ id, label, more: true, type: 'number', init, max, unit, step, min });
  // 마시는 비약 값. 비워 두면 플리마켓 시세를 따라간다. 예전 기본값(was)이 저장돼 있으면 비운다
  const drink = (name, shop, was, f) => Object.assign(f, { drink: name, shop, was });
  const pick = (id, label, options, more) => ({ id, label, more, type: 'select', options, init: options[0] });
  const sum = list => list.map(([n, c]) => `${n} ${c}`).join(', ');
  const uniq = list => [...new Set(list)];

  const quest = (day, week, month, sudden) => [['일일', 210, day], ['주간', 1400, week], ['월간', 4500, month], ['돌발', 400, sudden]];
  // 두 직업에 똑같이 드는 비용
  const shared = [['정수 1개 제작 시도 (성공 50%)', '1,500 + 조각 5 + 영혼석 1 + 에메랄드 5'], ['직업 변경: 옮겨 갈 직업 1~9레벨', '5,000'], ['직업 변경: 10~19레벨', '150,000'], ['직업 변경: 20~29레벨', '300,000'], ['직업 변경: 30레벨 이상', '500,000'],
    ['거래소 · 개인거래 수수료', '3% (VIP 2%, MVP 1%)'], ['우편 발송비', '1,000 (VIP 이상 면제)']];

  // 요리 재료가 물고기 · 작물 중 무엇인지. 평균값 두 칸을 모든 재료에 나눠 준다
  const kindOf = {};
  K.dishes.forEach(d => { d.fish.forEach(x => { kindOf['희귀 ' + x[0]] = 'fishAvg'; }); d.crops.forEach(x => { kindOf['희귀 ' + x[0]] = 'cropAvg'; }); });
  const avg = (id, label) => ({ id, label, more: true, type: 'avg', init: '' });

  window.JOBS = {
    alchemist: {
      name: '연금술사', key: 'girin-alchemist', shopId: 'ALCHEMIST_SHOP', subs: D.vanilla, items: D.potions, first: '산들바람',
      prepWord: '분쇄', piece: '원소의 조각', soul: '토트의 영혼석', tool: '막자', thing: '비약', unit: '병', stand: '연금대', icon: 'gf_elixir_', full: p => p.name + '의 비약', live: n => n.replace('의 비약', ''),
      calc: Calc, enchant: D.enchant, exp: D.exp, grades: ['일반', '고급', '희귀'], gradeNote: r => r.sure ? '' : ' (추정)',
      fields: [chk('powder', '가루 사용'), chk('thoth', '희귀 토트의 비약'), chk('stone', '현자의 돌', true),
        chk('twin', '확률로 2병 (12/28 추가)', true, true), chk('thirst', '갈증 100% (시간 -4.5%)', true), chk('fever', '피버 타임 20~23시 (축복 1.2배)', true),
        pick('ore', '광물 등급', ['순수한', '연금된', '강화된'], true),
        val('bookTime', '도감 시간 감소', 0, 10, '%', .01), val('bookUp', '도감 등급 상승', 0, 15, '%'), val('bookSave', '도감 손실 방지', 0, 7.5, '%', .5),
        drink('토트', D.thothCost, [147.5, D.thothCost], val('thothCost', '희귀 토트 값', '', null, '쿠키', .1))],
      potions: [['비약 없음', { thoth: false }], ['희귀 토트의 비약', { thoth: true }]],
      costFrom: { 입력: '입력한 재료값', 없음: '거래소 시세를 받거나 재료값을 다 넣으면 계산됨' },
      extra: p => `효과(일반 / 고급 / 희귀): ${p.effect}`,
      twinWord: '2병',
      priceGroups: () => [['희귀 심재', D.woods.map(w => [w, w + ' 심재'])], ...['순수한', '연금된', '강화된'].map(g => [`${g} 광물`, D.ores.map(o => [o, `${g} ${o}`])]), ['부재료', D.vanilla.map(v => [v, v])]],
      priceNote: '비워 두면 플리마켓 값(흐린 숫자). 공식 시세가 없는 재료는 플리마켓에서 확인한 거래가.',
      recipeHead: ['재료 (모두 물병 1 추가)', '희귀 확정', '효과'],
      recipe: p => [[p.wood && `${p.wood} 심재 ${p.woodN}`, p.ore && `순수한 ${p.ore} ${p.oreN}` + (p.pureOnly ? '' : ` (연금된 ${p.oreN * 3}${p.midOnly ? '' : `, 강화된 ${p.oreN * 6}`})`), sum(p.extra)].filter(Boolean).join(', '), p.sure ? '순수한 광물' : '-', p.effect],
      trade: { name: '약초', rare: '3,213쿠키이고 종류마다 2상자', rows: [['2종, 일반 3 · 고급 1상자', 4200], ['4종, 일반 6 · 고급 1상자', 13440], ['6종, 일반 7 · 고급 1상자', 22680], ['7종, 일반 12 · 고급 3상자', 52920]] },
      rules: ['별 기준: 전부는 나올 확률대로 섞은 평균. 무별, 은별, 금별은 나온 것이 모두 그 별이라고 치고 판 값이라 실제로는 이보다 섞여서 나옴.',
        '커스텀 인챈트: 콤보는 늘 10으로 가득 찼다고 봄. 줄어든 시간은 초 단위로 올림하지 않음. 피버 타임 1.2배는 지혜의 부름까지 더한 축복 확률에 곱함. 지혜의 선물과 콤보는 다른 시간 감소와 곱하고, 함께 완성된 비약에도 2병과 축복이 붙는다고 가정.',
        '한 병 시간은 초 단위 올림. 연금대를 안 쉬고 돌렸을 때 기준.',
        '순수한 광물만 넣으면 희귀 확정인 비약이 9종. 이건 토트의 비약 안 쓰는 걸로 계산.',
        '나머지 비약 등급 확률은 비공개라 12/26 수익표에서 역산. 풍요 · 화덕 · 활력도 같은 확률로 가정.',
        '재료비는 플리마켓 시세(최저가, 최고가로 바꿀 수 있음). 거래가 모자라 공식 시세가 없는 재료(뼛가루 · 물병 · 일부 심재와 광물)는 ' + SEEN.at + '에 플리마켓에서 확인한 거래가를 쓰고, 그것도 없는 부재료(수박 조각 · 말린 켈프 · 코코아 콩)는 0쿠키로 침.',
        '현자의 돌은 마나 자연 회복(분당 3)으로 쓸 수 있는 만큼만 반영.',
        '도감 효과랑 숙련도 효과가 어떻게 합쳐지는지 비공개라 시간은 곱하고 나머지는 더함.'],
      costs: [['연금대 1대 (전직 때 1대 지급)', '10,000'], ['막자 (전직 때 지급)', '2,000'], ['가공대 1대 (최대 2대)', '10,000'], ...shared],
      quest: quest([100, 1000, 2100, 5900], [1100, 10300, 20200, 58600], [3200, 31200, 60300, 175400], [290, 3200, 6100, 17500]),
      unknown: ['비약 등급의 기본 확률과 차수별 보너스 (수익표에서 추정)', '조각 · 영혼석 · 보호의 돌을 얻을 확률 (위키가 비공개로 명시)', '승급 비용과 막자사발 가격'],
      wiki: 'https://giraffemc.com/wiki/life/proficiency/alchemist',
    },
    cook: {
      name: '요리사', key: 'girin-cook', shopId: 'COOK_SHOP', subs: uniq(K.dishes.flatMap(d => d.vanilla.map(x => x[0]))), items: K.dishes, first: '쑤기미 매운탕',
      prepWord: '손질', piece: '미식의 조각', soul: '데메테르의 영혼석', tool: '식칼', thing: '요리', unit: '개', stand: '조리대', icon: 'gf_dish_', full: p => p.name, live: n => n,
      calc: CookCalc, enchant: K.enchant, exp: K.exp, grades: ['일반', '고급', '희귀', '탄 요리'], gradeNote: () => '',
      fields: [chk('prep', '재료 손질'), chk('hearth', '화덕의 비약'), chk('gourmet', '미식의 비약'), avg('fishAvg', '희귀 물고기 1개 값'), avg('cropAvg', '희귀 작물 1개 값'), chk('skills', '즉시 완성 + 연회 준비', true), pick('fish1', '1단계 물고기', ['희귀', '고급'], true),
        chk('twin', '확률로 2개 (12/28 추가)', true, true), chk('thirst', '갈증 100% (시간 -4.5%)', true), chk('fever', '피버 타임 20~23시 (축복 1.2배)', true),
        drink('화덕', 113, [84, 113], val('hearthCost', '화덕의 비약 값', '', null, '쿠키')),
        drink('미식', 174, [170, 174], val('gourmetCost', '미식의 비약 값', '', null, '쿠키')),
        val('burntRate', '손질 전 탄 확률', 10, 10, '%', .1), val('bookTime', '도감 시간 감소', 0, 12.9, '%', .01), val('bookUp', '도감 등급 상승', 0, 26, '%', .01)],
      avgOf: (key, s) => s[kindOf[key]] ?? '',
      prepare: s => {
        const prices = {};
        for (const k in kindOf) { const v = s[kindOf[k]]; if (v !== '' && +v >= 0) prices[k] = +v; }
        return { burnt: Array(5).fill(s.burntRate), strict: true, prices: Object.assign(prices, s.prices) };
      },
      potions: [['비약 없음', { hearth: false, gourmet: false }], ['희귀 화덕 (시간 -5.5%)', { hearth: true, gourmet: false }], ['희귀 미식 (손실 방지 +16%)', { hearth: false, gourmet: true }], ['둘 다', { hearth: true, gourmet: true }]],
      costFrom: { 입력: '입력한 재료값', 없음: '재료값을 다 넣어야 순수익이 나옴' },
      warn: '거래소 시세를 받아야 순수익이 나옴. 지금은 매출이랑 손익분기 재료비만 표시',
      extra: p => p.season === '-' ? '계절 재료 없음' : `재료 계절: ${p.season}`,
      twinWord: '2개',
      priceGroups: s => {
        const fish = k => uniq(K.dishes.filter(d => k ? d.kind === 's1' : d.kind !== 's1').flatMap(d => d.fish.map(f => f[0])));
        return [['희귀 물고기', [...fish(false), ...(s.fish1 === '희귀' ? fish(true) : [])].map(f => [f, '희귀 ' + f, K.floor.희귀물고기])],
          ...(s.fish1 === '고급' ? [['고급 물고기 (1단계)', fish(true).map(f => [f, '고급 ' + f, K.floor.고급물고기])]] : []),
          ['희귀 농부 작물', uniq(K.dishes.flatMap(d => d.crops.map(c => c[0]))).map(c => [c, '희귀 ' + c, K.floor.작물])],
          ['부재료 (바닐라 작물)', uniq(K.dishes.flatMap(d => d.vanilla.map(c => c[0]))).map(c => [c, c, 0])]];
      },
      priceNote: '비워 두면 플리마켓 값(흐린 숫자). 더 싸게 구하는 재료만 직접 입력.',
      recipeHead: ['물고기', '농부 작물', '바닐라 작물', '재료 계절'],
      recipe: p => [sum(p.fish) || '-', sum(p.crops) || '-', sum(p.vanilla), p.season],
      trade: { name: '향신료', rare: '2,289쿠키이고 종류마다 4상자', rows: [['1종, 일반 7 · 고급 2상자', 4290], ['2종, 일반 16 · 고급 4상자', 18720], ['3종, 일반 16 · 고급 4상자', 28080], ['4종, 일반 21 · 고급 5상자', 48360]] },
      rules: ['별 기준: 전부는 나올 확률대로 섞은 평균. 무별, 은별, 금별은 나온 것이 모두 그 별이라고 치고 판 값이라 실제로는 이보다 섞여서 나옴.',
        '커스텀 인챈트: 콤보는 늘 10으로 가득 찼다고 봄. 줄어든 시간은 초 단위로 올림하지 않음. 물오른 손길로 1개 더 만들면 재료도 한 번 더 들고 축복, 경험치, 재료 손실 방지는 안 붙음. 장인의 손맛은 탄 요리를 못 살린다고 가정. 피버 타임 1.2배는 풍요의 부름까지 더한 축복 확률에 곱함.',
        '한 개 시간은 초 단위 올림. 조리대를 안 쉬고 돌렸을 때 기준.',
        '등급 확률은 위키 값 (처음 일반 60 · 고급 25 · 희귀 5 · 탄 요리 10%).',
        '재료값은 플리마켓 시세(최저가, 최고가로 바꿀 수 있음). 공식 시세가 없는 재료(감자 · 사탕수수 같은 부재료, 고급 물고기)는 ' + SEEN.at + '에 플리마켓에서 확인한 거래가를 씀.',
        '차수가 오르면 탄 요리가 준다는데 수치가 비공개라 전부 10%로 계산. 직접 세어 본 값이 있으면 "자세한 설정"에서 변경.',
        '손질은 희귀 물고기, 작물만 가능. 종류마다 희귀 +5%p, 시간 -5%, 탄 요리 10% 감소.',
        '1단계 요리는 희귀 물고기 넣으면 고급, 고급 물고기 넣으면 일반.',
        '즉시 완성, 연회 준비는 마나 자연 회복(분당 3)으로 같이 쓸 수 있는 만큼만 반영. 연회 준비는 방금 끝난 요리까지 세어 최대 개수가 다 끝난다고 가정.',
        '도감, 갈증이 숙련도 효과랑 어떻게 합쳐지는지 비공개라 시간은 곱하고 등급 상승은 더함.'],
      costs: [['조리대 1대 (전직 때 1대 지급)', '10,000'], ['손질대 (전직 때 지급)', '30,000'], ['요리용 식칼 (전직 때 지급)', '2,000'], ['가공대 (최대 1대)', '10,000'], ...shared],
      quest: quest([100, 700, 1800, 4700], [600, 6900, 18000, 47100], [1900, 20900, 54000, 141300], [200, 2100, 5400, 14100]),
      unknown: ['2~4차의 탄 요리 확률 (10%로 계산)', '조각 · 영혼석 · 보호의 돌을 얻을 확률 (위키가 비공개로 명시)', '승급 비용'],
      wiki: 'https://giraffemc.com/wiki/life/proficiency/cook',
    },
  };
  // 캐거나 기르거나 낚는 직업. 만드는 과정이 없어 판매 비교와 강화만 쓴다 (자료는 js/hub-data.js의 GATHER)
  const gather = (id, name, tool, piece, soul) => { window.JOBS[id] = { id, gather: true, name, key: 'girin-' + id, tool, piece, soul, fields: [], subs: [], items: [], twinWord: '', thing: '' }; };
  gather('farmer', '농부', '괭이', '대지의 조각', '가이아의 영혼석');
  gather('fisher', '어부', '낚싯대', '바다의 조각', '트리톤의 영혼석');
  gather('carpenter', '목수', '도끼', '풀의 조각', '고다마의 영혼석');
  gather('miner', '광부', '곡괭이', '용암의 조각', '볼칸의 영혼석');
})();
