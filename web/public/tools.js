// 편의기능 탭: 도구 목록과 지도. 화면 조각(h, svg 등)은 app.js가 넘겨준다
import { SPOTS } from './spots.js';
import { gcoinPlan, gcoinRate, PACKS, MAX_COIN } from './gcoin.js';
import { fit, tierOf, bandOf, climb, forecast, bell, levers, TOP } from './rp.js';
import { PLACE, MAPS, paced } from './review.js';
import { READY, N, aimer, ground as chart, heights, unpack } from './mortar.js';
import { MID, extend, jump, FAR, KEYS, SKY, SKIES, sooner } from './flight.js';
import { RADII, CROWD, GAMES, LAND, WHY, BETTER, advise, good, heat, move, nexts, share, terrain, tint } from './odds.js';
import { WHYS } from './deaths.js';
import { PUB } from './pack.js';
import { pace, roads, byCar, driving, onFoot, SPEED, TIERS } from './drive.js';
import { around, crowd, glide, rides, sight, toss, VIEW } from './scout.js';
import { danger, grow, hazard, red, rings, sides, CLIMB } from './marks.js';
import * as veil from './veil.js';

const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const HOUR = 3600_000, DAY = 24 * HOUR;
// 탈것 옆모습: [이름, 핀 색, 몸통, 창, 바퀴 가로 자리, 바퀴 반지름]
const CARS = {
  dacia: ['다시아', '#4fd6ff', 'M1 10V7Q1 5.8 3 5.6L8 5L11 1.6Q11.6 1 12.5 1H19Q20 1 20.7 1.7L24 5L27.5 5.4Q29 5.7 29 7V10Z', 'M10.2 4.9L12.4 2.2H15V4.9ZM16.2 2.2H19.2L21.8 4.9H16.2Z', [7.5, 22.8], 2.9],
  uaz: ['UAZ', '#8ff0a4', 'M1.5 10V5H9L10.8 .2H26Q27.2 .2 27.2 1.4V3.6H29V7.6H27.2V10Z', 'M10.6 4.8L11.9 1.5H16V4.8ZM17.2 1.5H21V4.8H17.2ZM22.2 1.5H25.8V4.8H22.2Z', [7, 22.5], 3.2],
  mirado: ['미라도', '#ffb347', 'M.5 10V7L2 6L11 5.4L14.6 2H20L26 5.4L29.5 6V10Z', 'M13 5.2L15.2 3H17.4V5.2ZM18.4 3H19.8L23.2 5.2H18.4Z', [6.8, 23.4], 3],
  pickup: ['픽업트럭', '#d9a6ff', 'M1 10V5.4L7.6 4.8L10.6 .6H17.6V4.6H29V10Z', 'M9.4 4.7L11.4 1.8H16.2V4.7Z', [6.8, 23], 3.2],
  pony: ['포니 쿠페', '#ffd1dc', 'M1 10V7.2L9.5 5.2L14 1.4H19.5L28.6 5.2V10Z', 'M11.6 5L14.6 2.5H17.4V5ZM18.4 2.5H19.4L24.4 5H18.4Z', [7, 23], 2.9],
  blanc: ['쿠페 SUV', '#ffe27a', 'M1 10V5.6L7.4 4.6L11.6 .6H18.5Q23 1 28.8 5V10Z', 'M9.8 4.6L12.2 1.8H16V4.6ZM17.2 1.8H18.6Q21.5 2.2 24.6 4.6H17.2Z', [7, 23], 3.4],
  niva: ['지마', '#ff9ecb', 'M1 10V6L7.6 5L10.4 .8H24.6Q25.8 .8 26.2 1.8L27.4 5L29 5.6V10Z', 'M9.6 4.8L11.6 2H16.4V4.8ZM17.6 2H23.8L24.8 4.8H17.6Z', [6.8, 23], 3.3],
  bus: ['피코 버스', '#b8e0ff', 'M1 10V2.4Q1 .4 3 .4H25.4Q27.2 .4 27.8 2.2L29 6V10Z', 'M3 4.8V2.2H8.6V4.8ZM9.8 4.8V2.2H15.4V4.8ZM16.6 4.8V2.2H22.2V4.8ZM23.4 4.8V2.2H25.6L26.6 4.8Z', [6.8, 23], 2.9],
  glider: ['글라이더', '#ff9f87', 'M1 4.6L16 .2L29 3.6L16 3.2ZM15.4 3H16.6L20.5 8.4H24V10.4H9.5L8 8.4H12.6Z', '', [10.5, 22.5], 1.9],
};
const KINDS = { room: '비밀의 방', fix: '고정젠', luck: '확률젠', car: '차', boat: '배', busy: '붐비는 동네', quiet: '한산한 동네' }, ORDER = ['luck', 'car', 'boat', 'quiet', 'busy', 'fix', 'room'];
const LUCK = ['#8b98a1', '#ffd23f', '#2fe07a']; // 확률젠 점(영서가 고른 신호등 색). 그 맵에서 나머지, 다음 30%, 상위 10%
const nameOf = (k, car) => (car ? `${CARS[car][0]} ${KINDS[k]}` : KINDS[k]);
// 켜고 끄는 단위. 고정젠은 차마다, 확률젠은 글라이더만 따로
const keysOf = (s) => (s[5] ? s[5].map((c) => `${s[0]}:${c}`) : [s[0]]);

const left = (ms) => (ms >= DAY ? `${Math.floor(ms / DAY)}일${ms < 3 * DAY ? ` ${Math.floor(ms % DAY / HOUR)}시간` : ''}` : ms >= HOUR ? `${Math.floor(ms / HOUR)}시간` : `${Math.max(1, Math.ceil(ms / 60_000))}분`);
const box = (k, v) => { try { return JSON.parse(localStorage[k]) ?? v; } catch { return v; } };

const LAB = ['next', 'draw']; // 놀이터 · 실험실: 장난 기능. 즐겨찾기하면 위로 가고, 풀면 이 칸으로 돌아온다
// 다른 기능과 놀이터의 순서가 기본 순서(by) 그대로인지. 손대지 않은 순서는 PC에 남기지 않아야 기본 순서가 바뀔 때 따라온다
export const asIs = (ids, by) => [ids.filter((id) => !LAB.includes(id)), ids.filter((id) => LAB.includes(id))].every((l) => l.every((id, i) => !i || by.indexOf(l[i - 1]) < by.indexOf(id)));
// 2026-12-23까지의 기본 순서. 그때는 자주 쓰는 기능만 끌어도 나머지 순서까지 남겨서, 이대로 남은 것은 한 번 지운다
export const OLD = ['event', 'esports', 'goal', 'table', 'top', 'clans', 'meta', 'vs', 'mortar', 'drop', 'zone', 'draw', 'team', 'cup', 'coin', 'bp', 'next', 'foes'];

// 비슷한 도구는 카드 하나로 묶고, 연 화면 위쪽의 탭으로 오간다. 첫째 도구의 이름이 곧 카드의 이름표(data-id)이고 색과 그림도 그것을 쓴다. 도구마다의 주소는 그대로다
export const SETS = { goal: ['점수·목표', ['goal', 'table', 'bp']], top: ['랭킹·비교', ['top', 'clans', 'vs', 'foes']], team: ['팀·대회', ['team', 'cup']], guide: ['가이드·게시판', ['guide', 'nick', 'pros', 'board']], check: ['게임 전 점검', ['check', 'ratio']], event: ['소식·상점', ['event', 'esports', 'coin']] };
export const cardOf = (id) => Object.keys(SETS).find((k) => SETS[k][1].includes(id)) ?? id;
// 저장된 도구 순서(묶기 전의 이름이 섞여 있을 수 있음)를 카드 순서로
export const cardsOf = (ids) => [...new Set(ids.map(cardOf))];

export function toolbox({ runCond, askCount, toast, save, h, svg, icon, blank, calm, swap, flip, pour, rise, enter, hub, app, title, nav, join, again, seg, find, trouble, foes, places }) {
  const INK = '#111820', path = (d, fill, more = {}) => svg('path', { d, fill, ...more });
  const ride = (car, bg) => { const [, , body, glass, at, r] = CARS[car]; return [path(body, INK), path(glass, bg), ...at.map((x) => svg('circle', { cx: x, cy: 10, r, fill: INK, stroke: bg, 'stroke-width': 1 }))]; };
  // 핀 하나. 두 차가 번갈아 나오는 자리는 나란히 붙인다
  function mark(kind, cars, part = 1) {
    if (kind === 'busy' || kind === 'quiet') return [svg('circle', { r: 13, fill: kind === 'busy' ? '#ff6b5e' : '#69b1ff', stroke: INK, 'stroke-width': 1.8 }), ...(part === null ? [] : [svg('text', { y: 4.5, class: 'crowd' }, part)])];
    if (kind === 'car' && !cars) return [svg('circle', { r: 5.5, fill: '#fff', stroke: INK, 'stroke-width': 2 })];
    if (kind === 'room') return [path('M0-9L9 0L0 9L-9 0Z', '#ffd23f', { stroke: INK, 'stroke-width': 2 })];
    if (kind === 'boat') return [path('M-9-2.500H9L5.500 5.500H-5.500Z', '#69b1ff', { stroke: INK, 'stroke-width': 1.8 })];
    if (!cars) { // 확률젠: [밝기 단계, 나올 확률]. 멀리서는 점, 확대하면(.near) 숫자
      const [step, pct] = part, fill = LUCK[step], dot = svg('circle', { r: [4.5, 6, 8][step], fill, stroke: INK, 'stroke-width': 1.8 }); if (pct == null) return [dot]; dot.setAttribute('class', 'dot');
      return [dot, svg('g', { class: 'pct' }, svg('rect', { x: -19, y: -10, width: 38, height: 20, rx: 10, fill, stroke: INK, 'stroke-width': 1.5 }), svg('text', { y: 4.5, fill: INK }, `${pct}%`))];
    }
    const w = 36 * cars.length;
    return cars.flatMap((c, i) => { const bg = kind !== 'fix' ? '#fff' : CARS[c][1]; return [svg('rect', { x: -w / 2 + 36 * i, y: -11, width: 36, height: 22, rx: 4, fill: bg, stroke: INK, 'stroke-width': 1.5 }), svg('g', { transform: `translate(${-w / 2 + 36 * i + 3} -7)` }, ...ride(c, bg))]; });
  }
  const badge = (kind, car) => kind === 'fix' && !car ? svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, svg('rect', { x: -8, y: -6, width: 16, height: 12, rx: 3, fill: '#4fd6ff' })) : svg('svg', { viewBox: car ? '-19 -12 38 24' : kind === 'busy' || kind === 'quiet' ? '-18 -18 36 36' : '-11 -11 22 22', 'aria-hidden': 'true' }, ...mark(kind, car && [car], kind === 'busy' || kind === 'quiet' ? null : [2]));

  // ── 봇이 모은 자료 ── 다시 물을 때는 find.js의 share가 정한다. 켜자마자 지난번 것으로 그리고, 못 받으면 예전 것이나 앱에 든 것(SPOTS)을 쓴다
  let info = box('toolsNow', null), asked = null; if (info?.v !== PUB) info = null; let bad = null; // bad: 자료를 못 받았을 때 서버의 답
  const load = () => (asked ??= find.now().then((r) => { if (!r.maps) return void (bad = r); const s = JSON.stringify({ ...r, v: PUB }); if (!info || s !== localStorage.toolsNow) { info = JSON.parse(s); localStorage.toolsNow = s; } }).finally(() => { asked = null; }));
  const weeks = () => { const l = info?.weeks ?? [], now = Date.now(); return l.filter((w, i) => !l[i + 1] || l[i + 1].start > now); };
  const lead = (maps) => [...new Set([...info?.ranked ?? [], ...maps])]; // 경쟁전 맵이 먼저, 그다음 그 주의 일반전 맵
  const names = () => { const has = Object.keys(places).filter((m) => SPOTS[m] || (info?.maps[m] && spotsOf(m).length)), first = lead(weeks()[0]?.maps ?? []); return [...first.filter((m) => has.includes(m)), ...has.filter((m) => !first.includes(m))]; };
  // 고정젠을 뽑아 둔 맵은 그것을, 아닌 맵은 봇이 모은 차 자리를 보인다
  function spotsOf(m) {
    const kept = SPOTS[m]?.[1] ?? [], l = info?.maps[m], to = (k, list, car) => list.map(([x, y, n]) => [k, x, y, n ?? 0, 0, car]);
    if (!l) return kept;
    const has = (k) => kept.some((s) => s[0] === k);
    return [...kept.filter((s) => s[0] !== 'room'), ...to('room', l.rooms), ...(has('fix') ? [] : [...to('car', l.cars), ...to('car', l.air, ['glider'])]), ...(has('boat') ? [] : to('boat', l.boats)), ...to('busy', l.busy), ...to('quiet', l.quiet)];
  }

  // ── 도구 목록 ── 맵과 도구가 모두 타일. 누르면 그 도구가 열린다. 적힌 차례가 기본 순서(게임 중에 쓸모 있는 것부터). to: 다른 화면으로 가는 타일
  const APPS = {
    mortar: ['박격포', '#a5d86b', 'M3 19h18v2H3zM14.500 3l4 2.300-6.600 11.200H15V18H5v-1.500h2.900zM5.500 3.500l1 2 2 1-2 1-1 2-1-2-2-1 2-1z', (at) => at.append(guns())],
    meta: ['전체 통계', '#8fe3b4', 'M3 3h2.500v15.500H21V21H3zM8 11h3v6H8zM12.500 7h3v10h-3zM17 13h3v4h-3z', { to: () => 'meta' }],
    drop: ['낙하지점', '#69d2e7', 'M12 2C6 2 2 6 2 11h20c0-5-4-9-10-9zM3 12l8 6h2l8-6h-2l-7 4.500L5 12zM10 19h4v3h-4z', landing],
    zone: ['자기장 생존율', '#ffb155', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM14 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', zones],
    gear: ['무기·장비', '#e0b3ff', 'M2 8h14l1-2h2v2h3v3h-6l-1 2h-3.500l-1 6H6.500l1.300-6H5l-3 1.500zM10.500 13h1.700l-.4 2h-1.700z', (at) => later(at, () => import('./gear.js'), (g) => g.screen(at, { h, svg, seg, icon }))],
    goal: ['목표 티어', '#f7b52c', 'M5 2h2v20H5zM8 3h12l-3 5 3 5H8z', goals],
    table: ['점수 기준표', '#7fb4ff', 'M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z', { to: () => 'rp' }],
    bp: ['목표 BP', '#9be0a8', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM11 7h2l4 4.500-1.500 1.400L13 10.200V17h-2v-6.800l-2.500 2.700L7 11.500z', (at) => later(at, () => import('./bp.js'), (g) => g.screen(at, { h, svg, seg, find, trouble }))],
    ratio: ['화면 비율', '#86e0d0', 'M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4.500 6.500v8h15v-8zM8 19h8v2H8zM9 8.500v4L6 10.500zM15 8.500v4l3-2z', (at) => later(at, () => import('./ratio.js'), (g) => g.screen(at, { h, seg, trouble }))],
    top: ['랭킹', '#ffb86b', 'M3 7l5 4 4-7 4 7 5-4-2 11H5zM5 19h14v2H5z', (at) => { ladder(at); }],
    clans: ['클랜 랭킹', '#9fb8ff', 'M12 2l8 3v6c0 5.200-3.300 9-8 11-4.700-2-8-5.800-8-11V5zM12 7l-1.500 3.200-3.500.4 2.600 2.400-.7 3.500 3.100-1.800 3.100 1.800-.7-3.500 2.600-2.400-3.500-.4z', (at) => { clanLadder(at); }],
    vs: ['즐겨찾기 비교', '#ffc4a3', 'M7.500 3a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM16.500 3a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2 20c0-4.500 2.200-8 5.500-8 1.300 0 2.400.5 3.300 1.400V20zM13.200 13.400c.9-.9 2-1.400 3.300-1.400 3.300 0 5.500 3.500 5.500 8h-8.800z', { to: () => 'vs' }],
    foes: ['제재된 상대', '#ff7a6b', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 0 1 4.400 1.400L5.900 16.400A7.500 7.500 0 0 1 12 4.500zM18.100 7.600a7.500 7.500 0 0 1-10.500 10.500z', (at) => at.append(foes())],
    team: ['팀 나누기', '#ff9fd0', 'M8 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM2.500 19c0-4 2.500-7 5.500-7s5.500 3 5.500 7zM17 5a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM15 19h6.500c0-3.500-2-6-4.500-6-1 0-1.900.4-2.700 1.100.5 1.400.7 3 .7 4.900z', teams],
    cup: ['대회 점수', '#ffd86b', 'M7 3h10v2h4c0 4-1.500 6.500-4.600 7-.8 1.600-2 2.600-3.400 2.900V18h4v3H7v-3h4v-3.100c-1.400-.3-2.600-1.300-3.400-2.900C4.500 11.500 3 9 3 5h4zM5.300 7c.3 1.500.9 2.400 1.800 2.800L7 7zM18.700 7H17l-.1 2.800c.9-.4 1.500-1.300 1.800-2.800z', cups],
    guide: ['가이드', '#b9e3ff', 'M4 3h7a2 2 0 0 1 1 .3A2 2 0 0 1 13 3h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6.500L12 20.500 10.500 19H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM5.200 5.200v11.600H11V6.200a1 1 0 0 0-1-1zM14 5.200a1 1 0 0 0-1 1v10.600h5.800V5.200z', (at) => later(at, () => import('./guide.js'), (g) => g.screen(at, { h, svg, seg, find, trouble, toast, blank, login: () => linking() }))],
    nick: ['유저 지명', '#ffc3a0', 'M12 2a7.500 7.500 0 0 1 7.500 7.500c0 5-7.500 12.500-7.500 12.500S4.500 14.500 4.500 9.500A7.500 7.500 0 0 1 12 2zM12 5l-4.500 4H9v4h2.200v-2.500h1.600V13H15V9h1.500z', (at) => later(at, () => import('./nickview.js'), (g) => g.screen(at, { h, svg, seg, camera, places, find, trouble, toast, blank, login: () => linking() }))],
    pros: ['프로·스트리머', '#ffe08a', 'M12 2l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.200l-6.100 3.400 1.400-6.800L2.200 9.100l6.900-.8z', (at) => later(at, () => import('./feelask.js'), (g) => g.screen(at, { h, seg, find, trouble, toast, blank, login: () => linking() }))],
    check: ['게임 전 점검', '#86e0d0', 'M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4.500 6.500v8h15v-8zM8 19h8v2H8zM10.900 13.600L7.700 10.400l1.200-1.200 2 2 4.200-4.200 1.200 1.200z', (at) => later(at, () => import('./check.js'), (g) => g.screen(at, { h, seg, trouble, toast }))],
    board: ['게시판', '#ffcf9e', 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM6 7v2h12V7zM6 11v2h8v-2z', (at) => later(at, () => import('./board.js'), (g) => g.screen(at, { h, seg, find, trouble, toast, login: () => linking(), run: runCond }))],
    event: ['이벤트·상점', '#ff8a7a', 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM5 10v9h14v-9zM7 2h2v3H7zM15 2h2v3h-2zM7 12h4v4H7z', (at) => { dates(at); load().then(() => dates(at, true)); }],
    esports: ['e스포츠', '#c6f04d', 'M7 6h10a5 5 0 0 1 5 5.500l-.6 5a2.700 2.700 0 0 1-4.900 1.200L15 15H9l-1.500 2.700a2.700 2.700 0 0 1-4.900-1.200l-.6-5A5 5 0 0 1 7 6zM7 8.500v1.750H5.250v1.750H7v1.750h1.750V12h1.750v-1.750H8.750V8.500zM16 8.500a1.250 1.250 0 1 0 0 2.500 1.250 1.250 0 0 0 0-2.500zM18 11.500a1.250 1.250 0 1 0 0 2.500 1.250 1.250 0 0 0 0-2.500z', (at) => { esports(at); load().then(() => esports(at, true)); }],
    coin: ['G-COIN 계산', '#f2c14e', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM12 7.500l4.500 4.500-4.500 4.500L7.500 12z', (at) => at.append(coins())],
    draw: ['운짱 뽑기', '#c9a6ff', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM4.600 10.500h14.800v3H13.500v5.800h-3v-5.800H4.600z', drivers],
    next: ['자기장 예측', '#8fd8ff', 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 6.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM16 6.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM12 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM8 14.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM16 14.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z', (at) => {
      at.classList.add('landing');
      return later(at, () => import('./guess.js'), (g) => g.screen(at, { h, svg, seg, camera, places, readShot, pasting }));
    }],
  };
  if (!globalThis.desktop?.display) delete APPS.ratio; // 윈도우 앱에만 있다(desktop/preload.cjs)
  if (!globalThis.desktop?.check) delete APPS.check; // 새 앱에만 있다(desktop/check.cjs)
  const CARDS = cardsOf(Object.keys(APPS)), called = (id) => SETS[cardOf(id)]?.[0] ?? APPS[id][0];
  // 묶음의 탭. 방문 기록에 쌓지 않아 뒤로 가면 늘 카드 목록이다
  const strip = (id) => { const l = SETS[cardOf(id)]?.[1].filter((x) => Object.hasOwn(APPS, x)); return l?.length > 1 && h('nav.strip', { 'aria-label': called(id) }, l.map((x) => { const to = `#${APPS[x][3].to?.() ?? `tools/${x}`}`; return h('a', { href: to, 'aria-current': x === id ? 'page' : undefined, onclick: (e) => { e.preventDefault(); if (x !== id) location.replace(to); } }, APPS[x][0]); })); };
  // 열 때만 불러오는 도구. 끝낼 때 부를 함수를 준다
  function later(at, load, run) {
    let end = null, gone = false;
    load().then((g) => { if (!gone) end = run(g); }).catch((e) => { console.error(e); at.append(h('.controls', {}, h('.answer', { role: 'alert' }, h('small', {}, '불러오지 못함. 앱을 다시 켜 주세요')), h('a.btn', { href: '#tools' }, '편의기능'))); });
    return () => { gone = true; end?.(); };
  }
  if (!localStorage.toolsMoved) { if (asIs(box('toolsRest', []), OLD)) localStorage.removeItem('toolsRest'); localStorage.toolsMoved = 1; }
  const art = (d) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, path(d, 'currentColor', { 'fill-rule': 'evenodd' }));
  let y = 0, last = null; // 도구를 열 때 보던 자리와 마지막에 연 도구. 돌아오면 그 자리에서 그 카드로 되돌아간다
  // 주소가 바뀌면 화면을 바꾸기 전에 부른다. 첫 화면으로 가면 자리를 잊고, 되돌아온 카드의 이름은 다음에 누른 카드와 겹치지 않게 뗀다
  function leaving() {
    const at = app.querySelector('.hub:not(.ahead) > .kit-home'); if (!at) return;
    y = location.hash.length > 2 ? scrollY : 0; for (const el of at.querySelectorAll('.shot')) el.style.viewTransitionName = '';
  }
  function home() {
    const was = last; last = null;
    const maps = h('section.map-row', { 'aria-label': '지도' });
    // 자주 쓰는 기능은 맵 아래 따로. 순서는 끌어서 바꾸고, 두 묶음 사이로 끌면 지정·해제도 된다. PC에만 남긴다
    let held = null; const gone = find.menu().off, has = (id) => CARDS.includes(id), sorted = () => { const on = cardsOf(box('tools', [])).filter(has); return [on, cardsOf([...box('toolsRest', []), ...CARDS]).filter((id) => has(id) && !on.includes(id))]; }, split = () => { const [on, off] = sorted(); return [on, off.filter((id) => !LAB.includes(id)), off.filter((id) => LAB.includes(id))].map((l) => l.filter((id) => !gone.includes(id))); };
    const group = (name) => h('section.apps', { 'aria-label': name, ondragover: over, ondrop: () => { if (!held) return; const was = sorted(), [on, off] = [[often], [rest, lab]].map((l, i) => [...l.flatMap((g) => [...g.querySelectorAll('.tile')].map((t) => t.dataset.id)), ...was[i].filter((id) => gone.includes(id))]); /* 숨긴 카드의 자리는 뒤에 남긴다 */ localStorage.tools = JSON.stringify(on); localStorage.toolsRest = JSON.stringify(asIs(off, CARDS) ? [] : off); } });
    const over = (e) => {
      const at = e.target.closest('.tile'), g = e.currentTarget;
      if (!held || g === (LAB.includes(held.dataset.id) ? rest : lab)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
      if (!at) { if (held.parentNode !== g) g.append(held); } else if (at !== held) at[held.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING ? 'after' : 'before'](held);
    };
    const often = group('자주 쓰는 기능'), rest = group('다른 기능'), lab = group('놀이터 · 실험실'); lab.classList.add('lab');
    const fill = () => { const lists = split(), some = lists[0].length > 0; [often, rest, lab].forEach((g, i) => g.replaceChildren(...(some || g === lab ? [h('h2', {}, g.getAttribute('aria-label'))] : []), ...lists[i].map((id) => tile(id, !i)))); often.hidden = !some; rest.hidden = !lists[1].length && gone.length > 0; lab.hidden = !lists[2].length; };
    const mark = (id) => { const [on] = sorted(); localStorage.tools = JSON.stringify(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); swap(() => { fill(); document.querySelector(`[data-id=${id}] .star`)?.focus(); }); };
    const tile = (id, on) => { const [, color, d, run] = APPS[id], name = called(id); return h('.tile', { 'data-id': id, style: `--k:${color}`, draggable: 'true', ondragstart: (e) => { held = e.currentTarget; e.dataTransfer.setData('x-tool', id); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => held?.classList.add('held')); }, ondragend: () => { held = null; fill(); } }, h('button.shot', { onclick: (e) => enter(e.currentTarget, run.to ? run.to() : `tools/${id}`) }, h('.pic'), art(d), h('b', {}, name)), h('button.star', { 'aria-label': `${name} 자주 쓰는 기능`, 'aria-pressed': on, title: on ? '자주 쓰는 기능 해제' : '자주 쓰는 기능', onclick: () => mark(id) })); };
    fill();
    mapRow(maps); const old = info; load().then(() => { if (info !== old) mapRow(maps); });
    return flip(hub(nav(true), h('.home.kit-home', {}, title('tools'), maps, often, rest, lab)), () => location.hash === '#tools', () => {
      const card = was && [...app.querySelectorAll('.kit-home .shot')].find((el) => el.closest('[data-id]').dataset.id === cardOf(was));
      scrollTo(0, y); if (card) { card.scrollIntoView({ block: 'nearest' }); card.style.viewTransitionName = 'field'; card.style.viewTransitionClass = 'back'; }
      if (!was && !y) rise([...maps.querySelectorAll('.shot'), ...often.querySelectorAll('.tile'), ...rest.querySelectorAll('.tile'), ...lab.querySelectorAll('.tile')]);
    });
  }
  // 도구 하나. 끝낼 때 부를 함수를 준다
  function tool(id) {
    const [, color, d, run] = APPS[id], body = h(id === 'event' ? '.events' : 'div'), key = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) location.hash = 'tools'; };
    const end = run(body);
    flip(h('.hub', blank(() => { location.hash = 'tools'; }), nav(), h('.app-win', { style: `--k:${color}` }, h('header', {}, h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), art(d), h('h1', {}, called(id))), strip(id), body)), () => location.hash === `#tools/${id}`, () => { scrollTo(0, 0); addEventListener('keydown', key); });
    return () => { removeEventListener('keydown', key); if (typeof end === 'function') end(); };
  }
  const start = (id, gunned) => { last = gunned ? 'mortar' : id; return Object.hasOwn(APPS, id) ? tool(id) : atlas(id, gunned); }; // gunned: 박격포를 켠 채로 여는 맵 지도

  function mapRow(at) {
    const list = weeks(), cards = h('.shelf'), others = h('span.others'), day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
    const card = (m, normal) => {
      const s = spotsOf(m), n = (k) => s.filter((x) => x[0] === k).length, put = (k) => n(k) > 0 && `${KINDS[k]} ${n(k)}`;
      return h('button.shot', { 'data-id': m, onclick: (e) => enter(e.currentTarget, `tools/${encodeURIComponent(m)}`) }, h('.pic', { style: `background-image:url(maps/${places[m].pic}_s.webp)` }), h('b', {}, m), h('span.kinds', {}, info?.ranked.includes(m) && h('i', {}, '경쟁전'), normal && h('i.normal', {}, '일반전')), h('small', {}, [put('fix') || put('car'), put('room')].filter(Boolean).join(' · ')));
    };
    const show = (i) => { const all = names(), now = list[i] ? lead(list[i].maps).filter((m) => all.includes(m)) : all, rest = all.filter((m) => !now.includes(m)); cards.replaceChildren(...now.map((m) => card(m, list[i]?.maps.includes(m)))); others.replaceChildren(...rest.map((m) => h('button', { onclick: (e) => enter(e.currentTarget, `tools/${encodeURIComponent(m)}`) }, m))); if (at.isConnected) rise([...cards.querySelectorAll('.shot')]); };
    show(0);
    at.replaceChildren(...(list.length ? [h('.when', {}, seg('주차', list.map((w, i) => [i, i ? `${day(w.start)}~` : '이번 주']), 0, show), list[1] && h('span', {}, '맵 교체 ', h('b', {}, left(list[1].start - Date.now()))), info.season > Date.now() && h('span', {}, '시즌 끝 ', h('b', {}, left(info.season - Date.now()))), others)] : []), cards);
  }
  function dates(at, done) {
    const now = Date.now(), list = (info?.dates ?? []).filter((d) => d.end > now).sort((a, b) => (a.start > now) - (b.start > now) || (a.start > now ? a.start - b.start : a.end - b.end));
    at.replaceChildren(...list.map((d) => { const soon = d.start > now, ms = (soon ? d.start : d.end) - now; return h(`a${soon ? '.soon' : ms < 2 * DAY ? '.last' : ''}`, { href: `https://pubg.com${d.url}`, target: '_blank', rel: 'noreferrer', title: `${new Date(d.start).toLocaleString('ko-KR')} ~ ${new Date(d.end).toLocaleString('ko-KR')}` }, h('b', {}, d.kind === 'maint' ? '점검' : d.title), h('span', {}, soon ? `${left(ms)} 뒤` : left(ms))); }), ...(list.length ? [] : [h('p.dim', {}, info ? '진행 중 없음' : done ? trouble('불러오기 실패', 8, bad) : '불러오는 중')]));
  }
  // e스포츠: 대회 일정, 하이라이트, 소식. 모두 밖의 원문으로 보낸다. 로스터와 날짜별 기록은 공식 페이지로
  function esports(at, done) {
    const now = Date.now(), data = info?.esports, SITE = 'https://pubgesports.com/ko', out = (cls, href, ...kids) => h(`a${cls}`, { href, target: '_blank', rel: 'noreferrer' }, ...kids), tube = (id) => `https://www.youtube.com/watch?v=${id}`;
    const date = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short' }), ago = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
    const links = h('nav.go', { 'aria-label': '공식 페이지' }, out('.btn', `${SITE}/teams`, '전체 팀'), out('.btn', `${SITE}/schedule`, '전체 일정'));
    if (!data?.days.length && !data?.news.length) return void at.replaceChildren(h('.esports', {}, links, h('p.dim', {}, !done ? '불러오는 중' : info ? '수집 중' : trouble('불러오기 실패', 8, bad))));
    const next = data.days.filter((d) => d.end > now), past = data.days.filter((d) => d.end <= now).reverse();
    const day = (d) => { const live = d.at <= now && d.end > now; return h(`li${live ? '.live' : ''}`, {}, h('time', {}, date(d.at)), h('span', {}, h('b', {}, d.cup), ` ${d.t}`),
      live ? out('.on', SITE, 'LIVE') : d.at > now ? h('small', {}, `${new Date(d.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })} · ${left(d.at - now)} 뒤`) : d.yt && out('', tube(d.yt), '영상'), d.at <= now && out('', `${SITE}/tournament/${d.id}`, '기록')); };
    const part = (name, cls, rows) => rows.length > 0 && h('section', {}, h('h2', {}, name), h(cls, {}, rows));
    at.replaceChildren(h('.esports', {}, links,
      part('대회 일정', 'ul.days', next.slice(0, 12).map(day)),
      part('지난 경기', 'ul.days', past.slice(0, next.length ? 5 : 9).map(day)),
      ...data.cups.map((c) => part(`${c.cup} 참가팀`, '.squads', c.teams.map((t) => h('details', {}, h('summary', {}, t.n), h('p', {}, t.p.join(' · ') || '닉네임 수집 중'), out('', `${SITE}/teams/${t.id}`, '팀 지표'))))),
      part('소식', '.events', data.news.slice(0, 8).map((n) => out('', n.u, h('b', { title: n.t }, n.t), h('span', {}, `${n.by} · ${ago(n.at)}`)))),
      part('하이라이트', '.events', data.clips.slice(0, 5).map((c) => out('', tube(c.yt), h('b', { title: c.t }, c.t), h('span', {}, ago(c.at))))),
    ));
  }
  // 아시아 경쟁전 상위 500위. 누르면 그 사람의 매치 목록. 나와 즐겨찾기는 색을 넣고 맨 위에 한 번 더 보인다
  async function ladder(at) {
    at.replaceChildren(h('p.dim', {}, '불러오는 중'));
    const top = await find.board();
    if (!top.rows) return void at.replaceChildren(h('p.dim', {}, top.wait ? `${top.wait}초 후 다시` : trouble('불러오기 실패', 8, top)));
    if (!top.rows.length) return void at.replaceChildren(h('p.dim', {}, '순위 수집 중'));
    const us = new Set([find.mine(), ...(veil.on() ? [] : find.stars())]), form = new Intl.NumberFormat('ko-KR'), num = (v) => form.format(v), per = (a, b, d) => (b ? (a / b).toFixed(d) : '-');
    const row = ([rank, name, rp, games, wins, dmg, kills]) => Object.assign(h(`button.${us.has(name) ? 'us' : 'they'}`, { onclick: () => { location.hash = `p/${encodeURIComponent(name)}`; } }, h('i', {}, rank), h('b', {}, veil.known(name)), ...[num(rp), num(games), games ? `${per(wins * 100, games, 1)}%` : '-', num(dmg), per(kills, games, 2)].map((v) => h('span', {}, v))), { n: name.toLowerCase() });
    const all = await paced((function* () { const l = []; for (const r of top.rows) { l.push(row(r)); yield; } return l; })()); // 500줄을 한 번에 만들면 화면이 멈춘다
    const list = h('div', {}, all), pinned = h('.pinned', {}, top.rows.filter((r) => us.has(r[1])).map(row)), none = h('p.none', { hidden: true, role: 'status' }, '500위 안에 없음');
    const only = (e) => { const v = e.target.value.trim().toLowerCase(); let n = 0; for (const el of list.children) n += !(el.hidden = !el.n.includes(v)); pinned.hidden = !!v; none.hidden = n > 0; };
    await pour(at, [h('.ladder', {}, h('.lookup', {}, h('input', { type: 'search', placeholder: '닉네임', 'aria-label': '랭킹에서 닉네임 찾기', spellcheck: 'false', oninput: only }), h('small', {}, `아시아 스쿼드 · ${new Date(top.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })} 기준`)),
      h('.cols', {}, ['순위', '닉네임', '점수', '판', '승률', '평균 딜량', '판당 킬'].map((t) => h('span', {}, t))), pinned, list, none)], () => true);
  }
  // 클랜 랭킹(web/src/ladder.js). 누르면 클랜 화면
  async function clanLadder(at) {
    at.replaceChildren(h('p.dim', {}, '불러오는 중'));
    const top = await find.clanBoard();
    if (!top.rows) return void at.replaceChildren(h('p.dim', {}, top.wait ? `${top.wait}초 후 다시` : trouble('불러오기 실패', 8, top)));
    if (!top.rows.length) return void at.replaceChildren(h('p.dim', {}, '순위 수집 중'));
    const num = (v) => v.toLocaleString('ko-KR'), moved = (d) => h(`span.move${d > 0 ? '.up' : d < 0 ? '.dn' : ''}`, d ? { role: 'img', 'aria-label': `전날보다 ${Math.abs(d)}계단 ${d > 0 ? '상승' : '하락'}` } : {}, d ? `${d > 0 ? '▲' : '▼'}${Math.abs(d)}` : '');
    const row = ([id, name, tag, level, , , score, was, , dmg, kd, win], i) => h('button', { 'data-n': `${name} ${tag ?? ''}`.toLowerCase(), onclick: () => { location.hash = `c/${id}`; } }, h('i', {}, i + 1), moved(was ? was - i - 1 : 0), h('b', {}, name, tag && h('small', {}, tag)), ...[num(score), num(dmg), kd.toFixed(2), `${win.toFixed(1)}%`, level ?? '-'].map((v) => h('span', {}, v)));
    const all = await paced((function* () { const l = []; for (const [i, r] of top.rows.entries()) { l.push(row(r, i)); yield; } return l; })());
    const list = h('div', {}, all), none = h('p.none', { hidden: true, role: 'status' }, '순위에 없음');
    const only = (e) => { const v = e.target.value.trim().toLowerCase(); let n = 0; for (const el of list.children) n += !(el.hidden = !el.dataset.n.includes(v)); none.hidden = n > 0; };
    await pour(at, [h('.ladder.clans', {}, h('.lookup', {}, h('input', { type: 'search', placeholder: '클랜', 'aria-label': '랭킹에서 클랜 찾기', spellcheck: 'false', oninput: only }), h('small', {}, `앱에 등록된 클랜 ${num(top.rows.length)}개 중 순위`)),
      h('.cols', {}, ['순위', '', '클랜', '점수', '평균 딜량', 'K/D', '승률', '레벨'].map((t) => h('span', {}, t))), list, none)], () => true);
  }
  // 등락 추정(rp.js). 등수·킬·어시스트별 표와 그래프는 점수 기준표(app.js rpPage)에 있다
  let model = null;
  const upTo = (n) => [...Array(n + 1).keys()].map((i) => [i, i === n ? `${i}+` : i]);
  async function guessing(at) {
    at.replaceChildren(h('p.dim', {}, '불러오는 중'));
    if (!model) { const rows = await find.rp(); if (rows.failed) return void at.replaceChildren(h('p.dim', {}, trouble('불러오기 실패', 8, rows))); const n = Object.groupBy(rows, (r) => r.mode), most = Object.values(n).sort((a, b) => b.length - a.length)[0]; model = most && fit(most); }
    if (!model) at.replaceChildren(h('p.dim', {}, '기록이 더 쌓이면 표시'));
    return model;
  }
  const odds = (name, control) => h('.odds', {}, h('span', {}, name), control);
  const slide = (label, lo, hi, step, now, pick) => { const el = h('input', { type: 'range', min: lo, max: hi, step, 'aria-label': label }), paint = () => el.style.setProperty('--v', `${(el.value - lo) / (hi - lo) * 100}%`); el.value = now; el.oninput = () => { paint(); pick(Number(el.value)); }; paint(); return el; };
  // 점수 한 줄: 직접 쓰는 칸, 막대, 그 점수의 티어. 막대 밖의 점수(마스터 위)는 칸에 쓴다
  function score(label, pick) {
    const num = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': label, maxlength: 5 }), tier = h('output'), bar = slide(`${label} 막대`, 1000, 4000, 10, 1000, (v) => { set(v); pick(v); });
    const set = (v) => { num.value = v; num.setAttribute('aria-invalid', false); bar.value = v; bar.style.setProperty('--v', `${(bar.value - 1000) / 30}%`); tier.textContent = tierOf(v).sub; bar.setAttribute('aria-valuetext', `${v}점 ${tier.textContent}`); };
    num.oninput = () => { const v = Number(num.value.replace(/[\s,]/g, '')), ok = Number.isInteger(v) && v >= 1000 && v <= 9999; num.setAttribute('aria-invalid', !ok); if (ok) { const t = num.value; set(v); num.value = t; pick(v); } };
    return { el: h('.set.score', {}, num, bar, tier), set };
  }
  // 하락세일 때 보일 것. FIX: 점수로 잰 것(rp.js의 levers) [이름, 그런 판, 그랬다면], TIPS: 죽은 상황마다 할 일
  const FIX = { exit: ['초반 탈락 줄이기', '11등 아래', '10등이면'], place: ['후반까지 살아남기', '5~10등', '4등이면'], kill: ['0킬 판 줄이기', '0킬', '1킬이면'], assist: ['팀 교전에 함께 쏘기', '0어시', '1어시면'] };
  const TIPS = { cross: '한 방향만 열린 엄폐물에서 교전', third: '교전이 끝나면 바로 자리 옮기기', late: '자기장이 줄기 전에 먼저 이동', apart: '팀원과 80m 안에서 교전', alone: '교전을 피하고 순위 챙기기', burst: '첫 발을 맞으면 반격보다 엄폐 먼저', far: '트인 곳에서 멈추지 않기', nade: '들킨 엄폐물에 오래 있지 않기', car: '적 근처에 닿기 전에 내리기', early: '덜 붐비는 곳에 낙하' };
  const plus = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('ko-KR')}`;
  // 시즌 마무리 예상. 지금 점수나 목표가 바뀌면 set(점수, 목표)을 부른다
  function ending(name, model) {
    const box = h('section.ending', { 'aria-live': 'polite' }), curve = h('.bell'), on = () => !gone, say = (...kids) => box.replaceChildren(h('h2', {}, '시즌 마무리 예상'), h('p.dim', {}, ...kids)); let gone = false, s, aim, timer, data = null, ends = null, why = null, mine = 0;
    // 시즌 끝 점수의 분포(rp.js의 bell). 진하게 칠한 곳이 80%, 옅은 곳이 95% 신뢰구간, 세로줄은 지금 점수와 목표. 그래프에서 먼 목표는 화살표로만
    const odds = () => {
      if (!ends) return;
      const W = 564, H = 190, T = 40, B = 146, { mid, sd, p80, p95 } = ends, num = (v) => Math.round(v).toLocaleString('ko-KR'), seen = (v) => Math.abs(v - mid) <= 5 * sd, wide = [s, aim].filter(seen);
      const lo = Math.min(mid - 3.2 * sd, ...wide) - sd * .3, hi = Math.max(mid + 3.2 * sd, ...wide) + sd * .3, X = (v) => (v - lo) / (hi - lo) * W, Y = (v) => B - ends.y((v - mid) / sd) * (B - T), low = mid - p80, high = mid + p80, low2 = mid - p95, high2 = mid + p95, fill = (cls, a, b) => svg('path', { class: cls, d: `M${X(a)} ${B}L${line(a, b)}L${X(b)} ${B}Z` });
      const line = (from, to) => Array.from({ length: 81 }, (_, i) => from + (to - from) * i / 80).map((v) => `${X(v).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), text = (x, y, t, cls, end = 'middle') => svg('text', { x, y, class: cls, 'text-anchor': end }, t);
      const step = X(lo + 100) > 62 ? 100 : 400, cuts = []; for (let v = Math.ceil((lo - 1000) / step) * step + 1000; v < hi; v += step) if (v >= 1000 && v <= 3400) cuts.push(v); // 400점마다면 티어가 바뀌는 곳(1000, 1400…)
      const over = Math.max(1, Math.min(99, Math.round(ends.over(aim) * 100))), flag = (v, y, t, cls) => { const x = X(v); return [seen(v) && svg('path', { class: cls, d: `M${x} ${y + 5}V${B}` }), text(Math.max(4, Math.min(W - 4, x)), y, t, cls, x < 60 ? 'start' : x > W - 60 ? 'end' : 'middle')]; };
      const names = [lo, ...cuts, hi].map((v, i, l) => l[i + 1] && [v, l[i + 1]]).filter((x) => x && X(x[1]) - X(x[0]) > 58);
      curve.replaceChildren(svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `시즌 끝 점수 분포. 80% 신뢰구간 ${num(low)}~${num(high)}점, 95% ${num(low2)}~${num(high2)}점, 목표 ${num(aim)}점 이상 확률 ${over}%` },
        ...cuts.map((v) => svg('path', { class: 'grid', d: `M${X(v)} ${T}V${B}` })), fill('sure wide', low2, high2), fill('sure', low, high), svg('path', { class: 'curve', d: `M${line(lo, hi)}` }), svg('path', { class: 'base', d: `M0 ${B}H${W}` }),
        text(X(low), B + 16, num(low), 'edge'), text(X(high), B + 16, num(high), 'edge'), ...(X(low) - X(low2) > 42 ? [text(X(low2), B + 16, num(low2), 'edge far'), text(X(high2), B + 16, num(high2), 'edge far')] : []), ...names.map(([a, z]) => text((X(a) + X(z)) / 2, B + 36, step === 100 ? tierOf((a + z) / 2).sub : tierOf((a + z) / 2).tier, 'tier')),
        ...(seen(s) ? flag(s, 30, '지금', 'now') : []), ...flag(aim, 12, `${seen(aim) ? '' : aim < mid ? '← ' : ''}목표 이상 ${over}%${!seen(aim) && aim > mid ? ' →' : ''}`, 'goal').filter(Boolean)));
    };
    function draw() {
      if (!data || gone) return;
      const { games } = data, days = (info?.season - Date.now()) / DAY; ends = null;
      if (!(days > 0)) return say('시즌 끝 날짜를 아직 모름');
      if (games.length < 5) return say(`최근 14일 경쟁전 ${games.length}판, 5판부터 표시`);
      const n = Math.round(games.length / 14 * days), pool = games.slice(0, 30); ends = bell(forecast(model, s, pool, n), model, s, pool);
      const mid = Math.round(ends.mid), num = (v) => v.toLocaleString('ko-KR'), last = pool.slice(0, 10), sum = last.reduce((a, g) => a + (g.delta ?? model.at(s, g.rank, g.kills, g.assists)), 0), down = sum < 0 || mid < s;
      if (n) odds(); else curve.replaceChildren();
      box.replaceChildren(h('h2', {}, '시즌 마무리 예상'),
        h('.answer', {}, h('b', {}, num(mid)), h('b.rank', {}, tierOf(mid).sub), h('small', {}, `${plus(mid - s)}점`)),
        ...(n ? [h('p.sures', { 'aria-hidden': 'true' }, h('span', {}, h('i'), '80%'), h('span', {}, h('i.wide'), '95%'))] : []), curve, ...(down ? fixes(pool, `최근 ${last.length}판 ${last.every((g) => g.delta != null) ? '' : '약 '}${plus(sum)}점`) : []));
    }
    function fixes(pool, now) {
      const l = levers(model, s, pool).slice(0, 2), n = new Map(); for (const w of (why ?? []).flatMap((x) => x.why)) if (TIPS[w]) n.set(w, (n.get(w) ?? 0) + 1);
      const top = [...n].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 2);
      return [h('h3', {}, '하락세에서 고칠 것', h('small', {}, now)),
        h('ul', {}, ...l.map(({ key, n: c, gain }) => h('li', {}, h('b', {}, FIX[key][0]), h('span', {}, `${FIX[key][1]} ${c}판, ${FIX[key][2]}`), h('b', {}, `판당 +${gain}`))), ...top.map(([w, c]) => h('li', {}, h('b', {}, WHYS[w]), h('span', {}, TIPS[w]), h('b', {}, `${why.length}판 중 ${c}판`))))];
    }
    const losses = (pool) => pool.filter((g) => (g.delta ?? model.at(s, g.rank, g.kills, g.assists)) < 0).map((g) => g.id);
    const read = async () => { const l = await find.whys(data.id, losses(data.games.slice(0, 30)), on); if (gone) return; why = l; draw(); };
    async function start() {
      const my = ++mine; say('최근 14일 경쟁전 불러오는 중');
      const [r] = await Promise.all([find.myGames(name, on).catch((e) => (console.error(e), { failed: 0 })), load()]); if (gone || my !== mine || r.stopped) return;
      if (!r.games) return say(...(r.wait || r.busy ? ['조회 대기, 1분 뒤 다시 불러오기'] : r.none ? ['닉네임을 못 찾음'] : trouble('불러오기 실패', 13, r)));
      data = r; why = null; draw(); if (r.games.length >= 5) await read();
    }
    return { el: box, start, set(score, goal) { const same = s === score; s = score; aim = goal; if (same) return odds(); clearTimeout(timer); timer = setTimeout(draw, 150); }, end() { gone = true; clearTimeout(timer); } };
  }
  // 지금 점수에서 이 성적을 이어 가면 목표까지 몇 판인지. 지금 점수는 '나'의 것을 불러오고, 손으로 고치면 그 값을 쓴다
  function goals(at) { let end = null, gone = false; goal(at).then((f) => { end = f; if (gone) end?.(); }); return () => { gone = true; end?.(); }; }
  async function goal(at) {
    if (!await guessing(at)) return;
    let s = Number(localStorage.rp) || 2500, aim = Number(localStorage.aim) || 0, rank = 4, k = 2, a = 1, turn = 0;
    const place = h('output'), out = h('.answer', { 'aria-live': 'polite' }), from = h('p.dim.from', { 'aria-live': 'polite' }), name = find.self(), last = name ? ending(name, model) : null;
    const now = score('지금 점수', (v) => { turn++; s = v; localStorage.rp = v; note('직접 입력'); paint(); }), to = score('목표 점수', (v) => { aim = v; localStorage.aim = v; paint(); });
    const note = (...kids) => from.replaceChildren(h('span', {}, ...kids), name && h('button', { onclick: () => { mine(); last.start(); } }, '다시 불러오기'));
    const paint = () => {
      const goal = aim || bandOf(s) + 100; to.set(goal); place.replaceChildren(h('b', {}, `${rank}등`)); last?.set(s, goal); // 목표를 정하기 전에는 바로 위 단계
      const { n, x } = climb(model, s, goal, rank, k, a), need = [...Array(16).keys()].map((i) => i + 1).findLast((r) => model.at(x, r, k, a) > 0);
      out.replaceChildren(...(s >= goal ? [h('b', {}, '목표 도달')] : x >= goal ? [h('b', {}, `${n}판`), h('small', {}, `판당 +${Math.round((x - s) / n)}`)] : [h('b', {}, `${x}점에서 멈춤`), h('small', {}, need ? `${need}등까지 오름` : '')]));
    };
    const take = (v) => { s = Math.max(1000, v); now.set(s); paint(); };
    async function mine() {
      const my = ++turn, old = find.seasonOf(name); if (old?.rounds) take(old.rp);
      note(`${veil.who(name)} 점수 불러오는 중`);
      const r = await find.myScore(name).catch((e) => { console.error(e); return { failed: 0 }; }); if (my !== turn) return; // 그사이 손으로 고쳤으면 그대로 둔다
      if (r.rp) { take(r.rp); return note(`${veil.who(name)} 경쟁전 점수`); }
      note(...(old?.rounds ? [`${veil.who(name)} 지난번 점수`] : r.wait || r.busy ? ['조회 대기, 1분 뒤 다시'] : r.none ? [`${veil.who(name)} 닉네임을 못 찾음`] : r.failed !== undefined ? trouble('불러오기 실패', 13, r) : [`${veil.who(name)} 이번 시즌 경쟁전 기록 없음`]));
    }
    at.replaceChildren(odds('점수', now.el), from, odds('목표', to.el), odds('등수', h('.set', {}, slide('평균 등수', 1, 16, 1, rank, (v) => { rank = v; paint(); }), place)), odds('킬', seg('킬', upTo(TOP.kills), k, (v) => { k = v; paint(); })), odds('어시', seg('어시스트', upTo(TOP.assists), a, (v) => { a = v; paint(); })), out, last?.el ?? '');
    take(s); if (name) { mine(); last.start().catch(console.error); } else note('내 전적에서 자동 새로고침을 켜면 점수와 시즌 예상을 보임');
    return last?.end;
  }
  // 이름 목록. 운짱 뽑기와 팀 나누기가 같이 쓴다
  function crewBox(max, act, run) {
    let crew = box('crew', find.names().slice(0, 4)), busy = false; const list = h('.crew', { 'aria-live': 'polite' }), go = h('button.go-draw', { type: 'button' }, act), name = h('input', { 'aria-label': '이름 추가', placeholder: '이름 추가', maxlength: 20 });
    const draw = (won) => { list.replaceChildren(...crew.map((n) => h(`button${n === won ? '.won' : ''}`, { 'aria-label': `${veil.who(n)} 빼기`, title: '빼기', onclick: () => { if (!busy) keep(crew.filter((x) => x !== n)); } }, veil.who(n)))); go.disabled = crew.length < 2; };
    const keep = (l) => { crew = l; localStorage.crew = JSON.stringify(l); draw(); };
    go.onclick = async () => { if (busy) return; busy = true; draw(); const won = await run(crew); busy = false; draw(won); };
    draw();
    return h('.draw', {}, list, h('form', { onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (n && !busy && !crew.includes(n) && crew.length < max) keep([...crew, n]); name.value = ''; } }, name, go));
  }
  function drivers(at) {
    if (find.linked()) { const off = new AbortController(); roster(at, off.signal); return () => off.abort(); }
    at.append(h('p.dim.unlinked', {}, '로그인 전에는 디스코드에 기록 안 됨'), crewBox(16, '뽑기', (crew) => crew[Math.floor(Math.random() * crew.length)]));
  }
  // 연결된 앱: 명단·확률·기록은 봇의 것. 뽑기도 봇이 하고 여기서는 결과를 보인다
  async function roster(at, off) {
    const list = h('.crew.odds-list', { 'aria-live': 'polite' }), go = h('button.go-draw', { type: 'button' }, '뽑기'), out = h('.answer', { 'aria-live': 'polite' }), say = (...x) => out.replaceChildren(...x.filter(Boolean)), sorry = (r) => say(h('small', {}, r.wait ? '1분 뒤에 다시' : r.error && !r.code ? r.error : trouble(r.error ?? '연결 실패, 다시 열기', 9, r)));
    const name = h('input', { 'aria-label': '사람 추가', placeholder: '디스코드 이름으로 추가', maxlength: 32, spellcheck: 'false', oninput: () => roll && members() }), hits = h('.crew.hits', { 'aria-live': 'polite' });
    let all = [], busy = false, seen = '', later = 0, roll = null, drawn = null, past = [], more = false; // roll: 펼친 서버 멤버 목록, drawn: 방금 뽑기에 쓰인 확률(명단을 고치면 다음 뽑기의 확률로)
    const load = async () => {
      const r = await find.ask('drivers');
      if (r.none) { again(); return false; }
      if (!r.people) { sorry(r); return false; }
      all = r.people.sort((a, b) => b.on - a.on);
      renew(r); return true;
    };
    const log = h('.ending.rides', { hidden: true }), time = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const renew = (r) => { if (!r.past) return; if (!past.length) more = r.more; const end = r.past.at(-1)?.at; past = [...r.past, ...past.filter((x) => x.at < end)]; history(); }; // 더 본 것은 남긴다
    const history = () => {
      log.hidden = !past.length;
      log.replaceChildren(h('h2', {}, '기록'), h('ul', {}, past.map((r) => h(`li${r.out ? '.out' : ''}`, {}, h('span', {}, time.format(r.at)), h('b', {}, r.cover ? `${veil.who(r.pick)} → ${veil.who(r.cover)}` : veil.who(r.pick), (r.again || r.out) && h('small', {}, [r.again && '다시 뽑음', r.out && '기록 제외'].filter(Boolean).join(' · '))), h('span', {}, r.pct === null ? '' : `${r.pct}%`), r.rest.length > 0 && h('small', {}, r.rest.map((m) => h('span', {}, `${veil.who(m.name)} ${m.pct}%`)))))),
        ...(more ? [h('button', { type: 'button', onclick: older }, '더 보기')] : []));
    };
    const older = async (e) => {
      e.target.disabled = true; const r = await find.ask('past', { before: past.at(-1).at });
      if (r.none) return again(); if (!r.past) { e.target.disabled = false; return sorry(r); }
      past.push(...r.past.filter((x) => x.at < past.at(-1).at)); more = r.more; history();
    };
    const picked = () => all.filter((m) => m.on);
    const draw = (won) => {
      const on = picked(), sum = on.reduce((n, m) => n + m.w, 0);
      list.replaceChildren(...all.map((m) => h(`button${m.id === won ? '.won' : ''}`, { 'aria-pressed': m.on, title: m.on ? '빼기' : '넣기', onclick: () => { if (busy || (!m.on && on.length >= 10)) return; m.on = !m.on; drawn = null; draw(); keep(); if (roll) members(); } }, veil.who(m.name), (drawn ? drawn.has(m.id) : m.on) && h('small', {}, `${drawn ? drawn.get(m.id) : Math.round(m.w / sum * 100)}%`))));
      go.disabled = busy || on.length < 2;
    };
    // 고친 명단은 봇에도 남겨 다른 앱과 디스코드에서 같은 명단으로 뽑는다. 여러 번 누르면 한 번만 보낸다
    const keep = () => { clearTimeout(later); later = setTimeout(async () => { if (busy) return; const r = await find.ask('crew', { ids: picked().map((m) => m.id) }); if (r.none) return again(); if (r.error || !('kept' in r)) sorry(r); }, 1000); };
    const add = (m) => {
      const old = all.find((x) => x.id === m.id);
      if (busy) return; if (!old?.on && picked().length >= 10) return say(h('small', {}, '10명까지'));
      drawn = null; if (old) old.on = true; else all.push({ ...m, on: true });
      name.value = ''; if (roll) members(); else hits.replaceChildren(); draw(); keep(); name.focus();
    };
    const put = (l, none) => hits.replaceChildren(...(l.length ? l.map((m) => h('button', { type: 'button', onclick: () => add(m) }, `+ ${veil.who(m.name)}`)) : [h('small', {}, none)])), others1 = (l) => l.filter((m) => !all.find((x) => x.id === m.id)?.on);
    // 펼친 목록은 적는 대로 추린다
    const members = () => { const q = name.value.trim().toLowerCase(), l = roll.filter((m) => m.name.toLowerCase().includes(q)); put(others1(l), l.length ? '모두 명단에 있음' : '서버에 없는 이름'); };
    const open = h('button', { type: 'button', 'aria-expanded': 'false', onclick: async () => {
      if (roll) { roll = null; hits.replaceChildren(); } else {
        hits.replaceChildren(h('small', {}, '불러오는 중')); const r = await find.ask('find', { all: true });
        if (r.none) return again(); if (!r.people) { hits.replaceChildren(); return sorry(r); }
        roll = r.people.sort((a, b) => a.name.localeCompare(b.name, 'ko')); members();
      }
      open.setAttribute('aria-expanded', !!roll); open.textContent = roll ? '목록 닫기' : '멤버 목록';
    } }, '멤버 목록');
    const search = async (e) => {
      e.preventDefault(); const q = name.value.trim(); if (!q || busy || roll) return;
      hits.replaceChildren(h('small', {}, '찾는 중')); const r = await find.ask('find', { q });
      if (r.none) return again(); if (!r.people) { hits.replaceChildren(); return sorry(r); }
      put(others1(r.people), r.people.length ? '이미 명단에 있음' : '서버에 없는 이름');
    };
    go.onclick = async () => {
      clearTimeout(later); busy = true; draw(); say(h('small', {}, '뽑는 중'));
      const on = picked(), r = await find.ask('draw', { ids: on.map((m) => m.id) });
      if (r.none) return again();
      if (!r.pick) { busy = false; draw(); await look(); return sorry(r); }
      seen = `${r.at}:${r.cover ?? ''}`; drawn = oddsOf(r);
      const ago = Math.floor((Date.now() - r.at) / 60_000); show(r, r.old ? (ago > 0 ? `${ago}분 전 결과` : '방금 나온 결과') : r.first && '다시 뽑음');
      draw(r.pick);
      const old = all; if (await load()) all = old.map((m) => ({ ...m, w: all.find((x) => x.id === m.id)?.w ?? m.w })); // 명단을 고치면 보일 다음 확률
      busy = false; draw(r.pick);
    };
    const oddsOf = (r) => r.odds && new Map(r.odds.map((m) => [m.id, m.pct]));
    const nameOf = (id) => veil.who(all.find((m) => m.id === id)?.name), show = (r, why) => say(h('b', {}, nameOf(r.pick) ?? ''), h('small', {}, r.cover ? `${nameOf(r.cover) ?? ''} 대신 운전` : why));
    // 다른 앱이나 디스코드에서 뽑으면 이 화면도 따라간다. 화면이 보일 때만 10초마다(한 집에서 1분에 20번까지라 더 자주 묻지 않는다)
    const look = async () => {
      if (busy || off.aborted || document.hidden) return;
      const { last } = await find.ask('last'), k = last && `${last.at}:${last.cover ?? ''}`;
      if (!last || busy || off.aborted || k === seen) return;
      const fresh = !seen.startsWith(`${last.at}:`); seen = k;
      if (fresh && !await load()) return;
      if (!fresh) renew(await find.ask('past', { before: last.at + 1 })); // 대리만 바뀜
      if (!busy) { if (fresh) drawn = oddsOf(last); draw(last.pick); show(last, `${nameOf(last.by) ?? '다른 사람'}님이 뽑음`); }
    };
    at.replaceChildren(h('p.dim', {}, '불러오는 중'));
    const ok = await load(); if (off.aborted) return;
    if (!ok) { go.textContent = '다시 불러오기'; go.onclick = () => again(); return at.replaceChildren(h('.under', {}, out, go)); }
    at.replaceChildren(list, h('.draw', {}, h('form', { onsubmit: search }, name, h('button', {}, '찾기'), open), hits), h('.under', {}, out, go), log);
    draw();
    const eye = setInterval(look, 10_000); off.addEventListener('abort', () => clearInterval(eye)); document.addEventListener('visibilitychange', look, { signal: off }); look();
  }
  // ── 디스코드로 로그인 ── 브라우저에서 한 번 확인하면 앱과 웹이 함께 로그인된다
  // 오른쪽 위: 디스코드 이름과 작동하는 서버. 서버를 누르면 바꿀 수 있는 목록이 펼쳐진다
  const guild = async (id) => { find.keep({ ...find.linked(), guild: id }); const r = await find.ask('me'); if (r.name) find.keep({ ...find.linked(), pubg: r.pubg }); again(); };
  const leave = async () => { const r = await find.ask('leave'); if (r.none) again(); return r; }; // 열쇠만 지운다. PC에 쌓인 기록은 그대로
  const link = () => {
    const l = find.linked(), g = l?.guilds?.find((x) => x.id === l.guild), who = h('button', { onclick: () => linking(), title: l ? '디스코드 로그인' : null }, veil.who(l?.name) ?? '디스코드로 로그인');
    const out = l && h('button', { onclick: async () => { out.disabled = true; const r = await leave(); if (!r.none) { out.disabled = false; say.replaceChildren(...trouble('로그아웃 실패, 다시', 9, r)); out.after(say); } } }, '로그아웃'), say = h('span', { role: 'alert' });
    if (!g?.name) return [who, out];
    const shut = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !menu.contains(e.target) && e.target !== at) { menu.remove(); at.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); } };
    const menu = h('.guild-menu', { role: 'menu' }, l.guilds.map((x) => h('button', { role: 'menuitemradio', 'aria-checked': x.id === g.id, onclick: () => { menu.remove(); if (x.id !== g.id) guild(x.id); } }, veil.alias('guild', x.name))));
    const at = h('button.guild-name', { 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: '작동할 서버', onclick: () => {
      if (menu.isConnected) return shut({ type: 'keydown', key: 'Escape' });
      menu.style.left = `${at.offsetLeft}px`; at.after(menu); at.setAttribute('aria-expanded', 'true'); menu.querySelector('[aria-checked=true]')?.focus();
      addEventListener('pointerdown', shut); addEventListener('keydown', shut);
    } }, veil.alias('guild', g.name));
    return [who, at, out];
  };
  // 브라우저가 디스코드 확인을 마치고 bokgi://open/link-<c>로 이 앱을 열면 여기로 온다. 앱이 가진 열쇠를 내야 연결된다
  async function finish(c) {
    location.replace('#tools');
    const key = localStorage.linking, old = find.linked()?.key, r = key ? await find.ask('finish', { c }, key) : { none: true };
    if (r.name) { localStorage.removeItem('linking'); find.keep({ key, name: r.name, pubg: r.pubg, guilds: r.guilds, guild: r.guild }); if (old) find.ask('leave', {}, old); again(); } // 다시 연결했으면 예전 열쇠는 서버에서 지운다
    linking(r.name ? undefined : '로그인 실패, 다시');
  }
  function linking(why, redo) { // redo: 로그인한 채로 다시 연결(새로 봇을 넣은 서버는 로그인할 때 목록에 들어온다)
    const body = h('div'), line = (text, ...kids) => h('.set', {}, h('span', {}, text), ...kids);
    const box = h('dialog.settings.linking', { 'aria-label': '디스코드 로그인', onclose: () => { box.remove(); askCount(); }, ...blank(() => box.close()) }, h('header', {}, h('h2', {}, '디스코드 로그인'), h('button.x', { 'aria-label': '닫기', onclick: () => box.close() }, '×')), body);
    const start = async () => {
      const key = hex(crypto.getRandomValues(new Uint8Array(32))), a = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))));
      localStorage.linking = key; join(a); // 브라우저가 앱을 다시 열면 화면이 새로 뜨므로 열쇠는 저장해 둔다
      body.replaceChildren(h('p', {}, '브라우저에서 로그인하면 앱으로 돌아옴'), h('button.btn', { onclick: () => join(a) }, '브라우저 다시 열기'));
    };
    const ready = (why) => body.replaceChildren(h('p', { role: why ? 'alert' : null }, why ?? '한 번 로그인하면 앱과 웹에 함께 적용'), h('button.btn.main', { onclick: start }, '디스코드로 로그인'));
    const done = () => {
      const l = find.linked(), say = h('p', { role: 'alert' }), name = h('input', { 'aria-label': '스팀 배그 닉네임', placeholder: '스팀 배그 닉네임', spellcheck: 'false', maxlength: 30 }), go = h('button.btn.main', {}, '등록');
      const form = h('form', { onsubmit: async (e) => {
        e.preventDefault(); if (go.disabled || !name.value.trim()) return; go.disabled = true; say.textContent = '';
        const r = await find.ask('name', { name: name.value.trim() }); go.disabled = false;
        if (r.none) return ready('로그인이 풀림');
        if (r.pubg) { find.keep({ ...l, pubg: r.pubg }); return done(); }
        say.replaceChildren(...(r.text ? [r.text] : trouble('등록 실패, 다시', 9, r)));
      } }, name, go);
      body.replaceChildren(line('디스코드', h('b', {}, veil.who(l.name)), h('button.quiet', { onclick: async () => { const r = await leave(); if (!r.none) return void say.replaceChildren(...trouble('로그아웃 실패, 다시', 9, r)); ready(); } }, '로그아웃')),
        line('배그 닉네임', l.pubg ? h('b', {}, veil.who(l.pubg)) : form), say);
    };
    document.body.append(box); box.showModal();
    if (!find.linked() || why || redo) { ready(why); return body.querySelector('button').focus(); }
    done();
    find.ask('me').then((r) => { if (!box.isConnected) return; if (r.none) { ready('로그인이 풀림'); again(); } else if (r.name) { const was = find.linked().pubg; find.keep({ ...find.linked(), name: r.name, pubg: r.pubg, guilds: r.guilds, guild: r.guild }); if (r.pubg !== was) done(); } });
  }
  const shuffle = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  function teams(at) {
    let n = 2; const sides = h('.sides', { 'aria-live': 'polite' });
    at.append(odds('팀', seg('팀 수', [2, 3, 4].map((x) => [x, `${x}팀`]), n, (v) => { n = v; sides.replaceChildren(); })), crewBox(16, '나누기', (crew) => { const l = shuffle(crew), cols = [...Array(n).keys()].map((i) => h('div', {}, h('small', {}, `${i + 1}팀`), l.filter((_, j) => j % n === i).map((x) => h('b', {}, veil.who(x))))); sides.replaceChildren(...cols); rise(cols); }), sides);
  }
  // 박격포를 쏠 수 있는(높이 지도가 있는) 맵 고르기
  const gunOf = (map) => READY.find((k) => MAPS[k][0] === map);
  // 땅의 높이와 도로, 그 위의 가장 빠른 길. 높이 지도가 있는 맵만
  const soil = async (map) => {
    const { side, pic } = places[map], [f, road] = await Promise.all([heights(gunOf(map)), unpack(`maps/${pic}_r.webp`)]), land = { height: f.at, road: new Uint8Array(road) }, cross = {};
    const o = { field: f, land, pace: (k) => cross[k] ??= pace(f.at, land.road, N, side / N, SPEED[k]), at: (x, y) => f.height({ x, y }), sky: SKIES[map] ?? SKY, way: (k, goal, over) => roads(over ?? o.pace(k), N, side, goal, land) }; return o;
  };
  // 쌓인 매치에서 센 층(learn/maps.py)
  const record = async (map) => JSON.parse(new TextDecoder().decode(await unpack(`maps/${places[map].pic}_l.webp`)));
  const span = (t) => { const v = Math.round(t); return v < 60 ? `${v}초` : `${Math.floor(v / 60)}분${v % 60 ? ` ${v % 60}초` : ''}`; };
  const guns = () => h('.gun-maps', {}, READY.map((k) => h('button.shot', { onclick: (e) => { const win = e.currentTarget.closest('.app-win'); if (win) win.style.viewTransitionName = 'none'; enter(e.currentTarget, `mortar/${k}`); } }, h('.pic', { style: `background-image:url(maps/${MAPS[k][2]}_s.webp)` }), h('b', {}, MAPS[k][0]))));
  // 낙하지점: 게임 지도 캡처에서 비행기 경로를 읽고, 누른 곳에 가장 빨리 닿는 뛰어내릴 곳을 보인다. 경로는 끌어서 그리거나 고칠 수도 있다
  // 캡처 읽기는 무거워(한 장에 0.5초 안팎, 느린 PC는 몇 초) 화면과 따로 도는 capture.js가 한다. 한 장마다 새로 띄우고 끝나면 메모리째 치운다
  const readShot = (file, zone = false) => new Promise((ok, no) => {
    const w = new Worker('capture.js', { type: 'module' }), end = (f, v) => { w.terminate(); f(v); };
    w.onmessage = ({ data }) => (data.error ? end(no, new Error(data.error)) : end(ok, data.answer)); w.onerror = (e) => end(no, e);
    w.postMessage({ file, zone, places: Object.fromEntries(Object.entries(places).filter(([, p]) => p.pic).map(([m, p]) => [m, { pic: p.pic, side: p.side }])) });
  });
  // 캡처를 받는 단추 둘과 단축키. 자기장 생존율과 자기장 예측이 같이 쓴다. take(파일), say(큰 글, 작은 글)
  function pasting(take, say) {
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (file.files[0]) take(file.files[0]); file.value = ''; } });
    const paste = (e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); take(f); } else say('클립보드에 이미지 없음', '게임 지도를 연 화면을 캡처'); };
    // 버튼은 클립보드를 직접 읽는다. 앱은 1.3.8부터 허락하고, 그 전 앱에서는 단축키를 알린다
    const keys = matchMedia('(pointer: coarse)').matches ? '' : /Mac/.test(navigator.platform) ? '⌘V' : 'Ctrl+V';
    const read = async () => { let l; try { l = await navigator.clipboard.read(); } catch (e) { console.warn(e); return say(keys ? `${keys}로 붙여넣기` : '캡처 열기로 선택', '클립보드 읽기 권한 없음'); } for (const x of l) { const type = x.types.find((v) => v.startsWith('image/')); if (type) return take(await x.getType(type)); } say('클립보드에 이미지 없음', '게임 지도를 연 화면을 캡처'); };
    addEventListener('paste', paste);
    return { button: h('button.go-draw', { onclick: read }, '캡처 붙여넣기', keys && h('kbd', {}, keys)), open: h('button.btn', { onclick: () => file.click() }, '캡처 열기'), end: () => removeEventListener('paste', paste) };
  }
  // 자기장 생존율: 그 자리에 있던 팀이 다음 원까지 살아남을 확률을 맵 전체에 축구 히트맵처럼 겹친다. 캡처를 넣으면 읽은 블루존과 흰 원을 선으로 겹치고, 흰 원까지의 거리도 색에 넣고, 블루존 안의 좋은 자리를 고른다. 팀원 위치도 캡처에서 읽어 남은 사람 수, 지형, 자리로 승리 확률을 낸다. 계산은 모두 이 PC에서, 캡처를 넣을 때만 한다
  const wide = () => lead(READY.map((k) => MAPS[k][0])).filter((m) => places[m]?.pic); // 칸 점수를 잰 맵
  function zones(at) {
    let map = wide()[0] ?? '에란겔', n = 3, men = 4, left = CROWD[2], circle = null, zone = null, squad = [], turn = 0, hot = null, note = null; const ground = {}, plan = svg('g', {}); // 캡처에서 읽은 circle(흰 원)과 zone(블루존), 읽은 팀원 자리 squad: m. note: 못 읽었을 때의 알림. left: 남은 사람(우리 포함)
    const world = svg('g', {}), layer = svg('svg', { role: 'img' }, world), tip = h('.spot-tip', { hidden: true }), field = h('.field.dropmap.zonemap', {}, layer, tip), out = h('.answer', { 'aria-live': 'polite' }), more = h('.jump-plan'), sets = h('.zone-sets'), crowd = h('.zone-sets'), maps = h('.maps', { role: 'group', 'aria-label': '맵' });
    const wipe = h('button.btn', { onclick: () => { turn++; circle = zone = note = null; squad = []; cam.go({ x: .5, y: .5, z: 1 }); solve(); } }, '초기화');
    let k = 1; const cam = camera(field, () => { const { w, h: hh } = cam.size(), { x, y, z } = cam.v, s = cam.side() / 1000, by = `translate(${w / 2 - x * s * 1000}px, ${hh / 2 - y * s * 1000}px) scale(${s})`; world.style.transform = by; k = .76 / (s || 1); layer.style.setProperty('--k', k); });
    const side = () => places[map].side, u = (v) => (v / side() * 1000).toFixed(2), pct = (v) => `${Math.round(v * 100)}%`, say = (big, little) => { more.replaceChildren(); out.replaceChildren(h('b', {}, big), h('small', {}, little)); };
    const pin = (p, ...kids) => svg('g', { transform: `translate(${u(p[0])} ${u(p[1])})` }, svg('g', { class: 'fix' }, ...kids));
    function land() {
      const my = map; if (my in ground) return; ground[my] = null;
      unpack(`maps/${places[my].pic}_z.webp`).then((b) => { ground[my] = terrain(b); if (my === map) solve(); }, (e) => { console.error(e); delete ground[my]; if (my === map) say('불러오지 못함', '인터넷 연결을 확인하고 다시'); });
    }
    const people = (v) => { const now = h('b', {}, `${v}명`); left = v; crowd.replaceChildren(h('small', {}, '남은 사람(우리 포함) ', now), slide('남은 사람', 2, 100, 1, v, (x) => { left = x; now.textContent = `${x}명`; tell(); })); };
    const area = () => zone ?? circle; // 블루존을 못 읽었으면 흰 원
    function solve() {
      land(); hot = null; const g = ground[map];
      if (g) { const b = area(); hot = heat(n, men, g, { near: b, circle, wide: b ? Math.max(25, Math.min(160, b.r / 14)) : 160 }); hot.url = tint(hot, hot.lo, hot.hi).toDataURL(); hot.next = circle && nexts(circle, n, { wet: g.wet }); }
      draw();
    }
    const why = (k, p = hot.at(k)) => { const bits = ground[map].why[Math.floor(p[1] / 20) * LAND + Math.floor(p[0] / 20)]; return [hot.next && `다음 원 ${pct(share(p, n, hot.next))}`, hot.next && `이동 ${Math.round(move(p, n, hot.next))}m`, ...WHY.filter((_, t) => bits >> t & 1)].filter(Boolean).join(' · '); };
    function draw() {
      const { pic } = places[map]; cam.show(pic); layer.setAttribute('aria-label', `${map} 자기장 생존율`); tip.hidden = true; wipe.hidden = !area() && !squad.length;
      maps.replaceChildren(h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), ...wide().map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m === map) return; turn++; map = m; circle = zone = note = null; squad = []; cam.set({ x: .5, y: .5, z: 1 }); solve(); } }, m)));
      sets.replaceChildren(h('small', {}, '페이즈'), seg('페이즈', [1, 2, 3, 4, 5, 6, 7].map((v) => [v, v]), n, (v) => { if (v === n) return; n = v; circle = zone = note = null; people(CROWD[n - 1]); solve(); }), h('small', {}, '남은 팀원'), seg('남은 팀원', [1, 2, 3, 4].map((v) => [v, `${v}명`]), men, (v) => { men = v; squad = squad.slice(0, men); solve(); }));
      if (!hot) { world.replaceChildren(); return say('불러오는 중', ''); }
      const f = hot, line = (c, name) => (c ? [svg('circle', { cx: u(c.x), cy: u(c.y), r: u(c.r), class: name })] : []);
      world.replaceChildren(svg('image', { href: f.url, width: 1000, height: 1000, preserveAspectRatio: 'none' }), ...line(zone, 'blue'), ...line(circle, 'white'),
        ...f.best.map((q) => pin(f.at(q), svg('circle', { r: 4, class: 'peak' }), svg('text', { class: 'rate', y: -10 }, pct(f.s[q])))), plan, ...squad.map((p) => pin(p, svg('circle', { r: 9, class: `here n${p.no}` }), ...(p.no ? [svg('text', { class: 'rate', y: 4 }, p.no)] : []), svg('title', {}, `팀원 ${p.no ?? ''}`))));
      plan.replaceChildren(); tell();
    }
    // 오른쪽 글: 큰 숫자는 팀원 위치를 읽었을 때의 승리 확률뿐이다. 생존 확률은 이름을 붙여 작게 쓴다
    function tell() {
      const f = hot, k = f?.best[0], live = squad.map((p) => f?.s[f.find(...p)]).filter((v) => v >= 0); if (!f) return;
      if (k === undefined && !squad.length) return say('표시할 위치 없음', '원 안이 거의 물');
      if (note && (!squad.length || !area())) out.replaceChildren(h('b', {}, note[0]), h('small', {}, note[1])); // 원을 못 읽었으면 페이즈를 고를 때까지 확률을 내지 않는다
      else if (squad.length) {
        const spots = squad.map(([x, y]) => ({ x, y })), b = advise({ n, men, left, at: spots, circle, land: ground[map] }, area()), v = b?.was ?? 1, moves = b && b.win > b.was * 1.05 ? b.at.map((q, i) => [spots[i], q, squad[i].no]).filter(([p, q]) => Math.hypot(p.x - q.x, p.y - q.y) > 15) : [], chance = (x) => (x < .01 ? '1% 미만' : pct(x));
        plan.replaceChildren(...moves.flatMap(([p, q, no]) => [svg('line', { x1: u(p.x), y1: u(p.y), x2: u(q.x), y2: u(q.y), class: 'move' }), pin([q.x, q.y], svg('path', { d: 'M-9 0l-11 -6v12z', fill: '#fff', transform: `rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI})` }), svg('circle', { r: 9, class: `peak n${no}` }), ...(no ? [svg('text', { class: 'goal', y: 5 }, no)] : []))]));
        out.replaceChildren(h('b', {}, chance(v)), h('small', {}, '승리 확률'), h('small', {}, note ? note.join(' · ') : `다음 원까지 생존 ${live.length ? pct(live.reduce((a, b) => a + b, 0) / live.length) : '-'}`), h('small', {}, `덜 쓰러지는 지형 ${spots.filter((p) => good(ground[map], n, p)).length}/${spots.length}명`),
          h('small', {}, moves.length ? `추천 위치 승리 확률 ${chance(b.win)} · ${b.why.map((k) => BETTER[k]).join(' · ')}` : '추천 위치 없음(200m 안)'), ...(squad.length < men ? [h('small', {}, `팀원 위치 ${squad.length}/${men}명`)] : []));
      }
      else out.replaceChildren(h('small', {}, '게임 지도 캡처에서 블루존, 흰 원, 팀원 위치를 읽음'));
      const all = f.s.filter((v) => !Number.isNaN(v)), usual = all.reduce((a, b) => a + b, 0) / all.length, beside = (q) => { const d = Math.round((f.s[q] - usual) * 100); return f.next ? `다음 원 ${pct(share(f.at(q), n, f.next))} · 이동 ${Math.round(move(f.at(q), n, f.next))}m` : `맵 평균보다 ${d < 0 ? '' : '+'}${d}%p`; };
      more.replaceChildren(h('small', {}, `생존 확률 상위${circle ? (zone ? '(블루존 안)' : '(흰 원 안)') : ''}`), ...f.best.map((q, i) => h('.spot-best', {}, h('i', {}, i + 1), h('b', {}, pct(f.s[q])), h('span', {}, beside(q)))), h('.heat-key', {}, h('b', {}, '다음 원까지 생존 확률'), h('i'), h('span', {}, `${pct(f.lo)} 이하`), h('span', {}, `${pct(f.hi)} 이상`)),
        h('small', {}, `공개 스쿼드 매치 ${GAMES}판 기준`));
    }
    async function take(f) {
      const my = ++turn; say('읽는 중', ''); let o = null; try { o = await readShot(f, true); } catch (e) { console.error(e); }
      if (my !== turn) return; if (!o) return say('지도를 못 찾음', '지도를 연 화면을 캡처');
      const { at: a } = o; if (!wide().includes(a.map)) return say('지원하지 않는 맵', `${a.map}은 잰 기록이 없음`);
      map = a.map; note = circle = zone = null; const real = (c) => c && { x: c.x * side(), y: c.y * side(), r: c.r * side() }, w = real(o.white);
      zone = real(o.blue); squad = o.crew.map((q) => Object.assign([q.x * side(), q.y * side()], { no: q.no })); if (squad.length) men = squad.length; else note = ['팀원 표시를 못 찾음', '팀원이 보이게 지도를 확대해 캡처'];
      // 페이즈: 흰 원이 보이면 크기가 가장 가까운 것, 안 보이면 블루존이 줄어 갈 다음 크기. 반지름은 게임 판마다 조금 달라 잰 값을 그대로 쓴다
      const near = (r) => RADII.reduce((k, v, i) => (Math.abs(Math.log(v / r)) < Math.abs(Math.log(RADII[k] / r)) ? i : k), 0), i = w ? near(w.r) : zone ? RADII.findIndex((v) => v < zone.r * .95) : -1;
      if (w && i < 7) circle = w; if (!w && !zone) note = ['원을 못 찾음', '흰 원이 보이게 캡처하거나 페이즈 선택']; else if (i < 0 || i === 7) { note = ['마지막 원', '다음 원 없음']; n = 7; people(CROWD[6]); } else { n = i + 1; people(CROWD[i]); }
      if (area()) look(); else cam.go({ x: .5, y: .5, z: 1 }); solve();
    }
    const look = () => { const b = area(); cam.go(b.r >= side() / 2 ? { x: .5, y: .5, z: 1 } : { x: b.x / side(), y: b.y / side(), z: Math.max(1, Math.min(9, side() / b.r / 2.3)) }); };
    // 끌면 지도 옮기기, 올리면 그 자리의 값
    const where = (e) => cam.toMap(cam.at(e)).map((v) => Math.max(0, Math.min(1, v)) * side()); let drag = null;
    field.onpointerdown = (e) => { if (e.button) return; cam.halt(); field.setPointerCapture(e.pointerId); drag = { from: cam.at(e), v: cam.v }; };
    field.onpointermove = (e) => {
      const q = cam.at(e), p = where(e);
      if (drag) {
        tip.hidden = true; const dx = q[0] - drag.from[0], dy = q[1] - drag.from[1]; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true;
        field.classList.add('grab'); return cam.set({ z: cam.v.z, x: drag.v.x - dx / cam.side(), y: drag.v.y - dy / cam.side() });
      }
      const k = hot ? hot.find(...p) : -1; if (tip.hidden = k < 0) return;
      tip.replaceChildren(h('em', {}, pct(hot.s[k])), ` ${why(k, p)}`); tip.style.transform = `translate(${q[0] + 14}px, ${q[1] - 40}px)`;
    };
    field.onpointerup = () => { drag = null; field.classList.remove('grab'); };
    field.onpointercancel = () => { drag = null; field.classList.remove('grab'); }; field.onpointerleave = () => { tip.hidden = true; };
    const clip = pasting(take, say); at.classList.add('landing');
    at.append(field, maps, h('.controls', {}, h('div', {}, out, more), sets, crowd, h('.acts', {}, clip.button, clip.open, wipe)));
    people(left); draw(); cam.watch(); land();
    return () => { turn++; cam.end(); clip.end(); };
  }
  function landing(at) {
    let map = names()[0] ?? '에란겔', line = null, goal = null, hold = null, turn = 0, pick = null, ways = null, pins = [], icons = [], tier = box('myTier', null)?.tier; const ground = {};
    const world = svg('g', {}), layer = svg('svg', { role: 'img' }, world), field = h('.field.dropmap', {}, layer), out = h('.answer', { 'aria-live': 'polite' }), maps = h('.maps', { role: 'group', 'aria-label': '맵' });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (file.files[0]) take(file.files[0]); file.value = ''; } });
    const flip = h('button.btn', { onclick: () => { line.reverse(); draw(); } }, '방향 바꾸기'), wipe = h('button.btn', { onclick: () => { turn++; line = goal = null; cam.go({ x: .5, y: .5, z: 1 }); draw(); } }, '초기화');
    // 선 굵기와 표시 크기는 확대해도 그대로라 배율(k)로 되돌린다
    let k = 1; const cam = camera(field, () => { const { w, h: hh } = cam.size(), { x, y, z } = cam.v, s = cam.side() / 1000, by = `translate(${w / 2 - x * s * 1000}px, ${hh / 2 - y * s * 1000}px) scale(${s})`; world.style.transform = by; k = .76 * Math.min(1.5, 1 + (z - 1) * .2) / (s || 1); layer.style.setProperty('--k', k); });
    const say = (big, little) => { plan.replaceChildren(); out.replaceChildren(h('b', {}, big), h('small', {}, little ?? '')); };
    const GO = '가고 싶은 곳 클릭', list2 = (...l) => h('ol.how', {}, l.map((x) => h('li', {}, x))), guide = () => { plan.replaceChildren(); out.replaceChildren(list2('인게임 Printscreen 후 붙여넣기', GO), h('small', {}, '또는'), list2('드래그로 비행기 경로 정하기', GO)); };
    const plan = h('.jump-plan', { 'aria-live': 'polite' }), sec = (t) => `${Math.round(t)}초`, meters = (d) => `${(Math.round(d / 10) * 10).toLocaleString()}m`;
    // 이 경로에서 칸마다 내릴 사람. 매치 기록이 있는 맵만
    const known = {}, key = h('.heat-key'), many = h('button.btn', { 'aria-pressed': true, onclick: () => { mob = !mob; many.setAttribute('aria-pressed', mob); draw(); } }, '예상 인원'); let mob = true;
    function drops(m) {
      if (!mob || !gunOf(map)) return null; const my = map;
      if (!(my in known)) { known[my] = null; record(my).then((r) => { known[my] = r; if (map === my && line && !hold) draw(); }, (e) => { console.error(e); delete known[my]; }); }
      return known[my] && crowd(line.map(m), known[my], places[my].side);
    }
    // 고정젠까지의 찻길. 높이 지도가 있는 맵만(비켄디·데스턴은 아직 없다). 계산은 모두 이 PC에서 한다
    function byRoad(m, far) {
      const key = gunOf(map), { side } = places[map]; if (!key) return {};
      if (!(map in ground)) { ground[map] = null; const my = map; soil(my).then((g) => { ground[my] = g; if (map === my && goal && !hold) draw(); }, (e) => { console.error(e); delete ground[my]; }); }
      if (!ground[map]) return {};
      if (ways?.goal !== goal) ways = { goal };
      const spots = spotsOf(map).filter((s) => s[0] === 'fix' && s[5] && !s[5].includes('glider')).map((s) => ({ at: m([s[1], s[2]]), cars: s[5] })), way = (k) => ways[k] ??= ground[map].way(k, m(goal)), path = line.map(m);
      for (const k of new Set(spots.flatMap((s) => s.cars))) way(k);
      const car = byCar(path, spots, ways, tier, ground[map]);
      return { car: car?.far > 100 ? car : null, foot: far && onFoot(path, m(goal), way('foot'), ground[map]) }; // 갈 곳이 차 자리면 견줄 것이 없다
    }
    // 낙하의 토막: [종류, 시작할 때와 끝날 때 남은 수평 거리]
    const legs = (go) => [[go.d <= go.glide ? 'dive' : 'hold', go.d, go.glide], ['chute', go.glide, 0]];
    // 옆에서 본 낙하: 가로는 남은 거리, 세로는 높이. 아래는 지나가는 땅
    function sideView(go) {
      const span = Math.max(go.d, 150), X = (left) => 8 + (1 - left / span) * 208, Y = (z) => 112 - z / 1520 * 96, floor = Array.from({ length: 53 }, (_, i) => `${X(go.d * (1 - i / 52)).toFixed(1)} ${Y(go.ground(go.d * i / 52)).toFixed(1)}`), end = go.ground(go.d);
      const at = (left, z, color, text, x, y, anchor) => [svg('circle', { cx: X(left), cy: Y(z), r: 5, fill: color }), svg('text', { x: X(left) + x, y: Y(z) + y, 'text-anchor': anchor }, text)], [[k]] = legs(go);
      return svg('svg', { viewBox: '0 0 224 118', class: 'fall-side', role: 'img', 'aria-label': `${meters(go.glide)} 남은 곳에서 낙하산` }, svg('path', { d: `M${X(go.d)} 118L${floor.join('L')}V118Z`, class: 'floor' }),
        svg('path', { d: `M${X(go.d)} ${Y(SKY)}L${X(go.glide)} ${Y(go.open)}`, class: k }), svg('path', { d: `M${X(go.glide)} ${Y(go.open)}L${X(0)} ${Y(end)}`, class: 'chute' }), ...at(go.d, SKY, '#f7b52c', '낙하', 10, 4, 'start'), ...at(go.glide, go.open, '#c792ff', '낙하산', -8, 11, 'end'));
    }
    // 낙하산 키를 바꾸는 곳마다 남은 거리(m)
    const changes = (go) => go.keys.slice(1).map((_, i) => go.keys.slice(i + 1).reduce((n, [q, u]) => n + KEYS[q][1] * u, 0)), row = (name, value, cls) => h(`p${cls ? `.${cls}` : ''}`, {}, h('span', {}, name), h('b', {}, value));
    // 두 방법을 나란히 두고, 고른 쪽의 할 일을 차례로 쓴다
    function tell(air, car, now, at) {
      const go = now.go ?? now, odds = air && car && Math.min(99, Math.max(1, Math.round(sooner(car.t - air.t, air.sd, car.sd) * 100))), first = !air || car?.t < air.t ? car : air;
      const card = (o, name, icons) => h('button', { 'aria-pressed': o === now, disabled: !o, onclick: () => { pick = o === car ? 'car' : 'air'; draw(); } }, h('span', {}, ...icons, name), h('b', {}, !o ? '못 닿음' : [o === first && '추천', air && `${o === air ? odds : 100 - odds}%`].filter(Boolean).join(' ')));
      const turns = changes(go), keys = go.keys.reduce((n, x) => n + x[1], 0);
      const steps = [[legs(go)[0][0], go.d <= go.glide ? '바로 내리꽂기' : `속도 ${go.speed} 유지`, go.hold], ...go.keys.map(([k, t], i) => ['chute', `${i ? `${meters(turns[i - 1])} 남으면` : '낙하산 펴지면'} ${{ shift: 'W + Shift', w: 'W만', ctrl: 'W + Ctrl' }[k]}`, t * (go.chute - MID) / keys]),
        now === car && ['car', `${car.spot.cars.map((c) => CARS[c][0]).join('·')} ${meters(car.far)}`, car.drive], now.run && ['run', `달리기 ${meters(now.far)}`, now.run]].filter(Boolean);
      out.replaceChildren(h('b', {}, meters(go.d)), h('small', {}, `${now === car ? '고정젠까지 ' : now.run ? '내릴 곳까지 ' : at ? `${at.map((o) => CARS[o][0]).join('/')}까지 ` : ''}남았을 때 낙하`));
      plan.replaceChildren(...(car ? [h('.ways', { role: 'group', 'aria-label': '가는 방법' }, air && h('small', {}, `${TIERS[tier] ? tier : '전체 티어'} 기준 · 더 빠를 확률`), card(air, air?.run ? '내려서 달리기' : '직접 낙하', []), card(car, '고정젠 차', car.spot.cars.map((c) => badge('fix', c))))] : []),
        sideView(go), h('ol', {}, steps.map(([k, name, t]) => h(`li.${k}`, {}, h('span', {}, name), h('b', {}, sec(t))))), row('뛰어도 되는 구간', meters(Math.hypot(go.room[1][0] - go.room[0][0], go.room[1][1] - go.room[0][1])), 'room'), row('상위 10%', now.go ? sec(now.fast) : `${now.fast.toFixed(1)}초`), row('상위 50%', now.go ? sec(steps.reduce((n, x) => n + x[2], 0)) : `${(go.hold + go.chute - MID).toFixed(1)}초`));
    }
    const c = ([x, y]) => [x * 1000, y * 1000].map((v) => v.toFixed(1)), pin = (p, cls, ...kids) => svg('g', { class: cls, transform: `translate(${c(p)})` }, svg('g', { class: 'fix' }, ...kids)), dot = (p, r, cls) => pin(p, null, svg('circle', { r, class: cls }));
    const drawn = new Map(), sign = (s) => { if (!drawn.has(`${s}`)) drawn.set(`${s}`, pin([s[1], s[2]], null, svg('g', { transform: `scale(${s[0] === 'fix' ? .95 : 1.2})` }, svg('g', { class: 'mag' }, ...mark(s[0], s[5], s[0] === 'fix' ? 1 : s[3]))))); };
    function draw() {
      const { side, pic } = places[map]; cam.show(pic); layer.setAttribute('aria-label', `${map} 낙하지점`);
      maps.replaceChildren(h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), ...names().map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m === map) return; turn++; map = m; line = goal = null; cam.set({ x: .5, y: .5, z: 1 }); draw(); } }, m)));
      pins = ['quiet', 'busy', 'fix'].flatMap((k) => spotsOf(map).filter((s) => s[0] === k)); // 고정젠이 맨 위
      const picked = goal && pins.find((s) => s[1] === goal[0] && s[2] === goal[1]);
      const parts = pins.filter((s) => drawn.has(`${s}`)).map((s) => { const el = drawn.get(`${s}`); if (s === picked) el.setAttribute('class', 'here'); else el.removeAttribute('class'); return el; }); icons = [...parts];
      if (parts.length < pins.length) { const my = map; paced((function* () { for (const s of pins) { sign(s); yield; } })(), () => map === my).then(() => { if (map === my) draw(); }); } // 핀 수십 개를 한 번에 만들면 여는 순간이 끊긴다
      const flag = () => pin(goal, null, svg('path', { d: 'M0 0C-5-12-15-18-15-29A15 15 0 0 1 15-29C15-18 5-12 0 0Z', class: 'goal', transform: 'scale(.4)' }));
      flip.hidden = !line; wipe.hidden = !line && !goal; many.hidden = !line || !gunOf(map); key.hidden = true;
      if (!line) { guide(); if (goal) parts.push(flag()); return world.replaceChildren(...parts); }
      const [a, b] = line, turned = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m = (p) => p.map((v) => v * side);
      parts.unshift(svg('clipPath', { id: 'drop-edge' }, svg('rect', { width: 1000, height: 1000 })), svg('path', { d: `M${c(a)}L${c(b)}`, class: 'reach', 'clip-path': 'url(#drop-edge)', 'stroke-width': FAR * 2 / side * 1000 }));
      const men = drops(m), most = men && Math.max(...men.s) / 2; // 몇 칸이 유난히 많아 절반부터 같은 빨강
      if (men) { key.hidden = false; key.replaceChildren(h('b', {}, '내릴 사람 (200m 칸)'), h('i'), h('span', {}, '0명'), h('span', {}, `${most.toFixed(1)}명 이상`)); parts.splice(2, 0, svg('image', { href: tint({ w: men.w, s: men.s.map((v) => (v < most * .08 ? NaN : v)) }, 0, most).toDataURL(), width: 1000, height: 1000, preserveAspectRatio: 'none' })); }
      parts.push(svg('path', { d: `M${c(a)}L${c(b)}`, class: 'way' }), dot(a, 10, 'knob'), pin(b, null, svg('path', { d: 'M20 0L-12-14V14Z', class: 'knob', transform: `rotate(${turned})` })));
      if (!goal) { plan.replaceChildren(); out.replaceChildren(list2(GO)); }
      else {
        const direct = jump(line.map(m), m(goal), ground[map]), { car = null, foot } = hold ? {} : byRoad(m, !direct), air = direct ?? foot ?? null, now = pick === 'air' && air ? air : pick === 'car' && car ? car : !air || car?.t < air.t ? car : air, u = (p) => p.map((v) => v / side);
        for (const o of [air, car].filter((o) => o && o !== now).concat(now ?? [])) {
          const go = o.go ?? o, off = o === now ? '' : ' faint', p = u([go.x, go.y]), to = o === car ? u(car.spot.at) : o.at ? u(o.at) : goal;
          // 유지하는 길과 낙하산으로 가는 길을 색으로 나누고 낙하산이 펴지는 곳을 찍는다
          const on = (left) => { const k = Math.min(1, left / Math.max(1, go.d)); return [to[0] + (p[0] - to[0]) * k, to[1] + (p[1] - to[1]) * k]; }, open = on(go.glide);
          parts.push(...legs(go).map(([k, from, end]) => svg('path', { d: `M${c(on(from))}L${c(on(end))}`, class: `glide ${k}${off}` })));
          if (o === car) parts.push(svg('path', { d: `M${car.path.map((q) => c(u(q))).join('L')}`, class: `road${off}` }), pin(to, `ride${off}`, svg('g', { transform: 'scale(1.35)' }, ...mark('fix', car.spot.cars))));
          if (o.run) parts.push(svg('path', { d: `M${o.path.map((q) => c(u(q))).join('L')}`, class: `run${off}` }));
          if (!off) parts.push(svg('path', { d: `M${go.room.map((q) => c(u(q))).join('L')}`, class: 'room' }), dot(p, 26, 'pulse'), dot(p, 11, 'out'), dot(open, 7, 'open'), ...changes(go).map((left) => dot(on(left), 5, 'turn')));
        }
        if (now) tell(air, car, now, picked?.[0] === 'fix' && picked[5]); else say('못 닿음', `경로에서 ${(FAR / 1000)}km 넘음`);
        if (men && now) plan.append(row('300m 안에 내릴 사람', `${around(men, side, m(goal)).toFixed(1)}명`));
        parts.push(flag());
      }
      world.replaceChildren(...parts);
    }
    async function take(f) {
      const my = ++turn; say('읽는 중'); let r; try { r = await readShot(f); } catch (e) { console.error(e); }
      if (my !== turn) return; if (!r) return say('지도를 못 찾음', '지도를 연 화면을 캡처');
      if (r.map !== map) { goal = null; cam.set({ x: .5, y: .5, z: 1 }); } map = r.map; line = r.line ?? null; draw(); if (!line) say('경로를 못 찾음', '드래그로 비행기 경로 정하기');
    }
    // 고정젠 가까이를 누르면 그 자리에 붙는다
    const close = (p) => { const s = pins.filter((o) => o[0] === 'fix').reduce((a, b) => (!a || far([b[1], b[2]], p) < far([a[1], a[2]], p) ? b : a), null); return s && far([s[1], s[2]], p) < 22 / cam.side() ? s : null; };
    // 자석: 마우스가 다가가면 아이콘이 커지며 마우스 쪽으로 끌려온다
    const pull = (p) => { const s = p && close(p); icons.forEach((el, i) => { const on = pins[i] === s; el.classList.toggle('pull', on); if (on) { el.style.setProperty('--x', `${(p[0] - s[1]) * 550 / k}px`); el.style.setProperty('--y', `${(p[1] - s[2]) * 550 / k}px`); } }); return s; };
    const snap = (p) => { const s = close(p); return s ? [s[1], s[2]] : p; };
    const spot = (e) => cam.toMap(cam.at(e)).map((v) => Math.max(0, Math.min(1, v))), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    // 누르면 갈 곳, 끌면 지도 옮기기. 경로가 없을 때 끌면 경로를 그리고, 경로의 끝을 끌면 고친다. 오른쪽·가운데 버튼과 두 손가락은 늘 지도를 옮긴다
    const down = new Map(); let tap = null, drag = null;
    field.oncontextmenu = (e) => e.preventDefault();
    field.onpointerdown = (e) => {
      cam.halt(); field.setPointerCapture(e.pointerId); down.set(e.pointerId, e); if (down.size > 1) { if (hold?.fresh) { line = null; draw(); } tap = hold = drag = null; return; }
      const p = spot(e), end = line ? [0, 1].find((i) => far(line[i], p) < 24 / cam.side()) : undefined; tap = e;
      if (!e.button && (!line || end !== undefined)) hold = { p, end, fresh: !line }; else drag = { from: cam.at(e), v: cam.v };
    };
    field.onpointermove = (e) => {
      const was = down.get(e.pointerId), p = spot(e); if (!was) return void pull(p);
      if (down.size > 1) { // 두 손가락: 가운데를 따라 옮기고 벌린 만큼 확대
        const other = [...down].find(([id]) => id !== e.pointerId)[1], [a, b, q] = [was, e, other].map(cam.at), { v } = cam, z = v.z * far(b, q) / Math.max(1, far(a, q)), { w, h: hh, one } = cam.size(), from = cam.toMap([(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]);
        down.set(e.pointerId, e); const n = Math.max(1, Math.min(9, z)); return cam.set({ z: n, x: from[0] - ((b[0] + q[0]) / 2 - w / 2) / one / n, y: from[1] - ((b[1] + q[1]) / 2 - hh / 2) / one / n });
      }
      if (tap && far(cam.at(tap), cam.at(e)) < 5) return; tap = null; // 손이 조금 떨린 것은 누른 것으로 본다
      if (drag) { const q = cam.at(e); field.classList.add('grab'); return cam.set({ z: cam.v.z, x: drag.v.x - (q[0] - drag.from[0]) / cam.side(), y: drag.v.y - (q[1] - drag.from[1]) / cam.side() }); }
      if (!hold) return;
      if (hold.fresh ? far(hold.p, p) > .03 : far(line[1 - hold.end], p) > .03) { line = extend(hold.fresh ? [hold.p, p] : line.with(hold.end, p)); draw(); }
    };
    field.onpointerup = (e) => {
      if (!down.delete(e.pointerId)) return; const edit = hold, hit = tap && !tap.button; hold = tap = drag = null; field.classList.remove('grab');
      if (hit) { goal = snap(spot(e)); pick = null; draw(); } else if (edit && goal) draw(); // 찻길은 손을 뗀 뒤에 계산한다(느린 PC에서 끌 때 버벅이지 않게)
      pull(spot(e));
    };
    field.onpointercancel = (e) => { down.delete(e.pointerId); hold = tap = drag = null; field.classList.remove('grab'); }; field.onpointerleave = () => pull(null);
    const paste = (e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); take(f); } else if (!line) say('사진이 없음', '인게임 Printscreen 후 붙여넣기'); };
    addEventListener('paste', paste); at.classList.add('landing');
    at.append(field, maps, h('.controls', {}, h('div', {}, out, plan), key, h('.acts', {}, h('button.go-draw', { onclick: () => file.click() }, '캡처 열기'), flip, many, wipe, file)));
    draw(); cam.watch();
    // 내 티어는 하루에 한 번만 묻는다. 못 받으면 전체 티어로 계산한다
    const me = find?.who?.(), kept = box('myTier', null); if (kept?.id !== me?.id) tier = null;
    if (me && (kept?.id !== me.id || Date.now() - kept.at > 24 * HOUR)) find.tier(me.id).then((r) => { if (r.busy || r.failed || r.error) return; tier = r.rounds ? tierOf(r.rp).tier : null; localStorage.myTier = JSON.stringify({ id: me.id, tier, at: Date.now() }); if (goal && !hold) draw(); }, () => {});
    const old = info; load().then(() => { if (info !== old && !hold) draw(); });
    return () => { turn++; cam.end(); removeEventListener('paste', paste); };
  }
  // 대회 점수(SUPER 규정): 순위 점수 + 킬 1점
  function cups(at) {
    let games = box('cup', [{ r: 1, k: 0 }]); const sum = h('.answer', { 'aria-live': 'polite' }), rows = h('ol.cup'), worth = (g) => (PLACE[g.r - 1] ?? 0) + g.k;
    const step = (label, v, lo, hi, text, put) => h('span.step', { role: 'group', 'aria-label': label }, h('button', { 'aria-label': `${label} 줄이기`, disabled: v <= lo, onclick: () => put(v - 1) }, '−'), h('b', {}, text), h('button', { 'aria-label': `${label} 늘리기`, disabled: v >= hi, onclick: () => put(v + 1) }, '+'));
    const keep = (l) => { games = l; localStorage.cup = JSON.stringify(l); draw(); }, set = (i, x) => keep(games.map((g, j) => (i === j ? { ...g, ...x } : g)));
    const draw = () => {
      rows.replaceChildren(...games.map((g, i) => h('li', {}, h('small', {}, `${i + 1}판`), step('순위', g.r, 1, 16, `${g.r}등`, (r) => set(i, { r })), step('킬', g.k, 0, 60, `${g.k}킬`, (k) => set(i, { k })), h('b', {}, `${worth(g)}점`), h('button.x', { 'aria-label': `${i + 1}판 지우기`, onclick: () => keep(games.filter((_, j) => j !== i)) }, '×'))));
      sum.replaceChildren(h('b', {}, `${games.reduce((n, g) => n + worth(g), 0)}점`), h('small', {}, `${games.reduce((n, g) => n + g.k, 0)}킬 · 치킨 ${games.filter((g) => g.r === 1).length}`));
    };
    draw(); at.append(rows, h('.under', {}, sum, h('button.go-draw', { onclick: () => { if (games.length < 30) keep([...games, { r: 1, k: 0 }]); } }, '판 추가')));
  }
  // 막대 칸 → G-COIN. 2만까지 100, 10만까지 1,000, 그 위는 10,000씩
  const coinAt = (i) => (i < 200 ? (i + 1) * 100 : i < 280 ? (i - 179) * 1000 : (i - 269) * 10_000), coinStop = (n) => (n <= 20_000 ? n / 100 - 1 : n <= 100_000 ? n / 1000 + 179 : n / 10_000 + 269);
  // 구간별 효율 그래프, 10만까지(그 위는 거의 평평하다). 가로는 로그 눈금, 누르거나 끌면 그 수량을 고른다
  function rates(pick) {
    const W = 560, H = 290, TOP_N = 100_000, L = 40, R = 14, T = 10, B = 26, LO = 900, HI = 1030, span = Math.log(TOP_N / 100), rate = (n) => gcoinRate(gcoinPlan(n));
    const X = (n) => L + Math.log(Math.max(100, n) / 100) / span * (W - L - R), Y = (r) => H - B - (r - LO) / (HI - LO) * (H - T - B), sizes = PACKS.map((p) => p[0]);
    const ns = [...Array.from({ length: 1001 }, (_, i) => Math.round(100 * Math.exp(i / 1000 * span))), ...sizes, ...[2, 3, 4, 5, 6, 7, 8].map((k) => k * sizes.at(-1))].sort((a, b) => a - b);
    let curve; const dot = svg('circle', { r: 5 }), rule = svg('path', { class: 'at' }), val = h('b'), cap = h('small'), text = (x, y, s, end) => svg('text', { x, y, 'text-anchor': end }, s);
    const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `구간별 효율, 1만 원당 G-COIN. ${sizes.map((n) => `${n.toLocaleString()}개 ${Math.round(rate(n))}`).join(', ')}` },
      ...[900, 950, 1000].flatMap((r) => [svg('path', { class: 'grid', d: `M${L} ${Y(r)}H${W - R}` }), text(L - 8, Y(r) + 4, r.toLocaleString(), 'end')]),
      ...[...sizes, 20_000, 50_000, TOP_N].map((n) => text(X(n), H - 6, n < 20_000 ? n.toLocaleString() : `${n / 10_000}만`, n === TOP_N ? 'end' : 'middle')),
      (curve = svg('path', { class: 'curve' })), rule, dot);
    paced((function* () { const l = []; for (const n of ns) { l.push(`${X(n).toFixed(1)} ${Y(rate(n)).toFixed(1)}`); yield; } curve.setAttribute('d', `M${l.join('L')}`); })()); // 점 1천 개를 한 번에 계산하면 여는 순간이 끊긴다
    let now = 100;
    const show = (n) => { const r = rate(n), x = X(n); for (const m of [rule, dot]) m.style.display = n > TOP_N ? 'none' : ''; rule.setAttribute('d', `M${x} ${T}V${H - B}`); dot.setAttribute('cx', x); dot.setAttribute('cy', Y(r)); val.textContent = Math.round(r).toLocaleString(); cap.textContent = `${n.toLocaleString()} G-COIN`; };
    // 상품 크기 가까이는 그 크기에 붙이고, 나머지는 앞 두 자리로 끊는다
    const from = (e) => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, near = sizes.find((n) => Math.abs(X(n) - x) < 6); if (near) return near; const n = Math.min(TOP_N, Math.max(100, 100 * Math.exp((x - L) / (W - L - R) * span))), u = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / u) * u; };
    el.onpointermove = (e) => { const n = from(e); if (e.buttons) pick(n); else show(n); }; el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); pick(from(e)); }; el.onpointerleave = () => show(now);
    return { el: h('.rates', {}, h('div', {}, h('span', {}, '1만 원당 G-COIN'), cap, val), el), set: (n) => show(now = n) };
  }
  function coins() {
    let was = 0, turn = 0; const won = h('b'), usd = h('small'), packs = h('.packs', { 'aria-live': 'polite' });
    const num = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': '필요한 G-COIN', maxlength: 9 }), bar = h('input', { type: 'range', min: 0, max: 369, 'aria-label': '필요한 G-COIN' });
    const put = (n) => {
      const p = gcoinPlan(n), from = was, t0 = performance.now(), my = ++turn, show = (v) => { won.textContent = `${Math.round(v).toLocaleString()}원`; }; was = p.won;
      usd.textContent = `$${(p.cents / 100).toLocaleString('en', { minimumFractionDigits: 2 })}`; graph.set(n);
      packs.replaceChildren(h('div', {}, '가장 싼 충전 방법', h('small', {}, `${p.coins.toLocaleString()} 충전${p.coins > n ? ` · ${(p.coins - n).toLocaleString()} 남음` : ''}`)),
        h('ul', {}, ...p.packs.map(([c, k]) => { const cost = PACKS.find((x) => x[0] === c)[1]; return h('li', {}, h('b', {}, c.toLocaleString()), h('span', {}, `${k}번`), h('small', {}, `1만 원당 ${Math.round(gcoinRate({ coins: c, won: cost })).toLocaleString()}`), h('b', {}, `${(cost * k).toLocaleString()}원`)); })));
      const step = (t) => { if (my !== turn) return; const k = calm.matches ? 1 : Math.max(0, Math.min(1, (t - t0) / 260)); show(from + (p.won - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; if (document.hidden) show(p.won); else step(performance.now());
    };
    const paint = () => { bar.setAttribute('aria-valuetext', `${num.value} G-COIN`); bar.style.setProperty('--v', `${(bar.value - bar.min) / (bar.max - bar.min) * 100}%`); };
    const set = (n) => { num.value = n.toLocaleString(); num.setAttribute('aria-invalid', false); bar.value = coinStop(n); paint(); put(n); }, graph = rates(set);
    num.oninput = () => { const n = Number(num.value.replace(/[\s,]/g, '')), ok = Number.isInteger(n) && n >= 1 && n <= MAX_COIN; num.setAttribute('aria-invalid', !ok); if (ok) { bar.value = coinStop(n); paint(); put(n); } };
    bar.oninput = () => set(coinAt(Number(bar.value)));
    set(1800);
    return h('.coin', {}, h('div', {}, num, bar), h('p', {}, won, usd), graph.el, packs);
  }

  // 지도를 보는 자리: 휠 확대와 끌어서 옮기기. v는 화면 가운데에 놓인 자리(지도 0~1)와 배율. 맵 지도와 낙하지점이 같이 쓴다
  function camera(field, paint) {
    let v = { x: 0.5, y: 0.5, z: 1 }, far = 9, goal = null, raf = 0, pic = null, shown = '';
    // CSS 배경으로 두면 열 때와 확대할 때마다 큰 그림을 다시 푸느라 멈춰 캔버스에 그린다
    const cv = h('canvas.pic', { 'aria-hidden': 'true' }), g = cv.getContext('2d', { alpha: false }); field.prepend(cv);
    const show = (name) => { if (name === shown) return; shown = name; pic?.end(); pic = chart(name, () => later()); };
    const back = () => { const { w, h: hh } = size(), k = cv.width / w, s = side(); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#0c1219'; g.fillRect(0, 0, w, hh); pic?.draw(g, w / 2 - v.x * s, hh / 2 - v.y * s, s, w, hh, k); };
    // 화면 배율(zoom)이 걸려 있어 눌린 자리는 안쪽 단위로 바꾼다
    const size = () => ({ w: field.clientWidth, h: field.clientHeight, one: Math.min(field.clientWidth, field.clientHeight) }), side = () => size().one * v.z;
    const at = (e) => { const r = field.getBoundingClientRect(), k = field.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    const toMap = ([x, y]) => { const { w, h: hh } = size(), s = side(); return [v.x + (x - w / 2) / s, v.y + (y - hh / 2) / s]; };
    const hold = (o) => { const { w, h: hh, one } = size(), z = Math.max(1, Math.min(far, o.z)), mx = Math.min(0.5, w / one / z / 2), my = Math.min(0.5, hh / one / z / 2); return { z, x: Math.max(mx, Math.min(1 - mx, o.x)), y: Math.max(my, Math.min(1 - my, o.y)) }; };
    const later = () => { raf ||= requestAnimationFrame(tick); };
    function tick() {
      raf = 0;
      if (goal) { const f = calm.matches ? 1 : 0.24; v = { x: v.x + (goal.x - v.x) * f, y: v.y + (goal.y - v.y) * f, z: v.z + (goal.z - v.z) * f }; if (Math.abs(goal.z - v.z) < 0.002 && Math.hypot(goal.x - v.x, goal.y - v.y) * v.z < 0.0005) { v = goal; goal = null; } else later(); }
      back(); paint();
    }
    const go = (o) => { goal = hold(o); later(); }, set = (o) => { goal = null; v = hold(o); later(); };
    // 가리킨 자리가 그대로 있게 확대한다
    const zoom = (pt, by) => { const g = goal ?? v, { w, h: hh, one } = size(), z = Math.max(1, Math.min(far, g.z * by)), dx = (pt[0] - w / 2) / one, dy = (pt[1] - hh / 2) / one; go({ z, x: g.x + dx / g.z - dx / z, y: g.y + dy / g.z - dy / z }); };
    field.onwheel = (e) => { e.preventDefault(); zoom(at(e), Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? 0.02 : 0.006))); };
    const watch = new ResizeObserver(() => { if (!field.clientWidth) return; const r = field.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); goal = null; v = hold(v); back(); paint(); });
    return { get v() { return v; }, deep: (z) => { far = z; go(goal ?? v); }, show, size, side, at, toMap, later, go, set, zoom, halt: () => { goal = null; }, watch: () => watch.observe(field), end: () => { cancelAnimationFrame(raf); watch.disconnect(); setTimeout(() => { pic?.end(); cv.width = cv.height = 0; }, 1000); } }; // 화면 전환 그림을 뜬 뒤에 비운다
  }

  // ── 지도 ── 끝낼 때 부를 함수를 준다
  let carry = false; // 박격포를 켠 채로 다른 맵으로
  function atlas(map, gunned) {
    gunned ||= carry; carry = false; const here = () => [`#tools/${map}`, `#mortar/${gunOf(map)}`].includes(decodeURIComponent(location.hash));
    if (!info) load().then(() => { if (info && here()) dispatchEvent(new Event('hashchange')); });
    const { pic, side: SIDE } = places[map], spots = spotsOf(map), all = [...new Set(spots.flatMap(keysOf))];
    let off; try { off = new Set(JSON.parse(localStorage.mapOff)); } catch { off = new Set(['luck', 'luck:glider', 'luck:bus', 'boat', 'busy', 'quiet']); }
    const by = spots.filter((s) => s[0] === 'luck' && !s[5]).map((s) => s[6]).sort((a, b) => b - a), top = [by[Math.floor(by.length * .1)], by[Math.floor(by.length * .4)]]; // 맵마다 확률이 달라 그 맵 안의 차례로 나눈다
    let picked = null, ruler = null, hot = null, post = null, gun = null, shown = null, part = 0;
    const layer = svg('svg', { 'aria-label': `${map} 지도`, role: 'group' }), tip = h('.spot-tip', { hidden: true, role: 'status' }), field = h('.field', {}, layer, tip);
    const line = svg('g', { class: 'rule' }), pins = [...spots].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])).map((s) => {
      const el = svg('g', { class: 'pin', tabindex: 0, role: 'button', 'aria-label': (s[5] ?? [undefined]).map((c) => nameOf(s[0], c)).join(', ') }, svg('g', {})), p = { s, el, keys: keysOf(s) };
      el.onpointerenter = () => { if (!drag) tell(p); }; el.onpointerleave = () => tell(picked); el.onfocus = () => { if (el.matches(':focus-visible')) tell(p); }; el.onblur = () => tell(picked);
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } };
      return p;
    });
    paced((function* () { for (const { s, el } of pins) { yield; el.firstChild.append(...mark(s[0], s[5], s[0] === 'busy' || s[0] === 'quiet' ? s[3] : [s[6] >= top[0] ? 2 : s[6] >= top[1] ? 1 : 0, s[6]])); } })()); // 핀 수백 개의 그림은 나눠 넣는다. 화면이 드러나기 전에 끝난다
    const group = svg('g', { class: 'pins' }, ...pins.map((p) => p.el)), over = svg('g', { class: 'over' }), eyes = svg('g', { class: 'over' }); layer.append(over, group, eyes, line);
    const cam = camera(field, paint), { size, side, at, toMap, later } = cam; cam.show(pic);
    function paint() {
      const { v } = cam, { w, h: hh } = size(), s = side(), X = (x) => w / 2 + (x - v.x) * s, Y = (y) => hh / 2 + (y - v.y) * s, k = Math.min(1.15, 0.62 + (v.z - 1) * 0.3);
      // 핀은 한 묶음이라 끌 때는 묶음만 옮긴다. 확대할 때는 보이는 핀만 자리를 고친다
      layer.classList.toggle('near', v.z >= 2.4); group.setAttribute('transform', `translate(${X(0).toFixed(1)} ${Y(0).toFixed(1)})`); for (const g of [over, eyes]) g.setAttribute('transform', `translate(${X(0).toFixed(1)} ${Y(0).toFixed(1)}) scale(${s / 1000})`); layer.style.setProperty('--k', 1000 / s); const scale = `${s} ${k}`;
      for (const p of pins) { if (p.at === scale || p.off) continue; const x = X(p.s[1]), y = Y(p.s[2]); if (x < -60 || y < -40 || x > w + 60 || y > hh + 40) { if (p.at !== 'far') { p.at = 'far'; p.el.setAttribute('transform', 'translate(-9999)'); } continue; } p.at = scale; p.el.setAttribute('transform', `translate(${(p.s[1] * s).toFixed(1)} ${(p.s[2] * s).toFixed(1)}) scale(${k.toFixed(3)})`); }
      if (hot) { const x = X(hot.s[1]), y = Y(hot.s[2]); tip.style.transform = `translate(${Math.max(8, Math.min(w - tip.offsetWidth - 8, x - tip.offsetWidth / 2))}px, ${y - tip.offsetHeight - 18 * k < 70 ? y + 18 * k : y - tip.offsetHeight - 18 * k}px)`; }
      if (refit && fitted !== scale) { fitted = scale; layer.style.setProperty('--grow', grow(v.z)); refit(s, v.z); }
      gun?.draw(X, Y, w, hh);
      line.replaceChildren();
      if (ruler?.length) {
        const [a, b] = ruler, p = [X(a[0]), Y(a[1])], q = b && [X(b[0]), Y(b[1])];
        if (q) { const m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * SIDE); line.append(svg('path', { d: `M${p}L${q}` }), svg('circle', { cx: q[0], cy: q[1], r: 4 }), ...(ruler.path ? [svg('path', { d: `M${ruler.path.map(([x, y]) => [X(x / SIDE).toFixed(1), Y(y / SIDE).toFixed(1)]).join('L')}`, class: 'drive' })] : []), svg('text', { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 - 9 }, `${m.toLocaleString()}m`), ...(ruler.times ?? []).map((t, i) => svg('text', { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 + 22 + i * 19, class: 'times' }, t))); }
        line.append(svg('circle', { cx: p[0], cy: p[1], r: 4 }));
      }
    }
    // 거리 재기의 두 점이 정해지면 거리에 맞는 탈것마다의 시간. 땅길은 가장 빠른 차의 길로 그린다
    let dirt = null; const land = () => dirt ??= soil(map).catch((e) => { console.error(e); dirt = null; return null; });
    const shore = (g, p) => { for (let r = 0; r <= 60; r += 10) for (let i = 0; i < 8; i++) { const q = [p[0] + r * Math.cos(i * Math.PI / 4), p[1] + r * Math.sin(i * Math.PI / 4)], [x, y] = q.map((v) => Math.floor(v / SIDE * N)); if (x >= 0 && y >= 0 && x < N && y < N && g.pace('foot')[y * N + x]) return q; } return p; }; // 물가를 누르면 가장 가까운 땅에서 잰다
    async function travel(my) {
      const g = gunOf(map) && await land(); if (!g || ruler !== my) return; const m = Math.round(Math.hypot(my[1][0] - my[0][0], my[1][1] - my[0][1]) * SIDE), [a, b] = my.map((p) => shore(g, p.map((v) => v * SIDE))), out = []; let best = null;
      for (const k of rides(m, map)) {
        await new Promise((r) => { setTimeout(r); }); if (ruler !== my) return; // 길 찾기 하나마다 화면에 차례를 준다
        const way = k !== 'glider' && g.way(k, b), t = k === 'glider' ? glide(m) : k === 'foot' ? way.time(a) : driving(way, a, k)?.drive ?? Infinity; if (t === Infinity) continue;
        out.push(`${{ foot: '도보', coupe: '스포츠카', glider: '글라이더' }[k] ?? CARS[k][0]} ${span(t)}`); if (way && k !== 'foot' && !(t >= best?.t)) best = { t, way };
      }
      my.times = out.length ? out : ['땅길 없음']; if (best) my.path = best.way.path(a); later();
    }
    // 시야와 수류탄: 누른 자리에 선 사람이 볼 수 있는 땅과 수류탄이 닿는 곳
    async function look(p) {
      const my = post = [p]; eyes.replaceChildren(); later(); const g = await land(); if (!g || post !== my) return; const q = p.map((v) => Math.max(0, Math.min(1, v)) * SIDE), { w, out } = sight(g.field, q), cv = h('canvas', { width: w, height: w }), c = cv.getContext('2d'), d = c.createImageData(w, w), u = (v) => (v / SIDE * 1000).toFixed(2), edge = toss(g.field, q), far = edge.map((e) => Math.hypot(e[0] - q[0], e[1] - q[1])), fix = (y, text) => svg('g', { transform: `translate(${u(q[0])} ${u(y)})` }, svg('text', { class: 'fix' }, text));
      out.forEach((v, i) => d.data.set(v === 1 ? [255, 226, 122, 62] : v ? [0, 0, 0, 0] : [4, 7, 12, 150], i * 4)); c.putImageData(d, 0, 0);
      eyes.replaceChildren(svg('image', { href: cv.toDataURL(), x: u(q[0] - VIEW), y: u(q[1] - VIEW), width: u(VIEW * 2), height: u(VIEW * 2) }), svg('circle', { cx: u(q[0]), cy: u(q[1]), r: u(VIEW), class: 'far' }), svg('path', { d: `M${edge.map((e) => e.map(u)).join('L')}Z`, class: 'toss' }), svg('circle', { cx: u(q[0]), cy: u(q[1]), r: 3, class: 'fix stand' }), fix(q[1] - VIEW, '1km'), fix(Math.min(...edge.map((e) => e[1])), `수류탄 ${Math.round(Math.min(...far))}~${Math.round(Math.max(...far))}m`));
      if (cam.v.z < 3.4) cam.go({ x: p[0], y: p[1], z: 3.4 });
    }
    // 매치 기록: 한 번에 하나만 깔고, 그동안 핀은 흐리게 둔다
    const RECORD = { danger: ['위험 길목', 'M0-8L9 7H-9ZM0-2V2M0 4.300V4.500'], ends: ['마지막 원', 'M8 0A8 8 0 1 1-8 0A8 8 0 1 1 8 0M3 0A3 3 0 1 1-3 0A3 3 0 1 1 3 0'], towns: ['도시 피격 빈도', 'M-9 8V-1L-4-5L1-1V8ZM1 8V-7H9V8ZM4-3H6M4 1H6'], climb: ['차량으로 등산 가능', 'M-9 8H9V-7ZM-7 0L0-6M-5-6.500H0.500V-1'] };
    const mute = () => layer.classList.toggle('mute', !!(shown || gun));
    let refit = null, fitted = '', nodes = [], town = null; const choose = (n) => { town = town === n ? null : n; for (const x of nodes) x.el.classList.toggle('on', x === town); table(); }, table = () => { facts.querySelector('.hitby')?.remove(); if (town) { facts.append(sides(town, { h, close: () => { const { el } = town; choose(null); el.focus({ preventScroll: true }); } })); facts.lastChild.scrollIntoView({ block: 'nearest' }); } };
    let rec = null; const facts = h('.layinfo'), records = Object.entries(RECORD).map(([k, [name, d]]) => h('button.sub-off', { 'aria-pressed': false, onclick: () => { shown = shown === k ? null : k; part = 0; lay2(); } }, svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, path(d, 'none', { stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })), name));
    async function lay2() {
      town = refit = null; nodes = [];
      records.forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(RECORD)[i] === shown)); mute(); if (!shown) { over.replaceChildren(); return facts.remove(); }
      if (shown === 'climb') { const im = svg('image', { href: `maps/${pic}_c.webp`, width: 1000, height: 1000, style: 'image-rendering:pixelated' }); const at = (v) => `${(v - CLIMB[0][0]) / (CLIMB.at(-1)[0] - CLIMB[0][0]) * 100}%`; facts.replaceChildren(h('.climb', { role: 'img', 'aria-label': '오르는 동안의 속도 증감, 시속 30km 감소부터 10km 증가까지' }, h('i', { style: `background:linear-gradient(90deg, ${CLIMB.map(([v, c]) => `rgb(${c}) ${at(v)}`).join()})` }), h('span', {}, '−30km/h'), h('span', { style: `left:${at(0)}` }, '0'), h('span', {}, '+10')), h('small.unsure', {}, '속도 모름')); records.at(-1).after(facts); im.onerror = () => { if (im.isConnected) facts.replaceChildren(h('small', {}, '불러오지 못함')); }; over.replaceChildren(im); return later(); } // learn/slopes/make.py가 그려 둔 그림. 빈 곳은 못 오르는 곳이 아니라 기록이 없는 곳
      const my = shown; records[Object.keys(RECORD).indexOf(my)].after(facts); if (!rec) { facts.replaceChildren(h('small', {}, '불러오는 중')); try { rec = await record(map); } catch (e) { console.error(e); if (shown === my) facts.replaceChildren(h('small', {}, '불러오지 못함')); return; } if (shown !== my) return; }
      const list = rec[my];
      const has = my === 'danger' ? ['1~2', '3~4', '5~'].map((g, i) => [i, g]).filter(([i]) => list.filter((d) => d[0] === i).length > 1) : []; if (has.length && !has.some(([i]) => i === part)) part = has[0][0];
      const now = has.length ? list.filter((d) => d[0] === part) : [];
      const [els, fit, all] = my === 'danger' ? hazard(now, { svg }) : my === 'towns' ? rings(rec, { svg, pick: choose }) : [[svg('image', { href: tint({ w: 40, s: list.map((v) => v || NaN) }, 0, Math.max(...list)).toDataURL(), width: 1000, height: 1000, preserveAspectRatio: 'none' })]];
      over.replaceChildren(...els); refit = fit; fitted = ''; nodes = all ?? [];
      const key = (a, b, colors) => h('.span', {}, a, h('i', { style: `background:linear-gradient(90deg, ${colors.join()})` }), b), made = h('small', {}, `공개 스쿼드 매치 ${rec.games.toLocaleString()}판`);
      facts.replaceChildren(...(my === 'danger' ? [has.length > 0 && h('small', {}, '페이즈'), has.length > 0 && seg('페이즈', has, part, (v) => { part = v; lay2(); }), key('1.5배', '3배', [1.5, 2.25, 3].map((v) => `rgb(${danger(v)})`))]
        : my === 'towns' ? [key('덜 쓰러짐', '많이 쓰러짐', [0, .33, .67, 1].map(red)), made]
        : [h('ul', {}, ['물가', '도심', '산비탈', '평지'].map((t, i) => h('li', {}, t, h('b', {}, `${Math.round(rec.land[i][0] * 100)}%`), h('small', {}, `${Math.round(rec.land[i][1] * 100)}%`)))), h('small', {}, '비율 · 전체 땅'), made]).filter(Boolean));
      later();
    }
    function tell(p) {
      hot = p && !p.el.classList.contains('off') ? p : null; tip.hidden = !hot; for (const o of pins) o.el.classList.toggle('hot', o === hot);
      if (hot) { const [k, , , n, seen, cars, pct] = hot.s; tip.replaceChildren(h('b', {}, (cars ?? [null]).map((c) => (c ? CARS[c][0] : KINDS[k])).join(' / ')), ...(cars && k === 'fix' ? [h('small', {}, KINDS[k])] : []), ...(k === 'luck' && cars ? [h('small', {}, KINDS[k])] : []), ...(k === 'luck' && seen ? [h('em', {}, `${pct}%`), h('small', {}, `탑승 ${n}/${seen}판`)] : []), ...(k === 'busy' || k === 'quiet' ? [h('em', {}, `${n}팀`)] : [])); }
      later();
    }
    const pick = (p) => { picked = picked === p ? null : p; tell(picked); if (picked && cam.v.z < 2.5) cam.go({ x: p.s[1], y: p.s[2], z: 3 }); };

    let drag = null; const down = new Map(), over2 = () => { const [a, b] = down.values(); return b && { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) }; }; // 두 손가락
    field.onpointerdown = (e) => { if (e.button) return; cam.halt(); down.set(e.pointerId, at(e)); if (down.size > 1) { drag = null; return; } drag = { from: at(e), v: cam.v, moved: false, pin: pins.find((p) => p.el.contains(e.target)), town: nodes.find((n) => n.el.contains(e.target)) }; field.setPointerCapture(e.pointerId); };
    field.onpointermove = (e) => {
      const p = at(e);
      if (down.size > 1) { // 벌린 만큼 확대하고, 두 손가락 가운데를 따라 옮긴다
        if (!down.has(e.pointerId)) return; const was = over2(), spot = toMap(was.at); down.set(e.pointerId, p); const now = over2(), { w, h: hh } = size(); cam.set({ ...cam.v, z: cam.v.z * now.far / was.far }); const s = side();
        return cam.set({ z: cam.v.z, x: spot[0] - (now.at[0] - w / 2) / s, y: spot[1] - (now.at[1] - hh / 2) / s });
      }
      if (gun && !drag && e.pointerType === 'mouse') return gun.hover(toMap(p));
      if (ruler?.length && !ruler.done && !drag) { ruler[1] = toMap(p); return later(); }
      if (!drag) return; const dx = p[0] - drag.from[0], dy = p[1] - drag.from[1];
      if (!drag.moved && Math.hypot(dx, dy) < 4) return; drag.moved = true; field.classList.add('grab');
      cam.set({ z: cam.v.z, x: drag.v.x - dx / side(), y: drag.v.y - dy / side() });
    };
    field.onpointerup = (e) => {
      down.delete(e.pointerId); const d = drag; drag = null; field.classList.remove('grab'); if (!d || d.moved) return;
      if (gun) return gun.tap(toMap(at(e)));
      if (ruler) { const p = toMap(at(e)); if (!ruler.length || ruler.done) ruler = [p]; else { ruler[1] = p; ruler.done = true; later(); setTimeout(() => travel(ruler), 30); } return later(); }
      if (post) return look(toMap(at(e)));
      if (d.town || town) return choose(d.town ?? null);
      if (d.pin) pick(d.pin); else { picked = null; tell(null); }
    };
    field.onpointercancel = (e) => { down.delete(e.pointerId); drag = null; field.classList.remove('grab'); };
    field.ondblclick = (e) => { if (!ruler && !post && !gun) cam.zoom(at(e), 2); };

    // 켜고 끄기. 묶음(고정젠)을 누르면 그 안의 차가 함께 바뀐다. 가리키면 나머지를 흐린다
    const count = (key) => spots.filter((s) => (key.includes(':') ? keysOf(s).includes(key) : s[0] === key)).length, under = (k) => all.filter((x) => x === k || x.startsWith(`${k}:`)), rows = [];
    const row = (cls, keys, art, text, n) => { const el = h(`button${cls}`, { onclick: () => { const on = keys.every((k) => off.has(k)); for (const k of keys) if (on) off.delete(k); else off.add(k); localStorage.mapOff = JSON.stringify([...off]); draw(); }, onpointerenter: () => dimAll(keys), onpointerleave: () => dimAll(null) }, art, text, h('b', {}, n)); rows.push([el, keys]); return el; };
    const dimAll = (keys) => { const show = keys?.some((k) => !off.has(k)); for (const p of pins) p.el.classList.toggle('dim', !!show && !p.keys.some((k) => keys.includes(k))); };
    const draw = () => { for (const [el, keys] of rows) el.setAttribute('aria-pressed', keys.some((k) => !off.has(k))); for (const p of pins) { const hide = p.keys.every((k) => off.has(k)); p.off = hide; p.el.classList.toggle('off', hide); p.el.setAttribute('tabindex', hide ? -1 : 0); } dimAll(null); if (picked?.el.classList.contains('off')) picked = null; tell(picked); later(); }; // 끈 핀은 자리를 안 고쳐 두어 켜면 다시 맞춘다
    const measure = h('button.sub-off', { 'aria-pressed': false, onclick: () => setRuler(!ruler) }, svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, path('M-7 7L7-7M-7 7m-3-3l6 6M7-7m-3-3l6 6', 'none', { stroke: 'currentColor', 'stroke-width': 2 })), '거리 재기');
    const spy = gunOf(map) && h('button.sub-off', { 'aria-pressed': false, onclick: () => setPost(!post) }, svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, path('M-10 0Q0-10 10 0Q0 10-10 0Z', 'none', { stroke: 'currentColor', 'stroke-width': 2 }), svg('circle', { r: 3, fill: 'currentColor' })), '시야 · 수류탄'), bare = h('small.bare', { hidden: true }, '지형만 계산 · 건물과 나무 제외');
    const setRuler = (on) => { if (on && post) setPost(false); if (on && gun) setGun(false); ruler = on ? [] : null; measure.setAttribute('aria-pressed', on); field.classList.toggle('aim', on); later(); };
    const setPost = (on) => { if (on && ruler) setRuler(false); if (on && gun) setGun(false); post = on ? [] : null; spy.setAttribute('aria-pressed', on); bare.hidden = !on; field.classList.toggle('aim', on); eyes.replaceChildren(); later(); };
    // 박격포: 지도 위에 캔버스 한 장. 켤 때 만들고 끄면 치운다
    const shoot = gunOf(map) && h('button.sub-off', { 'aria-pressed': false, onclick: () => { setGun(!gun); if (gun) find?.used(`#mortar/${gunOf(map)}`, location.hash); } }, art(APPS.mortar[2]), '박격포');
    const setGun = (on) => {
      if (on === !!gun) return; if (on && ruler) setRuler(false); if (on && post) setPost(false);
      if (on) {
        const cv = h('canvas.shots', { 'aria-hidden': 'true' }), say = h('p.mortar-say', { role: 'status' }), g = cv.getContext('2d'), my = aimer(gunOf(map), { g, say, paint: later, lost: (e) => toast(...trouble('높이 지도를 불러오지 못함', 10, e)) }), m = ([x, y]) => ({ x: x * SIDE, y: y * SIDE });
        layer.after(cv, say); picked = null; tell(null);
        gun = { tap: (p) => my.tap(m(p)), hover: (p) => my.hover(m(p)), end: () => { my.end(); cv.remove(); say.remove(); cv.width = 0; }, draw: (X, Y, w, hh) => {
          const { width, height } = field.firstChild, k = width / w; if (cv.width !== width || cv.height !== height) { cv.width = width; cv.height = height; }
          g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, hh); my.draw({ X: (p) => X(p.x / SIDE), Y: (p) => Y(p.y / SIDE), w, hh, d: k, right: Math.max(0, w - lay.offsetLeft), top: tabs.offsetTop + tabs.offsetHeight });
        } };
      } else { gun.end(); gun = null; if (location.hash.startsWith('#mortar')) history.replaceState(null, '', `#tools/${encodeURIComponent(map)}`); }
      cam.deep(on ? 6 * SIDE / size().one : 9); // 1m가 6픽셀까지
      shoot.setAttribute('aria-pressed', on); field.classList.toggle('aim', on); mute(); later();
    };
    const lay = h('.lay', { role: 'group', 'aria-label': '표시' }, Object.keys(KINDS).filter((k) => count(k)).map((k) => { const cars = under(k).filter((x) => x.includes(':')); return [row('', under(k), badge(k), KINDS[k], count(k)), k === 'luck' && h('.key', {}, '덜 나옴', svg('svg', { viewBox: '0 0 58 18', 'aria-hidden': 'true' }, ...LUCK.map((fill, i) => svg('circle', { cx: [8, 25, 46][i], cy: 9, r: [4.5, 6, 8][i], fill }))), '잘 나옴'), cars.length > 0 && cars.map((x) => row('.sub', [x], badge(k, x.split(':')[1]), CARS[x.split(':')[1]][0], count(x)))]; }), h('hr'), measure, spy, bare, shoot, gunOf(map) && [h('hr'), records]);
    const tabs = h('.maps', { role: 'group', 'aria-label': '맵' }, h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), names().map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m === map) return; carry = !!gun; location.replace(`#tools/${encodeURIComponent(m)}`); } }, m)));

    const key = (e) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (gun) setGun(false); else if (ruler) setRuler(false); else if (post) setPost(false); else if (town) choose(null); else if (shown) { shown = null; lay2(); } else if (picked) { picked = null; tell(null); } else location.hash = 'tools'; };
    draw(); flip(h('.hub.atlas', {}, field, tabs, lay), here, () => {
      if (gunned && gunOf(map)) setGun(true); paint(); cam.watch(); addEventListener('keydown', key);
      if (!calm.matches) pins.filter((p) => !p.el.classList.contains('off')).forEach((p) => p.el.firstChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 360, delay: 120 + Math.hypot(p.s[1] - 0.5, p.s[2] - 0.5) * 420, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards' }));
    });
    return () => { cam.end(); gun?.end(); removeEventListener('keydown', key); };
  }
  return { cards: CARDS.map((id) => [id, called(id)]), strip, guns, home, leaving, link, guild, login: (redo) => linking(undefined, redo), finish, start, has: (m) => Object.hasOwn(APPS, m) || names().includes(m) };
}
