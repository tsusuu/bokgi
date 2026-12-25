// 맵 지도의 매치 기록 두 가지: 위험 길목과 도시 피격 빈도. 세는 곳은 learn/maps.py. 화면 조각(h, svg, path)은 tools.js가 넘겨준다
export const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const YELLOW = [255, 210, 63], ORANGE = [255, 160, 60], RED = [255, 84, 74];
export const ramp = (l, v) => { const t = Math.max(0, Math.min(1, v)) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(t)); return l[i].map((c, j) => Math.round(c + (l[i + 1][j] - c) * (t - i))).join(' '); };
export const danger = (k) => ramp([YELLOW, ORANGE, RED], (k - 1.5) / 1.5);
/** 여덟 방향의 몫. 절반이면 1, 모두 고르면 .25. 고리와 표의 길이가 이 값 */
export const shares = (hits) => { const n = hits.reduce((a, b) => a + b, 0) || 1; return hits.map((v) => Math.min(1, v / n / FULL)); };
/** 빨강 하나에서 채도와 명도만. t: 그곳에서 가장 많이 맞은 방향에 견준 몫(1이면 온전한 빨강). 제곱이라 가장 센 방향이 도드라진다 */
export const red = (t) => `hsl(4 ${Math.round(6 + 90 * t * t)}% ${Math.round(45 + 13 * t * t)}%)`, reds = (share) => share.map((v) => red(v / Math.max(...share)));

// 화면에서 겹치면 큰 것만. 둘 다 배율에만 달려 있어 끌 때는 바뀌지 않는다. l은 큰 순서
export const apart = (l, s, w, h) => { const kept = []; return l.map((c) => { const ok = kept.every((q) => Math.abs(q.x - c.x) * s >= w || Math.abs(q.y - c.y) * s >= h); if (ok) kept.push(c); return ok; }); };
// 고리: 테는 마을의 건물 범위(m)를 지도 크기 그대로 두르고, 작으면 IN(px). 그 위에 방향의 몫만큼 0부터 곧이곧대로 솟아 절반(FULL)이면 LONG(px). 이 길이는 모든 곳이 같고, 확대하면 1.5배까지 조금 커진다
export const IN = 12, LONG = 22, FULL = .5; export const grow = (z) => 1 + .5 * Math.min(1, (z - 1) / 5), most = (z) => (z < 1.5 ? 12 : z < 2.4 ? 24 : z < 3.6 ? 45 : Infinity);
/** 배율마다 [고리마다 테의 반지름(감추면 0), 길이에 곱할 몫]. 단위는 grow를 곱하기 전의 px. 중심은 건물에 맞춘 자리라 밀지 않는다. 겹치면 모든 길이를 함께 줄이고(서로 견줄 수 있게), 그래도 겹치면 뒤의 것을 감춘다. 이름 있는 곳이 먼저다. m: 반지름(지도 0~1), share: 여덟 방향의 몫. 겹침은 서로 마주 보는 쪽의 길이로 잰다 */
const facing = (a, b) => { const i = Math.round(Math.atan2(b.x - a.x, a.y - b.y) / Math.PI * 4) + 8; return Math.max(...[7, 8, 9].map((d) => a.share[(i + d) % 8])); };
export function settle(list, s, z) {
  const g = grow(z), R = list.map((c) => Math.max(IN, c.m * s / g)), all = list.filter((c) => c.town).length; let out, best = -1;
  for (const f of [1, .75, .5]) {
    const kept = [], on = list.map((c, i) => { const ok = (c.town || i < most(z)) && kept.every((j) => { const k = list[j], d = Math.hypot(c.x - k.x, c.y - k.y) * s; return d >= (R[i] + R[j] + LONG * 2) * g + 4 || d >= (R[i] + R[j] + LONG * f * (facing(c, k) + facing(k, c))) * g + 4; }); if (ok) kept.push(i); return ok ? R[i] : 0; }), n = list.filter((c, i) => c.town && on[i]).length;
    if (n > best) { best = n; out = [on, f]; } if (n === all) break; // 줄여서 이름 있는 곳이 더 보일 때만 줄인다
  }
  return out;
}

// 차량으로 등산 가능: 증감(km/h)마다의 색. learn/slopes/make.py의 STOPS, COLORS와 같다. 회색은 넘은 기록은 있지만 속도를 잴 매치가 모자란 칸
export const CLIMB = [[-30, '206 28 108'], [-15, '255 140 56'], [0, '250 240 190'], [10, '96 214 255']];
/** 위험 길목: 번지는 색, 2배부터 숫자. [그림들, 배율이 바뀔 때 부를 함수] */
export function hazard(list, { svg }) {
  const l = [...list].sort((a, b) => b[3] - a[3]), X = (v) => (v + .5) * 12.5, R = 24, c = document.createElement('canvas'); c.width = c.height = 1000; const g = c.getContext('2d');
  for (const [, x, y, k] of [...l].reverse()) { const q = g.createRadialGradient(X(x), X(y), 0, X(x), X(y), R), rgb = danger(k); q.addColorStop(0, `rgb(${rgb} / .72)`); q.addColorStop(.45, `rgb(${rgb} / .42)`); q.addColorStop(1, `rgb(${rgb} / 0)`); g.fillStyle = q; g.fillRect(X(x) - R, X(y) - R, R * 2, R * 2); }
  const chips = l.filter((d) => d[3] >= 2).map(([, x, y, k]) => ({ x: X(x) / 1000, y: X(y) / 1000, el: svg('g', { class: 'chip', transform: `translate(${X(x)} ${X(y)})` }, svg('g', { class: 'fix' }, svg('rect', { x: -22, y: -11, width: 44, height: 22, rx: 4, fill: `rgb(${danger(k)})` }), svg('text', { y: 5 }, `${k.toFixed(1)}배`))) }));
  return [[svg('image', { href: c.toDataURL(), width: 1000, height: 1000 }), ...chips.map((q) => q.el)], (s) => { const on = apart(chips, s, 50, 26); chips.forEach((q, i) => q.el.classList.toggle('gone', !on[i])); }];
}

/** 도시 피격 빈도: 그곳에서 쓰러진 사람 가운데 그 방향에서 맞은 몫. 가는 원은 여덟 방향이 고를 때의 길이. 누르면 pick(그곳) */
export function rings({ towns, spots }, { svg, pick }) {
  const sum = (v) => v.reduce((a, b) => a + b, 0), P = (a, d) => `${(Math.sin(a) * d).toFixed(1)} ${(-Math.cos(a) * d).toFixed(1)}`, by = (a, b) => sum(b[3]) - sum(a[3]);
  const nodes = [...towns.toSorted(by).map((t) => [t, true]), ...spots.toSorted(by).map((t) => [t])].map(([[x, y, m, hits, lift], town]) => {
    const share = shares(hits), tone = reds(share), top = DIRS[hits.indexOf(Math.max(...hits))], n = { x, y, m: m / 8160, town, hits, lift, share, tone, long: Math.max(...share) }, [area, rim, mean] = ['area', 'rim', 'mean'].map((c) => svg('circle', { class: c })), arms = tone.map((fill) => svg('path', { fill }));
    n.el = svg('g', { class: 'town', transform: `translate(${(x * 1000).toFixed(2)} ${(y * 1000).toFixed(2)})`, role: 'button', tabindex: 0, 'aria-label': `전투지, ${top}쪽에서 가장 많이 쓰러짐` }, svg('g', { class: 'fix grow' }, area, rim, mean, ...arms));
    n.size = (R, f) => { // 크기가 그대로면 다시 그리지 않는다
      const key = `${R.toFixed(1)} ${f}`, L = LONG * f, gap = Math.min(.047, 1.2 / R); if (n.key === key) return; n.key = key;
      area.setAttribute('r', R + L * n.long + 2); rim.setAttribute('r', R); mean.setAttribute('r', R + L / 8 / FULL);
      arms.forEach((p, i) => { const a = (i - .5) * Math.PI / 4 + gap, b = (i + .5) * Math.PI / 4 - gap, d = R + L * share[i]; p.setAttribute('d', `M${P(a, R)}L${P(a, d)}A${d} ${d} 0 0 1 ${P(b, d)}L${P(b, R)}A${R} ${R} 0 0 0 ${P(a, R)}Z`); });
    };
    n.el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n); } }; return n;
  });
  return [[...nodes].reverse().map((n) => n.el), (s, z) => { const [R, f] = settle(nodes, s, z); nodes.forEach((n, i) => { n.el.classList.toggle('gone', !R[i]); n.el.setAttribute('tabindex', R[i] ? 0 : -1); if (R[i]) n.size(R[i], f); }); }, nodes];
}
const rise = (m) => (Math.abs(m) <= 1 ? '비슷한 높이' : `${Math.abs(m)}m ${m > 0 ? '위' : '아래'}`);
/** 누른 곳의 표: 방향, 막대, 그쪽 땅의 높이 */
export const sides = (n, { h, close }) => h('.hitby', { role: 'region', 'aria-label': '방향별 쓰러짐' }, h('header', {}, h('b', {}, '방향별 쓰러짐'), h('button.x', { 'aria-label': '닫기', onclick: close }, '×')), h('ul', {}, DIRS.map((d, i) => h('li', {}, d, h('i', { role: 'img', 'aria-label': `${n.hits[i]}번`, style: `width:${(n.share[i] * 100).toFixed(0)}%;background:${n.tone[i]}` }), h('small', {}, rise(n.lift[i]))))));
