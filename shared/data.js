// 체크메이트 리그: 기획서 수치 전부
export const GRADES = ['일반', '희귀', '에픽', '전설'];
export const GCOL = ['#8fa3b8', '#3f9cff', '#b065ff', '#ffb020'];
// 기물: n이름 g등급 c금화 hp체력 dps r사거리 s속도 iv공격간격 ab능력대기 bm건축물배수 d설명
const P = (n, g, c, hp, dps, r, s, o) => ({ n, g, c, hp, dps, r, s, iv: 0.9, ab: 0, bm: 1, rad: 0.36, ...o });
export const PIECES = {
  pawn: P('폰', 0, 40, 120, 12, 1, 2.0, { role: 'front', d: '맨 앞에서 싸웁니다. 적 건축물을 막타로 부수면 나이트, 비숍, 룩 중 하나로 승진합니다.' }),
  spray: P('스프레이', 0, 70, 140, 14, 1.5, 2.0, { iv: 0.5, role: 'front', d: '앞쪽에 물감을 뿌려 여럿을 때리고, 칠한 땅을 12초 동안 내 영토로 만듭니다.' }),
  spear: P('창병', 0, 55, 110, 13, 2, 2.0, { role: 'front', d: '양쪽 대각선 앞 두 곳을 한꺼번에 찌릅니다.' }),
  shield: P('방패병', 0, 60, 320, 8, 1, 1.7, { role: 'front', d: '앞에서 날아오는 원거리 피해를 절반만 받습니다.' }),
  sling: P('새총이', 0, 55, 80, 15, 4.5, 2.0, { iv: 1.0, shot: 'stone', role: 'back', d: '뒤에서 쏩니다. 적이 붙으면 한 걸음 물러납니다.' }),
  boom: P('폭죽이', 0, 50, 60, 180, 1, 2.8, { role: 'siege', d: '가장 가까운 건축물로 달려가 1.5칸을 터뜨립니다. 피해 180.' }),
  horn: P('나팔수', 0, 75, 100, 4, 3, 2.0, { shot: 'note', role: 'sup', d: '둘레 3칸 아군의 공격이 12% 빨라집니다. 10초마다 사기 +2.' }),
  thief: P('소매치기', 0, 65, 90, 12, 1, 3.2, { iv: 0.7, role: 'raid', d: '적 일꾼부터 노립니다. 한 번 때릴 때마다 금화 3을 훔칩니다.' }),
  wood: P('목수', 0, 70, 110, 5, 1, 2.0, { role: 'sup', d: '가까운 아군 건축물과 룩을 1초에 20씩 고칩니다.' }),
  checker: P('체커', 0, 80, 150, 14, 1, 2.2, { ab: 8, role: 'front', d: '적을 뛰어넘으며 40 피해를 줍니다. 이어서 최대 3번 뜁니다.' }),
  knight: P('나이트', 1, 110, 240, 24, 1, 2.6, { ab: 6, role: 'front', d: 'L자로 벽을 넘어 뜁니다. 착지하면 60 피해와 0.6초 기절.' }),
  bishop: P('비숍', 1, 120, 130, 22, 5, 1.9, { iv: 1.2, ab: 8, shot: 'ray', role: 'back', d: '빛줄기로 한 줄을 꿰뚫습니다. 8초마다 가장 다친 아군을 80 회복.' }),
  rook: P('룩', 1, 170, 520, 28, 1, 1.4, { iv: 1.2, ab: 10, bm: 2, rad: 0.42, role: 'siege', d: '직선 6칸을 돌진해 밀쳐냅니다. 건축물에 두 배 피해.' }),
  ninja: P('닌자', 1, 110, 160, 30, 1, 2.8, { iv: 0.7, role: 'raid', d: '싸우기 전까지 숨어 다닙니다. 첫 공격은 3배 피해.' }),
  cannon: P('대포', 1, 150, 160, 26, 7, 1.5, { iv: 1.8, shot: 'ball', rad: 0.42, role: 'back', d: '앞에 기물이나 벽이 있어야 그 너머로 쏩니다. 1.5칸 범위 피해.' }),
  ice: P('얼음술사', 1, 120, 120, 16, 4, 1.9, { iv: 0.8, shot: 'ice', role: 'back', d: '맞은 적이 30% 느려집니다. 다섯 번 맞으면 1.5초 얼어붙습니다.' }),
  twin: P('쌍둥이', 1, 120, 150, 14, 1, 2.2, { role: 'front', d: '둘이 한 자리만 차지합니다. 하나가 쓰러지면 남은 쪽 공격이 60% 빨라집니다.' }),
  alch: P('연금술사', 1, 130, 120, 18, 4, 1.9, { iv: 1.3, shot: 'acid', role: 'back', d: '3초 동안 산성 웅덩이를 만듭니다. 적을 처치하면 금화 6.' }),
  queen: P('퀸', 2, 320, 480, 62, 5, 2.4, { iv: 0.8, ab: 10, shot: 'star', rad: 0.42, role: 'back', d: '10초마다 여덟 방향으로 광선을 쏩니다. 한 줄기에 140 피해.' }),
  king: P('킹', 2, 300, 900, 34, 1, 1.5, { iv: 1.1, rad: 0.46, uniq: 1, role: 'front', d: '한 판에 하나. 둘레 4칸 아군 공격력과 방어력 +20%. 처음 쓰러질 때 룩과 자리를 바꿉니다. 죽으면 사기 −20.' }),
  griff: P('그리폰', 2, 260, 380, 44, 1, 3.0, { fly: 1, rad: 0.45, role: 'raid', d: '벽과 강 위를 날아 내리꽂습니다. 나는 동안은 원거리 공격만 맞습니다.' }),
  grave: P('묘지기', 2, 240, 220, 24, 4, 1.8, { iv: 1.1, shot: 'soul', role: 'back', d: '쓰러진 기물 자리에서 해골폰을 일으킵니다. 최대 4기.' }),
  clock: P('시계장인', 2, 230, 200, 20, 4, 1.8, { iv: 1.0, ab: 12, shot: 'gear', role: 'back', d: '12초마다 둘레 3칸의 적과 건축물을 2초 멈춥니다.' }),
  mirror: P('거울기사', 2, 250, 420, 30, 1, 2.0, { ab: 8, rad: 0.42, role: 'front', d: '맞은 원거리 피해의 35%를 되돌립니다. 8초마다 분신을 세웁니다.' }),
  eleph: P('공성 코끼리', 2, 280, 800, 32, 1, 1.2, { iv: 1.4, ab: 9, bm: 2.5, rad: 0.55, role: 'siege', d: '9초마다 발을 굴러 2칸을 기절시킵니다. 건축물에 2.5배 피해.' }),
  amazon: P('아마존', 3, 480, 650, 85, 1, 2.6, { iv: 0.8, ab: 7, rad: 0.46, role: 'front', d: '퀸과 나이트를 합친 여전사. L자로 뛰어들어 여덟 방향을 벱니다.' }),
  dragon: P('용왕', 3, 520, 900, 70, 4, 2.2, { iv: 1.0, ab: 9, fly: 1, shot: 'fire', rad: 0.6, role: 'siege', d: '하늘을 납니다. 9초마다 직선 7칸에 불을 뿜어 5초 동안 태웁니다.' }),
  gm: P('그랜드마스터', 3, 450, 400, 40, 5, 1.8, { iv: 1.0, ab: 15, shot: 'star', uniq: 1, rad: 0.46, role: 'sup', d: '한 판에 하나. 15초마다 둘레 4칸 아군을 2초 무적으로 만들고 능력을 다시 쓰게 합니다.' }),
  golem: P('체스판 골렘', 3, 500, 1500, 42, 1, 1.1, { iv: 1.5, rad: 0.66, role: 'front', d: '적의 공격을 끌어모읍니다. 쓰러지면 폰 8기로 흩어집니다.' }),
  eclipse: P('월식 주교', 3, 460, 360, 45, 6, 1.8, { iv: 1.1, ab: 11, shot: 'dark', rad: 0.46, role: 'back', d: '11초마다 검은 달을 던져 3칸의 적을 끌어당기고 200 피해.' }),
};
export const PK = Object.keys(PIECES);
// 덱에 없는 보조 유닛
export const EXTRA = {
  farmer: P('농부', 0, 100, 110, 0, 1, 1.6, {}), miner: P('광부', 0, 100, 110, 0, 1, 1.6, {}),
  skel: P('해골폰', 0, 0, 60, 8, 1, 2.0, { role: 'front' }), decoy: P('분신', 0, 0, 1, 0, 1, 2.0, { role: 'front' }),
};
export const UNITS = { ...PIECES, ...EXTRA };
export const UK = Object.keys(UNITS);
UK.forEach((k, i) => { UNITS[k].k = k; UNITS[k].i = i; });

export const BUILDS = {
  flag: { n: '깃발', c: 60, hp: 300, t: 4, d: '둘레 8칸을 내 영토로 만듭니다.', flat: 1 },
  wall: { n: '성벽', c: 25, hp: 400, t: 2, d: '길을 막습니다. 끌어서 여러 칸을 잇습니다.' },
  gate: { n: '성문', c: 60, hp: 500, t: 2, d: '내 기물만 지나갑니다.' },
  trap: { n: '함정', c: 40, hp: 1, t: 1.5, d: '적에게 안 보입니다. 밟으면 120 피해와 1.5초 기절.', flat: 1 },
  tower: { n: '망루', c: 120, hp: 500, t: 5, r: 5, dps: 20, iv: 0.8, d: '사거리 5칸, 초당 20 피해.' },
  gun: { n: '대포탑', c: 220, hp: 650, t: 6, r: 7, dps: 30, iv: 1.6, min: 2, aoe: 1.3, d: '사거리 7칸, 초당 30 범위 피해. 2칸 안은 못 쏩니다.' },
  field: { n: '밭', c: 90, hp: 300, t: 4, max: 2, d: '농부의 수확이 25% 빨라집니다. 2개까지.' },
  drill: { n: '굴착기', c: 130, hp: 350, t: 4, max: 2, d: '광부의 채굴이 25% 빨라집니다. 2개까지.' },
  smelt: { n: '제련소', c: 160, hp: 400, t: 5, max: 1, d: '광물을 바꿀 때 금화 +15%. 1개까지.' },
  barrack: { n: '병영', c: 150, hp: 450, t: 5, max: 2, d: '소환하는 기물의 체력 +8%. 2개까지.' },
  heal: { n: '치료소', c: 140, hp: 350, t: 5, r: 4, d: '둘레 4칸 아군이 1초에 체력 2%씩 회복합니다.' },
  drum: { n: '북탑', c: 130, hp: 350, t: 5, max: 1, d: '내 사기가 40 아래로 안 내려갑니다. 1개까지.' },
  core: { n: '메인 코어', c: 0, hp: 8000, t: 0, r: 6.5, dps: 80, iv: 0.5 },
  rubble: { n: '무너진 벽', c: 0, hp: 500, t: 0 },
  bridge: { n: '다리', c: 0, hp: 700, t: 0, flat: 1 },
};
export const BK = Object.keys(BUILDS);
BK.forEach((k, i) => { BUILDS[k].k = k; BUILDS[k].i = i; });
export const BUILD_MENU = ['flag', 'tower', 'gun', 'wall', 'gate', 'trap', 'drill', 'field', 'smelt', 'barrack', 'heal', 'drum'];

export const ORES = [['돌 조각', 58, 8], ['철광석', 27, 16], ['은광석', 10, 35], ['금광석', 4, 80], ['다이아몬드', 1, 250]];
export const HERBS = [
  { n: '붉은 잎', p: 35, d: '20초 동안 공격력 +15%', m: 6 }, { n: '푸른 잎', p: 35, d: '20초 동안 받는 피해 −15%', m: 6 },
  { n: '초록 잎', p: 22, d: '최대 체력의 25% 회복', m: 6 }, { n: '황금 잎', p: 8, d: '20초 동안 공격력 +15%, 받는 피해 −15%', m: 25 }];
export const FORMS = [
  { n: '진법 없음', d: '각자 속도로 갑니다.' }, { n: '쐐기', d: '첫 부딪힘 피해 +20%, 옆에서 받는 피해 +10%' },
  { n: '방패벽', d: '앞에서 받는 피해 −15%, 속도 −15%' }, { n: '양날개', d: '옆과 뒤를 칠 때 피해 +20%' },
  { n: '흩어지기', d: '범위 피해 −35%' }, { n: '종대', d: '속도 +20%, 받는 피해 +10%' }, { n: '호위', d: '뒷줄 사거리 +0.5칸' }];
export const CORE_HP = { 2: 15000, 3: 12000, 4: 9500, 5: 9000, 6: 8500 };
export const OUTPOSTS = {
  tower: { n: '버려진 망루터', b: [['tower', -1, 0], ['tower', 1, 0]] }, mine: { n: '폐광', b: [['drill', 0, 0]] },
  farm: { n: '묵은 농장', b: [['field', -1, 0], ['field', 1, 0]] }, barrack: { n: '옛 병영', b: [['barrack', 0, 0], ['wall', -2, -1], ['wall', -2, 1], ['wall', 2, -1], ['wall', 2, 1]] },
  temple: { n: '무너진 신전', b: [['heal', 0, 0]] }, gun: { n: '대포 언덕', b: [['gun', 0, 0]] }, fort: { n: '중앙 요새', b: [['gun', -1, 0], ['gun', 1, 0]] }, core: { n: '무너진 코어', b: [] } };
export const COLORS = [
  { n: '상아', m: '#f3e6c8', d: '#c9a96e', l: '#fffaf0', t: '#fbe9ae' }, { n: '먹색', m: '#4a4f63', d: '#2b2e3d', l: '#767d99', t: '#5b6180' },
  { n: '빨강', m: '#e8505b', d: '#a92a3c', l: '#ff8f8f', t: '#e8505b' }, { n: '파랑', m: '#3f8efc', d: '#2258b8', l: '#86bcff', t: '#3f8efc' },
  { n: '초록', m: '#3fb868', d: '#217a45', l: '#86e0a0', t: '#3fb868' }, { n: '노랑', m: '#ffa927', d: '#b86a0f', l: '#ffd27a', t: '#ff9416' }];

// ---- 계정 ----
export const LEVEL_MAX = 100;
export const xpNeed = (lv) => 100 + 40 * Math.min(lv, 40);
export const UNLOCKS = [[1, ['pawn', 'spray', 'shield', 'sling', 'spear', 'knight', 'rook']], [3, ['boom', 'horn', 'bishop']], [6, ['thief', 'wood', 'ice', 'twin']], [10, ['checker', 'ninja', 'queen', 'king']], [14, ['cannon', 'alch', 'griff']], [18, ['grave', 'eleph', 'amazon']], [22, ['clock', 'mirror', 'golem']], [26, ['dragon', 'eclipse']], [30, ['gm']]];
export const unlockLevel = (k) => { for (const [l, a] of UNLOCKS) if (a.includes(k)) return l; return 1; };
export function levelBonus(lv) { let gold = 0; for (const [l, g] of [[3, 10], [6, 20], [14, 30], [22, 40], [30, 50], [40, 55], [50, 60], [60, 65], [70, 70], [80, 75], [90, 80], [100, 100]]) if (lv >= l) gold = g; return { gold, morale: lv >= 10 ? 55 : 50, herbs: [lv >= 18 ? 1 : 0, lv >= 26 ? 1 : 0, 0, 0] }; }
export const START_DECK = UNLOCKS[0][1].slice();
export const CHESTS = [
  { k: 0, n: '일반 보물상자', c: 200, lv: 1, p: [80, 17, 2.7, 0.3], sure: -1 }, { k: 1, n: '희귀 보물상자', c: 500, lv: 3, p: [55, 37, 7, 1], sure: 1 },
  { k: 2, n: '에픽 보물상자', c: 1200, lv: 10, p: [25, 45, 27, 3], sure: 2 }, { k: 3, n: '전설 보물상자', c: 3000, lv: 18, p: [0, 45, 43, 12], sure: 3 }];
export const CARD_PRICE = [40, 120, 420, 1500];
export const STAR_NEED = [[3, 6, 12, 24], [2, 4, 8, 16], [2, 3, 5, 8], [1, 2, 3, 4]];
export const UP_MULT = [1, 1.5, 2, 3];
export const MAX_UP = 15;
export const upCost = (k, lv) => Math.round(lv * 40 * UP_MULT[PIECES[k].g]);
export const statMul = (lv, st) => (1 + 0.04 * (lv - 1)) * (1 + 0.06 * (st - 1));
// 성장 트리: 가지마다 13칸. 뿌리 1 → 2 → 4 → 6으로 갈라진다. [설명, 능력, 값, 그림]
export const TPAR = [-1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 6], TDEP = [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3], TCOST = [2, 3, 5, 6];
export const TREE = [
  { k: 'army', n: '군세', col: '#ff6b6b', sub: ['병력', '정예'], f: [['최대 기물 +1', 'cap', 1, 'pawn'], ['최대 기물 +1', 'cap', 1, 'pawn'], ['기물 체력 +2%', 'hp', .02, 'shield'], ['최대 기물 +1', 'cap', 1, 'twin'], ['최대 기물 +1', 'cap', 1, 'spear'], ['기물 체력 +2%', 'hp', .02, 'rook'], ['기물 공격력 +2%', 'atk', .02, 'knight'], ['최대 기물 +2', 'cap', 2, 'bishop'], ['최대 기물 +3', 'cap', 3, 'queen'], ['최대 기물 +3', 'cap', 3, 'king'], ['기물 체력 +4%', 'hp', .04, 'golem'], ['기물 공격력 +2%', 'atk', .02, 'ninja'], ['기물 공격력 +3%', 'atk', .03, 'amazon']] },
  { k: 'mine', n: '채굴', col: '#ffc145', sub: ['채굴', '거래'], f: [['광부 속도 +3%', 'mspd', .03, 'miner'], ['광부 속도 +3%', 'mspd', .03, 'miner'], ['시작 금화 +5', 'sgold', 5, '$'], ['광부 속도 +4%', 'mspd', .04, 'b_drill'], ['은광석 확률 1.2배', 'silver', .2, 'o2'], ['시작 금화 +10', 'sgold', 10, '$'], ['광물 값 +2%', 'ore', .02, 'b_smelt'], ['광부 속도 +5%', 'mspd', .05, 'b_drill'], ['일꾼 값 −10%', 'cheapW', .1, 'farmer'], ['금광석·다이아 확률 1.5배', 'rare', .5, 'o4'], ['시작 금화 +20', 'sgold', 20, '$'], ['광물 값 +3%', 'ore', .03, 'b_smelt'], ['묶음 교환 보너스 +10%', 'bundle', .1, 'o3']] },
  { k: 'farm', n: '농사', col: '#5ed27a', sub: ['수확', '약효'], f: [['농부 속도 +3%', 'fspd', .03, 'farmer'], ['농부 속도 +4%', 'fspd', .04, 'farmer'], ['약초 지속 +1초', 'hdur', 1, 'h0'], ['농부 속도 +5%', 'fspd', .05, 'b_field'], ['황금 잎 확률 1.3배', 'goldH', .3, 'h3'], ['약초 지속 +2초', 'hdur', 2, 'h1'], ['약초 사기 +2', 'hMor', 2, 'horn'], ['농부 속도 +6%', 'fspd', .06, 'b_field'], ['붉은 잎 1개로 시작', 'hStart', 1, 'h0'], ['황금 잎 확률 +0.7배', 'goldH', .7, 'h3'], ['약초 지속 +3초', 'hdur', 3, 'h1'], ['약초 사기 +3', 'hMor', 3, 'horn'], ['초록 잎 회복 +8%', 'hHeal', .08, 'h2']] },
  { k: 'build', n: '건축', col: '#4fb8ff', sub: ['요새', '공사'], f: [['건축물 체력 +3%', 'bhp', .03, 'b_wall'], ['건축물 체력 +4%', 'bhp', .04, 'b_wall'], ['짓는 속도 +8%', 'bspd', .08, 'wood'], ['건축물 체력 +4%', 'bhp', .04, 'b_gate'], ['망루·대포탑 공격 +5%', 'tdmg', .05, 'b_tower'], ['짓는 속도 +10%', 'bspd', .1, 'wood'], ['함정 피해 +20%', 'trap', .2, 'b_trap'], ['건축물 체력 +6%', 'bhp', .06, 'b_gate'], ['코어 체력 +4%', 'core', .04, 'b_core'], ['망루·대포탑 공격 +8%', 'tdmg', .08, 'b_gun'], ['부서진 건축물 값 30% 환급', 'refund', .3, 'b_barrack'], ['함정 피해 +30%', 'trap', .3, 'b_trap'], ['짓는 속도 +15%', 'bspd', .15, 'wood']] },
  { k: 'land', n: '영토', col: '#b07cff', sub: ['점령', '확장'], f: [['점령 속도 +5%', 'cspd', .05, 'b_flag'], ['점령 속도 +5%', 'cspd', .05, 'b_flag'], ['스프레이 땅 +1초', 'spT', 1, 'spray'], ['점령 속도 +8%', 'cspd', .08, 'b_flag'], ['점령할 때 사기 +2', 'cmor', 2, 'horn'], ['스프레이 땅 +2초', 'spT', 2, 'spray'], ['깃발 체력 +20%', 'fhp', .2, 'b_flag'], ['점령 속도 +10%', 'cspd', .1, 'b_flag'], ['내 영토에서 이동 +6%', 'own', .06, 'griff'], ['점령할 때 금화 +30', 'cgold', 30, '$'], ['스프레이 피해 +15%', 'spD', .15, 'spray'], ['깃발 범위 8칸 → 9칸', 'flagR', 1, 'b_flag'], ['깃발 체력 +30%', 'fhp', .3, 'b_flag']] },
  { k: 'cmd', n: '지휘', col: '#ff8ad1', sub: ['진법', '사기'], f: [['진법 효과 +5%', 'form', .05, 'king'], ['진법 효과 +5%', 'form', .05, 'shield'], ['사기 상승 +5%', 'mor', .05, 'b_drum'], ['진법 효과 +6%', 'form', .06, 'bishop'], ['이동 속도 +2%', 'move', .02, 'knight'], ['사기 상승 +6%', 'mor', .06, 'b_drum'], ['시작 사기 +2', 'smor', 2, 'horn'], ['진법 효과 +8%', 'form', .08, 'queen'], ['능력 대기 시간 −5%', 'abcd', .05, 'clock'], ['이동 속도 +3%', 'move', .03, 'griff'], ['사기 감소 −15%', 'mloss', .15, 'b_drum'], ['부대 3개 → 4개', 'sq', 1, 'gm'], ['시작 사기 +3', 'smor', 3, 'horn']] }];
export const treeCost = (i) => TCOST[TDEP[i]];
export function treeStats(list) { const S = { cap: 0, hp: 0, atk: 0, mspd: 0, sgold: 0, silver: 0, ore: 0, cheapW: 0, rare: 0, bundle: 0, fspd: 0, hdur: 0, goldH: 0, hMor: 0, hStart: 0, hHeal: 0, bhp: 0, bspd: 0, tdmg: 0, trap: 0, core: 0, refund: 0, cspd: 0, spT: 0, cmor: 0, fhp: 0, own: 0, cgold: 0, spD: 0, flagR: 0, form: 0, mor: 0, move: 0, smor: 0, abcd: 0, mloss: 0, sq: 0 }; const got = new Set(Array.isArray(list) ? list : []); for (const t of TREE) t.f.forEach((f, i) => { if (!got.has(t.k + i)) return; let p = TPAR[i]; while (p >= 0) { if (!got.has(t.k + p)) return; p = TPAR[p]; } S[f[1]] += f[2]; }); return S; }
// 리그: 브론즈~오팔은 V~I, 그 위는 단일 (100점마다 한 칸)
export const LEAGUES = [
  { n: '브론즈', c: ['#d98c5f', '#8a4a26'] }, { n: '실버', c: ['#dfe7f0', '#8693a5'] }, { n: '골드', c: ['#ffd766', '#c2861a'] }, { n: '플래티넘', c: ['#9fe8e0', '#3c9c9a'] }, { n: '에메랄드', c: ['#5fe39a', '#158a57'] }, { n: '다이아몬드', c: ['#8fd0ff', '#2f6fe0'] }, { n: '오팔', c: ['#ffc4f0', '#8f7bff'] },
  { n: '샤인', c: ['#fff3b0', '#ff9d3c'] }, { n: '레전드', c: ['#ff8a65', '#c2185b'] }, { n: '울트라', c: ['#c77dff', '#4a148c'] }, { n: '인피니티', c: ['#7df9ff', '#0a1a5c'] }];
const ROM = ['V', 'IV', 'III', 'II', 'I'];
export function leagueOf(pt) { const s = Math.max(0, Math.floor(pt / 100)); if (s < 35) return { i: Math.floor(s / 5), n: LEAGUES[Math.floor(s / 5)].n + ' ' + ROM[s % 5], step: s, p: pt % 100, sub: ROM[s % 5] }; const j = Math.min(10, 7 + Math.floor((s - 35) / 5)); return { i: j, n: LEAGUES[j].n, step: s, p: j === 10 ? pt - 5000 : (pt - 3500) % 500, sub: '' }; }
export const LP = { 2: [30, -20], 3: [35, 0, -20], 4: [40, 15, -10, -20], 5: [40, 20, 0, -10, -20], 6: [45, 25, 10, -5, -15, -25] };
export const BOT_NAMES = ['체크왕민수', '폰장군', '비숍의눈물', '룩앤롤', '졸리다', '달빛기사', '나무늘보', '한수배웁니다', '퀸은못말려', '깃발꽂는곰', '감자전', '스프레이장인', '새벽네시', '고등어구이', '묵찌빠고수', '초코우유', '검은말', '흰말', '장기두다옴', '코어지킴이', '영토욕심쟁이', '두부한모', '킹받네', '체스초보', '바람개비', '밤양갱', '은하수', '호두과자', '직진만함', '광부1호', '떡볶이', '쌍둥이형', '해골수집가', '귤박스', '폭죽놀이', '눈사람', '고양이집사', '느긋한거북', '번개손', '체커의역습'];
