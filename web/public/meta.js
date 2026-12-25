// 전체 통계: 모은 판 전체에서 낸 값. 탭마다 파일 하나이고, 빈 상자(root)와 화면 조각(ui)을 받아 그린다. ui.signal은 탭을 떠나면 끊긴다
import play from './play.js';
import tier from './tier.js';
import when from './when.js';

const late = (name) => async (root, ui) => { const m = await import('./trend.js'); if (!ui.signal.aborted) m[name](root, ui); }; // 이 탭들은 열 때만 불러온다
const TABS = { '': ['티어', tier], kit: ['장비', late('kit')], play: ['고티어 플레이', play], week: ['주간', late('week')], patch: ['패치', late('patch')], fix: ['정정', async (root, ui) => { const m = await import('./fixes.js'); if (!ui.signal.aborted) m.default(root, ui); }], when: ['시각 · 맵', when] }; // 주소 #meta/<이름> → [탭 글, 그리는 함수]
const SETS = [['무기', ['', 'kit']], ['고티어 플레이', ['play']], ['변화', ['week', 'patch', 'fix']], ['시각 · 맵', ['when']]]; // 큰 탭 → 그 안의 화면. 하나뿐이면 둘째 줄이 없다

// at: 주소의 #meta/ 뒤. 돌려주는 함수는 화면을 떠날 때 부른다
export function meta(at, { app, hub, up, ...ui }) {
  const live = new AbortController(), { h } = ui, tab = TABS[at] ? at : '', root = h('div'), go = (k) => { location.replace(k ? `#meta/${k}` : '#meta'); }, set = SETS.find(([, l]) => l.includes(tab))[1];
  app.replaceChildren(hub(h('.feedbox.stats', {}, h('header.topbar', {}, h('a.home-link', up, '←'), h('h1', {}, '전체 통계')), h('.pick', {}, ui.seg('통계 종류', SETS.map(([text, [k]]) => [k, text]), set[0], go), set.length > 1 && ui.seg('세부', set.map((k) => [k, TABS[k][0]]), tab, go)), root))); scrollTo(0, 0);
  Promise.resolve(TABS[tab][1](root, { ...ui, signal: live.signal })).catch((e) => { console.error(e); if (!live.signal.aborted) root.replaceChildren(h('p.none', { role: 'alert' }, '통계를 불러오지 못함')); });
  return () => live.abort();
}
