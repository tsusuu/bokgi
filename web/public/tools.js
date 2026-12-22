// 편의기능 탭: 도구 목록과 지도. 화면 조각(h, svg 등)은 app.js가 넘겨준다
import { SPOTS } from './spots.js';
import { gcoinPlan, gcoinRate, PACKS, MAX_COIN } from './gcoin.js';
import { fit, tierOf, bandOf, climb, TOP } from './rp.js';
import { PLACE, MAPS } from './review.js';
import { READY, N, heights, unpack } from './mortar.js';
import { MID, extend, jump, locate, route, FAR, KEYS, SKY, SKIES, sooner } from './flight.js';
import { pace, roads, byCar, onFoot, SPEED, TIERS } from './drive.js';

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
  glider: ['글라이더', '#ff9f87', 'M1 4.6L16 .2L29 3.6L16 3.2ZM15.4 3H16.6L20.5 8.4H24V10.4H9.5L8 8.4H12.6Z', '', [10.5, 22.5], 1.9],
};
const KINDS = { room: '비밀의 방', fix: '고정젠', luck: '확률젠', car: '차', boat: '배', busy: '붐비는 동네', quiet: '한산한 동네' }, ORDER = ['luck', 'car', 'boat', 'quiet', 'busy', 'fix', 'room'];
const nameOf = (k, car) => (car ? `${CARS[car][0]} ${KINDS[k]}` : KINDS[k]);
// 켜고 끄는 단위. 고정젠은 차마다, 확률젠은 글라이더만 따로
const keysOf = (s) => (s[5] ? s[5].map((c) => `${s[0]}:${c}`) : [s[0]]);

const left = (ms) => (ms >= DAY ? `${Math.floor(ms / DAY)}일${ms < 3 * DAY ? ` ${Math.floor(ms % DAY / HOUR)}시간` : ''}` : ms >= HOUR ? `${Math.floor(ms / HOUR)}시간` : `${Math.max(1, Math.ceil(ms / 60_000))}분`);
const box = (k, v) => { try { return JSON.parse(localStorage[k]) ?? v; } catch { return v; } };

export function toolbox({ h, svg, blank, calm, swap, rise, enter, hub, app, title, nav, join, again, seg, find, trouble, foes, places }) {
  const INK = '#111820', path = (d, fill, more = {}) => svg('path', { d, fill, ...more });
  const ride = (car, bg) => { const [, , body, glass, at, r] = CARS[car]; return [path(body, INK), path(glass, bg), ...at.map((x) => svg('circle', { cx: x, cy: 10, r, fill: INK, stroke: bg, 'stroke-width': 1 }))]; };
  // 핀 하나. 두 차가 번갈아 나오는 자리는 나란히 붙인다
  function mark(kind, cars, part = 1) {
    if (kind === 'busy' || kind === 'quiet') return [svg('circle', { r: 13, fill: kind === 'busy' ? '#ff6b5e' : '#69b1ff', stroke: INK, 'stroke-width': 1.8 }), ...(part === null ? [] : [svg('text', { y: 4.5, class: 'crowd' }, part)])];
    if (kind === 'car' && !cars) return [svg('circle', { r: 5.5, fill: '#fff', stroke: INK, 'stroke-width': 2 })];
    if (kind === 'room') return [path('M0-9L9 0L0 9L-9 0Z', '#ffd23f', { stroke: INK, 'stroke-width': 2 })];
    if (kind === 'boat') return [path('M-9-2.500H9L5.500 5.500H-5.500Z', '#69b1ff', { stroke: INK, 'stroke-width': 1.8 })];
    if (!cars) return [svg('circle', { r: 7, fill: INK, opacity: 0.75 }), svg('circle', { r: 4.6, fill: 'none', stroke: 'rgb(255 255 255 / .35)', 'stroke-width': 2.6 }), svg('circle', { r: 4.6, fill: 'none', stroke: '#fff', 'stroke-width': 2.6, pathLength: 1, 'stroke-dasharray': `${part} 1`, transform: 'rotate(-90)' })];
    const w = 36 * cars.length;
    return cars.flatMap((c, i) => { const bg = kind !== 'fix' ? '#fff' : CARS[c][1]; return [svg('rect', { x: -w / 2 + 36 * i, y: -11, width: 36, height: 22, rx: 4, fill: bg, stroke: INK, 'stroke-width': 1.5 }), svg('g', { transform: `translate(${-w / 2 + 36 * i + 3} -7)` }, ...ride(c, bg))]; });
  }
  const badge = (kind, car) => kind === 'fix' && !car ? svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, svg('rect', { x: -8, y: -6, width: 16, height: 12, rx: 3, fill: '#4fd6ff' })) : svg('svg', { viewBox: car ? '-19 -12 38 24' : kind === 'busy' || kind === 'quiet' ? '-18 -18 36 36' : '-11 -11 22 22', 'aria-hidden': 'true' }, ...mark(kind, car && [car], kind === 'busy' || kind === 'quiet' ? null : 0.65));

  // ── 봇이 모은 자료 ── 한 시간 동안 다시 묻지 않는다. 못 받으면 예전 것이나 앱에 든 것(SPOTS)을 쓴다
  let info = box('toolsNow', null), asked = null, bad = null; // bad: 자료를 못 받았을 때 서버의 답
  const load = () => (asked ??= info && Date.now() - info.at < HOUR ? Promise.resolve() : find.now().then((r) => { if (r.maps) localStorage.toolsNow = JSON.stringify(info = { ...r, at: Date.now() }); else { asked = null; bad = r; } }));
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

  // ── 도구 목록 ── 맵과 도구가 모두 타일. 누르면 그 도구가 열린다. to: 다른 화면으로 가는 타일
  const APPS = {
    event: ['이벤트·상점', '#ff8a7a', 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM5 10v9h14v-9zM7 2h2v3H7zM15 2h2v3h-2zM7 12h4v4H7z', (at) => { dates(at); load().then(() => dates(at, true)); }],
    goal: ['목표 티어', '#f7b52c', 'M5 2h2v20H5zM8 3h12l-3 5 3 5H8z', goals],
    table: ['점수 기준표', '#7fb4ff', 'M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z', { to: () => 'rp' }],
    mortar: ['박격포', '#a5d86b', 'M3 19h18v2H3zM14.500 3l4 2.300-6.600 11.200H15V18H5v-1.500h2.900zM5.500 3.500l1 2 2 1-2 1-1 2-1-2-2-1 2-1z', (at) => at.append(guns())],
    drop: ['낙하지점', '#69d2e7', 'M12 2C6 2 2 6 2 11h20c0-5-4-9-10-9zM3 12l8 6h2l8-6h-2l-7 4.500L5 12zM10 19h4v3h-4z', landing],
    draw: ['운짱 뽑기', '#c9a6ff', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM4.600 10.500h14.800v3H13.500v5.800h-3v-5.800H4.600z', drivers],
    team: ['팀 나누기', '#ff9fd0', 'M8 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM2.500 19c0-4 2.500-7 5.500-7s5.500 3 5.500 7zM17 5a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM15 19h6.500c0-3.500-2-6-4.500-6-1 0-1.900.4-2.700 1.100.5 1.400.7 3 .7 4.900z', teams],
    cup: ['대회 점수', '#ffd86b', 'M7 3h10v2h4c0 4-1.500 6.500-4.600 7-.8 1.600-2 2.600-3.400 2.900V18h4v3H7v-3h4v-3.100c-1.400-.3-2.600-1.300-3.400-2.900C4.500 11.500 3 9 3 5h4zM5.300 7c.3 1.500.9 2.400 1.800 2.800L7 7zM18.700 7H17l-.1 2.800c.9-.4 1.500-1.300 1.800-2.800z', cups],
    coin: ['G-COIN 계산', '#f2c14e', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM12 7.500l4.500 4.500-4.500 4.500L7.500 12z', (at) => at.append(coins())],
    foes: ['제재된 상대', '#ff7a6b', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 4.500a7.500 7.500 0 0 1 4.400 1.400L5.900 16.400A7.500 7.500 0 0 1 12 4.500zM18.100 7.600a7.500 7.500 0 0 1-10.500 10.500z', (at) => at.append(foes())],
  };
  const art = (d) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, path(d, 'currentColor', { 'fill-rule': 'evenodd' }));
  function home() {
    const maps = h('section.map-row', { 'aria-label': '지도' });
    const tiles = h('section.apps', { 'aria-label': '도구' }, Object.entries(APPS).map(([id, [name, color, d, run]]) => h('button.shot', { style: `--k:${color}`, onclick: (e) => enter(e.currentTarget, run.to ? run.to() : `tools/${id}`) }, h('.pic'), art(d), h('b', {}, name))));
    mapRow(maps); const old = info; load().then(() => { if (info !== old) mapRow(maps); });
    return swap(() => {
      if (location.hash !== '#tools') return;
      app.replaceChildren(hub(nav(), h('.home.kit-home', {}, title('tools'), maps, tiles)));
      scrollTo(0, 0); rise([...maps.querySelectorAll('.shot'), ...tiles.children]);
    });
  }
  // 도구 하나. 끝낼 때 부를 함수를 준다
  function tool(id) {
    const [name, color, d, run] = APPS[id], body = h(id === 'event' ? '.events' : 'div'), key = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) location.hash = 'tools'; };
    const end = run(body);
    swap(() => { if (location.hash !== `#tools/${id}`) return; app.replaceChildren(h('.hub', blank(() => { location.hash = 'tools'; }), nav(), h('.app-win', { style: `--k:${color}` }, h('header', {}, h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), art(d), h('h1', {}, name)), body))); scrollTo(0, 0); addEventListener('keydown', key); });
    return () => { removeEventListener('keydown', key); if (typeof end === 'function') end(); };
  }
  const start = (id) => (Object.hasOwn(APPS, id) ? tool(id) : atlas(id));

  function mapRow(at) {
    const list = weeks(), cards = h('.shelf'), others = h('span.others'), day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
    const card = (m, only) => {
      const s = spotsOf(m), n = (k) => s.filter((x) => x[0] === k).length, put = (k) => n(k) > 0 && `${KINDS[k]} ${n(k)}`;
      return h('button.shot', { onclick: (e) => enter(e.currentTarget, `tools/${encodeURIComponent(m)}`) }, h('.pic', { style: `background-image:url(maps/${places[m].pic}_s.webp)` }), h('b', {}, m), info?.ranked.includes(m) && h('i', {}, only ? '경쟁전만' : '경쟁전'), h('small', {}, [put('fix') || put('car'), put('room')].filter(Boolean).join(' · ')));
    };
    const show = (i) => { const all = names(), now = list[i] ? lead(list[i].maps).filter((m) => all.includes(m)) : all, rest = all.filter((m) => !now.includes(m)); cards.replaceChildren(...now.map((m) => card(m, list[i] && !list[i].maps.includes(m)))); others.replaceChildren(...rest.map((m) => h('button', { onclick: (e) => enter(e.currentTarget, `tools/${encodeURIComponent(m)}`) }, m))); if (at.isConnected) rise([...cards.querySelectorAll('.shot')]); };
    show(0);
    at.replaceChildren(...(list.length ? [h('.when', {}, seg('주차', list.map((w, i) => [i, i ? `${day(w.start)}~` : '이번 주']), 0, show), list[1] && h('span', {}, '맵 교체 ', h('b', {}, left(list[1].start - Date.now()))), info.season > Date.now() && h('span', {}, '시즌 끝 ', h('b', {}, left(info.season - Date.now()))), others)] : []), cards);
  }
  function dates(at, done) {
    const now = Date.now(), list = (info?.dates ?? []).filter((d) => d.end > now).sort((a, b) => (a.start > now) - (b.start > now) || (a.start > now ? a.start - b.start : a.end - b.end));
    at.replaceChildren(...list.map((d) => { const soon = d.start > now, ms = (soon ? d.start : d.end) - now; return h(`a${soon ? '.soon' : ms < 2 * DAY ? '.last' : ''}`, { href: `https://pubg.com${d.url}`, target: '_blank', rel: 'noreferrer', title: `${new Date(d.start).toLocaleString('ko-KR')} ~ ${new Date(d.end).toLocaleString('ko-KR')}` }, h('b', {}, d.kind === 'maint' ? '점검' : d.title), h('span', {}, soon ? `${left(ms)} 뒤` : left(ms))); }), ...(list.length ? [] : [h('p.dim', {}, info ? '진행 중 없음' : done ? trouble('불러오기 실패', 8, bad) : '불러오는 중')]));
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
  const odds = (name, control) => h('.odds', {}, h('span', {}, name), control), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const slide = (label, lo, hi, step, now, pick) => { const el = h('input', { type: 'range', min: lo, max: hi, step, 'aria-label': label }), paint = () => el.style.setProperty('--v', `${(el.value - lo) / (hi - lo) * 100}%`); el.value = now; el.oninput = () => { paint(); pick(Number(el.value)); }; paint(); return el; };
  // 점수 한 줄: 직접 쓰는 칸, 막대, 그 점수의 티어. 막대 밖의 점수(마스터 위)는 칸에 쓴다
  function score(label, pick) {
    const num = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': label, maxlength: 5 }), tier = h('output'), bar = slide(`${label} 막대`, 1000, 4000, 10, 1000, (v) => { set(v); pick(v); });
    const set = (v) => { num.value = v; num.setAttribute('aria-invalid', false); bar.value = v; bar.style.setProperty('--v', `${(bar.value - 1000) / 30}%`); tier.textContent = tierOf(v).sub; bar.setAttribute('aria-valuetext', `${v}점 ${tier.textContent}`); };
    num.oninput = () => { const v = Number(num.value.replace(/[\s,]/g, '')), ok = Number.isInteger(v) && v >= 1000 && v <= 9999; num.setAttribute('aria-invalid', !ok); if (ok) { const t = num.value; set(v); num.value = t; pick(v); } };
    return { el: h('.set.score', {}, num, bar, tier), set };
  }
  // 지금 점수에서 이 성적을 이어 가면 목표까지 몇 판인지. 지금 점수는 '나'의 것을 불러오고, 손으로 고치면 그 값을 쓴다
  async function goals(at) {
    if (!await guessing(at)) return;
    let s = Number(localStorage.rp) || 2500, aim = Number(localStorage.aim) || 0, rank = 4, k = 2, a = 1, turn = 0;
    const place = h('output'), out = h('.answer', { 'aria-live': 'polite' }), from = h('p.dim.from', { 'aria-live': 'polite' }), name = find.self();
    const now = score('지금 점수', (v) => { turn++; s = v; localStorage.rp = v; note('직접 입력'); paint(); }), to = score('목표 점수', (v) => { aim = v; localStorage.aim = v; paint(); });
    const note = (...kids) => from.replaceChildren(h('span', {}, ...kids), name && h('button', { onclick: mine }, '다시 불러오기'));
    const paint = () => {
      const goal = aim || bandOf(s) + 100; to.set(goal); place.replaceChildren(h('b', {}, `${rank}등`)); // 목표를 정하기 전에는 바로 위 단계
      const { n, x } = climb(model, s, goal, rank, k, a), need = [...Array(16).keys()].map((i) => i + 1).findLast((r) => model.at(x, r, k, a) > 0);
      out.replaceChildren(...(s >= goal ? [h('b', {}, '목표 도달')] : x >= goal ? [h('b', {}, `${n}판`), h('small', {}, `판당 +${Math.round((x - s) / n)}`)] : [h('b', {}, `${x}점에서 멈춤`), h('small', {}, need ? `${need}등까지 오름` : '')]));
    };
    const take = (v) => { s = Math.max(1000, v); now.set(s); paint(); };
    async function mine() {
      const my = ++turn, old = find.seasonOf(name); if (old?.rounds) take(old.rp);
      note(`${name} 점수 불러오는 중`);
      const r = await find.myScore(name).catch((e) => { console.error(e); return { failed: 0 }; }); if (my !== turn) return; // 그사이 손으로 고쳤으면 그대로 둔다
      if (r.rp) { take(r.rp); return note(`${name} 경쟁전 점수`); }
      note(...(old?.rounds ? [`${name} 지난번 점수`] : r.wait || r.busy ? ['조회 대기, 1분 뒤 다시'] : r.none ? [`${name} 닉네임을 못 찾음`] : r.failed !== undefined ? trouble('불러오기 실패', 13, r) : [`${name} 이번 시즌 경쟁전 기록 없음`]));
    }
    at.replaceChildren(odds('점수', now.el), from, odds('목표', to.el), odds('등수', h('.set', {}, slide('평균 등수', 1, 16, 1, rank, (v) => { rank = v; paint(); }), place)), odds('킬', seg('킬', upTo(TOP.kills), k, (v) => { k = v; paint(); })), odds('어시', seg('어시스트', upTo(TOP.assists), a, (v) => { a = v; paint(); })), out);
    take(s); if (name) mine(); else note('내 전적에서 자동 새로고침을 켜면 점수를 불러옴');
  }
  // 이름 목록. 운짱 뽑기와 팀 나누기가 같이 쓴다
  function crewBox(max, act, run) {
    let crew = box('crew', find.names().slice(0, 4)), busy = false; const list = h('.crew', { 'aria-live': 'polite' }), go = h('button.go-draw', { type: 'button' }, act), name = h('input', { 'aria-label': '이름 추가', placeholder: '이름 추가', maxlength: 20 });
    const draw = (won) => { list.replaceChildren(...crew.map((n) => h(`button${n === won ? '.won' : ''}`, { 'aria-label': `${n} 빼기`, title: '빼기', onclick: () => { if (!busy) keep(crew.filter((x) => x !== n)); } }, n))); go.disabled = crew.length < 2; };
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
    let all = [], busy = false, seen = '', later = 0, roll = null, drawn = null; // roll: 펼친 서버 멤버 목록, drawn: 방금 뽑기에 쓰인 확률(명단을 고치면 다음 뽑기의 확률로)
    const load = async () => {
      const r = await find.ask('drivers');
      if (r.none) { again(); return false; }
      if (!r.people) { sorry(r); return false; }
      all = r.people.sort((a, b) => b.on - a.on); return true;
    };
    const picked = () => all.filter((m) => m.on);
    const draw = (won) => {
      const on = picked(), sum = on.reduce((n, m) => n + m.w, 0);
      list.replaceChildren(...all.map((m) => h(`button${m.id === won ? '.won' : ''}`, { 'aria-pressed': m.on, title: m.on ? '빼기' : '넣기', onclick: () => { if (busy || (!m.on && on.length >= 10)) return; m.on = !m.on; drawn = null; draw(); keep(); if (roll) members(); } }, m.name, (drawn ? drawn.has(m.id) : m.on) && h('small', {}, `${drawn ? drawn.get(m.id) : Math.round(m.w / sum * 100)}%`))));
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
    const put = (l, none) => hits.replaceChildren(...(l.length ? l.map((m) => h('button', { type: 'button', onclick: () => add(m) }, `+ ${m.name}`)) : [h('small', {}, none)])), others1 = (l) => l.filter((m) => !all.find((x) => x.id === m.id)?.on);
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
      show(r, r.first && '다시 뽑음');
      draw(r.pick);
      const old = all; if (await load()) all = old.map((m) => ({ ...m, w: all.find((x) => x.id === m.id)?.w ?? m.w })); // 명단을 고치면 보일 다음 확률
      busy = false; draw(r.pick);
    };
    const oddsOf = (r) => r.odds && new Map(r.odds.map((m) => [m.id, m.pct]));
    const nameOf = (id) => all.find((m) => m.id === id)?.name, show = (r, why) => say(h('b', {}, nameOf(r.pick) ?? ''), h('small', {}, r.cover ? `${nameOf(r.cover) ?? ''} 대신 운전` : why));
    // 다른 앱이나 디스코드에서 뽑으면 이 화면도 따라간다. 화면이 보일 때만 10초마다(한 집에서 1분에 20번까지라 더 자주 묻지 않는다)
    const look = async () => {
      if (busy || off.aborted || document.hidden) return;
      const { last } = await find.ask('last'), k = last && `${last.at}:${last.cover ?? ''}`;
      if (!last || busy || off.aborted || k === seen) return;
      const fresh = !seen.startsWith(`${last.at}:`); seen = k;
      if (fresh && !await load()) return;
      if (!busy) { if (fresh) drawn = oddsOf(last); draw(last.pick); show(last, `${nameOf(last.by) ?? '다른 사람'}님이 뽑음`); }
    };
    at.replaceChildren(h('p.dim', {}, '불러오는 중'));
    const ok = await load(); if (off.aborted) return;
    if (!ok) { go.textContent = '다시 불러오기'; go.onclick = () => again(); return at.replaceChildren(h('.under', {}, out, go)); }
    at.replaceChildren(list, h('.draw', {}, h('form', { onsubmit: search }, name, h('button', {}, '찾기'), open), hits), h('.under', {}, out, go));
    draw();
    const eye = setInterval(look, 10_000); off.addEventListener('abort', () => clearInterval(eye)); document.addEventListener('visibilitychange', look, { signal: off }); look();
  }
  // ── 디스코드로 로그인 ── 브라우저에서 한 번 확인하면 앱과 웹이 함께 로그인된다
  const link = () => h('button', { onclick: () => linking(), title: find.linked() ? '디스코드 로그인' : null }, find.linked()?.name ?? '디스코드로 로그인');
  // 브라우저가 디스코드 확인을 마치고 bokgi://open/link-<c>로 이 앱을 열면 여기로 온다. 앱이 가진 열쇠를 내야 연결된다
  async function finish(c) {
    location.replace('#tools');
    const key = localStorage.linking, r = key ? await find.ask('finish', { c }, key) : { none: true };
    if (r.name) { localStorage.removeItem('linking'); find.keep({ key, name: r.name, pubg: r.pubg, guilds: r.guilds, guild: r.guild }); again(); }
    linking(r.name ? undefined : '로그인 실패, 다시');
  }
  function linking(why) {
    const body = h('div'), line = (text, ...kids) => h('.set', {}, h('span', {}, text), ...kids);
    const box = h('dialog.settings.linking', { 'aria-label': '디스코드 로그인', onclose: () => box.remove(), ...blank(() => box.close()) }, h('header', {}, h('h2', {}, '디스코드 로그인'), h('button.x', { 'aria-label': '닫기', onclick: () => box.close() }, '×')), body);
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
      body.replaceChildren(line('디스코드', h('b', {}, l.name), h('button.quiet', { onclick: async () => { const r = await find.ask('leave'); if (!r.none) return void say.replaceChildren(...trouble('로그아웃 실패, 다시', 9, r)); ready(); again(); } }, '로그아웃')),
        line('배그 닉네임', l.pubg ? h('b', {}, l.pubg) : form), say);
    };
    document.body.append(box); box.showModal();
    if (!find.linked()) { ready(why); return body.querySelector('button').focus(); }
    done();
    find.ask('me').then((r) => { if (!box.isConnected) return; if (r.none) { ready('로그인이 풀림'); again(); } else if (r.name) { const was = find.linked().pubg; find.keep({ ...find.linked(), name: r.name, pubg: r.pubg, guilds: r.guilds, guild: r.guild }); if (r.pubg !== was) done(); } });
  }
  const shuffle = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  function teams(at) {
    let n = 2; const sides = h('.sides', { 'aria-live': 'polite' });
    at.append(odds('팀', seg('팀 수', [2, 3, 4].map((x) => [x, `${x}팀`]), n, (v) => { n = v; sides.replaceChildren(); })), crewBox(16, '나누기', (crew) => { const l = shuffle(crew), cols = [...Array(n).keys()].map((i) => h('div', {}, h('small', {}, `${i + 1}팀`), l.filter((_, j) => j % n === i).map((x) => h('b', {}, x)))); sides.replaceChildren(...cols); rise(cols); }), sides);
  }
  // 박격포를 쏠 수 있는(높이 지도가 있는) 맵 고르기
  const gunOf = (map) => READY.find((k) => MAPS[k][0] === map);
  const guns = () => h('.gun-maps', {}, READY.map((k) => h('button.shot', { onclick: (e) => enter(e.currentTarget, `mortar/${k}`) }, h('.pic', { style: `background-image:url(maps/${MAPS[k][2]}_s.webp)` }), h('b', {}, MAPS[k][0]))));
  // 낙하지점: 게임 지도 캡처에서 비행기 경로를 읽고, 누른 곳에 가장 빨리 닿는 뛰어내릴 곳을 보인다. 경로는 끌어서 그리거나 고칠 수도 있다
  const pixels = (pic, [x, y, side], n) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(pic, x, y, side, side, 0, 0, n, n); return { data: g.getImageData(0, 0, n, n).data, w: n, h: n }; };
  const picture = async (url) => createImageBitmap(await (await fetch(url)).blob());
  async function readShot(file) {
    const pic = await createImageBitmap(file), side = Math.min(pic.width, pic.height), square = [(pic.width - side) / 2, (pic.height - side) / 2, side], small = {};
    await Promise.all(Object.entries(places).filter(([, p]) => p.pic).map(async ([m, p]) => { const b = await picture(`maps/${p.pic}_s.webp`); small[m] = pixels(b, [0, 0, b.width], b.width); }));
    const at = locate(pixels(pic, square, 480), small); if (!at) return null;
    const big = await picture(`maps/${places[at.map].pic}.webp`), k = big.width, r = route(pixels(pic, square, 1000).data, pixels(big, [at.x * k, at.y * k, at.v * k], 1000).data, 1000);
    if (!r) return { map: at.map };
    // 확대한 지도에서 화면 끝에 걸린 쪽은 잘린 것이라 이어 준다
    const cut = r.line.map((p) => at.v < .95 && p.some((v) => v < .03 || v > .97));
    return { map: at.map, line: extend(r.line.map(([x, y]) => [at.x + x * at.v, at.y + y * at.v]), cut) };
  }
  function landing(at) {
    let map = names()[0] ?? '에란겔', line = null, goal = null, hold = null, turn = 0, pick = null, ways = null, pins = [], icons = [], tier = box('myTier', null)?.tier; const ground = {};
    const world = svg('g', {}), layer = svg('svg', { role: 'img' }, world), img = h('.pic'), field = h('.field.dropmap', {}, img, layer), out = h('.answer', { 'aria-live': 'polite' }), maps = h('.maps', { role: 'group', 'aria-label': '맵' });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (file.files[0]) take(file.files[0]); file.value = ''; } });
    const flip = h('button.btn', { onclick: () => { line.reverse(); draw(); } }, '방향 바꾸기'), wipe = h('button.btn', { onclick: () => { turn++; line = goal = null; cam.go({ x: .5, y: .5, z: 1 }); draw(); } }, '초기화');
    // 선 굵기와 표시 크기는 확대해도 그대로라 배율(k)로 되돌린다
    let k = 1; const cam = camera(field, () => { const { w, h: hh } = cam.size(), { x, y, z } = cam.v, s = cam.side() / 1000, by = `translate(${w / 2 - x * s * 1000}px, ${hh / 2 - y * s * 1000}px) scale(${s})`; img.style.transform = world.style.transform = by; k = .76 * Math.min(1.5, 1 + (z - 1) * .2) / (s || 1); layer.style.setProperty('--k', k); });
    const say = (big, little) => { plan.replaceChildren(); out.replaceChildren(h('b', {}, big), h('small', {}, little ?? '')); };
    const GO = '가고 싶은 곳 클릭', list2 = (...l) => h('ol.how', {}, l.map((x) => h('li', {}, x))), guide = () => { plan.replaceChildren(); out.replaceChildren(list2('인게임 Printscreen 후 붙여넣기', GO), h('small', {}, '또는'), list2('드래그로 비행기 경로 정하기', GO)); };
    const plan = h('.jump-plan', { 'aria-live': 'polite' }), sec = (t) => `${Math.round(t)}초`, meters = (d) => `${(Math.round(d / 10) * 10).toLocaleString()}m`;
    // 고정젠까지의 찻길. 높이 지도가 있는 맵만(지금은 고정젠을 아는 맵과 같다). 계산은 모두 이 PC에서 한다
    function byRoad(m, far) {
      const key = gunOf(map), { side } = places[map]; if (!key) return {};
      if (!(map in ground)) { ground[map] = null; const my = map; Promise.all([heights(key), unpack(`maps/${places[map].pic}_r.webp`)]).then(([f, road]) => { const bits = new Uint8Array(road); ground[my] = { land: { height: f.at, road: bits }, cross: {}, pace: (k) => ground[my].cross[k] ??= pace(f.at, bits, N, side / N, SPEED[k]), at: (x, y) => f.height({ x, y }), sky: SKIES[my] ?? SKY }; if (map === my && goal && !hold) draw(); }, (e) => { console.error(e); delete ground[my]; }); }
      if (!ground[map]) return {};
      if (ways?.goal !== goal) ways = { goal };
      const spots = spotsOf(map).filter((s) => s[0] === 'fix' && s[5] && !s[5].includes('glider')).map((s) => ({ at: m([s[1], s[2]]), cars: s[5] })), way = (k) => ways[k] ??= roads(ground[map].pace(k), N, side, m(goal), ground[map].land), path = line.map(m);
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
    function draw() {
      const { side, pic } = places[map]; img.style.backgroundImage = `url(maps/${pic}.webp)`; layer.setAttribute('aria-label', `${map} 낙하지점`);
      maps.replaceChildren(h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), ...names().map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m === map) return; turn++; map = m; line = goal = null; cam.set({ x: .5, y: .5, z: 1 }); draw(); } }, m)));
      pins = ['quiet', 'busy', 'fix'].flatMap((k) => spotsOf(map).filter((s) => s[0] === k)); // 고정젠이 맨 위
      const picked = goal && pins.find((s) => s[1] === goal[0] && s[2] === goal[1]);
      const parts = pins.map((s) => pin([s[1], s[2]], s === picked ? 'here' : null, svg('g', { transform: `scale(${s[0] === 'fix' ? .95 : 1.2})` }, svg('g', { class: 'mag' }, ...mark(s[0], s[5], s[0] === 'fix' ? 1 : s[3]))))); icons = [...parts];
      const flag = () => pin(goal, null, svg('path', { d: 'M0 0C-5-12-15-18-15-29A15 15 0 0 1 15-29C15-18 5-12 0 0Z', class: 'goal', transform: 'scale(.4)' }));
      flip.hidden = !line; wipe.hidden = !line && !goal;
      if (!line) { guide(); if (goal) parts.push(flag()); return world.replaceChildren(...parts); }
      const [a, b] = line, turned = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m = (p) => p.map((v) => v * side);
      parts.unshift(svg('clipPath', { id: 'drop-edge' }, svg('rect', { width: 1000, height: 1000 })), svg('path', { d: `M${c(a)}L${c(b)}`, class: 'reach', 'clip-path': 'url(#drop-edge)', 'stroke-width': FAR * 2 / side * 1000 }));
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
        parts.push(flag());
      }
      world.replaceChildren(...parts);
    }
    async function take(f) {
      const my = ++turn; say('읽는 중'); await wait(30); let r; try { r = await readShot(f); } catch (e) { console.error(e); }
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
    at.append(field, maps, h('.controls', {}, h('div', {}, out, plan), h('.acts', {}, h('button.go-draw', { onclick: () => file.click() }, '캡처 열기'), flip, wipe, file)));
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
    const dot = svg('circle', { r: 5 }), rule = svg('path', { class: 'at' }), val = h('b'), cap = h('small'), text = (x, y, s, end) => svg('text', { x, y, 'text-anchor': end }, s);
    const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `구간별 효율, 1만 원당 G-COIN. ${sizes.map((n) => `${n.toLocaleString()}개 ${Math.round(rate(n))}`).join(', ')}` },
      ...[900, 950, 1000].flatMap((r) => [svg('path', { class: 'grid', d: `M${L} ${Y(r)}H${W - R}` }), text(L - 8, Y(r) + 4, r.toLocaleString(), 'end')]),
      ...[...sizes, 20_000, 50_000, TOP_N].map((n) => text(X(n), H - 6, n < 20_000 ? n.toLocaleString() : `${n / 10_000}만`, n === TOP_N ? 'end' : 'middle')),
      svg('path', { class: 'curve', d: `M${ns.map((n) => `${X(n).toFixed(1)} ${Y(rate(n)).toFixed(1)}`).join('L')}` }), rule, dot);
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
    let v = { x: 0.5, y: 0.5, z: 1 }, goal = null, raf = 0;
    // 화면 배율(zoom)이 걸려 있어 눌린 자리는 안쪽 단위로 바꾼다
    const size = () => ({ w: field.clientWidth, h: field.clientHeight, one: Math.min(field.clientWidth, field.clientHeight) }), side = () => size().one * v.z;
    const at = (e) => { const r = field.getBoundingClientRect(), k = field.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    const toMap = ([x, y]) => { const { w, h: hh } = size(), s = side(); return [v.x + (x - w / 2) / s, v.y + (y - hh / 2) / s]; };
    const hold = (o) => { const { w, h: hh, one } = size(), z = Math.max(1, Math.min(9, o.z)), mx = Math.min(0.5, w / one / z / 2), my = Math.min(0.5, hh / one / z / 2); return { z, x: Math.max(mx, Math.min(1 - mx, o.x)), y: Math.max(my, Math.min(1 - my, o.y)) }; };
    const later = () => { raf ||= requestAnimationFrame(tick); };
    function tick() {
      raf = 0;
      if (goal) { const f = calm.matches ? 1 : 0.24; v = { x: v.x + (goal.x - v.x) * f, y: v.y + (goal.y - v.y) * f, z: v.z + (goal.z - v.z) * f }; if (Math.abs(goal.z - v.z) < 0.002 && Math.hypot(goal.x - v.x, goal.y - v.y) * v.z < 0.0005) { v = goal; goal = null; } else later(); }
      paint();
    }
    const go = (o) => { goal = hold(o); later(); }, set = (o) => { goal = null; v = hold(o); later(); };
    // 가리킨 자리가 그대로 있게 확대한다
    const zoom = (pt, by) => { const g = goal ?? v, { w, h: hh, one } = size(), z = Math.max(1, Math.min(9, g.z * by)), dx = (pt[0] - w / 2) / one, dy = (pt[1] - hh / 2) / one; go({ z, x: g.x + dx / g.z - dx / z, y: g.y + dy / g.z - dy / z }); };
    field.onwheel = (e) => { e.preventDefault(); zoom(at(e), Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? 0.02 : 0.006))); };
    const watch = new ResizeObserver(() => { if (!field.clientWidth) return; goal = null; v = hold(v); paint(); });
    return { get v() { return v; }, size, side, at, toMap, later, go, set, zoom, halt: () => { goal = null; }, watch: () => watch.observe(field), end: () => { cancelAnimationFrame(raf); watch.disconnect(); } };
  }

  // ── 지도 ── 끝낼 때 부를 함수를 준다
  function atlas(map) {
    if (!info) load().then(() => { if (info && decodeURIComponent(location.hash) === `#tools/${map}`) dispatchEvent(new Event('hashchange')); });
    const { pic, side: SIDE } = places[map], spots = spotsOf(map), all = [...new Set(spots.flatMap(keysOf))];
    let off; try { off = new Set(JSON.parse(localStorage.mapOff)); } catch { off = new Set(['luck', 'luck:glider', 'boat', 'busy', 'quiet']); }
    let picked = null, ruler = null, hot = null;
    const img = h('.pic', { style: `background-image:url(maps/${pic}.webp)` }), layer = svg('svg', { 'aria-label': `${map} 지도`, role: 'group' }), tip = h('.spot-tip', { hidden: true, role: 'status' }), field = h('.field', {}, img, layer, tip);
    const line = svg('g', { class: 'rule' }), pins = [...spots].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])).map((s) => {
      const el = svg('g', { class: 'pin', tabindex: 0, role: 'button', 'aria-label': (s[5] ?? [undefined]).map((c) => nameOf(s[0], c)).join(', ') }, svg('g', {}, ...mark(s[0], s[5], s[0] === 'busy' || s[0] === 'quiet' ? s[3] : s[4] ? s[3] / s[4] : 1))), p = { s, el, keys: keysOf(s) };
      el.onpointerenter = () => { if (!drag) tell(p); }; el.onpointerleave = () => tell(picked); el.onfocus = () => { if (el.matches(':focus-visible')) tell(p); }; el.onblur = () => tell(picked);
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } };
      return p;
    });
    layer.append(...pins.map((p) => p.el), line);
    const cam = camera(field, paint), { size, side, at, toMap, later } = cam;
    function paint() {
      const { v } = cam, { w, h: hh } = size(), s = side(), X = (x) => w / 2 + (x - v.x) * s, Y = (y) => hh / 2 + (y - v.y) * s, k = Math.min(1.15, 0.62 + (v.z - 1) * 0.3);
      img.style.transform = `translate(${X(0)}px, ${Y(0)}px) scale(${s / 1000})`;
      for (const p of pins) p.el.setAttribute('transform', `translate(${X(p.s[1]).toFixed(1)} ${Y(p.s[2]).toFixed(1)}) scale(${k.toFixed(3)})`);
      if (hot) { const x = X(hot.s[1]), y = Y(hot.s[2]); tip.style.transform = `translate(${Math.max(8, Math.min(w - tip.offsetWidth - 8, x - tip.offsetWidth / 2))}px, ${y - tip.offsetHeight - 18 * k < 70 ? y + 18 * k : y - tip.offsetHeight - 18 * k}px)`; }
      line.replaceChildren();
      if (ruler?.length) {
        const [a, b] = ruler, p = [X(a[0]), Y(a[1])], q = b && [X(b[0]), Y(b[1])];
        if (q) { const m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * SIDE); line.append(svg('path', { d: `M${p}L${q}` }), svg('circle', { cx: q[0], cy: q[1], r: 4 }), svg('text', { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 - 9 }, `${m.toLocaleString()}m`)); }
        line.append(svg('circle', { cx: p[0], cy: p[1], r: 4 }));
      }
    }
    function tell(p) {
      hot = p && !p.el.classList.contains('off') ? p : null; tip.hidden = !hot; for (const o of pins) o.el.classList.toggle('hot', o === hot);
      if (hot) { const [k, , , n, seen, cars] = hot.s; tip.replaceChildren(h('b', {}, (cars ?? [null]).map((c) => (c ? CARS[c][0] : KINDS[k])).join(' / ')), ...(cars && k === 'fix' ? [h('small', {}, KINDS[k])] : []), ...(k === 'luck' && cars ? [h('small', {}, KINDS[k])] : []), ...(k === 'luck' && seen ? [h('em', { title: `근처를 지나간 ${seen}판 중 ${n}판에서 탑승` }, `${Math.round(n / seen * 100)}%`), h('small', {}, `${n}/${seen}판 탑승`)] : []), ...(k === 'busy' || k === 'quiet' ? [h('em', {}, `${n}팀`)] : [])); }
      later();
    }
    const pick = (p) => { picked = picked === p ? null : p; tell(picked); if (picked && cam.v.z < 2.5) cam.go({ x: p.s[1], y: p.s[2], z: 3 }); };

    let drag = null;
    field.onpointerdown = (e) => { if (e.button) return; cam.halt(); drag = { from: at(e), v: cam.v, moved: false, pin: pins.find((p) => p.el.contains(e.target)) }; field.setPointerCapture(e.pointerId); };
    field.onpointermove = (e) => {
      const p = at(e);
      if (ruler?.length && !ruler.done && !drag) { ruler[1] = toMap(p); return later(); }
      if (!drag) return; const dx = p[0] - drag.from[0], dy = p[1] - drag.from[1];
      if (!drag.moved && Math.hypot(dx, dy) < 4) return; drag.moved = true; field.classList.add('grab');
      cam.set({ z: cam.v.z, x: drag.v.x - dx / side(), y: drag.v.y - dy / side() });
    };
    field.onpointerup = (e) => {
      const d = drag; drag = null; field.classList.remove('grab'); if (!d || d.moved) return;
      if (ruler) { const p = toMap(at(e)); if (!ruler.length || ruler.done) ruler = [p]; else { ruler[1] = p; ruler.done = true; } return later(); }
      if (d.pin) pick(d.pin); else { picked = null; tell(null); }
    };
    field.onpointercancel = () => { drag = null; field.classList.remove('grab'); };
    field.ondblclick = (e) => { if (!ruler) cam.zoom(at(e), 2); };

    // 켜고 끄기. 묶음(고정젠)을 누르면 그 안의 차가 함께 바뀐다. 가리키면 나머지를 흐린다
    const count = (key) => spots.filter((s) => (key.includes(':') ? keysOf(s).includes(key) : s[0] === key)).length, under = (k) => all.filter((x) => x === k || x.startsWith(`${k}:`)), rows = [];
    const row = (cls, keys, art, text, n) => { const el = h(`button${cls}`, { onclick: () => { const on = keys.every((k) => off.has(k)); for (const k of keys) if (on) off.delete(k); else off.add(k); localStorage.mapOff = JSON.stringify([...off]); draw(); }, onpointerenter: () => dimAll(keys), onpointerleave: () => dimAll(null) }, art, text, h('b', {}, n)); rows.push([el, keys]); return el; };
    const dimAll = (keys) => { const show = keys?.some((k) => !off.has(k)); for (const p of pins) p.el.classList.toggle('dim', !!show && !p.keys.some((k) => keys.includes(k))); };
    const draw = () => { for (const [el, keys] of rows) el.setAttribute('aria-pressed', keys.some((k) => !off.has(k))); for (const p of pins) { const hide = p.keys.every((k) => off.has(k)); p.el.classList.toggle('off', hide); p.el.setAttribute('tabindex', hide ? -1 : 0); } dimAll(null); if (picked?.el.classList.contains('off')) picked = null; tell(picked); };
    const measure = h('button.sub-off', { 'aria-pressed': false, onclick: () => setRuler(!ruler) }, svg('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, path('M-7 7L7-7M-7 7m-3-3l6 6M7-7m-3-3l6 6', 'none', { stroke: 'currentColor', 'stroke-width': 2 })), '거리 재기');
    const setRuler = (on) => { ruler = on ? [] : null; measure.setAttribute('aria-pressed', on); field.classList.toggle('aim', on); later(); };
    const lay = h('.lay', { role: 'group', 'aria-label': '표시' }, Object.keys(KINDS).filter((k) => count(k)).map((k) => { const cars = under(k).filter((x) => x.includes(':')); return [row('', under(k), badge(k), KINDS[k], count(k)), cars.length > 0 && cars.map((x) => row('.sub', [x], badge(k, x.split(':')[1]), CARS[x.split(':')[1]][0], count(x)))]; }), h('hr'), measure, gunOf(map) && h('button.sub-off', { onclick: () => { location.hash = `mortar/${gunOf(map)}`; } }, art(APPS.mortar[2]), '박격포'));
    const tabs = h('.maps', { role: 'group', 'aria-label': '맵' }, h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), names().map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m !== map) location.replace(`#tools/${encodeURIComponent(m)}`); } }, m)));

    const key = (e) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (ruler) setRuler(false); else if (picked) { picked = null; tell(null); } else location.hash = 'tools'; };
    swap(() => {
      if (decodeURIComponent(location.hash) !== `#tools/${map}`) return;
      app.replaceChildren(h('.hub.atlas', {}, field, tabs, lay)); draw(); paint(); cam.watch(); addEventListener('keydown', key);
      if (!calm.matches) pins.filter((p) => !p.el.classList.contains('off')).forEach((p) => p.el.firstChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 360, delay: 120 + Math.hypot(p.s[1] - 0.5, p.s[2] - 0.5) * 420, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards' }));
    });
    return () => { cam.end(); removeEventListener('keydown', key); };
  }
  return { guns, home, link, login: () => linking(), finish, start, has: (m) => Object.hasOwn(APPS, m) || names().includes(m) };
}
