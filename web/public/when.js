// 표본 매치의 시작 시각과 날짜마다 나온 맵: 배그가 공개한 매치 표본을 센 것(learn/hours.py가 만든 hours.js). 이용자 수나 대기 인원이 아니라 표본 안의 비율이다
import DATA from './hours.js';
import { MAPS } from './review.js';

const TYPES = { official: '일반전', competitive: '경쟁전' }, LEAST = 300, FEW = 20; // 이보다 적으면 비율을 보이지 않는다(FEW는 하루)
const HUE = { Baltic_Main: '#6fbf73', Tiger_Main: '#e8a04c', Desert_Main: '#e3cd6b', Neon_Main: '#b58be8', Kiki_Main: '#5fb3d9', DihorOtok_Main: '#cfdbe6', Savage_Main: '#3fae9c', Summerland_Main: '#d98a7a', Chimera_Main: '#8f9bd6' };
// week: UTC 월요일 0시부터 168시간의 수. off: 이 PC의 시차(시간). days: '' 모두, 'mid' 월~금, 'end' 토·일. 반환: 0시부터 23시까지의 수
export function clockOf(week, off, days = '') {
  const out = Array(24).fill(0);
  week.forEach((n, i) => { const at = (i + Math.round(off) + 168) % 168, end = at >= 120; if (!days || end === (days === 'end')) out[at % 24] += n; });
  return out;
}

// 하루마다 { date, n, maps: [[맵, 그날의 비율]] }, 새 날부터. by: { 맵: from부터 하루씩의 수 }. 날짜는 배그 표본과 같은 UTC 하루(한국은 오전 9시부터)
export function dailyMaps(by, from, days = '') {
  const start = Date.parse(from), l = Object.entries(by), size = l[0]?.[1].length ?? 0;
  return Array.from({ length: size }, (_, i) => { const d = new Date(start + i * 86_400_000), n = l.reduce((a, [, v]) => a + v[i], 0); return { date: d, n, maps: l.filter(([, v]) => v[i]).map(([m, v]) => [m, v[i] / n]) }; })
    .filter(({ date, n }) => n >= FEW && (!days || [0, 6].includes(date.getUTCDay()) === (days === 'end'))).reverse();
}

let type = 'official', days = '';
export default function when(root, { h, svg, seg }) {
  const off = -new Date().getTimezoneOffset() / 60, W = 960, H = 220, w = W / 24, chart = h('.hours'), daily = h('.rota');
  const draw = () => {
    const c = clockOf(DATA.c[type] ?? Array(168).fill(0), off, days), n = c.reduce((a, b) => a + b, 0), top = Math.max(...c), now = new Date().getHours(), name = `아시아 ${TYPES[type]}`, rows = dailyMaps(DATA.m[type] ?? {}, DATA.from, days);
    daily.replaceChildren(...(rows.length ? rows.map(({ date, maps }) => h('.rota-day', {}, h('time', {}, date.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' })), h('div', {}, maps.map(([m, v]) => { const name = MAPS[m]?.[0] ?? m, text = `${name} ${Math.round(v * 100)}`; return h('span', { style: `flex-grow:${v.toFixed(4)};background:${HUE[m] ?? '#9aa6b2'}`, title: `${text}%` }, text); })))) : [h('p.none', {}, '표본 부족')]));
    if (n < LEAST) return chart.replaceChildren(h('p.none', {}, `표본 부족 (${n}판)`));
    const pct = (v) => `${(v / n * 100).toFixed(1)}%`;
    chart.replaceChildren(svg('svg', { viewBox: `0 0 ${W} ${H + 48}`, role: 'img', 'aria-label': `${name} 표본 매치 시작 시각, 가장 많은 때 ${c.indexOf(top)}시 ${pct(top)}` },
      ...c.flatMap((v, i) => { const y = v / top * H, x = i * w; return [svg('rect', { x: x + 3, y: 24 + H - y, width: w - 6, height: y, rx: 3, class: i === now ? 'now' : '' }, svg('title', {}, `${i}시 ${pct(v)}`)), svg('text', { x: x + w / 2, y: 18 + H - y, class: 'v' }, (v / n * 100).toFixed(1)), svg('text', { x: x + w / 2, y: H + 44 }, `${i}`)]; })));
    note.textContent = `${DATA.from.replaceAll('-', '.')} ~ ${DATA.to.replaceAll('-', '.')} · 아시아 표본 ${n.toLocaleString('ko-KR')}판 안의 비율(%)`;
  };
  const note = h('small'), pick = (label, list, now, set) => seg(label, list, now, (v) => { set(v); draw(); });
  root.append(h('.pick', {}, pick('종류', Object.entries(TYPES), type, (v) => { type = v; }), pick('요일', [['', '모든 요일'], ['mid', '월~금'], ['end', '토·일']], days, (v) => { days = v; })),
    h('section.statbox', {}, h('h2', {}, '표본 매치 시작 시각', note), chart), h('section.statbox', {}, h('h2', {}, '날짜별 맵 비율', h('small', {}, '표본 비율(%)')), daily));
  draw();
}
