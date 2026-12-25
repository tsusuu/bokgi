// 내 통계 화면의 조건: 필터와, 보고 있는 묶음의 기준들. 게시판으로 주고받는 것은 이 이름과 값뿐이고 글을 코드로 실행하지 않는다
// 형식이 바뀌면 V를 올리고 cleanCond에서 옛 것을 새 모양으로 바꾼다. 모르는 버전, 칸, 값은 거절한다
export const V = 1;
const TYPE = ['매치 종류', { '': '모든 매치', competitive: '경쟁전', official: '일반전' }], BARE = ['봇', { false: '봇 포함', true: '봇 빼기' }];
const NUM = ['지표', { 0: '평균 딜량', 1: '평균 킬', 2: '평균 순위', 3: '명중률', 4: '헤드샷', 5: 'K/D' }];
// 묶음마다 [이름, { 기준: [이름, { 값: 글 }] }]. 값은 app.js의 stat… 변수에 그대로 들어간다
export const PARTS = {
  flow: ['요약', { num: NUM, met: ['매칭 상대 점수', { mine: '내 점수', at: '기간' }] }],
  fight: ['교전', { duel: ['팀 교전 승률', { first: '선공', far: '거리', size: '인원', high: '높이', late: '투척', join: '참여율' }], third: ['어나더', { won: '승률', when: '시간' }], long: ['교전 길이별', { won: '승률', dmg: '피해', used: '아이템', gap: '간격' }], habit: ['교전 습관', { give: '사격', take: '피격' }], scene: ['장면', { multi: '30초 안에 3명', nade: '투척 기절', far: '300m 넘는 기절', solo: '혼자 남아 기절' }], team: ['장면의 사람', { false: '나만', true: '팀원 포함' }] }],
  hurt: ['무기·피해', { phase: ['페이즈별', { 0: '딜량', 1: '킬' }], part: ['부위', { hit: '맞힘', hurt: '맞음' }], nade: ['투척물', { out: '던짐', in: '맞음', own: '아군', smoke: '연막' }] }],
  run: ['운영', {}],
  team: ['팀', { num: NUM, rank: ['팀 조합', { rp: '점수 등락', rank: '평균 순위', win: '치킨 비율' }] }],
};
const has = Object.hasOwn, sort = (list) => (has(list, 'false') ? 'boolean' : has(list, '0') ? 'number' : 'string'), fits = ([, list], v) => typeof v === sort(list) && has(list, String(v));
const keysOf = (o) => ({ type: TYPE, bare: BARE, ...PARTS[o.tab][1] });
// 맞으면 새로 만든 조건, 아니면 null
export function cleanCond(o) {
  if (!o || typeof o !== 'object' || o.v !== V || typeof o.tab !== 'string' || !has(PARTS, o.tab)) return null;
  const keys = keysOf(o); if (Object.keys(o).length !== Object.keys(keys).length + 2) return null;
  const out = { v: V, tab: o.tab }; for (const [k, list] of Object.entries(keys)) { if (!has(o, k) || !fits(list, o[k])) return null; out[k] = o[k]; }
  return out;
}
// 화면의 값들에서 그 묶음에 드는 것만 고른다
export const pickCond = (all) => cleanCond({ v: V, tab: all.tab, ...Object.fromEntries(Object.keys(keysOf(all)).map((k) => [k, all[k]])) });
// 사람이 읽는 글 [[이름, 값]]
export const sayCond = (c) => [['묶음', PARTS[c.tab][0]], ...Object.entries(keysOf(c)).map(([k, [name, list]]) => [name, list[c[k]]])];
