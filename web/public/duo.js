// 비슷한 매치 비교: 같은 맵에서 자기장이 비슷하게 흘러간 내 매치를 골라, 보던 다시보기 옆에 나란히 연다. 계산은 모두 이 PC에 있는 매치로만 한다
import { Match, MAPS, busy, clock, paced, reading, upto } from './review.js';
import { mask } from './veil.js';

export const RINGS = 2;
export const rings = (m) => ({ l: m.circles.slice(0, 8).map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.r)]) });
// 자기장이 비슷한 정도(0~1): 같은 번호의 원마다 가운데 거리를 반지름으로 나눠, 겹치면 1, 서로 닿지 않으면 0. 일찍 끝난 매치의 원 수까지만 견주고, 견준 원이 넷보다 적으면 깎는다
export function alike(a, b) { const n = Math.min(a.length, b.length); let s = 0; for (let i = 0; i < n; i++) s += Math.max(0, 1 - Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) / (a[i][2] + b[i][2])); return n ? s / n * Math.min(1, n / 4) : null; }
export const LIKE = .4; // 비슷하다고 보는 선: 모은 9,514판에서 아무 두 매치나 고르면 2%만 넘고, 넘은 매치는 셋째 원까지 절반 넘게 겹친다
// a의 시각을 b의 시각으로: 같은 번호의 원이 나온 때, 줄기 시작한 때, 다 줄어든 때를 맞춘다. 마지막 원 뒤는 그대로 흐른다
export function aligned(a, b) {
  const k = [[0, 0]]; for (let i = 0; i < Math.min(a.length, b.length); i++) for (const f of ['t', 'from', 'to']) { const x = a[i][f], y = b[i][f]; if (x != null && y != null && x > k.at(-1)[0] && y > k.at(-1)[1]) k.push([x, y]); }
  return (t) => { const n = Math.max(0, upto(k, t, (q) => q[0])), [x, y] = k[n], to = k[n + 1]; return to ? y + (t - x) * (to[1] - y) / (to[0] - x) : y + t - x; };
}
// 겹치는 구간 [시작, 끝]들을 합친다
export const merged = (l) => { const out = []; for (const [a, b] of [...l].sort((x, y) => x[0] - y[0])) { const o = out.at(-1); if (o && a <= o[1]) o[1] = Math.max(o[1], b); else out.push([a, b]); } return out; };
// 견줄 때 [이름, 시각(0.1초)이나 수, 시각인지, 1이면 큰 쪽·-1이면 작은 쪽이 낫다]. 없으면 null
export function timings(m, team, { fights, rots }) {
  const who = m.teams.find((x) => x.id === team), live = who.members, first = (l, ok) => l.find(ok)?.[0] ?? null, real = fights.filter((f) => !f.small);
  const drive = first(m.rides, (r) => live.includes(r[1]) && r[4] && m.landed[r[1]] < r[0] && m.ride(r[1], r[0]) && m.ride(r[1], r[0]) !== 'air');
  return [['순위', who.rank, false, -1], ['킬', live.reduce((a, i) => a + m.players[i].k, 0), false, 1], ['딜량', live.reduce((a, i) => a + m.players[i].dm, 0), false, 1],
    ['착지', Math.min(...live.map((i) => m.landed[i])), true, 0], ['첫 탑승', drive, true, 0], ['첫 교전', real[0]?.t0 ?? null, true, 0],
    ['마지막 생존', Math.min(m.end, Math.max(...live.map((i) => m.lives[i].at(-1)[1]))), true, 1], ...rots.slice(0, 8).map((r) => [`${r.n}번째 원 진입`, r.last, true, -1])];
}

const day = (at) => new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }), MORE = 30;
const kept = () => { try { const p = JSON.parse(localStorage.pair); return p.at > 0 && p.at < 1 ? p : {}; } catch { return {}; } };

// v: 보고 있는 다시보기(app.js의 View). id가 없으면 고르는 창부터
export function beside(v, id, tools) { if (id) return open(v, id, tools); if (!document.querySelector('.pairs')) choose(v, tools); }

// ── 매치 고르기 ──
function choose(v, tools) {
  const { h, svg, find, front, trouble } = tools, { m } = v, me = find.who(), live = new AbortController(), { signal } = live, base = rings(m).l;
  const note = h('p.dim', { role: 'status' }, '불러오는 중'), list = h('div'), shut = () => box.close();
  const box = h('dialog.pairs', { 'aria-label': '비슷한 매치 비교', onclose: () => { live.abort(); box.remove(); }, onclick: (e) => { if (e.target === box) shut(); } }, h('header', {}, h('h2', {}, '비슷한 매치 비교', h('small', {}, '노란 원 이 매치')), h('button.x', { 'aria-label': '닫기', onclick: shut }, '×')), note, list);
  v.live.signal.addEventListener('abort', shut, { signal }); document.body.append(box); box.showModal();
  // 두 매치의 원과 가운데가 옮겨 간 길. 이 매치는 노란색, 고를 매치는 하늘색
  const flow = (l) => {
    const all = [...base.slice(1), ...l.slice(1)].length ? [...base.slice(1), ...l.slice(1)] : [...base, ...l], a = Math.min(...all.map((c) => c[0] - c[2])), b = Math.min(...all.map((c) => c[1] - c[2])), side = Math.max(...all.map((c) => c[0] + c[2] - a), ...all.map((c) => c[1] + c[2] - b));
    return svg('svg', { viewBox: `${a} ${b} ${side} ${side}`, 'aria-hidden': 'true' }, ...(m.mapFile ? [svg('image', { href: `maps/${m.mapFile}_s.webp`, width: m.size, height: m.size, opacity: .45 })] : []), ...[[base, '#ffd23f'], [l, '#7fdcff']].map(([q, color]) => svg('g', { stroke: color, fill: 'none', 'stroke-width': 1.6 }, ...q.map(([x, y, r]) => svg('circle', { cx: x, cy: y, r, 'vector-effect': 'non-scaling-stroke' })), svg('polyline', { points: q.map((c) => c.slice(0, 2).join()).join(' '), 'vector-effect': 'non-scaling-stroke', 'stroke-width': 2.4 }))));
  };
  const line = ({ g, l, like }) => h('button.pair-row', { onclick: async (e) => { const el = e.currentTarget; list.inert = true; el.setAttribute('aria-busy', true); await open(v, g.id, tools); shut(); } }, l?.length && base.length ? flow(l) : h('i'), h('span', {}, h('b', {}, `${day(g.at)} #${g.info.rank ?? '-'}`), h('small', {}, `${g.info.kills}킬`)), h('em', {}, like == null ? '' : `비슷함 ${Math.round(like * 100)}%`));
  (async () => {
    if (!me) { note.textContent = '닉네임을 먼저 검색'; return; }
    const all = (await find.past(me.id)).filter((g) => g.id !== m.id && MAPS[g.info?.map]?.[0] === m.mapName), rows = all.filter((g) => !g.thin); if (signal.aborted) return;
    const got = new Map((await find.digest('rings', RINGS, me.id, rows.map((g) => g.id), rings, { signal, ready: front, step: (n, of) => { note.textContent = `${n}/${of} 계산 중`; } })).map((x) => [x.id, x.l])); if (signal.aborted) return;
    const l = rows.map((g) => { const q = got.get(g.id); return { g, l: q, like: q && alike(base, q) }; }).sort((a, b) => (b.like ?? -1) - (a.like ?? -1) || b.g.at - a.g.at), near = l.filter((x) => x.like >= LIKE), rest = l.slice(near.length), lack = all.length - rows.length + rows.filter((g) => !got.get(g.id)?.length).length;
    note.hidden = near.length > 0; note.textContent = !rows.length ? `비교할 ${m.mapName} 매치 없음` : !base.length ? '이 매치에 자기장 기록 없음' : '자기장이 비슷한 매치 없음';
    const others = h('div', {}, rest.slice(0, MORE).map(line)), more = rest.length > MORE && h('button.btn', { onclick: () => { more.remove(); others.append(...rest.slice(MORE).map(line)); } }, `${rest.length - MORE}개 더 보기`);
    list.replaceChildren(...[near.length > 0 && h('h3', {}, '자기장이 비슷한 매치'), ...near.map(line), rest.length > 0 && h('h3', {}, `다른 ${m.mapName} 매치`), rest.length > 0 && others, more, lack > 0 && h('p.dim', {}, `자기장 기록이 없는 매치 ${lack}개`)].filter(Boolean)); list.querySelector('button')?.focus();
  })().catch((e) => { console.error(e); if (!signal.aborted) note.replaceChildren(...trouble('매치를 불러오지 못함', 12, e)); });
}

// ── 나란히 보기 ──
async function open(v, id, { h, find, toast, trouble, dropsOf, wide }) {
  const me = find.who(), on = () => !v.live.signal.aborted, m = mask(new Match()); let team, got;
  try {
    const p = await find.pack(id); if (!on()) return; if (p.failed) throw p; await paced(m.read(p), on); if (!on()) return;
    const mine = m.players.findIndex((q) => q.a === me?.id); if (mine < 0 || m.mapName !== v.m.mapName) throw { failed: 0 }; team = m.team[mine]; got = await paced(reading(m, team), on); if (!on()) return;
  } catch (e) { console.error(e); toast(...trouble('비교할 매치를 불러오지 못함', 12, e)); return; }
  v.two?.end();

  // 오른쪽 지도: 같은 View의 그리는 일을 그대로 쓰되 창, 재생 막대, 저장은 없다. 보기 설정과 지도 그림은 왼쪽 것을 함께 쓴다
  const twin = Object.create(Object.getPrototypeOf(v)), live = new AbortController(), home = { ...v.cam }; let link = true, own = { ...v.cam }, phase = false, to = (t) => t, back = to;
  for (const k of ['show', 'tool', 'draw', 'rule', 'wipe', 'playing', 'rate', 'follow', 'dpr', 'scale', 'land', 'hills', 'img', 'pics']) Object.defineProperty(twin, k, { get: () => v[k], set: (x) => { v[k] = x; } });
  const tied = () => link && !v.follow; Object.defineProperty(twin, 'cam', { get: () => (tied() ? v.cam : own), set: (c) => { if (tied()) v.cam = c; else own = c; } });
  const cv = h('canvas', { 'aria-label': '비교할 매치 지도' }), none = () => {};
  Object.assign(twin, { m, team, mates: m.teams.find((x) => x.id === team).members, ...got, drops: dropsOf(m), habits: [], clans: {}, pick: null, stand: null, t: 0, extra: 0, live, cv, winning: h('span'), winKey: h('span'), hid: () => true, edge: () => cv.clientWidth, paint: () => v.paint(), drawSquad: none, drawCard: none, setFollow: (x) => v.setFollow(x), zoom(f, e) { if (link && v.follow === true) v.zoom(f, e); else Object.getPrototypeOf(twin).zoom.call(twin, f, e); } });
  Object.defineProperty(twin, 'tools', { value: { offsetLeft: 0, get offsetWidth() { return cv.clientWidth; }, get offsetTop() { return cv.clientHeight; } } });
  twin.pointer();

  // 화면: 지도 칸을 둘로 나누고 가운데 줄을 둔다. 왼쪽 캔버스는 옮겨 두었다가 닫을 때 돌려놓는다
  const spot = { ...{ col: false, at: .5 }, ...kept() }; if (!wide.matches) spot.col = true; // 좁은 창은 처음에 상하로
  const save = () => { localStorage.pair = JSON.stringify({ col: spot.col, at: Math.round(spot.at * 1000) / 1000 }); };
  const caps = [h('p.cap'), h('p.cap')], halves = [h('.half', {}, v.cv, caps[0]), h('.half', {}, cv, caps[1])], knob = h('button', { 'aria-haspopup': 'menu', 'aria-expanded': false, 'aria-label': '나눈 화면 조절', title: '끌어서 크기 조절, 눌러서 메뉴' }, h('i')), grip = h('.grip', {}, knob);
  const press = (text, fn, props = {}) => h('button.btn', { onclick: (e) => fn(e.currentTarget), ...props }, text), flip = (b, x) => b.setAttribute('aria-pressed', x);
  const sheet = h('.pair-table', { hidden: true }), bar = h('.pair-bar', {}, press('매치 바꾸기', () => v.compare()), press('지도 같이 이동', (b) => { link = !link; own = { ...v.cam }; flip(b, link); v.paint(); }, { 'aria-pressed': true }),
    press('페이즈 맞추기', (b) => { phase = !phase; flip(b, phase); tune(); }, { 'aria-pressed': false, title: '같은 페이즈끼리 맞춰 재생' }), press('기록 비교', (b) => { sheet.hidden = !sheet.hidden; b.setAttribute('aria-expanded', !sheet.hidden); }, { 'aria-expanded': false }));
  const over = () => v.when >= v.m.end, sec = { n: -1 };
  // 시간을 맞추는 방식이 바뀌면 전체 길이와 빨리감기가 멈출 구간을 다시 정한다
  function tune() {
    const t = v.when; to = phase ? aligned(v.m.circles, m.circles) : (x) => x; back = phase ? aligned(m.circles, v.m.circles) : to;
    two.top = Math.max(v.m.end, back(m.end)); v.spans = merged([...busy(v.m, v.team), ...busy(m, team).map((x) => x.map(back))]); sec.n = -1; v.seek(t);
  }
  const at = (e) => { const r = v.box.getBoundingClientRect(); return spot.col ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; };
  const least = () => Math.min(.4, 240 / Math.max(1, spot.col ? v.box.clientHeight : v.box.clientWidth)), inside = (x) => Math.max(least(), Math.min(1 - least(), x));
  const set = (x) => { halves[0].style.flexGrow = x; halves[1].style.flexGrow = 1 - x; };
  const lay = () => { v.box.classList.toggle('col', spot.col); set(inside(spot.at)); v.fit(); v.paint(); };
  // 한쪽 닫기. 왼쪽을 닫으면 오른쪽 매치를 보던 시각 그대로 연다
  const close = (n) => { shut(); if (n) return two.end(); location.hash = `#${m.id}@${Math.round(twin.t / 10)}~${me.id}`; };
  let menu = null; const shut = () => { if (!menu) return; menu.remove(); menu = null; knob.setAttribute('aria-expanded', false); removeEventListener('pointerdown', away, true); }, away = (e) => { if (!menu.contains(e.target) && !grip.contains(e.target)) shut(); };
  const ask = () => {
    if (menu) return shut(); const item = (text, fn) => h('button', { role: 'menuitem', onclick: () => { shut(); fn(); } }, text), names = spot.col ? ['위쪽', '아래쪽'] : ['왼쪽', '오른쪽'];
    menu = h('.menu', { role: 'menu', 'aria-label': '나눈 화면', onkeydown: (e) => { e.stopPropagation(); const l = [...menu.children], n = l.indexOf(document.activeElement); if (e.key === 'Escape') { shut(); knob.focus(); } else if (e.key === 'Tab') shut(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(n + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus(); } } },
      ...names.map((k, n) => item(`${k} 닫기`, () => close(n))), item(spot.col ? '좌우로 나누기' : '상하로 나누기', () => { spot.col = !spot.col; save(); lay(); knob.focus(); }));
    document.body.append(menu); const r = knob.getBoundingClientRect(); menu.style.left = `${Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, spot.col ? r.left + r.width / 2 - menu.offsetWidth / 2 : r.right + 8))}px`; menu.style.top = `${Math.max(8, Math.min(innerHeight - menu.offsetHeight - 8, spot.col ? r.bottom + 8 : r.top + r.height / 2 - menu.offsetHeight / 2))}px`;
    knob.setAttribute('aria-expanded', true); addEventListener('pointerdown', away, true); menu.firstChild.focus();
  };
  // 끄는 동안은 두 지도를 칸 전체 크기로 한 번만 그려 두고 보이는 넓이만 바꾼다. 놓으면 그 크기로 다시 그린다
  let drag = null; const still = (x) => { v.box.classList.toggle('sizing', x); for (const c of [v.cv, cv]) { c.style.width = x ? `${v.box.clientWidth}px` : ''; c.style.height = x ? `${v.box.clientHeight}px` : ''; } };
  grip.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); knob.focus(); grip.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, at: null }; });
  grip.addEventListener('pointermove', (e) => { if (!drag) return; if (drag.at === null) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; shut(); still(true); v.fit(); v.paint(); } drag.at = Math.max(0, Math.min(1, at(e))); set(drag.at); halves.forEach((x, n) => x.classList.toggle('going', (n ? 1 - drag.at : drag.at) < .1)); });
  const drop = (e) => { if (!drag) return; const x = drag.at; drag = null; if (x === null) { if (e.type === 'pointerup') ask(); return; } still(false); for (const q of halves) q.classList.remove('going'); if (e.type === 'pointerup' && (x < .1 || x > .9)) return lay(), close(x < .1 ? 0 : 1); spot.at = inside(x); save(); lay(); };
  grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop); grip.addEventListener('dblclick', () => { shut(); spot.at = .5; save(); lay(); });
  knob.addEventListener('click', (e) => { if (!e.detail) ask(); }); // 키보드로 누른 것. 마우스는 pointerup이 맡는다
  grip.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (e.key === 'Escape') shut(); if (!d) return; e.preventDefault(); e.stopPropagation(); spot.at = inside(inside(spot.at) + d * .05); save(); lay(); });

  const label = (el, x, t, ended) => { const p = x.phase(t), n = x.teams.filter((q) => q.members.some((i) => x.alive(i, t))).length; el.replaceChildren(h('b', {}, `${day(x.at)} #${x.teams.find((q) => q.id === (x === m ? team : v.team)).rank}`), ` ${ended ? '매치 끝' : [phase && clock(t), p && `${p.n}페이즈`, `${n}팀`].filter(Boolean).join(' · ')}`); };
  const two = {
    top: v.m.end,
    fit() { const d = v.dpr, w = Math.round(cv.clientWidth * d), hh = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; } },
    draw() {
      const t = to(v.when), ended = t >= m.end; twin.t = Math.max(0, Math.min(m.end, t)); if (link && v.follow === true) own.z = v.cam.z; twin.drawMap();
      const n = Math.floor(v.when / 10); if (n !== sec.n) { sec.n = n; label(caps[0], v.m, v.t, over()); label(caps[1], m, twin.t, ended); }
    },
    free() { live.abort(); shut(); twin.hush(); cv.width = cv.height = 0; bar.remove(); sheet.remove(); v.box.replaceChildren(v.cv); v.two = null; delete v.hid; },
    // 원래 다시보기로: 보던 시각 그대로, 지도 크기는 비교하기 전으로
    end() { this.free(); v.spans = null; still(false); v.root.classList.remove('twin'); v.box.classList.remove('split', 'col'); v.cam = home; v.fit(); v.seek(v.t); v.ease(); v.paint(true); },
  };
  v.live.signal.addEventListener('abort', () => { live.abort(); shut(); }, { signal: live.signal });

  // 기록 비교 표. 시각을 누르면 그 매치의 그때로 간다
  const [a, b] = [timings(v.m, v.team, v), timings(m, team, got)].map((l) => new Map(l.map((x) => [x[0], x])));
  const cell = (x, o, go) => h(`td${x?.[1] != null && o?.[1] != null && x[3] && (x[1] - o[1]) * x[3] > 0 ? '.best' : ''}`, {}, x?.[1] == null ? '-' : x[2] ? h('button', { title: '이 시각으로', onclick: () => v.seek(go(x[1])) }, clock(x[1])) : x[1].toLocaleString('ko-KR'));
  sheet.append(h('table', {}, h('tbody', {}, [...new Set([...a.keys(), ...b.keys()])].map((k) => h('tr', {}, cell(a.get(k), b.get(k), (t) => t), h('th', { scope: 'row' }, k), cell(b.get(k), a.get(k), (t) => back(t)))))));

  v.hid = (k) => !(k === 'side' && v.out); v.two = two; v.root.classList.add('twin'); v.box.classList.add('split'); v.box.replaceChildren(halves[0], grip, halves[1]); v.root.append(bar, sheet);
  // 처음에는 두 팀이 함께 보이게
  const seen = [[v.m, v.mates, v.t], [m, twin.mates, Math.min(m.end, v.t)]].flatMap(([x, l, t]) => { const on = l.filter((i) => x.alive(i, t)); return (on.length ? on : l).map((i) => x.pos(i, t)).filter(Boolean); }), xs = seen.map((p) => p.x), ys = seen.map((p) => p.y);
  lay(); if (seen.length) { const [x, X, y, Y] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], w = v.cv.clientWidth, hh = v.cv.clientHeight; v.look((x + X) / 2, (y + Y) / 2, Math.min(w / (X - x + 500), hh / (Y - y + 500), Math.min(w, hh) / 900)); own = { ...v.cam }; }
  tune();
}
