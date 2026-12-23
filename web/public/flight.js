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

// 게임 지도의 격자(맵 한 변이 8160m일 때 102m마다, 축소하면 1020m마다). 돌려주는 값은 { x: [간격, 첫 줄], y: [간격, 첫 줄] }(픽셀). 가로와 세로 간격이 다르면 화면이 늘어난 것이다(16:10을 16:9에 채우는 등)
export function grid({ data, w, h }) {
  const lum = (x, y) => { const k = (y * w + x) * 4; return data[k] + data[k + 1] + data[k + 2]; };
  const axis = (n, m, at) => {
    const e = Math.max(2, Math.round(h / 540)), rows = Array.from({ length: 160 }, (_, i) => Math.floor(m * (.04 + .92 * i / 160))), c = new Float32Array(n);
    // 둘레보다 밝은 정도의 가운데 값. 글자나 길은 몇 줄에만 걸려 빠진다
    for (let i = e; i < n - e; i++) { const v = rows.map((r) => at(i, r) - (at(i - e, r) + at(i + e, r)) / 2).sort((a, b) => a - b)[80]; c[i] = Math.max(0, Math.min(24, v)); }
    let best = null;
    for (let p = h * .05; p < h * .4; p += p * .3 / n) for (let o = 0; o < p; o++) { let k = 0, v = 0; for (let x = o; x < n; x += p) { const i = Math.round(x); v += Math.max(c[i], c[i + 1] ?? 0); k++; } if (k > 3 && (!best || v / Math.sqrt(k) > best.v)) best = { p, o, v: v / Math.sqrt(k), mean: v / k }; }
    if (!(best?.mean > 9)) return null;
    // 줄마다 실제 자리에 직선을 맞춰 간격을 다듬는다
    let k = 0, a = 0, b = 0, aa = 0, ab = 0; for (let t = 0, x = best.o; x < n; x = best.o + ++t * best.p) { let v = 0, u = 0; for (let i = Math.max(0, Math.round(x) - 3); i <= Math.min(n - 1, Math.round(x) + 3); i++) { v += c[i]; u += c[i] * i; } if (v) { k += v; a += v * t; b += u; aa += v * t * t; ab += u * t; } }
    const p = (ab - a * b / k) / (aa - a * a / k); return [p, (b - p * a) / k + .5];
  };
  const x = axis(w, h, lum), y = axis(h, w, (a, b) => lum(b, a)), wide = x && y && x[0] / y[0]; return wide > .97 && wide < 1.45 ? { x, y } : null;
}
// 격자에 맞춰 캡처가 어느 맵의 어디인지. 배율이 정해져 있어 칸 단위로만 옮겨 본다. cells: { 이름: 한 변의 102m 칸 수 } → { map, x, y, v, score }: 화면 높이만큼 가운데를 잘라 늘어난 것을 편 정사각형의 왼쪽 위와 한 변(맵 한 변을 1로)
export function gridded(shot, { x: [px, ox], y: [py, oy] }, maps, cells) {
  const found = [], left = (shot.w - shot.h * px / py) / 2;
  for (const [unit, q] of [[1, 4], [10, 12]]) {
    const cols = Math.floor((shot.w - ox) / px), rows = Math.floor((shot.h - oy) / py), w = cols * q, h = rows * q, g = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, c = 0; for (let y = Math.ceil(oy + j / q * py); y < oy + (j + 1) / q * py; y++) for (let x = Math.ceil(ox + i / q * px); x < ox + (i + 1) / q * px; x++) { const k = (y * shot.w + x) * 4; s += shot.data[k] + shot.data[k + 1]; c++; } g[j * w + i] = c && s / c; }
    const mine = even(g, w, h, q);
    for (const [map, img] of Object.entries(maps)) {
      const U = cells[map] / unit, N = Math.round(U * q), ref = even(shrink(img, [0, 0, img.w], N), N, N, q);
      // 맵 밖은 건너뛴다. 절반 넘게 겹쳐야 한다
      for (let y = -rows + 1; y < U; y++) for (let x = -cols + 1; x < U; x++) {
        const l = Math.max(0, -x * q), r = Math.min(w, N - x * q), t = Math.max(0, -y * q), b = Math.min(h, N - y * q); if ((r - l) * (b - t) < w * h * .5) continue;
        let ab = 0, aa = 0, bb = 0; for (let j = t; j < b; j++) for (let i = l; i < r; i++) { const u = mine[j * w + i], v = ref[(y * q + j) * N + x * q + i]; ab += u * v; aa += u * u; bb += v * v; }
        found.push({ map, x: (x + (left - ox) / px) / U, y: (y - oy / py) / U, v: shot.h / py / U, score: ab / Math.sqrt(aa * bb || 1) });
      }
    }
  }
  found.sort((a, b) => b.score - a.score); return found[0]?.score > .3 && found[0].score > 1.5 * (found[1]?.score ?? 0) ? found[0] : null;
}
// 둘레와 견준 밝기. 블루존 바깥의 파란 칠처럼 넓게 깔린 색에 흔들리지 않는다
function even(v, w, h, r) {
  const o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, q = 0, c = 0; for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) { const t = v[j * w + i]; s += t; q += t * t; c++; } o[y * w + x] = (v[y * w + x] - s / c) / (Math.sqrt(Math.max(0, q / c - s * s / c / c)) + 2); }
  return o;
}

// 게임이 블루존 바깥에 칠한 파란 곳(1). 앱 지도의 같은 자리보다 파랑이 초록을 얼마나 더 앞서는지로 안다. 빨강과 견주면 얕은 바다와 섞인다(실제 사진 34장)
export const painted = (shot, map, n) => { const d = new Float32Array(n * n); for (let i = 0; i < n * n; i++) d[i] = shot[i * 4 + 2] - shot[i * 4 + 1] - map[i * 4 + 2] + map[i * 4 + 1] > 25 ? 1 : 0; return d; };
// 캡처에서 맵에 없는 것: light(밝은 정도), near(둘레 평균), on(1 밝은 것, 2 붉은 것)
function extra(shot, map, n, skip = null) { // skip: 보지 않을 칸(블루존 바깥). 색을 맞출 때도 뺀다
  const N = n * n, fit = [0, 1, 2].map((c) => { let a = 0, b = 0, aa = 0, ab = 0, k = 0; for (let i = c; i < N * 4; i += 28) { if (skip?.[i >> 2]) continue; const p = map[i], q = shot[i]; k++; a += p; b += q; aa += p * p; ab += p * q; } const g = Math.max(.2, (ab - a * b / k) / Math.max(1, aa - a * a / k)); return [g, (b - g * a) / k]; });
  // 맵에 없는 밝은 것(1)과 붉은 것(2). 둘레 평균보다 튀는 것만 남긴다
  const light = new Float32Array(N), red = new Float32Array(N), on = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const d = [0, 1, 2].map((c) => shot[i * 4 + c] - fit[c][0] * map[i * 4 + c] - fit[c][1]); if (skip?.[i]) continue; light[i] = Math.min(...d); red[i] = d[0] - Math.max(d[1], d[2]); }
  const inside = (i, d) => map[(i + d) * 4 + 3] && map[(i + d * n) * 4 + 3]; // 맵 밖(창 테두리)은 보지 않는다
  const near = around(light, n, 20), warm = around(red, n, 20);
  for (let i = 0; i < N; i++) on[i] = skip?.[i] || !(inside(i, -4) && inside(i, 4)) ? 0 : light[i] - near[i] > 20 ? 1 : red[i] - warm[i] > 26 ? 2 : 0;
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
// 흰 원. 반지름은 게임 판마다 조금씩 달라 정해 두지 않고 잰다: 밝은 칸 셋씩 골라 원을 세우고, 둘레가 가장 잘 이어지고 바로 안팎은 빈 것을 고른다. zone: 읽은 블루존(0~1). 흰 원은 늘 그 안에 있다. 돌려주는 값은 { x, y, r(0~1), score }
export function ring(shot, map, n, zone = null) {
  let skip = null; const Z = zone && { x: zone.x * n, y: zone.y * n, r: zone.r * n }; if (Z) { skip = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) skip[i] = Math.hypot(i % n - Z.x, Math.floor(i / n) - Z.y) > Z.r - 2 ? 1 : 0; }
  const { on } = extra(shot, map, n, skip), dots = []; for (let i = 0; i < n * n; i++) if (on[i] === 1) dots.push(i); if (dots.length < 40) return null;
  const hit = (x, y) => { const p = Math.round(x), q = Math.round(y); return p < 0 || q < 0 || p >= n || q >= n ? -1 : on[q * n + p] === 1 ? 1 : 0; };
  // 둘레 가운데 흰 칸이 이어진 비율. 화면 밖은 빼고, 65% 넘게 밖이면 0
  const cover = (x, y, r, wide, m = Math.max(48, Math.round(r * 3))) => { let c = 0, k = 0; for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, u = Math.cos(a), v = Math.sin(a); let got = hit(x + r * u, y + r * v); if (got < 0) continue; c++; if (wide && !got) got = Math.max(hit(x + (r - 1) * u, y + (r - 1) * v), hit(x + (r + 1) * u, y + (r + 1) * v)); if (got > 0) k++; } return c < m * .35 ? 0 : k / c; };
  const fits = (x, y, r) => r >= 9 && r < n * .75 && (!Z || (r < Z.r * 1.02 && Math.hypot(x - Z.x, y - Z.y) <= Z.r - r + 8)), top = [];
  let s = 11; const any = () => { s = s * 16807 % 2147483647; const i = dots[s % dots.length]; return [i % n, Math.floor(i / n)]; };
  for (let t = 0; t < 150000; t++) {
    const c = through(any(), any(), any()); if (!c || !fits(c.x, c.y, c.r) || cover(c.x, c.y, c.r, true, 24) < .5) continue;
    c.k = cover(c.x, c.y, c.r, true); if (top.length < 12 || c.k > top[11].k) { top.push(c); top.sort((a, b) => b.k - a.k); top.length = Math.min(12, top.length); }
  }
  let best = null; const net = ({ x, y, r }) => { const gap = Math.max(4, r * .04); return cover(x, y, r, true) - Math.max(cover(x, y, r - gap), cover(x, y, r + gap)); };
  for (let c of top) { c.score = net(c); c = climb(c, [1.5, .5], (q) => (fits(q.x, q.y, q.r) ? net(q) : 0)); if (c.score > (c.r < 20 ? .75 : .65) && !(best?.score >= c.score)) best = c; }
  return best && { x: best.x / n, y: best.y / n, r: best.r / n, score: best.score };
}
// 세 점을 지나는 원
function through([ax, ay], [bx, by], [cx, cy]) {
  const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(D) < 400) return null;
  const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / D, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / D; return { x, y, r: Math.hypot(ax - x, ay - y) };
}
// 원을 조금씩 옮기고 키우며 점수(rate)가 가장 높은 곳까지 간다
function climb(c, steps, rate) {
  let best = c; for (const e of steps) for (let go = 0; go < 9; go++) { let top = best; for (const [a, b, d] of [[e, 0, 0], [-e, 0, 0], [0, e, 0], [0, -e, 0], [0, 0, e], [0, 0, -e]]) { const t = { x: best.x + a, y: best.y + b, r: best.r + d }; t.score = rate(t); if (t.score > top.score) top = t; } if (top === best) break; best = top; }
  return best;
}
// 블루존. 게임은 블루존 바깥을 파랗게 칠하고 선은 긋지 않는다. 앱 지도보다 푸른 곳의 가장자리에서 점 셋씩 골라 원을 세우고, 둘레가 가장 잘 이어진 것을 고른다. 줄어드는 중이면 반지름이 정해져 있지 않다. 칠에 난 작은 구멍(폭격 구역, 숫자)보다 큰 원을 고른다. most: 가장 클 때의 반지름(칸)
export function blue(shot, map, n, most) {
  const d = painted(shot, map, n), dots = [], on = new Uint8Array(n * n), fill = around(d, n, 5); for (let i = 0; i < n * n; i++) if (fill[i] > .3 && fill[i] < .7) { on[i] = 1; dots.push(i); }
  if (dots.length < 60) return null;
  const look = (v, x, y) => { const p = Math.round(x), q = Math.round(y); return p < 0 || q < 0 || p >= n || q >= n ? -1 : v[q * n + p]; };
  const cover = (x, y, r, v = on) => { const m = Math.min(720, Math.max(60, Math.round(r * 2))); let c = 0, k = 0; for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, got = look(v, x + r * Math.cos(a), y + r * Math.sin(a)); if (got < 0) continue; c++; k += got; } return c < m * .15 ? 0 : k / c; };
  let s = 11; const top = [], any = () => { s = s * 16807 % 2147483647; const i = dots[s % dots.length]; return [i % n, Math.floor(i / n)]; }, fits = (r) => r > n * .018 && r < most * 1.03; // 더 작은 원은 칠 위의 팀원 표시와 구분되지 않는다
  // 원 안(화면에 보이는 곳)은 거의 칠해져 있지 않아야 한다. 체력 막대 같은 칸막이에 속지 않는다
  const bare = ({ x, y, r }) => { let c = 0, k = 0; for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) if (u * u + v * v < 81) { const got = look(d, x + u / 9.5 * r, y + v / 9.5 * r); if (got >= 0) { k++; c += got; } } return k > 9 && c < k * .25; };
  for (let t = 0; t < 12000; t++) { const c = through(any(), any(), any()); if (!c || !fits(c.r)) continue; c.k = cover(c.x, c.y, c.r) * c.r ** .25; if ((top.length < 12 || c.k > top[11].k) && bare(c)) { top.push(c); top.sort((a, b) => b.k - a.k); top.length = Math.min(12, top.length); } }
  // 바로 바깥은 칠해져 있고 바로 안은 비어 있을수록 좋다
  const edge = ({ x, y, r }) => (fits(r) ? cover(x, y, r + 5, d) - cover(x, y, r - 5, d) : 0);
  let best = null; for (const c of top) { c.score = edge(c); if (!(best?.score * best?.r ** .25 >= c.score * c.r ** .25)) best = c; } if (best) best = climb(best, [3, 1, .5], edge);
  return best?.score > .7 ? { x: best.x / n, y: best.y / n, r: best.r / n, score: best.score } : null;
}
// 팀원 표시: 번호 색(1 노랑, 2 주황, 3 파랑, 4 초록)으로 채운 동그라미. 같은 색의 핀은 속이 비었거나 그림이 있고 아래에 꼬리가 있다. shot: 늘어난 것을 편 n×n RGBA(한 변이 화면 높이). 돌려주는 값은 [{ no, x, y(0~1), score }]
const SQUAD = [(r, g, b) => Math.min(r, g) - b > 95 && Math.abs(r - g) < 32 && r > 150, (r, g, b) => r - g > 55 && r - g < 150 && g - b > 20 && r > 155, (r, g, b) => b - r > 58 && b - g > 18 && b - g < 130 && g > 65 && b > 140, (r, g, b) => g - r > 50 && g - b > 20 && g > 120]; // 실제 사진 28장의 표시 38개에서 잰 색
// 이름표나 차 그림에 가려 흐린 표시. 안에 흰 숫자나 핸들이 보일 때만 믿는다
const DIM = [(r, g, b) => Math.min(r, g) - b > 42 && Math.abs(r - g) < 32 && r > 85, (r, g, b) => r - g > 45 && r - g < 150 && g - b > 20 && r > 125, (r, g, b) => b - g > 18 && g - r > 7 && b - r > 32 && b > 95, (r, g, b) => g - r > 45 && g - b > 15 && g > 100];
export function mates(shot, n, zone = null) { // zone: 읽은 블루존(0~1). 칠은 있는데 원을 못 읽었으면 r을 0으로. 그 바깥은 파란 칠이라 3번(파랑)을 찾지 않는다(실제 사진에서 틀리기만 했다)
  const paint = (x, y) => zone && Math.hypot(x / n - zone.x, y / n - zone.y) > zone.r;
  const kind = new Uint8Array(n * n), hide = [null, null, null, null], WHITE = 9, plain = (i) => Math.min(shot[i], shot[i + 1], shot[i + 2]) > 135 && Math.max(shot[i], shot[i + 1], shot[i + 2]) - Math.min(shot[i], shot[i + 1], shot[i + 2]) < 46;
  const sort = (table) => { for (let i = 0; i < n * n; i++) { const r = shot[i * 4], g = shot[i * 4 + 1], b = shot[i * 4 + 2]; kind[i] = table.findIndex((f, k) => f(r, g, b) && !(k === 2 && paint(i % n, Math.floor(i / n)))) + 1 || (Math.min(r, g, b) > 95 ? WHITE : 0); } };
  const marked = (x, y) => { let c = 0, k = 0; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) if (u * u + v * v < 40) { k++; if (plain(((Math.round(y) + v) * n + Math.round(x) + u) * 4)) c++; } return c > k * .1 && c < k * .7; };
  sort(SQUAD);
  // 동그라미 안이 제 색인 비율에서 다른 것, 바깥으로 이어진 제 색, 핀의 꼬리를 뺀다. 먼저 찾은 다른 팀원에게 가린 칸은 세지 않는다
  const wide = () => [1, 2, 3, 4].map((k) => { const v = Float32Array.from(kind, (q) => (q === k ? 1 : 0)); return [around(v, n, 8), around(v, n, 16)]; }); let near = wide(), dim = false;
  const rate = (k, x, y, r) => {
    const over = hide.filter(Boolean), R = Math.ceil(r + 5); let own = 0, white = 0, bad = 0, out = 0, ring = 0, tail = 0, below = 0;
    for (let j = Math.floor(y) - R; j <= y + R; j++) for (let i = Math.floor(x) - R; i <= x + R; i++) {
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const d = Math.hypot(i - x, j - y), v = kind[j * n + i], mine = v === k ? 1 : 0; if (!mine && over.some((q) => Math.hypot(q.x - i, q.y - j) <= q.r + 1)) continue;
      if (d <= r - .5) { if (mine) own++; else if (v === WHITE) white++; else bad++; } else if (d > r + 1 && d <= r + 3) { ring++; out += mine; }
      if (Math.abs(i - x) <= 1.5 && j - y > r + 1 && j - y <= r + 5) { below++; tail += mine; }
    }
    const all = own + white + bad, full = Math.PI * r * r; return all < full * .12 ? 0 : (own - bad - white * .3) / all - (ring && out / ring) - (below && tail / below * .4);
  };
  const seek = (k, r, spots, far, step = 1) => {
    let best = null; for (const [cx, cy] of spots) for (let y = cy - far; y <= cy + far; y += step) for (let x = cx - far; x <= cx + far; x += step) {
      if (x < 6 || y < 6 || x >= n - 6 || y >= n - 6 || near[k - 1][0][y * n + x] < (dim ? .03 : .08) || near[k - 1][1][y * n + x] > .5) continue;
      const s = rate(k, x, y, r); if (s > (best?.s ?? .1) && !(dim && !marked(x, y) && !hide.some((q) => q && Math.hypot(q.x - x, q.y - y) < r))) best = { x, y, r, s };
    }
    return best;
  };
  // 표시 크기는 한 화면에서 모두 같다. 크기마다 온전히 보이는(위에 그려진) 것부터 놓고, 그 아래 가린 것은 그 둘레에서 찾는다. 가장 많이 찾고 가장 흐린 것도 뚜렷한 크기를 쓴다
  const mid = n >> 1, rough = [1, 2, 3, 4].map((k) => seek(k, .0083 * n, [[mid, mid]], mid, 2)); let top = null;
  for (const r of [.0074, .008, .0086, .0092].map((v) => v * n)) {
    hide.fill(null); const bare = rough.map((q, i) => q && seek(i + 1, r, [[q.x, q.y]], 3));
    // 동그라미 안에 다른 팀원 색이 많으면 아래에 깔린 것이다
    const under = bare.map((q, i) => { let c = 0; if (q) for (let y = q.y - 7; y <= q.y + 7; y++) for (let x = q.x - 7; x <= q.x + 7; x++) { const v = kind[y * n + x]; if (v && v !== WHITE && v !== i + 1 && Math.hypot(x - q.x, y - q.y) < 7) c++; } return q ? c / 50 - q.s : 9; });
    for (const i of [0, 1, 2, 3].sort((i, j) => under[i] - under[j])) { const spots = hide.flatMap((q) => (q ? [[q.x, q.y]] : [])), a = spots.length ? seek(i + 1, r, spots, Math.ceil(r * 2)) : null, b = bare[i] && seek(i + 1, r, [[bare[i].x, bare[i].y]], 3); hide[i] = (a?.s ?? 0) > (b?.s ?? 0) ? a : b; }
    const seen = hide.flatMap((q) => (q?.s > .4 ? [q.s] : [])), sum = seen.length + Math.min(...seen); if (seen.some((v) => v > .5) && !(top?.sum >= sum)) top = { sum, all: [...hide] };
  }
  // 못 찾은 번호는 흐린 색으로 한 번 더
  const all = (top?.all ?? [null, null, null, null]).map((q) => (q?.s > .4 ? q : null)); all.forEach((q, i) => { hide[i] = q; });
  if (all.includes(null)) { sort(DIM); near = wide(); dim = true; const r = all.find(Boolean)?.r ?? .0083 * n; for (const i of [0, 1, 2, 3, 0, 1, 2, 3]) if (!all[i]) { // 두 번 돈다: 뒤 번호 밑에 깔린 앞 번호도 찾게
      const by = hide.flatMap((q) => (q ? [[q.x, q.y]] : [])), under = by.length ? seek(i + 1, r, by, Math.ceil(r)) : null; // 다른 팀원에게 붙어 깔린 것은 테두리만 보여 문턱을 낮춘다
      let q = under?.s > .3 ? { ...under, s: Math.max(.41, under.s) } : null; if (!q) { q = seek(i + 1, r, [[mid, mid]], mid, 2); q &&= seek(i + 1, r, [[q.x, q.y]], 3); }
      hide[i] = all[i] = q?.s > .4 ? q : null; if (all[i]) all[i].dim = true; } }
  return all.flatMap((q, i) => (q?.s > .4 ? [{ no: i + 1, x: (q.x + .5) / n, y: (q.y + .5) / n, score: q.s, dim: !!q.dim }] : []));
}
// 둘레 평균(한 변 2r+1)
function around(v, n, r) {
  const s = new Float64Array((n + 1) * (n + 1)), out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) { let row = 0; for (let x = 0; x < n; x++) { row += v[y * n + x]; s[(y + 1) * (n + 1) + x + 1] = s[y * (n + 1) + x + 1] + row; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.max(0, x - r), b = Math.min(n, x + r + 1), c = Math.max(0, y - r), d = Math.min(n, y + r + 1); out[y * n + x] = (s[d * (n + 1) + b] - s[c * (n + 1) + b] - s[d * (n + 1) + a] + s[c * (n + 1) + a]) / ((b - a) * (d - c)); }
  return out;
}
