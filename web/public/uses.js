// 앱에서 연 기능의 횟수(영서만 보는 관리자 패널). 여기 있는 이름과 숫자만 보내고 서버도 이것만 받는다. 새 편의기능을 넣으면 여기에도 한 칸
export const USES = {
  tools: '편의기능', map: '맵 지도', mortar: '박격포', meta: '전체 통계', drop: '낙하지점', zone: '자기장 생존율', gear: '무기·장비', check: '게임 전 점검', team: '팀 나누기', cup: '대회 점수', goal: '목표 티어', table: '점수 기준표', bp: '목표 BP', ratio: '화면 비율', vs: '즐겨찾기 비교', top: '랭킹', clans: '클랜 랭킹', foes: '제재된 상대', event: '이벤트·상점', coin: 'G-COIN 계산', esports: 'e스포츠', next: '자기장 예측', draw: '운짱 뽑기', guide: '가이드', nick: '유저 지명', pros: '프로·스트리머', board: '게시판', film: '녹화 영상',
  list: '매치 목록', match: '상세 전적', stats: '내 통계', deaths: '자주 죽는 상황', clan: '클랜', saved: '즐겨찾기한 매치',
};
const PAGE = { p: 'list', all: 'list', s: 'stats', c: 'clan', rp: 'table', deaths: 'deaths', meta: 'meta', mortar: 'mortar', vs: 'vs', saved: 'saved', film: 'film' }; // film: 주소가 아니라 내보낼 때 센다(vod.js)
// 주소(#...)가 어느 기능인지. 닉네임, 매치 번호, 맵 이름은 버린다. 셀 것이 아니면 undefined
export function useOf(hash) {
  const [a, b] = hash.slice(1).split('/');
  if (a === 'tools') return !b ? 'tools' : Object.hasOwn(USES, b) ? b : 'map';
  if (Object.hasOwn(PAGE, a)) return a === 'p' && !b ? undefined : PAGE[a];
  return /^[0-9a-f-]{36}/.test(a) ? 'match' : undefined;
}
