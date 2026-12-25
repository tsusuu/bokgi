// 자기장 생존·승리 확률. 다음 원이 나올 수 있는 자리를 모두 늘어놓고, 실제 판에서 잰 생존율로 평균을 낸다. 화면(DOM)은 쓰지 않는다
// 근거: 8km 맵(에란겔·미라마·태이고·론도) 스쿼드 경쟁전·일반전 248판의 팀 자리 14,968개 (2026-12-22, 다시 맞추는 법은 scripts/odds/README.md)
import MODEL from './win.js';
import { field } from './fast.js';
export const GAMES = 248, WINS = MODEL.games.toLocaleString('ko-KR'), CELLS = 400;
export const RADII = [1921, 1056, 634, 380, 247, 161, 104, 68]; // 페이즈마다 흰 원 반지름(m). 네 맵과 두 모드가 모두 같다
// 생존(다음 원이 다 줄 때까지 한 명이라도 남음)의 로짓: 페이즈, 남은 인원(1~4명), 다음 원까지 거리(다음 원 반지름의 배수, 1.3까지)의 기울기
const BASE = [2.85, 2.91, 2.2, 2.08, 1.85, 1.99, 1.83], MEN = [-2.01, -1.41, -.74, 0], FAR = [0, -.16, -.52, -1.37, -1.12, -1.45, -1.36], DEEP = -.68; // DEEP: 3페이즈부터 다음 원 안쪽 깊이
// 다음 원의 중심 후보. 실제로 지금 원 안에 고르게 나오고(1,681번), 중심이 물인 적은 거의 없다. 경쟁전의 마지막 원만 가운데로 몰린다. wet(x, y): 물인지
export function nexts({ x, y, r }, n, { wet, ranked = true } = {}) {
  const span = (r - RADII[n]) * (n === 7 && ranked ? .44 : 1), all = Array.from({ length: CELLS }, (_, i) => { const d = Math.sqrt((i + .5) / CELLS) * span, a = i * 2.399963; return [x + d * Math.cos(a), y + d * Math.sin(a)]; });
  const dry = wet ? all.filter((c) => !wet(...c)) : all; return dry.length ? dry : all;
}
// 한 자리의 확률. n: 지금 흰 원의 페이즈(1~7), men: 남은 팀원. live: 생존, into: 다음 원에 드는 경우의 수
export function chance([x, y], n, men, next) {
  const r = RADII[n], base = BASE[n - 1] + MEN[Math.min(4, men) - 1], far = FAR[n - 1], deep = n > 2 ? DEEP : 0; let live = 0, into = 0;
  for (const [a, b] of next) { const g = Math.hypot(x - a, y - b) / r - 1; if (g <= 0) into++; live += 1 / (1 + Math.exp(-(base + (g > 0 ? far * Math.min(1.3, g) : deep * g)))); }
  return { live: live / next.length, into, all: next.length };
}
// 자리마다 다른 몫: 건물, 마을, 도로, 비탈, 높이, 지난 교전으로 만든 20m 칸 점수(maps/<맵>_z.webp, 만드는 법은 scripts/odds/cells.py). 점수가 높을수록 1분 안에 쓰러진 사람이 많던 자리
export const LAND = 408, WHY = ['건물', '마을', '쓰러짐 많은 곳', '쓰러짐 적은 곳', '주변보다 높음', '주변보다 낮음', '도로 근처'], WET = 128; // WHY는 why의 비트 차례
export function terrain(buf) {
  if (buf.byteLength !== LAND * LAND * 3) throw new Error('자리 지도 크기가 다름'); const score = new Int8Array(buf, 0, LAND * LAND * 2), why = new Uint8Array(buf, LAND * LAND * 2);
  return { score, why, wet: (x, y) => { const i = Math.floor(x / 20), j = Math.floor(y / 20); return i < 0 || j < 0 || i >= LAND || j >= LAND || (why[j * LAND + i] & WET) > 0; } };
}
// 자리만 보고, 흰 원이 나온 때부터 다음 원이 다 줄 때까지 팀이 살아남을 로짓: 페이즈, 인원, 칸 점수(1~3페이즈, 4페이즈부터). 원이 어디인지는 넣지 않는다
const SPOT = { base: [1.416, 2.136, 1.442, .447, .23, .228, .305], men: [-1.522, -1.078, -.583, 0], land: [-1.487, -.729] };
// 흰 원을 알 때: 원 중심까지 거리(원 반지름의 배수, 2까지)와 다음 원까지 이동할 거리의 기댓값(다음 원 반지름의 배수, 3까지)을 더한다. 1~2페이즈는 멀어도 생존이 줄지 않아 0
const RING = { base: [1.399, 2.144, 1.815, 1.408, 1.462, .861, .92], men: [-1.443, -1.069, -.583, 0], land: [-1.229, -.641], off: [0, 0, -.255, -.771, -.934, 0, 0], move: [0, 0, 0, 0, -.172, -.725, -.735] };
// 다음 원이 나왔을 때 그 안까지 가야 하는 거리의 평균(m)
export const move = ([x, y], n, next) => next.reduce((s, [a, b]) => s + Math.max(0, Math.hypot(x - a, y - b) - RADII[n]), 0) / next.length;
// 칸 점수를 물을 빼고 번지게 한다. wide: 번지는 폭(m). v: 점수(물은 NaN), thick: 둘레에 땅이 얼마나 있나(0~1)
export function smooth(land, late, wide) {
  const step = wide < 100 ? 1 : 2, w = LAND / step, m = step * 20, sum = new Float32Array(w * w), on = new Float32Array(w * w);
  for (let q = 0; q < LAND; q++) for (let p = 0; p < LAND; p++) { const k = q * LAND + p; if (land.why[k] & WET) continue; const o = Math.floor(q / step) * w + Math.floor(p / step); on[o]++; sum[o] += land.score[late * LAND * LAND + k] / 100; }
  const sd = Math.max(.9, wide / m), R = Math.ceil(sd * 2.5), g = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / 2 / sd / sd)), full = (step * g.reduce((c, v) => c + v)) ** 2;
  const blur = (a) => { for (const [go, line] of [[1, w], [w, 1]]) { const b = new Float32Array(w * w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let c = 0; for (let e = Math.max(-R, -i), top = Math.min(R, w - 1 - i); e <= top; e++) c += a[j * line + (i + e) * go] * g[e + R]; b[j * line + i * go] = c; } a = b; } return a; };
  const a = blur(sum), b = blur(on); return { v: a.map((c, k) => (on[k] * 2 >= step * step ? c / b[k] : NaN)), thick: b.map((c) => c / full), w, m };
}
const ends = (s) => { const l = s.filter((c) => !Number.isNaN(c)).sort(); return { lo: l[Math.floor(l.length * .005)], hi: l[Math.floor(l.length * .995)] }; }; // 색의 양 끝. 아주 드문 값은 뺀다
const logistic = (z) => 1 / (1 + Math.exp(-z));
// 맵 전체의 생존 확률을 축구 히트맵처럼 번지게 한다. near: 있으면 좋은 자리를 이 원 안에서만 고른다(색은 그대로). circle: 흰 원. 있으면 원까지의 거리도 넣는다. 물은 NaN
// s: 확률, best: 서로 떨어진 좋은 자리 셋(원 안이 거의 물이면 더 적다), lo·hi: 색의 양 끝, find: 자리의 칸(없으면 -1)
export function heat(n, men, land, { wide = 160, near = null, circle = null } = {}) {
  const late = n > 3 ? 1 : 0, W = circle ? RING : SPOT, base = W.base[n - 1] + W.men[Math.min(4, men) - 1], { v, thick, w, m } = smooth(land, late, wide), at = (k) => [(k % w + .5) * m, (Math.floor(k / w) + .5) * m], best = [], far = near ? near.r * .35 : 1200;
  // 거리의 몫은 중심에서 얼마나 떨어졌는지에만 달려 있어, 원 반지름의 1/20마다 한 번만 계산한다
  const next = circle && nexts({ x: 0, y: 0, r: RADII[n - 1] }, n, { ranked: false }), rings = circle && Array.from({ length: 161 }, (_, i) => RING.off[n - 1] * Math.min(2, i / 20) + RING.move[n - 1] * Math.min(3, move([i / 20 * RADII[n - 1], 0], n, next) / RADII[n]));
  const s = v.map((c, k) => { if (!circle) return logistic(base + W.land[late] * c); const [x, y] = at(k); return logistic(base + W.land[late] * c + rings[Math.min(160, Math.round(Math.hypot(x - circle.x, y - circle.y) / circle.r * 20))]); });
  while (best.length < 3) { let top = -1; for (let k = 0; k < s.length; k++) { if (Number.isNaN(s[k]) || thick[k] < .5 || (top >= 0 && s[k] <= s[top])) continue; const [x, y] = at(k); if ((near && Math.hypot(x - near.x, y - near.y) > near.r) || best.some((o) => Math.hypot(at(o)[0] - x, at(o)[1] - y) < far)) continue; top = k; } if (top < 0) break; best.push(top); } // 둘레 절반이 물인 작은 섬과 물가 끝은 추천하지 않는다
  const inside = circle && near ? s.filter((_, k) => { const [x, y] = at(k); return Math.hypot(x - near.x, y - near.y) <= near.r; }) : []; // 원을 알면 색의 위쪽 끝을 블루존 안에서 잡는다. 안 그러면 원 안이 모두 같은 빨강
  return { s, w, best, at, ...ends(s), ...(inside.some((c) => c >= 0) ? { hi: ends(inside).hi } : {}), find: (x, y) => { const k = Math.floor(y / m) * w + Math.floor(x / m); return x < 0 || y < 0 || x >= w * m || y >= w * m || Number.isNaN(s[k]) ? -1 : k; } };
}
// 축구 히트맵 색: 낮은 곳은 옅은 파랑, 높을수록 초록, 노랑을 거쳐 진한 빨강. 지도가 비치게 옅다. 칸마다 한 점만 찍고, 늘일 때 브라우저가 부드럽게 잇는다
// mid를 주면 그 값이 투명하고, 더 좋으면 노랑에서 빨강, 더 나쁘면 초록에서 파랑으로 멀어질수록 진하다
const RAMP = [[30, 70, 220], [20, 170, 210], [50, 190, 70], [250, 220, 40], [230, 30, 24]];
function shade(v, lo, hi, mid) {
  const t = Math.max(0, Math.min(1, mid === undefined ? (v - lo) / (hi - lo || 1) : .5 + (v - mid) / (Math.max(hi - mid, mid - lo) || 1) / 2)), i = Math.min(3, Math.floor(t * 4));
  return [...RAMP[i].map((x, j) => x + (RAMP[i + 1][j] - x) * (t * 4 - i)), mid === undefined ? 40 + 65 * Math.min(1, t * 1.4) : 115 * Math.min(1, Math.max(0, Math.abs(t - .5) * 2 - .06) * 1.8)];
}
// 범례 막대의 CSS 색: 왼쪽 끝이 lo, 가운데가 mid, 오른쪽 끝이 hi. 지도에 칠한 색 그대로이고, 작은 막대라 두 배로 진하다
export const bar = (lo, hi, mid) => `linear-gradient(90deg, ${Array.from({ length: 17 }, (_, i) => { const k = i / 8 - 1, [r, g, b, a] = shade(mid + (k < 0 ? mid - lo : hi - mid) * k, lo, hi, mid); return `rgb(${r.toFixed()} ${g.toFixed()} ${b.toFixed()} / ${Math.min(1, a / 127).toFixed(2)})`; }).join(', ')})`;
const sheet = (w) => { const c = globalThis.document ? document.createElement('canvas') : new OffscreenCanvas(w, w); c.width = c.height = w; return c; }; // Worker(heat.js)에는 document가 없다
export function tint({ s, w }, lo, hi, mid) {
  const c = sheet(w), g = c.getContext('2d'), d = g.createImageData(w, w);
  s.forEach((v, k) => { if (!Number.isNaN(v)) d.data.set(shade(v, lo, hi, mid), k * 4); });
  g.putImageData(d, 0, 0); return c;
}
// 한 자리가 다음 원에 들 비율. next: nexts의 후보
export const share = ([x, y], n, next) => next.filter(([a, b]) => Math.hypot(x - a, y - b) <= RADII[n]).length / next.length;
// 근거와 조건이 같은 판인지. 솔로·듀오, 작은 맵, 이벤트는 확률을 내지 않는다
export const fair = (m) => /^squad/.test(m.mode) && ['competitive', 'official'].includes(m.type) && Math.abs((m.circles[0]?.r ?? 0) - RADII[0]) <= 3;
// 승리 확률의 점수(로짓)는 모두 이 함수가 낸다. 가중치는 win.js: 층이 하나면 곧은 식, 여럿이면 신경망(사이마다 음수를 0으로), nets가 여럿이면 평균. 쌓인 판으로 새로 배우면 win.js만 바뀐다
// v: 값의 이름과 수(뜻은 scripts/odds/README.md, 배우는 쪽은 scripts/odds/values.py). inputs의 `이름@1-4`는 그 페이즈에만, `이름@5-`는 5페이즈부터 값을 넣고 나머지는 0이다
const ready = new Map();
function compile(model) {
  const inputs = model.inputs.map((s) => { const [k, at] = s.split('@'), [a, b] = at ? at.split('-') : ['1', '']; return { k, lo: +a, hi: at && b === undefined ? +a : +(b || 99) }; });
  const nets = model.nets.map(({ mean: m, std, layers }) => ({ m, std, layers: layers.map(({ w, b }) => ({ w: Float64Array.from(w.flat()), b: Float64Array.from(b), out: new Float64Array(b.length) })) }));
  if (nets.some((n) => n.layers[0].w.length !== inputs.length * n.layers[0].b.length)) throw new Error('승리 확률 가중치의 크기가 다름'); return { inputs, nets, x: new Float64Array(inputs.length) };
}
const compiled = (model) => { if (!ready.has(model)) ready.set(model, compile(model)); return ready.get(model); };
export function score(model, v, n) {
  const { inputs, nets, x } = compiled(model); let sum = 0;
  for (let i = 0; i < x.length; i++) { const { k, lo, hi } = inputs[i]; x[i] = n < lo || n > hi ? 0 : v[k]; }
  for (const { m, std, layers } of nets) {
    let a = x; layers.forEach(({ w, b, out }, l) => { const c = b.length; out.set(b); for (let i = 0; i < a.length; i++) { const u = l ? Math.max(0, a[i]) : m ? (a[i] - m[i]) / std[i] : a[i]; if (u) for (let j = 0; j < c; j++) out[j] += u * w[i * c + j]; } a = out; }); sum += a[0];
  }
  return sum / nets.length;
}
// 확률을 올린 까닭: 옮기기 전의 값으로 하나씩 되돌렸을 때 점수가 얼마나 떨어지는지. 큰 차례
const CAUSE = { circle: ['off'], foes: ['near', 'mid'], land: ['land'], hold: ['hold'], lone: ['lone', 'bare'] };
const causes = (model, was, now, n) => { const top = score(model, now, n), gain = Object.fromEntries(Object.entries(CAUSE).map(([q, l]) => [q, top - score(model, { ...now, ...Object.fromEntries(l.filter((k) => k in was).map((k) => [k, was[k]])) }, n)])); return Object.keys(gain).filter((q) => gain[q] > .03).sort((p, q) => gain[q] - gain[p]); };
const crew = (k) => ({ men1: k === 1 ? 1 : 0, men2: k === 2 ? 1 : 0, men3: k === 3 ? 1 : 0 });
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const scoreAt = (land, late, p) => land.score[late * LAND * LAND + Math.max(0, Math.min(LAND - 1, Math.floor(p.y / 20))) * LAND + Math.max(0, Math.min(LAND - 1, Math.floor(p.x / 20)))] / 100;
const away = (c, x, y) => Math.min(2, Math.hypot(x - c.x, y - c.y) / c.r), turfed = (part) => Math.log(part + .01); // 흰 원 중심까지(반지름의 배수, 2까지), 차지한 땅의 로그
const DOTS = Array.from({ length: 240 }, (_, i) => { const d = Math.sqrt((i + .5) / 240), a = i * 2.399963; return [d * Math.cos(a), d * Math.sin(a)]; });
// 가장 외딴 팀원: { i, gap(가장 가까운 팀원까지 m) }. 세 명 이상일 때만 본다. 100m부터 200m까지 승률이 차츰 떨어진다(3페이즈부터 0.6~0.7배쯤)
export function loner(at) {
  if (at.length < 3) return null;
  return at.map((p, i) => ({ i, gap: Math.min(...at.flatMap((q, j) => (j === i ? [] : [Math.hypot(p.x - q.x, p.y - q.y)]))) })).reduce((a, b) => (b.gap > a.gap ? b : a));
}
const apart = (at) => Math.max(0, Math.min(1, ((loner(at)?.gap ?? 0) - 100) / 100));
// 팀을 가까운 사람끼리 모두 이었을 때 가장 긴 선(m). 추천은 100m(지금 더 벌어져 있으면 그만큼)를 넘기지 않아, 뒤와 옆의 적에게 서로 도울 수 있게 한다
const chain = (at) => { const rest = at.slice(1), on = at.slice(0, 1); let long = 0; while (rest.length) { let low = Infinity, k = 0; rest.forEach((p, i) => { for (const q of on) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < low) { low = d; k = i; } } }); long = Math.max(long, low); on.push(...rest.splice(k, 1)); } return long; };
const joined = (at, value) => { const most = Math.max(100, chain(at)); return (l) => (chain(l) > most + 1e-6 ? 0 : value(l)); };
const alone = (l, p) => l.every((q) => q === p || (q.x - p.x) ** 2 + (q.y - p.y) ** 2 >= 10000);
// 모든 팀의 자리를 재서 값 v, e(이길 몫), win, x·y(가운데), hold(땅)를 채운다. own: 자리와 상관없는 값
function weigh(o, teams, land) {
  const all = teams.flatMap((x, k) => x.l.map((p) => ({ x: p.x, y: p.y, k }))), held = new Array(teams.length).fill(0), late = o.n > 3 ? 1 : 0;
  for (const [a, b] of DOTS) { const x = o.b.x + a * o.b.r, y = o.b.y + b * o.b.r; let low = Infinity, who = 0; for (const p of all) { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < low) { low = d; who = p.k; } } held[who]++; }
  let sum = 0; const out = teams.map((t, k) => {
    let near = 0, mid = 0, open = 0; for (const q of t.l) { let a = 0, b = 0, by = false; for (const p of all) { if (p.k === k) continue; const d = (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y); if (d < 22500) a++; else if (d < 160000) b++; by ||= d < 40000; } if (by && alone(t.l, q)) open += 1 / t.l.length; near += Math.log1p(a) / t.l.length; mid += Math.log1p(b) / t.l.length; }
    const v = { ...t, x: mean(t.l.map((p) => p.x)), y: mean(t.l.map((p) => p.y)), hold: held[k] / DOTS.length };
    v.v = { ...t.own, near, mid, bare: open, lone: apart(t.l), off: away(o.c, v.x, v.y), hold: turfed(v.hold), land: land ? mean(t.l.map((p) => scoreAt(land, late, p))) : 0 };
    sum += v.e = Math.exp(score(MODEL.replay, v.v, o.n)); return v;
  });
  for (const x of out) x.win = x.e / sum; return { teams: out, all: sum };
}
// 한 순간의 모든 팀 [{ id, win, x, y, l(자리마다 i는 사람) }]과 히트맵에 쓸 값. land가 없으면 지형 몫만 뺀다. 첫 원이 나오기 전에는 null
export function rivals(m, t, land) {
  const n = m.phase(t)?.n, z = n && fair(m) && m.zone(t); if (!z) return null;
  const c = z.w ?? m.circles[n - 1], o = { n, c, b: z.b ?? c }, kills = new Map(); for (const k of m.kills) { if (k[0] > t) break; if (m.foe(k[1], k[3])) kills.set(m.team[k[1]], (kills.get(m.team[k[1]]) ?? 0) + 1); }
  const teams = m.teams.flatMap(({ id, members }) => { const live = members.filter((i) => m.alive(i, t)), l = live.flatMap((i) => { const p = m.pos(i, t); return p ? [{ i, x: p.x, y: p.y, hp: p.hp, down: m.down(i, t) }] : []; }); return l.length ? [{ id, l, own: { ...crew(l.length), hp: mean(l.map((p) => p.hp)) / 100, down: live.filter((i) => m.down(i, t)).length, kills: Math.log1p(kills.get(id) ?? 0) } }] : []; });
  const left = teams.reduce((a, x) => a + x.l.length, 0); for (const x of teams) Object.assign(x.own, { phase: n, teams: Math.log(teams.length), left: Math.log(left) });
  return Object.assign(o, weigh(o, teams, land));
}
// 고른 자리를 누가 맡을지: 한 명씩 고르면 서로 엇갈려 멀리 갈 수 있다. 확률은 누가 서든 같으니, 움직인 거리의 제곱을 더한 값이 가장 작게 나눈다(고르게 짧고 길이 엇갈리지 않음). 기절한 사람은 제자리
// suit(사람, 자리): 그 사람에게 맡기면 좋은 만큼(0~1). 1이면 200m 걷는 것과 맞바꾼다
function swap(at, to, reach, suit) {
  const up = at.flatMap((p, i) => (p.down ? [] : [i])), far = (i, j) => { const d = Math.hypot(at[i].x - to[j].x, at[i].y - to[j].y); return d > reach + .001 ? Infinity : d * d - (suit ? suit(at[i], to[j]) * 40000 : 0); }; let low = Infinity, best = up;
  const deal = (l, sum) => { if (sum === Infinity) return; if (l.length === up.length) { if (sum < low - 1e-6) { low = sum; best = l; } return; } for (const j of up) if (!l.includes(j)) deal([...l, j], sum + far(up[l.length], j)); };
  deal([], 0); return at.map((p, i) => { const k = up.indexOf(i); return k < 0 ? to[i] : { ...p, x: to[best[k]].x, y: to[best[k]].y }; });
}
// 더 나은 포지션 찾기: 한 명씩 돌아가며 reach(m) 안의 자리로 옮겨 보고 value(자리들)가 오르면 옮긴다. 멀리 갈수록 조금 깎아, 별 차이가 없으면 가만히 있는다. ok(x, y, p): 갈 수 있는 자리인지
export function search(at, value, reach, ok, suit) {
  const to = at.map((p) => ({ ...p })), rate = (v) => Math.log(v / Math.max(1e-9, 1 - v)), cost = (p, q) => .1 * Math.hypot(p.x - q.x, p.y - q.y) / reach; let best = rate(value(to)), paid = 0;
  for (let round = 0; round < 2; round++) for (let i = 0; i < to.length; i++) {
    if (at[i].down) continue; const was = to[i], rest = paid - cost(at[i], was); let top = best - paid, pick = null;
    for (const d of [0, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6, 1]) for (let a = 0; a < (d ? 12 : 1); a++) { const x = at[i].x + d * reach * Math.cos(a * Math.PI / 6), y = at[i].y + d * reach * Math.sin(a * Math.PI / 6); if (d && !ok(x, y, at[i])) continue; to[i] = { ...at[i], x, y }; const v = rate(value(to)), n = v - rest - cost(at[i], to[i]); if (n > top + 1e-9) { top = n; pick = { p: to[i], v }; } }
    to[i] = pick?.p ?? was; if (pick) { best = pick.v; paid = rest + cost(at[i], pick.p); }
  }
  return swap(at, to, reach, suit);
}
const inside = (c, land) => (x, y, p) => !land?.wet(x, y) && (!c || Math.hypot(x - c.x, y - c.y) <= Math.max(c.r, Math.hypot(p.x - c.x, p.y - c.y))); // 물과 블루존 밖으로는 권하지 않는다
// 땅의 굴곡으로 적에게 드러나는 정도: 400m 안의 적(가까울수록 무겁게) 중 볼 수 있는 몫. high: 높이 지도(mortar.js). 건물, 바위, 나무는 모른다
// risk: 볼 수 있는 적이 많고 가까울수록 1에 가까운 위험. seen: 앉아 있을 때, hide: 15m 안에서 가장 덜 보이는 자리, peek: 15m 안에서 가장 잘 내다보이는 자리. 1분 안에 쓰러질 로짓이 SEEN*seen + HIDE*hide만큼 높았다(248판, scripts/odds/seen.py)
// 사방이 트인 것만으로는 위험하지 않아, 적을 모르는 캡처에는 쓰지 않는다
const SEEN = .13, HIDE = .29, STEPS = Array.from({ length: 8 }, (_, k) => [15 * Math.cos(k * Math.PI / 4), 15 * Math.sin(k * Math.PI / 4)]);
export function sight(high, foes) {
  const eyes = foes.map((f) => ({ x: f.x, y: f.y, z: high.height(f) + 1.6 })), done = new Map(), q = { x: 0, y: 0 };
  const look = (x, y, body) => {
    const z = high.height({ x, y }) + body; let all = 0, see = 0;
    for (const f of eyes) {
      const d = Math.hypot(f.x - x, f.y - y); if (d >= 400) continue; const w = 1 / (1 + d / 100); all += w; let open = true;
      for (let k = 1; k < 28 && open; k++) { const u = k / 28; if (u * d < 8 || (1 - u) * d < 8) continue; q.x = f.x + (x - f.x) * u; q.y = f.y + (y - f.y) * u; open = high.height(q) < f.z + (z - f.z) * u; }
      if (open) see += w;
    }
    return [all ? see / all : 0, see];
  };
  return ({ x, y }) => { const key = `${x},${y}`; if (!done.has(key)) { const [seen, eyes] = look(x, y, .9), round = STEPS.map(([a, b]) => look(x + a, y + b, 1.6)[0]); done.set(key, { seen, risk: eyes / (1 + eyes), hide: Math.min(seen, ...round), peek: Math.max(seen, ...round) }); } return done.get(key); };
}
// 복기: 적들이 그대로일 때 이 팀이 200m 안에서 어떻게 섰다면 더 높았을지. { was, now(옮긴 뒤의 팀), why: 확률을 올린 몫이 큰 차례 }
// 전술 아이템(review.js의 tactics)이 위험한 자리에서 얼마나 든든한지, 0~1. 영서가 정한 규칙이고 기록에서 배운 값은 아니다: 연막 네 개면 1(M79는 두 개로 침), 방패와 긴급엄폐는 하나에 0.5
export const armed = (k) => Math.min(1, (k.smoke + k.m79 * 2) / 4 + (k.shield + k.cover) / 2);
// kit(i): 그 사람의 전술 아이템. 위험한 자리일수록 든든한 사람이 맡는다
export function better(o, team, land, high, kit) {
  const k = o.teams.findIndex((x) => x.id === team), was = o.teams[k]; if (!was || o.teams.length < 2) return null;
  const at = (l) => weigh(o, o.teams.map((x, j) => (j === k ? { ...x, l } : x)), land).teams[k], see = high && sight(high, o.teams.flatMap((x, j) => (j === k ? [] : x.l.filter((p) => !p.down)))), risk = (l) => (see ? mean(l.map((p) => { const v = see(p); return SEEN * v.seen + HIDE * v.hide; })) : 0), fits = inside(o.b, land), bag = {};
  // 드러나는 만큼 깎고, 15m 안에 숨을 곳이 지금보다 못한 자리(셋 중 하나까지는 봐준다)와 적이 있어도 내다볼 수 없는 자리(절벽 아래)로는 권하지 않는다
  // 비탈이 0.3(17도쯤)보다 가파른 자리도 뺀다. 실제로 사람들은 거의 그보다 완만한 곳에 서 있었다
  const steep = (x, y) => Math.hypot(high.height({ x: x + 10, y }) - high.height({ x: x - 10, y }), high.height({ x, y: y + 10 }) - high.height({ x, y: y - 10 })) / 20;
  const cover = (x, y, p) => { if (steep(x, y) > Math.max(.3, steep(p.x, p.y))) return false; const a = see({ x, y }), b = see(p); return a.hide <= Math.max(1 / 3, b.hide) && a.peek >= Math.min(1 / 3, b.peek); };
  const now = at(search(was.l, joined(was.l, (l) => { const w = at(l).win; return logistic(Math.log(w / (1 - w)) - risk(l)); }), Math.min(200, o.c.r), (x, y, p) => fits(x, y, p) && (!see || cover(x, y, p)), see && kit && ((p, q) => see(q).risk * (bag[p.i] ??= armed(kit(p.i))))));
  // guard: 추천 위치에서 250m 안의 적 팀을 누가 맡는지. 가장 가까운 우리 팀원 i, 그 거리 d, 100m 안에서 돕는 인원 help, 적이 더 많으면 few. 수가 부족한 팀부터, 가까운 차례
  const guard = o.teams.flatMap((x, j) => { if (j === k) return []; const [d, p] = now.l.flatMap((p) => x.l.map((q) => [Math.hypot(p.x - q.x, p.y - q.y), p])).reduce((a, b) => (b[0] < a[0] ? b : a)); const help = now.l.filter((q) => q !== p && !q.down && Math.hypot(p.x - q.x, p.y - q.y) < 100).length, men = x.l.filter((q) => !q.down).length; return d < 250 && men ? [{ id: x.id, men, i: p.i, d, help, few: men > help + 1 }] : []; }).sort((a, b) => b.few - a.few || a.d - b.d);
  const hot = see && now.l.filter((p) => !p.down).sort((p, q) => see(q).risk - see(p).risk)[0]; // 추천 위치 중 가장 위험한 자리를 맡은 사람
  return { was, now, guard, hot: hot && { i: hot.i, risk: see(hot).risk }, seen: see && [was.l, now.l].map((l) => ({ part: mean(l.map((p) => see(p).seen)), safe: l.filter((p) => see(p).hide <= 1 / 3).length })), why: causes(MODEL.replay, was.v, now.v, o.n) };
}
// 우리가 차지한 땅의 그림: 블루존 안에서 우리가 가장 가까운 칸을 칠한다. { x, y, side, img }
export function turf(o, team, rgb) {
  const w = 96, c = sheet(w), g = c.getContext('2d'), side = o.b.r * 2, all = o.teams.flatMap((x) => x.l.map((p) => ({ x: p.x, y: p.y, us: x.id === team }))), x0 = o.b.x - o.b.r, y0 = o.b.y - o.b.r; g.fillStyle = rgb;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + .5) * side / w, y = y0 + (j + .5) * side / w; if (Math.hypot(x - o.b.x, y - o.b.y) > o.b.r) continue; let low = Infinity, us = false; for (const p of all) { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < low) { low = d; us = p.us; } } if (us) g.fillRect(i, j, 1, 1); }
  return { x: x0, y: y0, side, img: c };
}
export const BETTER = { circle: '흰 원 중심에 가까움', foes: '가까운 적 감소', land: '덜 쓰러지는 지형', hold: '차지한 땅 증가', lone: '팀원 간격 감소' };
export const good = (land, n, p) => scoreAt(land, n > 3 ? 1 : 0, p) < 0; // 유리한 자리: 실제 판에서 보통보다 덜 쓰러지던 칸
// 지금 적들이 그대로일 때 이 팀이 그 자리에 있었다면 이길 확률. at(x, y): 그 자리 하나의 확률. 물과 맵 밖은 NaN. 나머지는 winMap이 쓴다
export function winAt(o, team, land) {
  const me = o.teams.find((x) => x.id === team); if (!me) return null; const rest = o.all - me.e, foes = o.teams.flatMap((x) => (x === me ? [] : x.l)), form = me.l.map((p) => [p.x - me.x, p.y - me.y]), dots = MODEL.replay.inputs.some((s) => s === 'hold' || (s.startsWith('hold@') && o.n >= parseInt(s.slice(5), 10))) ? DOTS.map(([a, b]) => { const x = o.b.x + a * o.b.r, y = o.b.y + b * o.b.r; return [x, y, foes.reduce((v, p) => Math.min(v, (p.x - x) ** 2 + (p.y - y) ** 2), Infinity)]; }) : [], far = o.b.r + Math.sqrt(dots.reduce((v, d) => Math.max(v, d[2]), 0)) + form.reduce((v, p) => Math.max(v, Math.hypot(...p)), 0), flat = Float64Array.from(dots.flat()), legs = Float64Array.from(form.flat()), solo = me.l.filter((p) => alone(me.l, p)).map((p) => [p.x - me.x, p.y - me.y]), v1 = { ...me.v }, late = o.n > 3 ? 1 : 0, soft = land && ((land.soft ??= [])[late] ??= smooth(land, late, 60));
  const at = (x, y) => {
    let near = 0, any = 0, v = 0; if (soft) { v = x < 0 || y < 0 || x >= soft.w * soft.m || y >= soft.w * soft.m ? NaN : soft.v[Math.floor(y / soft.m) * soft.w + Math.floor(x / soft.m)]; if (Number.isNaN(v)) return NaN; }
    for (const p of foes) { const dx = p.x - x, dy = p.y - y, q = dx * dx + dy * dy; if (q > 202500) continue; const d = Math.sqrt(q); any += Math.min(1, (450 - d) / 100); near += Math.max(0, Math.min(1, (180 - d) / 60)); }
    let hold = 0; if (Math.hypot(x - o.b.x, y - o.b.y) < far) for (let i = 0; i < flat.length; i += 3) for (let j = 0; j < legs.length; j += 2) { const a = x + legs[j] - flat[i], b = y + legs[j + 1] - flat[i + 1]; if (a * a + b * b < flat[i + 2]) { hold++; break; } }
    const open = solo.reduce((s, [p, q]) => s + (foes.some((f) => (f.x - x - p) ** 2 + (f.y - y - q) ** 2 < 40000) ? 1 : 0), 0);
    v1.bare = open / me.l.length; v1.hold = turfed(hold / DOTS.length); v1.off = away(o.c, x, y); v1.near = Math.log1p(near); v1.mid = Math.log1p(Math.max(0, any - near)); v1.land = v; const e = Math.exp(score(MODEL.replay, v1, o.n)); return e / (e + rest);
  };
  return { at, me, rest, foes, form, dots, far, flat, legs, solo, soft };
}
// 히트맵: winAt을 맵 전체(size m)와, 흰 원 둘레를 더 잘게 나눈 것. 적의 수는 거리에 따라 서서히 세어 색에 금이 생기지 않게 한다
// best: 블루존 안에서 가장 높은 자리(둘레 절반이 물인 작은 섬과 물가 끝은 뺀다)
export function winMap(o, team, size, land, fine = 102) { // fine: 한 변의 칸 수. 재생 중에는 성기게 해 느린 PC의 부담을 줄인다
  const base = winAt(o, team, land); if (!base) return null; const { at, me, rest, foes, form, dots, far, flat, legs, solo, soft } = base;
  // 칸을 모두 채우는 일은 WebAssembly(web/rust/src/win.rs)가 하고, 못 쓰면 at으로 한 칸씩 한다. 가중치는 그때그때 넘겨 win.js만 바꾸면 된다
  const MOVES = ['', 'near', 'mid', 'bare', 'land', 'off', 'hold'], { inputs, nets: all } = compiled(MODEL.replay), used = inputs.map(({ lo, hi }) => o.n >= lo && o.n <= hi), kind = inputs.map(({ k }, i) => (used[i] ? Math.max(0, MOVES.indexOf(k)) : 0)), plain = inputs.map(({ k }, i) => (used[i] ? me.v[k] : 0));
  const nets = [all.length, ...all.flatMap(({ m, std, layers }) => [m ? 1 : 0, ...(m ? [...m, ...std] : []), layers.length, ...layers.flatMap(({ w, b }) => [b.length, ...w, ...b])])];
  const grid = (x0, y0, side, w) => {
    const fast = field([x0, y0, side, o.b.x, o.b.y, far, o.c.x, o.c.y, o.c.r, rest, me.l.length, soft?.w ?? 0, soft?.m ?? 0, ...foes.flatMap((p) => [p.x, p.y]), ...flat, ...legs, ...solo.flat(), ...plain, ...kind, ...nets], [foes.length, dots.length, form.length, solo.length, kind.length, nets.length], soft?.v, w); if (fast) return { s: fast, w, x: x0, y: y0, side };
    const s = new Float32Array(w * w), step = side / w; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) s[j * w + i] = at(x0 + (i + .5) * step, y0 + (j + .5) * step);
    return { s, w, x: x0, y: y0, side };
  };
  const parts = [grid(0, 0, size, fine)], half = o.c.r * 2.5; if (half * 3 < size) parts.push(grid(o.c.x - half, o.c.y - half, half * 2, fine));
  let best = null; for (const { s, w, x, y, side } of parts) for (let k = 0; k < s.length; k++) if (s[k] > (best?.v ?? 0)) { const a = x + (k % w + .5) * side / w, b = y + (Math.floor(k / w) + .5) * side / w; if (Math.hypot(a - o.b.x, b - o.b.y) <= o.b.r && (!soft || soft.thick[Math.floor(b / soft.m) * soft.w + Math.floor(a / soft.m)] >= .5)) best = { x: a, y: b, v: s[k] }; }
  const usual = parts[0].s.filter((v) => !Number.isNaN(v)).sort(); return { parts, at, best, mid: usual[usual.length >> 1], ...ends(Float32Array.from(parts.flatMap((p) => [...p.s]))) }; // mid: 맵의 보통 자리. 적도 원도 멀어 견줄 것이 없는 곳이 이 값이다
}
// 캡처의 승리 확률: 적의 자리는 모르고 남은 사람 수(left, 우리 포함), 우리 인원과 자리, 지형, 원만 안다. circle이 없으면 그 페이즈의 보통 거리(usual)로 본다
const USUAL = [1.21, 1.16, .9, .94, .96];
export const CROWD = [56, 47, 41, 34, 24, 16, 11]; // 페이즈마다 남은 사람 수의 가운데 값
const shot = ({ n, men, left, circle, land }, l) => ({ ...crew(men), share: Math.log(men / left), left: Math.log(left), phase: n, off: circle ? away(circle, mean(l.map((p) => p.x)), mean(l.map((p) => p.y))) : USUAL[Math.min(5, n) - 1], land: mean(l.map((p) => scoreAt(land, n > 3 ? 1 : 0, p))), lone: apart(l) });
export const guess = (o) => (o.left <= o.men ? 1 : logistic(score(MODEL.shot, shot(o, o.at), o.n))); // o: { n, men, left, at: [{ x, y }], circle, land }
// 캡처: 200m 안에서 어떻게 서면 더 높은지. 적을 모르니 원, 지형, 외딴 팀원만 본다
export function advise(o, area) {
  if (o.left <= o.men) return null; const at = search(o.at, joined(o.at, (l) => guess({ ...o, at: l })), Math.min(200, o.circle?.r ?? 200), inside(area, o.land));
  return { at, was: guess(o), win: guess({ ...o, at }), why: causes(MODEL.shot, shot(o, o.at), shot(o, at), o.n) };
}
// 복기: 페이즈마다 흰 원이 다 줄고 다음 원이 나올 때 한 팀의 생존·승리 확률
export function* outlook(m, team, land) {
  if (!fair(m)) return [];
  const out = []; for (const [i, c] of m.circles.slice(0, 7).entries()) { yield; out.push(...phase(c, i)); } return out;
  function phase(c, i) {
    const t = m.circles[i + 1]?.t; if (!t || Math.abs(c.r - RADII[i]) > 3) return []; const o = rivals(m, t, land), me = o?.teams.find((x) => x.id === team);
    return me ? [{ n: c.n, t, win: me.win, teams: o.teams.length, ...chance([me.x, me.y], c.n, me.l.length, nexts(c, c.n, { wet: land?.wet, ranked: m.type === 'competitive' })) }] : [];
  }
}

// 승률 급락: 20초 사이에 승리 확률이 가장 많이 떨어진 순간 n개(서로 1분 넘게 떨어짐) [{ t, from, to }], 시간순. 5초마다 잰다
export function* plunges(m, team, land, n = 3) {
  if (!fair(m)) return []; const l = [], out = [];
  for (let t = m.circles[0].t; t <= m.end; t += 50) { yield; const o = rivals(m, t, land); if (!o) continue; const me = o.teams.find((x) => x.id === team); l.push([t, me?.win ?? 0]); if (!me) break; }
  const falls = l.map(([t, from], i) => ({ t, from, to: Math.min(...l.slice(i, i + 5).map((x) => x[1])) })).filter((x) => x.from - x.to >= .02).sort((a, b) => b.from - b.to - (a.from - a.to));
  for (const x of falls) if (out.length < n && out.every((o) => Math.abs(o.t - x.t) > 600)) out.push(x);
  return out.sort((a, b) => a.t - b.t);
}
