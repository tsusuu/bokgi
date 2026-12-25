// 박격포 지도: 내 위치와 상대 위치를 차례로 누르면 선 위에 조준 거리와 고도 차가 나온다. mortar(붙일 곳, 맵)으로 어디에나 붙인다
import { MAPS } from './review.js';

export const N = 816; // 높이 격자 한 변 칸 수
const M = 700, G = 31.5; // 최대 사거리 700m(45도), 포탄에 걸리는 중력(실제 포격의 비행 시간으로 잼)
export const READY = ['Baltic_Main', 'Desert_Main', 'Neon_Main', 'Tiger_Main']; // 높이 지도가 있는 맵(heightmap/)

// 수평 거리 l, 목표가 h만큼 높을 때 맞출 조준 거리(m). 공기저항 없는 포물선을 높은 각으로 쏜다. 안 닿으면 far, 최소 121m보다 가까우면 near
export function aim(l, h) {
  if (!l) return 'near';
  const d = M * M - 2 * M * h - l * l;
  if (d < 0) return 'far';
  const t = (M + Math.sqrt(d)) / l, r = 2 * M * t / (1 + t * t);
  return r < 121 ? 'near' : r;
}

// heightmap/build.py가 만든 파일: 높이(10cm, 가로로 앞 칸과의 차이) 다음에 가장 가까운 기록까지 칸 수
export function decode(buf, size) {
  const h = new Int16Array(buf, 0, N * N), gap = new Uint8Array(buf, N * N * 2, N * N), s = size / N;
  for (let y = 0; y < N; y++) for (let x = 1; x < N; x++) h[y * N + x] += h[y * N + x - 1];
  const clamp = (v) => Math.max(0, Math.min(N - 1.001, v)), cell = (v) => Math.max(0, Math.min(N - 1, Math.floor(v / s)));
  return {
    height(p) {
      const x = clamp(p.x / s - 0.5), y = clamp(p.y / s - 0.5), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * N + i;
      return ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + N] * (1 - u) + h[k + N + 1] * u) * v) / 10;
    },
    at: (k) => h[k] / 10, // 칸 번호의 높이. 바다는 0
    gap: (p) => gap[cell(p.y) * N + cell(p.x)] * s, // 가장 가까운 기록까지 m
  };
}

// 지도 자료는 gzip. 이름이 .webp인 까닭은 heights에
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
// 지도 그림 한 장을 캔버스에 그리는 것. 전체는 2048로 줄인 그림을, 그보다 크게 보면 보이는 조각만 원래 크기로 그린다.
// 큰 그림을 통째로 그리면 푸는 동안(0.1초)과 그래픽 카드로 옮기는 동안(0.02초) 화면이 멈춘다. ready: 그림이 와서 다시 그릴 때
export function ground(name, ready) {
  let gone = false, asked = false, size = 0, low = null, tiles = [];
  // 1.3.2까지의 앱은 앱에 없는 .js를 주지 못한다. 그때는 화면에서 푼다
  const here = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return createImageBitmap(await r.blob()); };
  const ask = (url, part, put) => { const w = new Worker('ground.js', { type: 'module' }); w.onerror = () => { w.terminate(); if (!part) here(url).then((pic) => { if (gone) return pic.close(); put({ size: 0, list: [{ x: 0, y: 0, pic }] }); ready(); }, console.error); }; w.onmessage = ({ data }) => { w.terminate(); if (data.error) return console.error(data.error); if (gone) return data.list.forEach((t) => t.pic.close()); put(data); ready(); }; w.postMessage({ url, part }); };
  const url = `maps/${name}.webp`; ask(`maps/${name}_s.webp`, 0, (r) => { low ??= r.list[0].pic; }); ask(url, 0, (r) => { low?.close(); low = r.list[0].pic; size = r.size; });
  return {
    // x, y, side: 그림이 놓일 자리와 크기. w, h: 보이는 넓이. d: 그 단위 하나가 몇 픽셀인지
    draw(g, x, y, side, w, h, d) {
      if (!low) return; g.drawImage(low, x, y, side, side);
      if (!size || side * d <= low.width * 1.05) return;
      if (!asked) { asked = true; ask(url, 1024, (r) => { tiles = r.list; }); }
      const k = side / size; for (const t of tiles) { const u = x + t.x * k, v = y + t.y * k, a = t.pic.width * k, b = t.pic.height * k; if (u < w && v < h && u + a > 0 && v + b > 0) g.drawImage(t.pic, u, v, a, b); }
    },
    end() { gone = true; low?.close(); for (const t of tiles) t.pic.close(); low = null; tiles = []; },
  };
}
// shortcut: 그림이 아니라 gzip 자료. 1.3.2까지의 앱은 앱에 없는 파일을 .webp만 웹에서 받아 준다. 옛 앱을 안 쓰게 되면 이름을 바꾼다
export const heights = async (map) => decode(await unpack(`maps/${MAPS[map][2]}_h.webp`), MAPS[map][1]);

export function measure(field, a, b) {
  const l = Math.hypot(a.x - b.x, a.y - b.y), h = field.height(b) - field.height(a);
  return { l, h, aim: aim(l, h), rough: Math.max(field.gap(a), field.gap(b)) > 50 };
}

// 쏜 곳 10m 안은 높이 격자가 거칠어 부딪힘을 보지 않는다. 조준 거리 r로 a에서 b 쪽으로 쏜 포탄: y(x)는 쏜 곳에서 잰 높이, x는 땅에 처음 닿는 수평 거리(m). 건물은 모른다
export function shot(field, a, b, r) {
  const l = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, t = (M + Math.sqrt(M * M - r * r)) / r, base = field.height(a);
  const y = (x) => x * t - x * x * (1 + t * t) / (2 * M), on = (x) => ({ x: a.x + ux * x, y: a.y + uy * x }), ground = (x) => field.height(on(x)) - base;
  let x = 10; while (x < 2 * M && y(x) > ground(x)) x++;
  let lo = x - 1; for (let i = 0; i < 12; i++) { const m = (lo + x) / 2; if (y(m) > ground(m)) lo = m; else x = m; }
  return { x, y, ground, base, known: (x) => field.gap(on(x)) === 0, at: on(x), top: t * t * M / (2 * (1 + t * t)), time: x * Math.sqrt((1 + t * t) / (G * M)) };
}

// 목표에 닿기 10m보다 더 앞에서 산에 걸리면 그 자리와 넘는 데 모자란 높이(m). 안 막히면 null
export function blocked(s, l) {
  if (l - s.x <= 10) return null;
  let lack = 0; for (let x = s.x; x < l; x += 2) lack = Math.max(lack, s.ground(x) - s.y(x));
  return { x: s.x, lack };
}

// 화살표: 초록은 맞음, 빨강은 못 맞음. 주황 X는 실제로 떨어지는 자리
const GOOD = '#3ddc74', BAD = '#ff4b4b', BLUE = '#2f8cff', RED = '#f0283c', ORANGE = '#ffb020', DARK = 'rgb(9 13 20 / .85)', calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

/** 조준: 두 자리와 그 위에 그리는 것(선, 조준 거리, 옆에서 본 궤도). 박격포 화면과 맵 지도가 같이 쓴다. g: 그릴 캔버스, say: 읽어 줄 글자리, paint: 다시 그려 달라고 부를 함수 */
export function aimer(map, { g, say, paint, lost = () => {} }) {
  const size = MAPS[map][1], keep = (p) => ({ x: Math.max(0, Math.min(size, p.x)), y: Math.max(0, Math.min(size, p.y)) });
  let field, failed, gone, line, aiming = false, X = (p) => p.x, Y = (p) => p.y, w, hh, d, right, top, told = {}, sheet = {};
  heights(map).then((f) => { field = f; }, (e) => { console.error(e); failed = true; if (!gone) lost(e); }).then(() => { if (!gone) { tell(); paint(); } });
  // 지도를 끄는 동안에는 두 점이 그대로라, 답과 궤도 그림을 한 번 만들어 두고 다시 쓴다
  const words = () => (told.line === line && told.field === field && told.failed === failed ? told : told = { line, field, failed, all: reckon() }).all;
  function reckon() {
    if (!field) return [failed ? '높이 지도를 불러오지 못함' : '불러오는 중', []];
    const r = measure(field, ...line), m = Math.round(r.h);
    const s = r.l ? shot(field, ...line, r.aim === 'far' ? M : r.aim === 'near' ? 121 : r.aim) : null, wall = s && typeof r.aim === 'number' ? blocked(s, r.l) : null;
    const facts = [`지도 거리 ${Math.round(r.l)}m · 직선거리 ${Math.round(Math.hypot(r.l, r.h))}m · 고저차 ${m > 0 ? '+' : m < 0 ? '−' : ''}${Math.abs(m)}m${r.rough ? ' (추정)' : ''}`];
    if (s) facts.push(`${wall ? '막힘' : '피격'} ${Math.round(s.x)}m${wall ? ` (${Math.max(1, Math.round(wall.lack))}m 높음)` : ''} · 최고점 +${Math.round(s.top)}m · 비행 ${s.time.toFixed(1)}초`);
    return [wall ? '지형에 막힘' : r.aim === 'far' ? '사거리초과' : r.aim === 'near' ? '최소사거리 미만' : `${Math.round(r.aim)}m`, facts, !!wall || typeof r.aim === 'string', s, r, wall];
  }
  const tell = () => { if (!line || aiming) { say.textContent = aiming ? '내 위치를 찍음. 목표를 누르세요' : ''; return; } const [big, facts, bad, s, r] = words(); say.textContent = [field && !bad ? `조준 ${big}` : big, ...facts, s && Math.abs(s.x - r.l) > 10 && '목표에 안 맞음'].filter(Boolean).join(', '); };
  // X, Y: 지도 자리(m)를 화면 자리로. d: 화면 단위 하나가 몇 픽셀인지. right, top: 패널이 가린 만큼은 피한다
  function draw(o) {
    ({ X, Y, w, hh, d, right = 0, top = 48 } = o);
    if (!line) return;
    const [a, b] = line, ax = X(a), ay = Y(a), tx = X(b), ty = Y(b); let bx = tx, by = ty, long = Math.hypot(bx - ax, by - ay);
    if (a === b) { point(ax, ay, 4, BLUE); return; } // 목표를 아직 안 고름(터치는 따라오는 선이 없다)
    const [big, facts, bad, s, r, wall] = words(), color = !field ? '#edf2ee' : bad ? BAD : GOOD, miss = s && Math.abs(s.x - r.l) > 10;
    if (long > 24) { const k = 1 - 6 / long; bx = ax + (bx - ax) * k; by = ay + (by - ay) * k; long -= 6; } // 화살표 끝이 목표 점을 덮지 않게
    const ux = long ? (bx - ax) / long : 1, uy = long ? (by - ay) / long : 0, head = Math.min(11, long);
    const ex = bx - ux * head * 0.8, ey = by - uy * head * 0.8, px = s ? X(s.at) : 0, py = s ? Y(s.at) : 0, seg = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const tip = () => { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - ux * head - uy * head * 0.25, by - uy * head + ux * head * 0.25); g.lineTo(bx - ux * head + uy * head * 0.25, by - uy * head - ux * head * 0.25); g.closePath(); g.stroke(); g.fill(); };
    g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = DARK; g.lineWidth = 3.5; seg(ax, ay, ex, ey); tip();
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 1.75;
    // 포탄이 못 가는 구간은 점선
    if (miss && s.x < r.l) { seg(ax, ay, px, py); g.setLineDash([5, 6]); if ((ex - px) * ux + (ey - py) * uy > 0) seg(px, py, ex, ey); } else { seg(ax, ay, ex, ey); g.setLineDash([5, 6]); if (miss) seg(tx, ty, px, py); }
    g.setLineDash([]); tip();
    if (miss) hit(px, py, 5); point(ax, ay, 4, BLUE); point(tx, ty, 4, RED);
    // 글자는 선 가운데의 위쪽. 선을 가리지 않게 상자 크기만큼 옆으로 밀고, 화면 밖으로 나가지 않게 한다
    const face = "'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif", f1 = `700 20px ${face}`;
    g.font = f1; const tw = g.measureText(big).width + 18;
    const th = 30, nx = uy <= 0 ? uy : -uy, ny = uy <= 0 ? -ux : ux, side = ny > 0 ? -1 : 1, off = Math.abs(nx) * tw / 2 + Math.abs(ny) * th / 2 + 12;
    const cx = Math.max(tw / 2 + 8, Math.min(w - right - tw / 2 - 8, (ax + bx) / 2 + nx * side * off)), cy = Math.max(th / 2 + 8, Math.min(hh - th / 2 - 8, (ay + by) / 2 + ny * side * off));
    g.fillStyle = DARK; g.beginPath(); g.roundRect(cx - tw / 2, cy - th / 2, tw, th, 6); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = f1; g.fillStyle = color; g.fillText(big, cx, cy);
    if (s) panel(s, r, wall, facts, color, face, [[ax, ay, 14, 14], [tx, ty, 14, 14], [px, py, 14, 14], [cx, cy, tw / 2, th / 2]]);
  }
  const disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const point = (x, y, r, c) => { disc(x, y, r + 1, DARK); disc(x, y, r, '#fff'); disc(x, y, r - 1.2, c); };
  // 목표에 못 미치거나 넘어서 떨어진 자리
  function hit(x, y, r) {
    g.lineCap = 'round';
    for (const [c, n] of [[DARK, 4], [ORANGE, 2]]) { g.strokeStyle = c; g.lineWidth = n; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); }
    g.lineCap = 'butt';
  }
  // 옆에서 본 궤도와 지형. 가로와 세로가 같은 비율이다. 선과 글자를 가리지 않는 구석에 둔다
  let corner = 0;
  function panel(s, r, wall, facts, color, face, busy) {
    const key = [w, hh, d, right].join(); if (sheet.of !== s || sheet.key !== key) sheet = { of: s, key, ...profile(s, r, wall, facts, color, face) };
    const { W, H, pic } = sheet, spots = [[w - right - W - 12, hh - H - 12], [12, hh - H - 12], [w - right - W - 12, top + 12], [12, top + 12]], free = ([x, y]) => busy.every(([p, q, a, b]) => p + a < x || p - a > x + W || q + b < y || q - b > y + H);
    if (!free(spots[corner])) corner = Math.max(0, spots.findIndex(free));
    g.drawImage(pic, ...spots[corner].map((v) => Math.round(v * d) / d), pic.width / d, pic.height / d);
  }
  function profile(s, r, wall, facts, color, face) {
    const W = Math.min(440, w - right - 24), end = Math.max(r.l, s.x), n = Math.min(400, Math.max(40, Math.ceil(end / 5))), xs = Array.from({ length: n + 1 }, (_, i) => end * i / n), land = xs.map(s.ground);
    const low = Math.min(...land), high = Math.max(...land, ...xs.filter((x) => x <= s.x).map(s.y)), k = Math.min((W - 76) / end, (Math.min(300, hh * 0.4 + 20) - 98) / (high - low)), H = Math.max(140, (high - low) * k + 98);
    const x0 = 0, y0 = 0, pic = new OffscreenCanvas(Math.ceil(W * d), Math.ceil(H * d)), main = g, left = x0 + 46 + (W - 62 - end * k) / 2, U = (x) => left + x * k, V = (y) => y0 + H - 32 - (y - low) * k;
    const text = (t, x, y, align, color, bold) => { g.font = `${bold ? 700 : 500} 12px ${face}`; g.textAlign = align; g.lineWidth = 3; g.strokeStyle = DARK; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); };
    g = pic.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.fillStyle = 'rgb(9 13 20 / .9)'; g.beginPath(); g.roundRect(x0, y0, W, H, 6); g.fill(); g.clip();
    // 해발 눈금
    const step = [10, 20, 50, 100, 200].find((v) => v * k >= 24) ?? 500;
    for (let m = Math.ceil((low + s.base) / step) * step; m <= high + s.base; m += step) { const y = V(m - s.base); g.strokeStyle = 'rgb(255 255 255 / .12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 44, y); g.lineTo(x0 + W, y); g.stroke(); text(`${m}m`, x0 + 38, y, 'right', '#a3b7b5'); }
    g.beginPath(); g.moveTo(U(0), y0 + H); xs.forEach((x, i) => g.lineTo(U(x), V(land[i]))); g.lineTo(U(end), y0 + H); g.closePath(); g.fillStyle = '#3d545a'; g.fill();
    // 지형 선: 판 기록이 있는 칸은 흰색, 주변 높이로 메운 칸은 회색
    g.lineWidth = 1.5; g.lineCap = 'round';
    for (const known of [false, true]) { g.beginPath(); xs.forEach((x, i) => { if (i && s.known((x + xs[i - 1]) / 2) === known) { g.moveTo(U(xs[i - 1]), V(land[i - 1])); g.lineTo(U(x), V(land[i])); } }); g.strokeStyle = known ? '#e6efec' : '#82959a'; g.stroke(); }
    g.lineCap = 'butt';
    g.beginPath(); for (let i = 0; i <= 120; i++) { const x = s.x * i / 120; g[i ? 'lineTo' : 'moveTo'](U(x), V(s.y(x))); } g.strokeStyle = color; g.lineWidth = 1.75; g.stroke();
    if (wall) { // 산이 없었다면 갔을 길
      g.setLineDash([4, 5]); g.globalAlpha = 0.6; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = s.x + (r.l - s.x) * i / 40; g[i ? 'lineTo' : 'moveTo'](U(x), V(s.y(x))); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    const miss = Math.abs(s.x - r.l) > 10, mark = (x, y, c) => text(`${Math.round(y + s.base)}m`, U(x), y0 + H - 12, 'center', c, true);
    point(U(0), V(0), 4, BLUE); point(U(r.l), V(r.h), 4, RED); if (miss) hit(U(s.x), V(s.ground(s.x)), 4);
    mark(0, 0, BLUE); if (r.l * k > 40) mark(r.l, r.h, '#ff8a94'); if (miss && s.x * k > 40 && Math.abs(s.x - r.l) * k > 40) mark(s.x, s.ground(s.x), ORANGE);
    text(facts[0], x0 + 12, y0 + 17, 'left', '#edf2ee', true); text(facts[1], x0 + 12, y0 + 36, 'left', miss ? ORANGE : '#edf2ee');
    text('지형: 기록', x0 + W - 44, y0 + 55, 'right', '#e6efec'); text('추정', x0 + W - 12, y0 + 55, 'right', '#82959a');
    g = main; return { W, H, pic };
  }
  return {
    draw,
    // 첫 번째는 내 위치, 두 번째는 목표. 같은 자리를 두 번 누르면 그대로 목표를 기다린다
    tap(p) { p = keep(p); if (aiming && Math.hypot(X(line[0]) - X(p), Y(line[0]) - Y(p)) < 5) return; line = aiming ? [line[0], p] : [p, p]; aiming = !aiming; tell(); paint(); },
    // 마우스는 목표를 고르는 동안 선이 따라온다
    hover(p) { if (aiming && field) { line = [line[0], keep(p)]; paint(); } },
    end() { gone = true; },
  };
}

export function mortar(root, map = READY[0], lost = () => {}) {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? '' });
  const box = el('div', 'mortar'), cv = el('canvas', ''), say = el('p', 'mortar-say');
  cv.setAttribute('aria-label', '박격포 지도'); say.setAttribute('role', 'status'); box.append(cv, say); root.replaceChildren(box);
  const size = MAPS[map][1];
  let pic, aim, cam, w, hh, d;
  const g = cv.getContext('2d'), down = new Map(), X = (p) => (p.x - cam.x) * cam.z + w / 2, Y = (p) => (p.y - cam.y) * cam.z + hh / 2;
  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * w / r.width - w / 2) / cam.z + cam.x, y: ((e.clientY - r.top) * hh / r.height - hh / 2) / cam.z + cam.y }; };

  function open() {
    cam = { x: size / 2, y: size / 2, z: Math.min(w, hh) / size };
    pic = ground(MAPS[map][2], () => paint()); paint();
    aim = aimer(map, { g, say, paint, lost });
  }
  function paint() {
    if (!w) return;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0f1a1d'; g.fillRect(0, 0, w, hh);
    pic?.draw(g, X({ x: 0 }), Y({ y: 0 }), size * cam.z, w, hh, d); aim?.draw({ X, Y, w, hh, d });
  }
  const inside = (z) => Math.max(Math.min(w, hh) / size * 0.8, Math.min(6, z));
  function zoom(f, e) { const a = at(e); cam.z = inside(cam.z * f); const b = at(e); cam.x += a.x - b.x; cam.y += a.y - b.y; paint(); }

  // 휠은 한 칸씩 튀지 않게, 갈 배율(want)까지 가리킨 곳을 붙잡고 이어서 다가간다
  let want = 0, spot, then, frame = 0;
  function glide(now) {
    const left = Math.log(want / cam.z), end = Math.abs(left) < 0.002 || calm.matches;
    zoom(Math.exp(end ? left : left * (1 - Math.exp(-Math.min(50, now - then) / 70))), spot); then = now;
    frame = end ? 0 : requestAnimationFrame(glide);
  }
  const halt = () => { cancelAnimationFrame(frame); frame = 0; };

  // 누르고 떼면 찍기, 끌면 지도 옮기기, 휠·두 손가락 벌리기는 확대
  let tap;
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('wheel', (e) => { e.preventDefault(); want = inside((frame ? want : cam.z) * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018))); spot = { clientX: e.clientX, clientY: e.clientY };
    if (!frame) { then = performance.now(); frame = requestAnimationFrame(glide); } }, { passive: false });
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); halt(); cv.setPointerCapture(e.pointerId); down.set(e.pointerId, e);
    tap = down.size === 1 && !e.button ? e : null; // 두 손가락이나 다른 버튼은 찍지 않는다
  });
  cv.addEventListener('pointermove', (e) => {
    const was = down.get(e.pointerId);
    if (!was) { if (e.pointerType === 'mouse') aim?.hover(at(e)); return; }
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) < 6) return; // 손이 조금 떨린 것은 누른 것으로 본다
    tap = null; cv.style.cursor = 'grabbing';
    const other = [...down].find(([id]) => id !== e.pointerId)?.[1], k = other ? 0.5 : 1, p = at(was), q = at(e);
    cam.x -= (q.x - p.x) * k; cam.y -= (q.y - p.y) * k; down.set(e.pointerId, e);
    if (other) { const far = (o) => Math.hypot(o.clientX - other.clientX, o.clientY - other.clientY); zoom(far(e) / Math.max(1, far(was)), { clientX: (e.clientX + other.clientX) / 2, clientY: (e.clientY + other.clientY) / 2 }); }
    paint();
  });
  const up = (e) => {
    if (!down.delete(e.pointerId)) return;
    if (!down.size) cv.style.cursor = '';
    if (!tap || e.type === 'pointercancel') return;
    tap = null; aim.tap(at(e));
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  const watch = new ResizeObserver(() => {
    const first = !w; w = cv.clientWidth; hh = cv.clientHeight; if (!w) return;
    d = devicePixelRatio || 1; cv.width = Math.round(w * d); cv.height = Math.round(hh * d); first ? open() : paint();
  });
  watch.observe(cv);
  return () => { halt(); watch.disconnect(); aim?.end(); pic?.end(); box.remove(); };
}
