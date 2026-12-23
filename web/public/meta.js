// 전체 통계: 모은 판 전체에서 낸 값. 탭마다 파일 하나이고, 빈 상자(root)와 화면 조각(ui)을 받아 그린다. ui.signal은 탭을 떠나면 끊긴다
import play from './play.js';
import tier from './tier.js';

const TABS = { '': ['무기 티어', tier], play: ['고티어 플레이', play] }; // 주소 #meta/<이름> → [탭 글, 그리는 함수]

// at: 주소의 #meta/ 뒤. 돌려주는 함수는 화면을 떠날 때 부른다
export function meta(at, { app, hub, ...ui }) {
  const live = new AbortController(), { h } = ui, tab = TABS[at] ? at : '', root = h('div'), tabs = Object.entries(TABS).map(([k, [text]]) => [k, text]);
  app.replaceChildren(hub(h('.feedbox.stats', {}, h('header.topbar', {}, h('a.home-link', { href: '#', 'aria-label': '처음 화면' }, '←'), h('h1', {}, '전체 통계')), tabs.length > 1 && h('.pick', {}, ui.seg('통계 종류', tabs, tab, (k) => { location.replace(k ? `#meta/${k}` : '#meta'); })), root))); scrollTo(0, 0);
  Promise.resolve(TABS[tab][1](root, { ...ui, signal: live.signal })).catch((e) => { console.error(e); if (!live.signal.aborted) root.replaceChildren(h('p.none', { role: 'alert' }, '통계를 불러오지 못함')); });
  return () => live.abort();
}
