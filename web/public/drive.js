// 땅 위 찻길: 물을 피하고 도로·들판·비탈의 속도를 따져 가장 빠른 길과, 차가 있는 자리에 내려 몰고 가는 시간. 화면(DOM)과 서버는 쓰지 않는다
// 맵을 늘리려면 높이 지도와 도로 지도(heightmap/), 차 자리(spots.js)를 더한다
import { FAR, MID, jump } from './flight.js';

// 차마다 평지에서 잘 모는 사람(빠른 10%)의 속도 [도로, 들판] km/h. 공개 판 300개의 운전 3만 6천 번, 11만 구간 (2026-12-22)
// coupe(쿠페 RB)는 경쟁전·일반전 1,325판의 1만 5천 구간. 같은 방법으로 다시 잰 다시아·UAZ와의 비로 맞췄다 (2026-12-25)
// foot는 맨손 달리기 초속 6.3m
export const SPEED = { dacia: [118, 103], uaz: [111, 103], mirado: [134, 84], pickup: [111, 84], pony: [124, 108], blanc: [111, 103], coupe: [134, 115], foot: [22.7, 22.7] };
export const GRADE = [.1, .2, .3, .45, .7, 1], SLOW = [1, .95, .9, .87, .81, .6, .14]; // 기울기(높이 차/거리)마다 평지 속도의 몇 배인지
// 차 옆 40m 안에 내린 602번이 타기까지 걸린 초 [빠른 10%, 평균, 표준편차]
export const BOARD = [.5, 2.2, 1.3];
// 멈추지 않고 달린 운전이 위 속도로 계산한 시간보다 늦는 초(출발, 가속, 내리기). 공개 판 299개의 운전 14,324번, 위치 간격 3~4초 (2026-12-22)
// late: 계산한 시간 at초마다 늦는 초. car: 차마다 [더할 초, 50초마다 더할 초]. mix: 길마다 더할 초
// shortcut: 70초 넘는 운전은 467번뿐이라 3초까지 어긋난다. 판을 더 모으면 다시 잰다
export const RIDE = {
  at: [0, 2, 4, 7, 12, 20, 40, 90, 140], sd: [1.28, 1.34, 1.82, 2.35, 3.35, 4.68, 7.24, 10.75, 12.77],
  fast: { late: [4.74, 5.08, 5.95, 6.4, 6.1, 5.06, 2.16, -4.29, -6.09], car: { dacia: [0, 0], uaz: [-0.87, 4.26], blanc: [-0.63, 1.21], mirado: [-0.74, 1.24], pickup: [-1.22, 3.67], pony: [-0.01, 1.42], coupe: [-0.6, 1.8] }, mix: [2.0, 9.08, 5.12, 0.21, -0.26, -0.86] }, // 빠른 10%
  mean: { late: [6.91, 6.91, 8.15, 9.15, 10.25, 10.48, 10.26, 7.97, 8.1], car: { dacia: [0, 0], uaz: [-1.15, 4.8], blanc: [-0.56, 2.19], mirado: [-0.63, 2.84], pickup: [-1.42, 4.33], pony: [-0.61, 1.59], coupe: [-1.5, 4.7] }, mix: [3.4, 10.25, 5.43, -0.19, -0.22, -0.31] },
};
// 티어마다 [평균, 표준편차]가 전체의 몇 배인지. 빠른 10%에도 평균의 배수를 쓴다(따로 잴 만큼 많지 않다). 낙하는 티어 차이가 0.5초 안이라 나누지 않는다
// shortcut: 점수를 아는 사람의 운전이 적어(플래티넘 14번, 크리스탈 16번) 전체 값 30번을 섞었다. 티어마다 100번쯤 모이면 다시 잰다
export const TIERS = { 플래티넘: [1.05, 1.06], 크리스탈: [1.01, .94] };
// 차 자리 at에서 목표까지. way: roads(). 길이 없으면 null
export function driving(way, at, car, tier) {
  const ride = way.time(at); if (ride === Infinity) return null;
  const { road, up } = way.mix(at), q = Math.min(ride, RIDE.at.at(-1)), i = Math.max(1, RIDE.at.findIndex((v) => v >= q)), w = (q - RIDE.at[i - 1]) / (RIDE.at[i] - RIDE.at[i - 1]), on = (l) => l[i - 1] + (l[i] - l[i - 1]) * w, u = q / 50, half = road * (1 - road) * 4, more = ride / (q || 1); // more: 잰 끝(140초)을 넘으면 같은 비율로 늘인다
  const late = ({ late: l, car: c, mix: m }) => (on(l) + c[car][0] + c[car][1] * u + ((road - .5) * m[0] + up * m[1] + half * m[2]) * u + road * m[3] + half * m[4] + up * m[5]) * more, [m, s] = TIERS[tier] ?? [1, 1];
  return { fast: BOARD[0] + (ride + late(RIDE.fast)) * m, drive: BOARD[1] + (ride + late(RIDE.mean)) * m, sd: Math.hypot(BOARD[2], on(RIDE.sd) * more * s) };
}

// 칸마다 10m를 지나는 시간(1/100초), 못 가는 물은 0. height(칸)은 해수면부터 m, road는 한 칸 1비트
export function pace(height, road, n, cell, [fast, slow]) {
  const out = new Uint16Array(n * n), h = Float32Array.from(out, (_, k) => height(k));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x; if (h[k] <= 0) continue;
    const l = Math.max(0, x - 2), r = Math.min(n - 1, x + 2), u = Math.max(0, y - 2), d = Math.min(n - 1, y + 2);
    const tilt = Math.hypot((h[y * n + r] - h[y * n + l]) / ((r - l) * cell), (h[d * n + x] - h[u * n + x]) / ((d - u) * cell)), i = GRADE.findIndex((g) => tilt < g), g = i < 0 ? GRADE.length : i;
    out[k] = Math.round(cell * 360 / ((road[k >> 3] >> (7 - (k & 7)) & 1 ? fast : slow) * SLOW[g]));
  }
  return out;
}

// 목표에서 거꾸로 퍼지며 가장 빠른 길을 잰다. n은 한 변 칸 수, side는 맵 한 변(m), 좌표는 m. land: { height(칸), road }는 mix에만 쓴다
export function roads(cross, n, side, goal, land) {
  const cell = side / n, of = (p) => { const [x, y] = p.map((v) => Math.max(0, Math.min(n - 1, Math.floor(v / cell)))); return y * n + x; }, cost = new Int32Array(n * n).fill(1e9), from = new Int32Array(n * n).fill(-1), start = of(goal), wave = [[start]];
  const near = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]; cost[start] = 0;
  for (let k = 0; k < wave.length; k++) { for (const c of wave[k] ?? []) { if (cost[c] !== k) continue; const x = c % n, y = (c - x) / n; for (const [a, b, l] of near) { const X = x + a, Y = y + b, j = Y * n + X; if (X < 0 || Y < 0 || X >= n || Y >= n || !cross[j]) continue; const v = k + Math.round(cross[j] * l); if (v < cost[j]) { cost[j] = v; from[j] = c; (wave[v] ??= []).push(j); } } } wave[k] = null; }
  return {
    time: (p) => { const c = cost[of(p)]; return c < 1e9 ? c / 100 : Infinity; }, // 초. 땅으로 이어지지 않으면 Infinity
    // 그 길에서 도로인 칸과, 한 칸에 1m 넘게 오르내리는 칸의 비율
    mix(p) { let c = of(p), steps = 0, road = 0, up = 0; for (let to; (to = from[c]) >= 0; c = to) { steps++; road += land.road[c >> 3] >> (7 - (c & 7)) & 1; if (Math.abs(land.height(c) - land.height(to)) > 1) up++; } return { road: road / (steps || 1), up: up / (steps || 1) }; },
    path(p) { const out = [p]; for (let c = from[of(p)]; c >= 0 && c !== start; c = from[c]) out.push([(c % n + .5) * cell, (Math.floor(c / n) + .5) * cell]); return thin([...out, goal], cell * 2); },
  };
}
// 계단처럼 꺾인 길을 off(m) 안에서 곧게 편다
function thin(l, off) {
  if (l.length < 3) return l;
  const [a, b] = [l[0], l.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); let top = 0, at = 0;
  for (let i = 1; i < l.length - 1; i++) { const d = len ? Math.abs((l[i][0] - a[0]) * dy - (l[i][1] - a[1]) * dx) / len : Math.hypot(l[i][0] - a[0], l[i][1] - a[1]); if (d > top) { top = d; at = i; } }
  return top <= off ? [a, b] : [...thin(l.slice(0, at + 1), off).slice(0, -1), ...thin(l.slice(at), off)];
}
export const long = (path) => path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - path[i][0], q[1] - path[i][1]), 0);

// 이어서 하는 두 일의 상위 10%: 둘 다 상위 10%일 일은 드물어, 저마다 상위 50%보다 빠른 만큼을 제곱해 더한다
const both = (go, next, fast) => { const mid = go.hold + go.chute - MID; return mid + next - Math.hypot(mid - go.fast, next - fast); };
// 차 자리에 내려 몰고 가는 가장 빠른 방법. spots: [{ at: [x, y], cars: [차] }], ways: { 차: roads() }. 어느 차가 나올지 모르는 자리는 평균으로 본다. t는 jump와 같은 때부터 잰다
export function byCar(line, spots, ways, tier, land) {
  let best = null;
  for (const spot of spots) {
    const each = spot.cars.map((c) => driving(ways[c], spot.at, c, tier)); if (each.includes(null)) continue;
    const go = jump(line, spot.at, land); if (!go) continue;
    const mean = (k) => each.reduce((n, e) => n + e[k], 0) / each.length, drive = mean('drive'), t = go.t + drive;
    if (!best || t < best.t) best = { spot, go, drive, t, fast: both(go, drive, mean('fast')), sd: Math.hypot(go.sd, mean('sd')) };
  }
  if (best) { best.path = ways[best.spot.cars[0]].path(best.spot.at); best.far = long(best.path); }
  return best;
}
// 바로 닿지 못하는 곳: 갈 수 있는 데까지 날아가 내려서 달린다. way: 달리는 속도로 잰 roads(). 달리기의 편차 10%는 어림이다
export function onFoot([a, b], to, way, land) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((to[0] - a[0]) * dx + (to[1] - a[1]) * dy) / (dx * dx + dy * dy))), p = [a[0] + dx * k, a[1] + dy * k], d = Math.hypot(to[0] - p[0], to[1] - p[1]); let best = null;
  for (let far = 1200; far < FAR && far < d; far += 100) {
    const at = [0, 1].map((i) => p[i] + (to[i] - p[i]) * far / d), run = way.time(at), go = run < Infinity && jump([a, b], at, land);
    if (go && (!best || go.t + run < best.t)) best = { at, go, run, t: go.t + run, fast: both(go, run, run * .87), sd: Math.hypot(go.sd, run * .1) };
  }
  if (best) { best.path = way.path(best.at); best.far = long(best.path); }
  return best;
}
