// 자기장 예측(놀이터 · 실험실): 지난 매치의 흰 원으로 다음 중심이 뜰 만한 곳을 찍는 장난 기능. 계산은 이 PC에서, 이 화면을 열 때만 불러온다
// 가중치와 맞히기에 쓰는 매치는 learn/next.py가 circles.js에 쓴다. 캡처는 사용자가 붙여넣은 것만 읽는다
import { PAST, W } from './circles.js';
import { RADII, terrain, tint } from './odds.js';
import { unpack } from './mortar.js';
import { MAPS, Match } from './review.js';

export const GROUNDS = ['Baltic_Main', 'Desert_Main', 'Tiger_Main', 'Neon_Main'], TYPES = ['official', 'competitive', 'airoyale'];
const CELL = 48, HIT = .5; // HIT: 중심이 나올 수 있는 거리의 절반 안이면 맞힌 것
// 중심이 지금 원의 중심에서 벗어날 수 있는 거리(m). 경쟁전의 마지막 원만 가운데로 몰린다
export const reach = (n, type) => (RADII[n - 1] - RADII[n]) * (n === 7 && type === 1 ? .44 : 1);
// o: { x, y, n(1~7), type }. at: 찍은 곳, hit: 찍은 곳에서 span * HIT 안에 중심이 올 확률, s: 칸마다 고르게 나올 때의 몇 배인지
export function guess(o, wet) {
  const span = reach(o.n, o.type), s = new Float64Array(CELL * CELL).fill(NaN), l = [];
  for (let k = 0; k < s.length; k++) { const ux = (k % CELL + .5) / CELL * 2 - 1, uy = (Math.floor(k / CELL) + .5) / CELL * 2 - 1; if (ux * ux + uy * uy > 1) continue; const d = ux * ux + uy * uy; l.push([k, ux, uy, Math.exp(W[0] * d + W[1] * d * d + W[2] * wet(o.x + ux * span, o.y + uy * span))]); }
  const all = l.reduce((a, q) => a + q[3], 0); let best = null;
  const X = Float64Array.from(l, (q) => q[1]), Y = Float64Array.from(l, (q) => q[2]), V = Float64Array.from(l, (q) => q[3]);
  for (let i = 0; i < l.length; i += 3) { let p = 0; for (let j = 0; j < l.length; j++) { const a = X[j] - X[i], b = Y[j] - Y[i]; if (a * a + b * b <= HIT * HIT) p += V[j]; } if (!best || p > best.p) best = { x: X[i], y: Y[i], p }; } // 찍을 곳은 셋에 하나만 본다
  for (const [k, , , v] of l) s[k] = v / all * l.length;
  return { at: [o.x + best.x * span, o.y + best.y * span], hit: best.p / all, s, w: CELL, span };
}
export const near = (p, q, span) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= span * HIT;

// 이 PC에 받아 둔 내 매치 하나. 맞는 것이 없으면 null
async function own(skip) {
  const { packed, unpack: open } = await import('./kept.js'), ids = [...await packed()].filter((id) => !skip.has(id));
  for (let i = 0; i < 5 && ids.length; i++) {
    const [id] = ids.splice(Math.floor(Math.random() * ids.length), 1); skip.add(id);
    try { const m = new Match(await open(id)), map = GROUNDS.findIndex((k) => MAPS[k][0] === m.mapName), type = TYPES.indexOf(m.type), c = m.circles.filter((q, j) => Math.abs(q.r - RADII[j]) <= 5), at = new Date(m.at); if (map >= 0 && type >= 0 && c.length > 2) return { map, type, at: c.slice(0, 8).map((q) => [q.x, q.y]), name: `내 매치 ${at.getMonth() + 1}/${at.getDate()}` }; } catch (e) { console.error(e); }
  }
  return null;
}
const shared = () => { const [map, type, l] = PAST[Math.floor(Math.random() * PAST.length)]; return { map, type, at: l.flatMap((_, i) => (i % 2 ? [] : [[l[i], l[i + 1]]])), name: '공개 매치' }; };

export function screen(at, { h, svg, seg, camera, places, readShot, pasting }) {
  const o = { map: 0, n: 1, x: null, y: null, type: 1 }, grounds = {}, skip = new Set();
  let play = false, past = null, mine = null, turn = 0, gone = false, drag = null; // past: 맞히기의 매치, mine: 내가 찍은 곳
  const score = () => { try { const s = JSON.parse(localStorage.guess); return s.n >= 0 ? s : null; } catch { return null; } }, tally = () => score() ?? { n: 0, me: 0, app: 0 };
  const world = svg('g', {}), layer = svg('svg', { role: 'img' }, world), field = h('.field.dropmap.zonemap', {}, layer), maps = h('.maps', { role: 'group', 'aria-label': '맵' }), out = h('.answer', { 'aria-live': 'polite' }), more = h('.jump-plan'), sets = h('.zone-sets'), acts = h('.acts');
  const clip = pasting((f) => { if (!play) take(f); }, (...l) => { if (!play) say(...l); });
  let k = 1; const cam = camera(field, () => { const { w, h: hh } = cam.size(), { x, y } = cam.v, s = cam.side() / 1000; world.style.transform = `translate(${w / 2 - x * s * 1000}px, ${hh / 2 - y * s * 1000}px) scale(${s})`; k = .76 / (s || 1); layer.style.setProperty('--k', k); });
  const name = () => MAPS[GROUNDS[o.map]][0], side = () => places[name()].side, u = (v) => (v / side() * 1000).toFixed(2), pct = (v) => `${Math.round(v * 100)}%`, m = (v) => `${Math.round(v).toLocaleString()}m`;
  const ring = ([x, y], r, cls) => svg('circle', { cx: u(x), cy: u(y), r: u(r), class: cls }), pin = ([x, y], cls, text) => svg('g', { transform: `translate(${u(x)} ${u(y)})` }, svg('g', { class: 'fix' }, svg('circle', { r: 5, class: cls }), svg('text', { class: 'rate', y: -11 }, text)));
  const say = (big, ...small) => out.replaceChildren(h('b', {}, big), ...small.map((t) => h('small', {}, t)));
  const look = () => cam.go(o.x === null ? { x: .5, y: .5, z: 1 } : { x: o.x / side(), y: o.y / side(), z: Math.max(1, Math.min(9, side() / RADII[o.n - 1] / 2.6)) });
  function land() {
    const my = o.map; if (my in grounds) return; grounds[my] = null;
    unpack(`maps/${places[name()].pic}_z.webp`).then((b) => { grounds[my] = terrain(b); if (!gone && my === o.map) draw(); }, (e) => { console.error(e); delete grounds[my]; if (!gone && my === o.map) say('불러오지 못함', '인터넷 연결을 확인하고 다시'); });
  }
  function draw() {
    land(); cam.show(places[name()].pic); layer.setAttribute('aria-label', `${name()} 자기장 예측`);
    maps.replaceChildren(h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), ...(play ? [h('button', { 'aria-pressed': true }, name())] : GROUNDS.map((g, i) => h('button', { 'aria-pressed': i === o.map, onclick: () => { if (i === o.map) return; Object.assign(o, { map: i, x: null, y: null }); look(); draw(); } }, MAPS[g][0]))));
    more.replaceChildren(); sets.replaceChildren(...(play ? [] : inputs())); acts.replaceChildren();
    const g = grounds[o.map], ready = o.x !== null && g, f = ready && (!play || mine) ? guess(o, g.wet) : null, real = play && mine && past.at[o.n], span = reach(o.n, o.type);
    const vals = f ? [...f.s].filter((v) => v > .3) : [], lo = Math.min(...vals), hi = Math.max(...vals); // .3 아래는 물
    world.replaceChildren(...(f && !play ? [svg('image', { href: tint({ s: f.s.map((v) => (v > .3 ? v : NaN)), w: f.w }, lo, hi).toDataURL(), x: u(o.x - span), y: u(o.y - span), width: u(span * 2), height: u(span * 2), preserveAspectRatio: 'none' })] : []),
      ...(o.x === null ? [] : [ring([o.x, o.y], RADII[o.n - 1], 'white')]), ...(real ? [ring(real, RADII[o.n], 'blue')] : f ? [ring(f.at, RADII[o.n], 'white guessed')] : []),
      ...(play && mine ? [ring(mine, span * HIT, 'aimed me'), ring(f?.at ?? mine, span * HIT, 'aimed app'), pin(mine, 'peak', '나')] : []), ...(f ? [pin(f.at, 'peak', play ? '앱' : '여기!')] : []), ...(real ? [pin(real, 'peak', '실제')] : []));
    if (!play) {
      acts.replaceChildren(clip.button, clip.open, ...(o.x === null ? [] : [h('button.btn', { onclick: () => { turn++; Object.assign(o, { x: null, y: null }); look(); draw(); } }, '초기화')]));
      if (o.x === null) return say('', '지금 흰 원의 가운데 클릭');
      if (!f) return say('불러오는 중');
      say(pct(f.hit), `중심이 '여기!'에서 ${m(span * HIT)} 안에 올 확률`);
      return more.replaceChildren(h('.heat-key', {}, h('b', {}, '고르게 나올 때와 비교'), h('i'), h('span', {}, `${lo.toFixed(1)}배`), h('span', {}, `${hi.toFixed(1)}배`)));
    }
    if (!past) return say('불러오는 중');
    const s = tally(), kinds = ['일반전', '경쟁전', '캐주얼'], rate = (v) => (s.n ? `${v}/${s.n} · ${pct(v / s.n)}` : '-');
    more.replaceChildren(h('p', {}, h('span', {}, '나'), h('b', {}, rate(s.me))), h('p', {}, h('span', {}, '앱'), h('b', {}, rate(s.app))), h('small', {}, `${past.name} · ${kinds[o.type]} · ${o.n}페이즈`));
    if (!mine) say('', '다음 원의 중심이 뜰 곳 클릭'); else if (!f) say('불러오는 중');
    else { const far = (p) => Math.hypot(p[0] - real[0], p[1] - real[1]), line = (who, p) => `${who} ${near(p, real, span) ? '맞힘' : '빗나감'} · ${m(far(p))} 차이`; say(near(mine, real, span) ? '맞힘' : '빗나감', line('나', mine), line('앱', f.at), `${m(span * HIT)} 안이면 맞힘`); }
    acts.replaceChildren(...(mine && past.at[o.n + 1] ? [h('button.go-draw', { onclick: () => go(o.n + 1) }, '다음 자기장')] : []), h(mine && !past.at[o.n + 1] ? 'button.go-draw' : 'button.btn', { onclick: deal }, '다른 매치'));
  }
  const inputs = () => [h('small', {}, '지금 페이즈'), seg('지금 페이즈', [1, 2, 3, 4, 5, 6, 7].map((v) => [v, v]), o.n, (v) => { o.n = v; look(); draw(); }), h('small', {}, '매치'), seg('매치', [[1, '경쟁전'], [0, '일반전'], [2, '캐주얼']], o.type, (v) => { o.type = v; draw(); })];
  // 게임 지도 캡처에서 맵과 흰 원을 읽는다. 블루존이 흰 원까지 다 줄어 흰 원이 안 보이면 블루존을 쓴다
  async function take(f) {
    const my = ++turn; say('읽는 중'); more.replaceChildren(); let got = null; try { got = await readShot(f, true); } catch (e) { console.error(e); }
    if (gone || my !== turn) return; o.x = o.y = null; draw(); if (!got) return say('지도를 못 찾음', '지도를 연 화면을 캡처');
    const map = GROUNDS.findIndex((g) => MAPS[g][0] === got.at.map); if (map < 0) return say('지원하지 않는 맵', got.at.map);
    const size = places[got.at.map].side, near = (r) => RADII.reduce((k, v, i) => (Math.abs(Math.log(v / r)) < Math.abs(Math.log(RADII[k] / r)) ? i : k), 0), fits = (c) => c && Math.abs(Math.log(RADII[near(c.r * size)] / (c.r * size))) < .05, c = got.white ?? (fits(got.blue) ? got.blue : null);
    if (!c) return say('원을 못 찾음', '흰 원이 보이게 캡처'); const i = near(c.r * size); if (i === 7) return say('마지막 원', '다음 원 없음');
    Object.assign(o, { map, n: i + 1, x: c.x * size, y: c.y * size }); look(); draw();
  }
  function go(n) { const [x, y] = past.at[n - 1]; mine = null; Object.assign(o, { n, x, y }); look(); draw(); }
  async function deal() {
    const my = ++turn; past = mine = null; o.x = o.y = null; draw();
    const got = await own(skip).catch((e) => { console.error(e); return null; }) ?? shared(); if (gone || my !== turn) return;
    past = got; o.map = got.map; o.type = got.type; cam.set({ x: .5, y: .5, z: 1 }); go(1);
  }
  function click([x, y]) {
    if (!play) { turn++; Object.assign(o, { x, y }); look(); return draw(); }
    if (!past || mine || !grounds[o.map]) return;
    const real = past.at[o.n], span = reach(o.n, o.type), s = tally(), app = guess(o, grounds[o.map].wet).at; mine = [x, y];
    localStorage.guess = JSON.stringify({ n: s.n + 1, me: s.me + near(mine, real, span), app: s.app + near(app, real, span) }); draw();
  }
  const where = (e) => cam.toMap(cam.at(e)).map((v) => Math.max(0, Math.min(1, v)) * side());
  field.onpointerdown = (e) => { if (e.button) return; cam.halt(); field.setPointerCapture(e.pointerId); drag = { from: cam.at(e), v: cam.v }; };
  field.onpointermove = (e) => { if (!drag) return; const q = cam.at(e), dx = q[0] - drag.from[0], dy = q[1] - drag.from[1]; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true; field.classList.add('grab'); cam.set({ z: cam.v.z, x: drag.v.x - dx / cam.side(), y: drag.v.y - dy / cam.side() }); };
  field.onpointerup = (e) => { const d = drag; drag = null; field.classList.remove('grab'); if (d && !d.moved) click(where(e)); };
  field.onpointercancel = () => { drag = null; field.classList.remove('grab'); };
  const mode = seg('방식', [[0, '예측'], [1, '맞히기']], 0, (v) => { play = !!v; turn++; past = mine = null; Object.assign(o, { x: null, y: null, n: 1 }); if (play) deal(); else { look(); draw(); } });
  at.append(field, maps, h('.controls', {}, mode, h('div', {}, out, more), sets, acts));
  draw(); cam.watch();
  return () => { gone = true; clip.end(); cam.end(); };
}
