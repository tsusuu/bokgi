// 맵 지도·낙하지점이 쓰는 계산: 시야, 투척 거리, 비행기 경로별 인구. 화면(DOM)은 쓰지 않는다. 좌표와 길이는 m

export const FRAG = 72; // 높이 차 2m 안에서 60 넘게 맞힌 수류탄 14,400개 중 99%가 이 거리 안에서 던진 것. 구른 거리와 달리며 던진 것까지 들어 있다 (2026-12-24)
export const EYE = 1.6, VIEW = 1000, SLACK = .5; // 선 사람의 눈높이, 시야를 재는 반지름, 이만큼(m) 솟은 땅까지는 가리지 않는 것으로 본다. 실제로 맞은 줄로 쟀다(learn/README.md의 높이 자료 점검)

// 거리 재기가 보이는 것: 거리(m)마다의 탈것. 매치 기록에 한 번도 없는 맵에서는 그 맵의 차로 바꾼다 (1,325판, 2026-12-25)
const LOCAL = { 미라마: { uaz: 'pickup', dacia: 'mirado' }, 론도: { uaz: 'blanc' } };
export const rides = (m, map) => (m < 1000 ? ['foot', 'uaz'] : m < 3000 ? ['uaz', 'dacia', 'coupe'] : ['uaz', 'coupe', 'glider']).map((k) => LOCAL[map]?.[k] ?? k);
// 글라이더를 타서 내릴 때까지의 평균(초). 곧게 1.5km 넘게 난 155번: 이륙·상승·착륙 27초와 초속 24.2m, 타기까지 2.2초
export const glide = (m) => 29.2 + m / 24.2;

// 수류탄이 닿는 가장자리. 45도로 던진 포물선의 끝: 높이 차가 h면 거리² = R² - 2Rh. 던지는 길이 지형에 걸리는지는 보지 않는다
export function toss(field, [x, y], R = FRAG, n = 72) {
  const base = field.height({ x, y });
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let d = 0;
    while (d < R * 2 && (d + 1) ** 2 <= R * R - 2 * R * (field.height({ x: x + c * (d + 1), y: y + s * (d + 1) }) - base)) d++;
    return [x + c * d, y + s * d];
  });
}
// 선 사람끼리 보이는지. 한 칸 cell(m), 한 변 w칸의 1(보임)·0(가림)·2(재는 넓이 밖). 지형만 보고 건물과 나무는 모른다
export function sight(field, [x, y], r = VIEW, cell = 10) {
  const w = Math.ceil(r / cell) * 2, out = new Uint8Array(w * w).fill(2), eye = field.height({ x, y }) + EYE, rays = Math.ceil(r / cell * 2 * Math.PI * 1.5);
  for (let i = 0; i < rays; i++) {
    const c = Math.cos(i / rays * 2 * Math.PI), s = Math.sin(i / rays * 2 * Math.PI); let top = -Infinity;
    for (let d = cell / 2; d < r; d += cell / 2) {
      const land = field.height({ x: x + c * d, y: y + s * d }), k = Math.floor((s * d + r) / cell) * w + Math.floor((c * d + r) / cell), seen = (land + EYE - eye) / d >= top;
      if (out[k] !== 1) out[k] = seen ? 1 : 0;
      top = Math.max(top, (land - SLACK - eye) / d);
    }
  }
  return { w, r, out };
}
// 비행기 경로 line([x, y] 둘)에서 칸마다 내릴 사람. layer: learn/maps.py가 만든 인기(pop)와 경로까지 250m마다의 몫(reach), 한 판에 내리는 사람(men)
export function crowd([a, b], { pop, reach, men }, side) {
  const w = Math.sqrt(pop.length), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = pop.map((v, k) => { const x = (k % w + .5) * side / w, y = (Math.floor(k / w) + .5) * side / w; return v * reach[Math.min(reach.length - 1, Math.floor(Math.abs((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / l / 250))]; }), all = s.reduce((x, y) => x + y, 0) || 1;
  return { w, s: s.map((v) => v / all * men) };
}
// q에서 r 안에 내릴 사람. 칸을 25조각으로 나눠 더한다
export function around({ w, s }, side, q, r = 300) {
  const c = side / w; let n = 0;
  s.forEach((v, k) => { for (let i = 0; i < 25; i++) if (Math.hypot((k % w + (i % 5 + .5) / 5) * c - q[0], (Math.floor(k / w) + (Math.floor(i / 5) + .5) / 5) * c - q[1]) <= r) n += v / 25; });
  return n;
}
