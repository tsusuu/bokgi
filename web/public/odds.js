// 자기장 생존·승리 확률. 다음 원이 나올 수 있는 자리를 모두 늘어놓고, 실제 판에서 잰 생존율로 평균을 낸다. 화면(DOM)은 쓰지 않는다
// 근거: 8km 맵(에란겔·미라마·태이고·론도) 스쿼드 경쟁전·일반전 248판의 팀 자리 14,968개 (2026-12-22, 다시 맞추는 법은 scripts/odds/README.md)
export const GAMES = 248, CELLS = 400;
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
export const LAND = 408, WHY = ['건물', '큰 마을', '교전 잦던 곳', '교전 적던 곳', '높은 곳', '낮은 곳', '도로 근처'], WET = 128; // WHY는 why의 비트 차례
export function terrain(buf) {
  if (buf.byteLength !== LAND * LAND * 3) throw new Error('자리 지도 크기가 다름'); const score = new Int8Array(buf, 0, LAND * LAND * 2), why = new Uint8Array(buf, LAND * LAND * 2);
  return { score, why, wet: (x, y) => { const i = Math.floor(x / 20), j = Math.floor(y / 20); return i < 0 || j < 0 || i >= LAND || j >= LAND || (why[j * LAND + i] & WET) > 0; } };
}
// 자리만 보고, 흰 원이 나온 때부터 다음 원이 다 줄 때까지 팀이 살아남을 로짓: 페이즈, 인원, 칸 점수(1~3페이즈, 4페이즈부터). 원이 어디인지는 넣지 않는다
const SPOT = { base: [1.416, 2.136, 1.442, .447, .23, .228, .305], men: [-1.522, -1.078, -.583, 0], land: [-1.487, -.729] };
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
// 맵 전체의 생존 확률을 축구 히트맵처럼 번지게 한다. near: 있으면 좋은 자리를 이 원 안에서만 고른다(색은 그대로). 물은 NaN
// s: 확률, best: 서로 떨어진 좋은 자리 셋(원 안이 거의 물이면 더 적다), lo·hi: 색의 양 끝, find: 자리의 칸(없으면 -1)
export function heat(n, men, land, { wide = 160, near = null } = {}) {
  const late = n > 3 ? 1 : 0, base = SPOT.base[n - 1] + SPOT.men[Math.min(4, men) - 1], { v, thick, w, m } = smooth(land, late, wide), s = v.map((c) => logistic(base + SPOT.land[late] * c)), at = (k) => [(k % w + .5) * m, (Math.floor(k / w) + .5) * m], best = [], far = near ? near.r * .35 : 1200;
  while (best.length < 3) { let top = -1; for (let k = 0; k < s.length; k++) { if (Number.isNaN(s[k]) || thick[k] < .5 || (top >= 0 && s[k] <= s[top])) continue; const [x, y] = at(k); if ((near && Math.hypot(x - near.x, y - near.y) > near.r) || best.some((o) => Math.hypot(at(o)[0] - x, at(o)[1] - y) < far)) continue; top = k; } if (top < 0) break; best.push(top); } // 둘레 절반이 물인 작은 섬과 물가 끝은 추천하지 않는다
  return { s, w, best, at, ...ends(s), find: (x, y) => { const k = Math.floor(y / m) * w + Math.floor(x / m); return x < 0 || y < 0 || x >= w * m || y >= w * m || Number.isNaN(s[k]) ? -1 : k; } };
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
export function tint({ s, w }, lo, hi, mid) {
  const c = document.createElement('canvas'), g = (c.width = c.height = w, c.getContext('2d')), d = g.createImageData(w, w);
  s.forEach((v, k) => { if (!Number.isNaN(v)) d.data.set(shade(v, lo, hi, mid), k * 4); });
  g.putImageData(d, 0, 0); return c;
}
// 한 자리가 다음 원에 들 비율. next: nexts의 후보
export const share = ([x, y], n, next) => next.filter(([a, b]) => Math.hypot(x - a, y - b) <= RADII[n]).length / next.length;
// 근거와 조건이 같은 판인지. 솔로·듀오, 작은 맵, 이벤트는 확률을 내지 않는다
export const fair = (m) => /^squad/.test(m.mode) && ['competitive', 'official'].includes(m.type) && Math.abs((m.circles[0]?.r ?? 0) - RADII[0]) <= 3;
// 리플레이의 승리 확률: 그 순간 살아 있는 팀을 서로 견준다. 앞은 1~4페이즈, 뒤는 5페이즈부터. men: 남은 인원, OFF: 흰 원 중심까지 거리(반지름의 배수, 2까지)의 몫으로 1, 2, 3, 4, 5페이즈부터(초반에는 작지만 있다), hp: 평균 체력, down: 기절, near·mid: 150m, 400m 안의 적, land: 칸 점수, wide: 팀이 퍼진 거리(100m). 만드는 법은 scripts/odds/win.py
const OFF = [-.211, -.393, -.853, -.847, -.833], REPLAY = [{ men: [-1.948, -1.513, -.949, 0], hp: .554, down: -.268, kills: .163, near: -.411, mid: -.2, land: -.113, wide: -.156 }, { men: [-2.491, -1.817, -.902, 0], hp: .969, down: -.292, kills: .253, near: -.441, mid: -.183, land: -.107, wide: -.16 }];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, spreadOf = (l, x, y) => Math.min(200, Math.sqrt(mean(l.map((p) => (p.x - x) ** 2 + (p.y - y) ** 2)))) / 100;
const scoreAt = (land, late, p) => land.score[late * LAND * LAND + Math.max(0, Math.min(LAND - 1, Math.floor(p.y / 20))) * LAND + Math.max(0, Math.min(LAND - 1, Math.floor(p.x / 20)))] / 100;
const placed = (o, x, y, near, mid, land) => OFF[Math.min(5, o.n) - 1] * Math.min(2, Math.hypot(x - o.c.x, y - o.c.y) / o.c.r) + o.w.near * Math.log1p(near) + o.w.mid * Math.log1p(mid) + o.w.land * land;
// 한 순간의 모든 팀 [{ id, win, x, y }]과 히트맵에 쓸 값. land가 없으면 지형 몫만 뺀다. 첫 원이 나오기 전에는 null
export function rivals(m, t, land) {
  const n = m.phase(t)?.n, z = n && fair(m) && m.zone(t); if (!z) return null;
  const o = { n, c: z.w ?? m.circles[n - 1], w: REPLAY[n > 4 ? 1 : 0] }, kills = new Map(); for (const k of m.kills) { if (k[0] > t) break; if (m.foe(k[1], k[3])) kills.set(m.team[k[1]], (kills.get(m.team[k[1]]) ?? 0) + 1); }
  o.teams = m.teams.flatMap(({ id, members }) => { const live = members.filter((i) => m.alive(i, t)), l = live.map((i) => m.pos(i, t)).filter(Boolean); return l.length ? [{ id, l, x: mean(l.map((p) => p.x)), y: mean(l.map((p) => p.y)), own: o.w.men[Math.min(4, l.length) - 1] + o.w.hp * mean(l.map((p) => p.hp)) / 100 + o.w.down * live.filter((i) => m.down(i, t)).length + o.w.kills * Math.log1p(kills.get(id) ?? 0) }] : []; });
  let all = 0; for (const x of o.teams) {
    let near = 0, mid = 0; for (const y of o.teams) if (y !== x) for (const p of y.l) { const d = Math.hypot(p.x - x.x, p.y - x.y); if (d < 150) near++; else if (d < 400) mid++; }
    x.own += o.w.wide * spreadOf(x.l, x.x, x.y); all += x.e = Math.exp(x.own + placed(o, x.x, x.y, near, mid, land ? mean(x.l.map((p) => scoreAt(land, n > 3 ? 1 : 0, p))) : 0));
  }
  for (const x of o.teams) x.win = x.e / all; return Object.assign(o, { all });
}
// 히트맵: 지금 적들이 그대로일 때 이 팀이 그 자리에 있었다면 이길 확률. 맵 전체(size m)와, 흰 원 둘레를 더 잘게 나눈 것. 적의 수는 거리에 따라 서서히 세어 색에 금이 생기지 않게 한다
// at(x, y): 그 자리 하나의 확률. 물과 맵 밖은 NaN. best: 가장 높은 자리(둘레 절반이 물인 작은 섬과 물가 끝은 뺀다)
export function winMap(o, team, size, land) {
  const me = o.teams.find((x) => x.id === team); if (!me) return null; const rest = o.all - me.e, foes = o.teams.flatMap((x) => (x === me ? [] : x.l)), late = o.n > 3 ? 1 : 0, soft = land && ((land.soft ??= [])[late] ??= smooth(land, late, 60));
  const at = (x, y) => {
    let near = 0, any = 0, v = 0; if (soft) { v = x < 0 || y < 0 || x >= soft.w * soft.m || y >= soft.w * soft.m ? NaN : soft.v[Math.floor(y / soft.m) * soft.w + Math.floor(x / soft.m)]; if (Number.isNaN(v)) return NaN; }
    for (const p of foes) { const dx = p.x - x, dy = p.y - y, q = dx * dx + dy * dy; if (q > 202500) continue; const d = Math.sqrt(q); any += Math.min(1, (450 - d) / 100); near += Math.max(0, Math.min(1, (180 - d) / 60)); }
    const e = Math.exp(me.own + placed(o, x, y, near, Math.max(0, any - near), v)); return e / (e + rest);
  };
  const grid = (x0, y0, side, w) => {
    const s = new Float32Array(w * w), step = side / w; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) s[j * w + i] = at(x0 + (i + .5) * step, y0 + (j + .5) * step);
    return { s, w, x: x0, y: y0, side };
  };
  const parts = [grid(0, 0, size, 102)], half = o.c.r * 2.5; if (half * 3 < size) parts.push(grid(o.c.x - half, o.c.y - half, half * 2, 102));
  let best = null; for (const { s, w, x, y, side } of parts) for (let k = 0; k < s.length; k++) if (s[k] > (best?.v ?? 0)) { const a = x + (k % w + .5) * side / w, b = y + (Math.floor(k / w) + .5) * side / w; if (!soft || soft.thick[Math.floor(b / soft.m) * soft.w + Math.floor(a / soft.m)] >= .5) best = { x: a, y: b, v: s[k] }; }
  const usual = parts[0].s.filter((v) => !Number.isNaN(v)).sort(); return { parts, at, best, mid: usual[usual.length >> 1], ...ends(Float32Array.from(parts.flatMap((p) => [...p.s]))) }; // mid: 맵의 보통 자리. 적도 원도 멀어 견줄 것이 없는 곳이 이 값이다
}
// 캡처의 승리 확률: 적의 자리는 모르고 남은 사람 수(left, 우리 포함), 우리 인원과 자리, 지형, 원만 안다. circle이 없으면 그 페이즈의 보통 거리(usual)로 본다
const SHOT = { base: 1.343, share: 2.073, left: .526, men: [-.108, -.649, -.478, 0], off: [-.182, -.286, -.462, -.567, -.661], usual: [1.21, 1.16, .9, .94, .96], part: [{ land: -.185, wide: -.14 }, { land: -.148, wide: .088 }] };
export const CROWD = [56, 47, 41, 34, 24, 16, 11]; // 페이즈마다 남은 사람 수의 가운데 값
export function guess({ n, men, left, at, circle, land }) {
  if (left <= men) return 1; const k = Math.min(5, n) - 1, w = SHOT.part[n > 4 ? 1 : 0], l = at.map(([x, y]) => ({ x, y })), x = mean(l.map((p) => p.x)), y = mean(l.map((p) => p.y));
  return logistic(SHOT.base + SHOT.share * Math.log(men / left) + SHOT.left * Math.log(left) + SHOT.men[Math.min(4, men) - 1] + SHOT.off[k] * (circle ? Math.min(2, Math.hypot(x - circle.x, y - circle.y) / circle.r) : SHOT.usual[k]) + w.land * mean(l.map((p) => scoreAt(land, n > 3 ? 1 : 0, p))) + w.wide * spreadOf(l, x, y));
}
// 복기: 페이즈마다 흰 원이 다 줄고 다음 원이 나올 때 한 팀의 생존·승리 확률
export function outlook(m, team, land) {
  if (!fair(m)) return [];
  return m.circles.slice(0, 7).flatMap((c, i) => {
    const t = m.circles[i + 1]?.t; if (!t || Math.abs(c.r - RADII[i]) > 3) return []; const o = rivals(m, t, land), me = o?.teams.find((x) => x.id === team);
    return me ? [{ n: c.n, t, win: me.win, teams: o.teams.length, ...chance([me.x, me.y], c.n, me.l.length, nexts(c, c.n, { wet: land?.wet, ranked: m.type === 'competitive' })) }] : [];
  });
}
