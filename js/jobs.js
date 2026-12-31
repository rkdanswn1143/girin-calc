/* 직업별 화면 구성. 직업을 추가할 때는 여기에 항목 하나를 더한다. */
(() => {
  const D = ALCH, K = COOK;
  const chk = (id, label, more, init = false) => ({ id, label, more, type: 'check', init });
  const val = (id, label, init, max, unit, step = 1, min = 0) => ({ id, label, more: true, type: 'number', init, max, unit, step, min });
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
      calc: Calc, exp: D.exp, grades: ['일반', '고급', '희귀'], gradeNote: r => r.sure ? '' : ' (추정)',
      fields: [chk('powder', '가루 사용'), chk('thoth', '희귀 토트의 비약'), chk('stone', '현자의 돌', true),
        chk('twin', '확률로 2병 (12/28 추가)', true, true), chk('thirst', '갈증 100% (시간 -4.5%)', true), chk('fever', '피버 타임 20~23시 (축복 1.2배)', true),
        pick('ore', '광물 등급', ['순수한', '연금된', '강화된'], true),
        val('bookTime', '도감 시간 감소', 0, 10, '%', .01), val('bookUp', '도감 등급 상승', 0, 15, '%'), val('bookSave', '도감 손실 방지', 0, 7.5, '%', .5),
        val('thothCost', '희귀 토트 값', D.thothCost, null, '쿠키', .1)],
      potions: [['비약 없음', { thoth: false }], ['희귀 토트의 비약', { thoth: true }]],
      costFrom: { 입력: '입력한 재료값', '12/26': '12/26 거래소 평균에서 역산', 없음: '재료값을 모두 입력하면 계산됩니다' },
      extra: p => `효과(일반 / 고급 / 희귀): ${p.effect}`,
      twinWord: '2병',
      priceGroups: () => [['희귀 심재', D.woods.map(w => [w, w + ' 심재'])], ...['순수한', '연금된', '강화된'].map(g => [`${g} 광물`, D.ores.map(o => [o, `${g} ${o}`])]), ['부재료', D.vanilla.map(v => [v, v])]],
      priceNote: '빈칸은 거래소 평균 시세(흐린 숫자)로 계산합니다. 부재료는 직접 구한다고 보고 0쿠키이며, 산다면 값을 넣으세요.',
      recipeHead: ['재료 (모두 물병 1 추가)', '희귀 확정', '효과'],
      recipe: p => [[p.wood && `${p.wood} 심재 ${p.woodN}`, p.ore && `순수한 ${p.ore} ${p.oreN}` + (p.pureOnly ? '' : ` (연금된 ${p.oreN * 3}${p.midOnly ? '' : `, 강화된 ${p.oreN * 6}`})`), sum(p.extra)].filter(Boolean).join(', '), p.sure ? '순수한 광물' : '-', p.effect],
      trade: { name: '약초', rare: '3,213쿠키이고 종류마다 2상자', rows: [['2종, 일반 3 · 고급 1상자', 4200], ['4종, 일반 6 · 고급 1상자', 13440], ['6종, 일반 7 · 고급 1상자', 22680], ['7종, 일반 12 · 고급 3상자', 52920]] },
      rules: ['한 병 시간은 초 단위로 올림하고, 연금대를 쉬지 않고 돌린 값입니다.',
        '순수한 광물만 넣으면 희귀로 확정되는 비약이 9종입니다. 이 비약은 토트의 비약을 쓰지 않는 것으로 계산합니다.',
        '나머지 비약의 등급 확률은 공개되지 않아 12/26 수익표에서 추정했습니다. 풍요 · 화덕 · 활력도 같은 확률로 봤습니다.',
        '재료비는 거래소 평균 시세이고, 뼛가루 · 물병 같은 부재료는 직접 구한다고 보고 0쿠키입니다. 거래소 시세를 못 받으면 12/26 재료비를 씁니다.',
        '현자의 돌은 마나 자연 회복(분당 3)으로 쓸 수 있는 만큼만 넣었습니다.',
        '도감 효과가 숙련도 효과와 어떻게 합쳐지는지는 공개되지 않아, 시간은 곱하고 나머지는 더했습니다.'],
      costs: [['연금대 1대 (전직 때 1대 지급)', '10,000'], ['막자 (전직 때 지급)', '2,000'], ...shared],
      quest: quest([100, 1000, 2100, 5900], [1100, 10300, 20200, 58600], [3200, 31200, 60300, 175400], [290, 3200, 6100, 17500]),
      unknown: ['비약 등급의 기본 확률과 차수별 보너스 (수익표에서 추정)', '조각 · 영혼석 · 보호의 돌을 얻을 확률 (위키가 비공개로 명시)', '승급 비용과 막자사발 가격'],
      wiki: 'https://giraffemc.com/wiki/life/proficiency/alchemist',
    },
    cook: {
      name: '요리사', key: 'girin-cook', shopId: 'COOK_SHOP', subs: uniq(K.dishes.flatMap(d => d.vanilla.map(x => x[0]))), items: K.dishes, first: '쑤기미 매운탕',
      prepWord: '손질', piece: '미식의 조각', soul: '데메테르의 영혼석', tool: '식칼', thing: '요리', unit: '개', stand: '조리대', icon: 'gf_dish_', full: p => p.name, live: n => n,
      calc: CookCalc, exp: K.exp, grades: ['일반', '고급', '희귀', '탄 요리'], gradeNote: () => '',
      fields: [chk('prep', '재료 손질'), chk('hearth', '화덕의 비약'), chk('gourmet', '미식의 비약'), avg('fishAvg', '희귀 물고기 1개 값'), avg('cropAvg', '희귀 작물 1개 값'), chk('skills', '즉시 완성 + 연회 준비', true), pick('fish1', '1단계 물고기', ['희귀', '고급'], true),
        chk('twin', '확률로 2개 (12/28 추가)', true, true), chk('thirst', '갈증 100% (시간 -4.5%)', true), chk('fever', '피버 타임 20~23시 (축복 1.2배)', true),
        val('hearthCost', '화덕의 비약 값', 84, null, '쿠키'),
        val('gourmetCost', '미식의 비약 값', 170, null, '쿠키'),
        val('burntRate', '손질 전 탄 확률', 10, 10, '%', .1), val('bookTime', '도감 시간 감소', 0, 12.9, '%', .01), val('bookUp', '도감 등급 상승', 0, 26, '%', .01)],
      avgOf: (key, s) => s[kindOf[key]] ?? '',
      prepare: s => {
        const prices = {};
        for (const k in kindOf) { const v = s[kindOf[k]]; if (v !== '' && +v >= 0) prices[k] = +v; }
        return { burnt: Array(5).fill(s.burntRate), strict: true, prices: Object.assign(prices, s.prices) };
      },
      potions: [['비약 없음', { hearth: false, gourmet: false }], ['희귀 화덕 (시간 -5.5%)', { hearth: true, gourmet: false }], ['희귀 미식 (손실 방지 +16%)', { hearth: false, gourmet: true }], ['둘 다', { hearth: true, gourmet: true }]],
      costFrom: { 입력: '입력한 재료값', 없음: '재료값을 모두 넣어야 순수익이 나옵니다.' },
      warn: '거래소 시세를 받으면 순수익이 나옵니다. 지금은 재료값 없이도 정확한 매출과 손익분기 재료비만 보여 줍니다.',
      extra: p => p.season === '-' ? '계절 재료 없음' : `재료 계절: ${p.season}`,
      twinWord: '2개',
      priceGroups: s => {
        const fish = k => uniq(K.dishes.filter(d => k ? d.kind === 's1' : d.kind !== 's1').flatMap(d => d.fish.map(f => f[0])));
        return [['희귀 물고기', [...fish(false), ...(s.fish1 === '희귀' ? fish(true) : [])].map(f => [f, '희귀 ' + f, K.floor.희귀물고기])],
          ...(s.fish1 === '고급' ? [['고급 물고기 (1단계)', fish(true).map(f => [f, '고급 ' + f, K.floor.고급물고기])]] : []),
          ['희귀 농부 작물', uniq(K.dishes.flatMap(d => d.crops.map(c => c[0]))).map(c => [c, '희귀 ' + c, K.floor.작물])],
          ['부재료 (바닐라 작물)', uniq(K.dishes.flatMap(d => d.vanilla.map(c => c[0]))).map(c => [c, c, 0])]];
      },
      priceNote: '빈칸은 거래소 평균 시세(흐린 숫자)로 계산합니다. 더 싸게 구하는 재료만 직접 넣으세요.',
      recipeHead: ['물고기', '농부 작물', '바닐라 작물', '재료 계절'],
      recipe: p => [sum(p.fish) || '-', sum(p.crops) || '-', sum(p.vanilla), p.season],
      trade: { name: '향신료', rare: '2,289쿠키이고 종류마다 4상자', rows: [['1종, 일반 7 · 고급 2상자', 4290], ['2종, 일반 16 · 고급 4상자', 18720], ['3종, 일반 16 · 고급 4상자', 28080], ['4종, 일반 21 · 고급 5상자', 48360]] },
      rules: ['한 개 시간은 초 단위로 올림하고, 조리대를 쉬지 않고 돌린 값입니다. 올림은 연금술사에서 확인한 방식을 그대로 썼습니다.',
        '등급 확률은 위키에 공개된 값입니다(처음 일반 60 · 고급 25 · 희귀 5 · 탄 요리 10%).',
        '차수가 오르면 탄 요리가 줄지만 수치는 공개되지 않아 모든 차수를 10%로 계산합니다. 직접 세어 본 값이 있으면 "자세한 설정"에서 바꾸세요.',
        '손질은 희귀 물고기와 작물만 됩니다. 종류마다 희귀 +5%p, 시간 -5%, 탄 요리 10% 감소입니다.',
        '1단계 요리는 희귀 물고기를 넣으면 고급, 고급 물고기를 넣으면 일반으로 나옵니다.',
        '즉시 완성과 연회 준비는 마나 자연 회복(분당 3)으로 둘을 함께 쓸 수 있는 만큼만 넣었습니다. 연회 준비는 최대 개수가 모두 끝난다고 봤습니다.',
        '도감과 갈증이 숙련도 효과와 어떻게 합쳐지는지는 공개되지 않아, 시간은 곱하고 등급 상승은 더했습니다.'],
      costs: [['조리대 1대 (전직 때 1대 지급)', '10,000'], ['손질대 (전직 때 지급)', '30,000'], ['요리용 식칼 (전직 때 지급)', '2,000'], ...shared],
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
