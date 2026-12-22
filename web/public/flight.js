// 낙하지점: 게임 지도 캡처에서 맵과 비행기 경로를 읽고, 목표에 가장 빨리 닿는 뛰어내릴 곳을 구한다. 화면(DOM)은 쓰지 않는다
// 낙하 궤적 계산. 공개 판 300개 2만 2천 번의 낙하 위치에서 잰 움직임 (2026-12-22)
// 자유낙하: 처음 2.2초는 거의 수직으로 75m 떨어지고, 그 뒤로는 방향과 상관없이 늘 초속 65m. 수평으로는 가장 눕혀도 45.6m(화면 속도 167)
export const AIR = 65, LEVEL = 45.6, LAG = 2.2, DIP = 75, SKY = 1504, PLANE = 142.5, SKIES = { 미라마: 1517 }; // SKIES: 땅 높이가 다르게 재진 맵. SKY: 비행기 높이(높이 지도 기준 m), PLANE: 비행기 속도(m/s)
export const OPEN = 205, SPARE = 90, SLIP = 40; // 낙하산이 저절로 펴지는 높이(바로 아래 땅에서 m), 낙하산으로 갈 몫으로 남기는 거리(m), Shift를 바로 누르면 떨어지던 힘으로 더 내려가는 높이(m)
// 낙하산에서 누른 키마다 [내려가는 속도, 수평 속도] m/s. 키는 기록에 없어, 속도가 몰린 자리와 공식 안내(Shift는 빠른 하강, Ctrl은 활공)로 추정했다. 모두 W를 누른 채
export const KEYS = { shift: [14.2, 12.2], w: [6.9, 13.7], ctrl: [3.05, 13.2] };
// 높이 high에서 낙하산으로 left만큼 가는 가장 빠른 키 순서 [[키, 초]]. 못 닿으면 null
export function steer(left, high) {
  const { shift, w, ctrl } = KEYS, down = Math.max(0, high - SLIP) / shift[0] + .6;
  if (left <= down * shift[1]) return [['shift', down]];
  // 두 키를 a초, b초 눌러 높이와 거리를 함께 맞춘다
  for (const [p, q, keys] of [[w, shift, ['w', 'shift']], [ctrl, w, ['ctrl', 'w']]]) {
    const a = (left * q[0] - high * q[1]) / (p[1] * q[0] - p[0] * q[1]), b = (high - a * p[0]) / q[0];
    if (b >= 0) return a <= 0 ? [['shift', left / shift[1]]] : [[keys[0], a], [keys[1], b]];
  }
  return null;
}
// 실제 사람이 위 계산보다 늦는 시간: [거리 m, 가장 빠른 10%, 평균, 표준편차(초)]. 거리는 뛴 곳까지이고, 낙하산으로 SPARE보다 멀리 가면 1200 + 그 거리다. 3배 편차 밖(돌아다닌 사람)은 뺐다
export const LATE = [[186, 0.84, 3.29, 2.73], [303, 1.04, 4.12, 3.33], [408, 0.92, 3.76, 3.1], [503, 1.01, 3.69, 2.84], [605, 0.74, 3.28, 2.59], [704, 0.68, 2.83, 2.3], [800, 0.79, 2.96, 2.3], [903, 1.03, 3.14, 2.25], [1004, 1.12, 2.63, 1.83], [1085, 1.05, 2.72, 2.06], [1160, 0.94, 3.49, 2.84], [1224, 0.9, 3.88, 3.0], [1266, 1.09, 4.7, 3.14], [1292, 1.13, 3.92, 2.98], [1319, 3.02, 5.54, 2.85], [1340, 3.22, 5.75, 2.63], [1363, 2.38, 5.43, 3.34], [1385, 1.04, 4.16, 3.28], [1416, -0.67, 2.95, 3.56], [1443, -0.59, 3.05, 3.25], [1480, 0.37, 3.55, 3.39], [1524, 0.68, 3.34, 2.75], [1574, 0.85, 3.2, 2.6], [1627, 0.5, 2.79, 2.34], [1691, 0.11, 2.89, 2.85], [1762, -0.37, 2.44, 2.97], [1842, -0.34, 3.16, 3.32], [1984, -0.18, 3.8, 3.81]], HILL = 1.11; // HILL: 목적지가 해발 100m를 넘으면 평균이 이만큼 더 늦다(60m부터 차츰)
const late = (d, left, k) => { const g = left > SPARE + 1 ? 1200 + left : d; const i = LATE.findIndex(([x]) => x >= g); if (i < 1) return LATE.at(i)[k]; const a = LATE[i - 1], b = LATE[i]; return a[k] + (b[k] - a[k]) * (g - a[0]) / (b[0] - a[0]); };
// 수평으로 d만큼 떨어진 곳까지의 가장 빠른 낙하. ground(x): 뛴 곳에서 x만큼 간 자리의 땅 높이(m). 못 닿으면 null
export function drop(d, ground, sky = SKY) {
  const end = ground(d), top = sky - DIP, aim = Math.max(0, d - SPARE), deep = top - ground(aim) - OPEN, long = Math.hypot(aim, deep), across = Math.min(LEVEL / AIR, aim / long), down = Math.sqrt(1 - across * across);
  // 가는 길에 산이 있으면 그 위에서 먼저 펴진다
  let s = 0; const above = (v) => top - down * v - ground(across * v) - OPEN;
  for (let gap = above(0), next; ; s += 20, gap = next) { next = above(s + 20); if (next <= 0) { s += 20 * gap / (gap - next); break; } }
  const x = across * s, z = top - down * s, left = Math.max(0, d - x), high = z - end, keys = high > 0 && steer(left, high);
  if (!keys) return null;
  for (let u = 20; u < left - 20; u += 20) if (z - u * KEYS.ctrl[0] / KEYS.ctrl[1] < ground(x + u)) return null; // 가장 멀리 가는 활공으로도 산을 넘지 못한다
  const hold = LAG + s / AIR, chute = keys.reduce((n, [, t]) => n + t, 0), slow = late(d, left, 2) + HILL * Math.min(1, Math.max(0, (end - 60) / 40)); return { quick: hold + chute + late(d, left, 1), t: hold + chute + slow, sd: late(d, left, 3), hold, chute: chute + slow, glide: left, keys: keys.length > 1 ? keys.filter(([, t]) => t >= 1) : keys, open: z, speed: Math.round(down * AIR * 3.6) };
}
export const MID = .55; // 상위 50%(가운데 사람)는 평균보다 이만큼(초) 빠르다. 실제 낙하 21,968번, 거리마다 .35~.78 (2026-12-22)
export const FAR = 2100; // 평지에서 닿는 끝(m)
// 표준정규분포표: 평균이 gap초 늦고 표준편차가 a, b인 상대보다 먼저 닿을 확률(0~1)
export function sooner(gap, a, b) {
  const z = gap / Math.hypot(a, b), t = 1 / (1 + .2316419 * Math.abs(z)), tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}
// path: [시작, 끝], 좌표는 m. land: { at(x, y): 땅 높이, sky }, 없으면 평지. 못 닿으면 null. 자리는 가장 빠른 10%의 시간으로 고르고, 걸리는 시간 t는 평균이다. room: 1초 안쪽으로만 늦는 구간의 두 끝
export function jump([a, b], to, land) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]); let best = null; const all = [];
  for (let s = 0; s <= len; s += 10) {
    const x = a[0] + (b[0] - a[0]) * s / len, y = a[1] + (b[1] - a[1]) * s / len, d = Math.hypot(to[0] - x, to[1] - y);
    if (d > FAR || (best && s / PLANE + d / AIR > best.quick + 1)) continue;
    const ground = land ? (v) => land.at(x + (to[0] - x) * v / (d || 1), y + (to[1] - y) * v / (d || 1)) : () => 0, g = drop(d, ground, land?.sky);
    if (g) all.push([x, y, s / PLANE + g.quick]);
    if (g && (!best || s / PLANE + g.quick < best.quick)) best = { x, y, d, ...g, ground, fast: g.quick, quick: s / PLANE + g.quick, t: s / PLANE + g.t };
  }
  if (best) { const ok = all.filter((p) => p[2] <= best.quick + 1); best.room = [ok[0], ok.at(-1)].map((p) => p.slice(0, 2)); }
  return best;
}

// 경로의 일부만 알아도 되게, 두 점을 지나는 직선을 지도(0~1) 끝까지 늘인다. ends로 늘일 쪽을 고른다
export function extend([a, b], ends = [true, true]) {
  const d = [b[0] - a[0], b[1] - a[1]]; let from = -Infinity, to = Infinity;
  for (const i of [0, 1]) if (d[i]) { const u = -a[i] / d[i], v = (1 - a[i]) / d[i]; from = Math.max(from, Math.min(u, v)); to = Math.min(to, Math.max(u, v)); }
  const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t]; return Number.isFinite(from) ? [ends[0] ? at(from) : a, ends[1] ? at(to) : b] : [a, b];
}
// 회색조 n×n으로 줄인다(넓이 평균). img: { data, w, h }(RGBA), [x, y, side]: 잘라 볼 정사각형
export function shrink({ data, w, h }, [x0, y0, side], n) {
  const out = new Float32Array(n * n), step = side / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const xa = Math.max(0, Math.floor(x0 + i * step)), xb = Math.min(w, Math.max(xa + 1, Math.floor(x0 + (i + 1) * step))), ya = Math.max(0, Math.floor(y0 + j * step)), yb = Math.min(h, Math.max(ya + 1, Math.floor(y0 + (j + 1) * step)));
    let s = 0, c = 0; for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const k = (y * w + x) * 4; s += data[k] * .3 + data[k + 1] * .59 + data[k + 2] * .11; c++; }
    out[j * n + i] = c ? s / c : 0;
  }
  return out;
}
// 닮은 정도(-1~1). 맵 밖 칸은 빼고, 절반 넘게 밖이면 0
function like(shot, n, at) {
  let c = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = at(i, j); if (q < 0) continue; const p = shot[j * n + i]; c++; a += p; b += q; aa += p * p; bb += q * q; ab += p * q; }
  if (c < n * n * .6) return 0;
  const va = aa - a * a / c, vb = bb - b * b / c; return va > c && vb > c ? (ab - a * b / c) / Math.sqrt(va * vb) : 0;
}
// 캡처 가운데 정사각형이 어느 맵의 어디인지. maps: { 이름: { data, w, h } } → { map, x, y, v(맵 한 변을 1로 본 위치와 크기), score }
export function locate(shot, maps) {
  const side = Math.min(shot.w, shot.h), square = [(shot.w - side) / 2, (shot.h - side) / 2, side], n = 24, small = shrink(shot, square, n), m = 80, fine = shrink(shot, square, m), grey = {}; let best = null;
  for (const [most, least] of [[1.12, .93], [.93, .15]]) { // 보통은 지도를 확대하지 않으니 먼저 보고, 확실하면 그친다
  const found = [];
  for (const [map, img] of Object.entries(maps)) for (let v = most; v > least; v /= 1.07) {
    const N = Math.round(n / v), ref = shrink(img, [0, 0, img.w], N), lo = Math.min(0, N - n) - 1, hi = Math.max(0, N - n) + 1;
    for (let y = lo; y <= hi; y++) for (let x = lo; x <= hi; x++) {
      const score = like(small, n, (i, j) => { const a = i + x, b = j + y; return a < 0 || b < 0 || a >= N || b >= N ? -1 : ref[b * N + a]; });
      if (score > .3) found.push({ map, x: x / N, y: y / N, v: n / N, score });
    }
  }
  found.sort((a, b) => b.score - a.score);
  for (const f of found.filter((f, i) => i < 12 || (i < 400 && !found.slice(0, i).some((g) => g.map === f.map)))) {
    const M = 320, ref = grey[f.map] ??= shrink(maps[f.map], [0, 0, maps[f.map].w], M);
    const rate = ({ x, y, v }) => like(fine, m, (i, j) => { const a = (x + (i + .5) / m * v) * M - .5, b = (y + (j + .5) / m * v) * M - .5, p = Math.floor(a), q = Math.floor(b); if (p < 0 || q < 0 || p > M - 2 || q > M - 2) return -1; const u = a - p, w = b - q, k = q * M + p; return (ref[k] * (1 - u) + ref[k + 1] * u) * (1 - w) + (ref[k + M] * (1 - u) + ref[k + M + 1] * u) * w; });
    let now = { ...f, score: rate(f) };
    for (let d = f.v / 24; d > f.v / 3000; d /= 2) for (let go = true; go;) {
      go = false;
      for (const [dx, dy, dv] of [[d, 0, 0], [-d, 0, 0], [0, d, 0], [0, -d, 0], [-d / 2, -d / 2, d], [d / 2, d / 2, -d]]) { const t = { ...now, x: now.x + dx, y: now.y + dy, v: now.v + dv }; t.score = rate(t); if (t.score > now.score + 1e-6) { now = t; go = true; } }
    }
    if (!best || now.score > best.score) best = now;
  }
  if (best?.score > .75) break;
  }
  return best && best.score > .55 ? best : null;
}

// 캡처에서 맵에 없는 것: light(밝은 정도), near(둘레 평균), on(1 밝은 것, 2 붉은 것)
function extra(shot, map, n) {
  const N = n * n, fit = [0, 1, 2].map((c) => { let a = 0, b = 0, aa = 0, ab = 0, k = 0; for (let i = c; i < N * 4; i += 28) { const p = map[i], q = shot[i]; k++; a += p; b += q; aa += p * p; ab += p * q; } const g = Math.max(.2, (ab - a * b / k) / Math.max(1, aa - a * a / k)); return [g, (b - g * a) / k]; });
  // 맵에 없는 밝은 것(1)과 붉은 것(2). 둘레 평균보다 튀는 것만 남긴다
  const light = new Float32Array(N), red = new Float32Array(N), on = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const d = [0, 1, 2].map((c) => shot[i * 4 + c] - fit[c][0] * map[i * 4 + c] - fit[c][1]); light[i] = Math.min(...d); red[i] = d[0] - Math.max(d[1], d[2]); }
  const inside = (i, d) => map[(i + d) * 4 + 3] && map[(i + d * n) * 4 + 3]; // 맵 밖(창 테두리)은 보지 않는다
  const near = around(light, n, 20), warm = around(red, n, 20);
  for (let i = 0; i < N; i++) on[i] = !(inside(i, -4) && inside(i, 4)) ? 0 : light[i] - near[i] > 20 ? 1 : red[i] - warm[i] > 26 ? 2 : 0;
  return { light, near, on };
}
// 비행기 경로. shot과 map은 같은 자리를 담은 n×n RGBA. 돌려주는 값은 [시작, 끝](0~1)과 방향을 읽었는지(sure)
// 경로는 흰 동그라미에서 흰 세모까지 곧은 선. 이륙 전에는 흰색·빨간색이 번갈아 나오고, 지나간 뒤에는 흰색이다
export function route(shot, map, n) {
  const N = n * n, { light, near, on } = extra(shot, map, n);
  // 허프 변환으로 곧은 선 후보를 찾는다
  const A = 720, R = Math.ceil(n * 1.5), votes = new Uint16Array(A * R * 2), cos = Array.from({ length: A }, (_, t) => Math.cos(t * Math.PI / A)), sin = Array.from({ length: A }, (_, t) => Math.sin(t * Math.PI / A));
  for (let i = 0; i < N; i++) if (on[i]) { const x = i % n, y = (i - x) / n; for (let t = 0; t < A; t++) votes[t * R * 2 + Math.round(x * cos[t] + y * sin[t]) + R]++; }
  const hit = (x, y) => { const p = Math.round(x), q = Math.round(y); return p < 0 || q < 0 || p >= n || q >= n ? 0 : on[q * n + p]; };
  const order = Array.from({ length: A }, (_, t) => { let k = 0; for (let r = 0; r < R * 2; r++) if (votes[t * R * 2 + r] > votes[t * R * 2 + k]) k = r; return k; });
  let best = null;
  for (let turn = 0; turn < 60; turn++) {
    let t = 0; for (let i = 1; i < A; i++) if (votes[i * R * 2 + order[i]] > votes[t * R * 2 + order[t]]) t = i;
    const rho = order[t] - R; if (votes[t * R * 2 + order[t]] < n * .08) break;
    for (let a = -2; a <= 2; a++) { const w = (t + a + A) % A, q = (t + a < 0 || t + a >= A ? -rho : rho) + R; for (let r = -3; r <= 3; r++) if (votes[w * R * 2 + q + r]) votes[w * R * 2 + q + r] = 0; let k = 0; for (let r = 0; r < R * 2; r++) if (votes[w * R * 2 + r] > votes[w * R * 2 + k]) k = r; order[w] = k; }
    // 선을 따라가며 이어진 정도(sum)와 양옆 두께(half)를 잰다
    const ux = -sin[t], uy = cos[t], ox = rho * cos[t], oy = rho * sin[t], T = R * 2, half = new Uint8Array(T), sum = new Uint16Array(T + 1), white = new Uint16Array(T + 1), at = (s) => [(ox + ux * (s - R)) / n, (oy + uy * (s - R)) / n];
    for (let s = 0; s < T; s++) {
      const x = ox + ux * (s - R), y = oy + uy * (s - R); let v = 0; for (let w = -1.5; w <= 1.5; w += .5) v ||= hit(x + uy * w, y - ux * w); sum[s + 1] = sum[s] + (v ? 1 : 0); white[s + 1] = white[s] + (v === 1 ? 1 : 0);
      const side = (e) => { let w = 0; while (w < 14 && hit(x + e * uy * w, y - e * ux * w) === 1) w++; return w; }; half[s] = Math.min(side(1), side(-1));
    }
    // 양 끝 표식: 줄보다 두껍고 짧은 덩어리
    const knots = []; for (let s = 0; s < T; s++) if (half[s] > 3) { let e = s; while (half[e + 1] > 2) e++; let b = s; while (half[b - 1] > 2) b--; if (e - b > 5 && e - b < 34 && Math.max(...half.subarray(b, e + 1)) < 13) knots.push([b, e]); s = e; }
    // 이어진 칸은 +1, 끊긴 칸은 -1.5. 표식이 글자에 가려 안 보이면 가장 잘 이어진 토막의 끝을 쓴다
    const worth = (a, b) => { const on = sum[b] - sum[a]; return on - 1.5 * (b - a - on); };
    let run = 0, from = 0, top = [0, 0, 0]; for (let s = 0; s < T; s++) { run += sum[s + 1] > sum[s] ? 1 : -1.5; if (run <= 0) { run = 0; from = s + 1; } else if (run > top[2]) top = [from, s, run]; }
    const ends = [...knots, [top[0], top[0]], [top[1], top[1]]];
    for (const p of ends) for (const q of ends) {
      if (q[1] - p[0] < n * .15 || white[q[1]] - white[p[0]] < (sum[q[1]] - sum[p[0]]) * .35) continue; // 붉은색만 이어지면 경로가 아니다
      const score = worth(p[0], q[1]) - (p[0] === p[1] ? n * .05 : 0) - (q[0] === q[1] ? n * .05 : 0);
      if (!best || score > best.score) best = { score, p, q, at, ux, uy };
    }
  }
  if (!best || best.score < n * .12) return null;
  // 끝 표식이 세모(도착)와 동그라미(출발) 중 무엇을 더 닮았는지
  const { p, q, at, ux, uy } = best, mid = ([x, y]) => (x + y) / 2, line = [at(mid(p)), at(mid(q))];
  const shape = ([x, y], dir) => {
    const seen = []; for (let u = -18; u <= 18; u++) for (let w = -14; w <= 14; w++) { const a = Math.round(x * n + dir * ux * u + uy * w), b = Math.round(y * n + dir * uy * u - ux * w); if (a >= 0 && b >= 0 && a < n && b < n) seen.push([u, w, Math.max(0, light[b * n + a] - near[b * n + a])]); }
    const fits = (inner) => { let top = 0; for (const k of [5, 6, 7, 8.5, 10]) for (let o = -5; o <= 5; o++) { let a = 0, b = 0, bb = 0, aa = 0, ab = 0; for (const [u, w, v] of seen) { const f = inner(u - o, w, k) || (u < o && Math.abs(w) < 1.6) ? 1 : 0; a += f; aa += f; b += v; bb += v * v; ab += f * v; } const c = seen.length; top = Math.max(top, (ab - a * b / c) / Math.sqrt((aa - a * a / c) * (bb - b * b / c) || 1)); } return top; };
    return fits((u, w, k) => u > -k && u < k * 1.2 && Math.abs(w) < (k * 1.2 - u) * .5) - fits((u, w, k) => u * u + w * w < k * k);
  };
  const a = shape(line[0], -1), b = shape(line[1], 1);
  return { line: a > b ? line.reverse() : line, sure: Math.abs(a - b) > .05, ends: [a, b], score: best.score / n };
}
// 흰 원. radii: 찾을 반지름들(칸). 페이즈마다 반지름이 정해져 있어 중심만 찾는다. 둘레가 이어져 있고 바로 안팎은 비어 있어야 한다. 돌려주는 값은 { i(몇 번째 반지름), x, y(0~1), score }
export function ring(shot, map, n, radii) {
  const { on } = extra(shot, map, n), dots = []; for (let i = 0; i < n * n; i++) if (on[i] === 1) dots.push(i);
  const step = Math.max(1, Math.floor(dots.length / 9000)), W = Math.ceil(n / 4), hit = (x, y) => { const p = Math.round(x), q = Math.round(y); return p < 0 || q < 0 || p >= n || q >= n ? -1 : on[q * n + p] === 1 ? 1 : 0; };
  // 둘레 가운데 흰 칸이 이어진 비율. 화면 밖은 빼고, 절반 넘게 밖이면 0
  const cover = (x, y, r, wide) => { const m = Math.max(48, Math.round(r * 3)); let c = 0, k = 0; for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, u = Math.cos(a), v = Math.sin(a); let got = hit(x + r * u, y + r * v); if (got < 0) continue; c++; if (wide && !got) got = Math.max(hit(x + (r - 1) * u, y + (r - 1) * v), hit(x + (r + 1) * u, y + (r + 1) * v)); if (got > 0) k++; } return c * 2 < m ? 0 : k / c; };
  let best = null;
  radii.forEach((r, i) => {
    if (r < 9 || r > n * .75) return;
    const votes = new Uint32Array(W * W), m = Math.max(24, Math.round(r * 1.6)), way = Array.from({ length: m }, (_, k) => [r * Math.cos(k / m * 2 * Math.PI), r * Math.sin(k / m * 2 * Math.PI)]);
    for (let d = 0; d < dots.length; d += step) { const x = dots[d] % n, y = (dots[d] - x) / n; for (const [u, v] of way) { const a = (x + u) >> 2, b = (y + v) >> 2; if (a >= 0 && b >= 0 && a < W && b < W) votes[b * W + a]++; } }
    const top = []; for (let k = 0; k < votes.length; k++) { if (top.length === 12 && votes[k] <= votes[top[11]]) continue; top.push(k); top.sort((a, b) => votes[b] - votes[a]); top.length = Math.min(12, top.length); }
    for (const k of top) {
      let now = null; const cx = (k % W) * 4 + 2, cy = Math.floor(k / W) * 4 + 2;
      for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const s = cover(cx + dx, cy + dy, r, true); if (!now || s > now.s) now = { s, x: cx + dx, y: cy + dy }; }
      const gap = Math.max(4, r * .04), score = now.s - Math.max(cover(now.x, now.y, r - gap), cover(now.x, now.y, r + gap));
      if (score > (r < 20 ? .7 : .5) && (!best || score > best.score)) best = { i, x: now.x / n, y: now.y / n, score };
    }
  });
  return best;
}
// 블루존(파란 원). 줄어드는 중이면 반지름이 정해져 있지 않아, 앱 지도보다 푸른 줄에서 점 셋씩 골라 원을 세우고 둘레가 가장 잘 이어진 것을 고른다. white: 읽은 흰 원(칸), most: 가장 클 때의 반지름(칸). 블루존은 늘 흰 원을 품는다
export function blue(shot, map, n, white, most) {
  const d = new Float32Array(n * n), dots = []; for (let i = 0; i < n * n; i++) d[i] = shot[i * 4 + 2] - shot[i * 4] - map[i * 4 + 2] + map[i * 4];
  const near = around(d, n, 10), on = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) if (d[i] - near[i] > 22) { on[i] = 1; dots.push(i); }
  if (dots.length < 60) return null;
  const hit = (x, y) => { const p = Math.round(x), q = Math.round(y); return p < 0 || q < 0 || p >= n || q >= n ? -1 : on[q * n + p]; };
  const cover = (x, y, r, wide) => { const m = Math.min(720, Math.max(60, Math.round(r * 2))); let c = 0, k = 0; for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, u = Math.cos(a), v = Math.sin(a); let got = hit(x + r * u, y + r * v); if (got < 0) continue; c++; for (let e = 1; e <= wide && !got; e++) got = Math.max(hit(x + (r - e) * u, y + (r - e) * v), hit(x + (r + e) * u, y + (r + e) * v)); if (got > 0) k++; } return c < m * .15 ? 0 : k / c; };
  let s = 11, best = null; const any = () => { s = s * 16807 % 2147483647; const i = dots[s % dots.length]; return [i % n, Math.floor(i / n)]; }, fits = (x, y, r) => r > white.r * 1.02 && r < most * 1.03 && Math.hypot(x - white.x, y - white.y) <= r - white.r + 4;
  for (let t = 0; t < 12000; t++) {
    const [ax, ay] = any(), [bx, by] = any(), [cx, cy] = any(), D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(D) < 400) continue;
    const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / D, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / D, r = Math.hypot(ax - x, ay - y);
    if (!fits(x, y, r)) continue; const k = cover(x, y, r, 1); if (!best || k > best.k) best = { x, y, r, k };
  }
  if (!best) return null;
  for (const e of [3, 1, .5]) for (let go = 0; go < 6; go++) { let top = best; for (const [a, b, c] of [[e, 0, 0], [-e, 0, 0], [0, e, 0], [0, -e, 0], [0, 0, e], [0, 0, -e]]) { const x = best.x + a, y = best.y + b, r = best.r + c, k = fits(x, y, r) ? cover(x, y, r, 1) : 0; if (k > top.k) top = { x, y, r, k }; } if (top === best) break; best = top; }
  const gap = Math.max(5, best.r * .04), score = best.k - Math.max(cover(best.x, best.y, best.r - gap, 1), cover(best.x, best.y, best.r + gap, 1));
  return score > .4 ? { x: best.x / n, y: best.y / n, r: best.r / n, score } : null;
}
// 둘레 평균(한 변 2r+1)
function around(v, n, r) {
  const s = new Float64Array((n + 1) * (n + 1)), out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) { let row = 0; for (let x = 0; x < n; x++) { row += v[y * n + x]; s[(y + 1) * (n + 1) + x + 1] = s[y * (n + 1) + x + 1] + row; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.max(0, x - r), b = Math.min(n, x + r + 1), c = Math.max(0, y - r), d = Math.min(n, y + r + 1); out[y * n + x] = (s[d * (n + 1) + b] - s[c * (n + 1) + b] - s[d * (n + 1) + a] + s[c * (n + 1) + a]) / ((b - a) * (d - c)); }
  return out;
}
