// 움직이는 작은 장면: 가로 120, 세로 72 위의 모양을 시간표대로 옮긴다(WAAPI의 transform과 opacity만). 용어 카드가 쓰고, 가이드에서도 그대로 쓸 수 있다
import { CLIMB, reds, shares } from './marks.js';
export const W = 120, H = 72;
const DOTS = { me: 5, pal: 5, foe: 5, down: 5, out: 5, loot: 1.6, can: 2, pip: 2, shell: 2 }, SLOPE = [[0, 64, 28, 60, 42, 34], [42, 34, 60, 6, 78, 34], [78, 34, 92, 60, 120, 60]];
/** 모양 하나를 0,0에 그린다. a는 모양마다의 값(반지름, 기울기) */
export function shape(svg, k, a = 0) {
  const p = (d, cls = k) => svg('path', { d, class: cls }), box = (w, h, rx) => svg('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx, class: k });
  if (DOTS[k]) return svg('circle', { r: DOTS[k], class: k });
  return { fell: () => p('M-5-5L5 5M5-5L-5 5'), house: () => box(26, 20, 2), rock: () => p('M-6 11l-2-12 6-10 9 5 1 17z'), car: () => box(22, 12, 4), maybe: () => box(22, 12, 4), box: () => svg('g', { class: 'box' }, svg('rect', { x: -9, y: -7, width: 18, height: 15, rx: 2 }), p('M-9 0h18', 'tape')),
    plane: () => p('M12 0L4-2L-2-13H-6L-3-2H-9L-12-6H-14L-12 0L-14 6H-12L-9 2H-3L-6 13H-2L4 2Z'), chute: () => p('M-13-14Q0-32 13-14L0-7Z'), ring: () => svg('circle', { r: a, class: 'ring' }), safe: () => svg('circle', { r: a, class: 'safe' }), smoke: () => svg('circle', { r: a, class: 'smoke' }), shot: () => p(`M0 0L${(-9 * Math.cos(a)).toFixed(1)} ${(-9 * Math.sin(a)).toFixed(1)}`, 'tracer'),
    hp: () => svg('rect', { width: 18, height: 3, class: 'life' }), hill: () => p('M0 72V64Q28 60 42 34Q60 6 78 34Q92 60 120 60V72Z'), sea: () => p('M0 0h40v28h-40zM0 44h40v28h-40z'), first: () => svg('text', { class: 'first', y: 5 }, '#1'),
    // 맵 지도의 두 가지와 박격포의 옆모습: 앱의 색과 모양 그대로. a는 칸마다의 색 번호, 방향마다의 횟수, 글자
    climb: () => svg('g', {}, ...a.flatMap((row, y) => row.flatMap((c, x) => (c === null ? [] : [svg('rect', { x: x * 9, y: y * 9, width: 9, height: 9, fill: `rgb(${CLIMB[c][1]})`, 'fill-opacity': .75 })])))),
    town: () => svg('g', {}, ...[[-8, -8], [1, -7], [-7, 1], [2, 2]].map(([x, y]) => svg('rect', { x, y, width: 7, height: 6, rx: 1, class: 'house' }))),
    hits: () => { const s = shares(a), at = (i, d) => { const t = i * Math.PI / 4; return `${(Math.sin(t) * d).toFixed(1)} ${(-Math.cos(t) * d).toFixed(1)}`; }; return svg('g', {}, svg('circle', { r: 11, class: 'rim' }), ...reds(s).map((fill, i) => { const d = 11 + 13 * s[i]; return svg('path', { fill, d: `M${at(i - .42, 11)}L${at(i - .42, d)}A${d} ${d} 0 0 1 ${at(i + .42, d)}L${at(i + .42, 11)}A11 11 0 0 0 ${at(i - .42, 11)}Z` }); })); },
    aim: () => p(`M0 0L${a}`), side: () => svg('g', {}, svg('rect', { x: 0, y: 0, width: 46, height: 48, rx: 3, class: 'side' }), p('M0 40H46V45Q46 48 43 48H3Q0 48 0 45Z', 'floor'), p('M8 40Q23 -24 38 40', 'aim')), say: () => svg('g', {}, svg('rect', { x: -14, y: -6, width: 28, height: 12, rx: 2, class: 'side' }), svg('text', { class: 'tag', y: 3 }, a)) }[k]();
}
/** 장면의 한 조각: [모양, 값, 시간표]. 시간표는 [때(0~1), x, y, 불투명도 = 1, 크기 = 1]이고 앞뒤는 처음과 끝 값으로 채운다 */
export const still = (k, x, y, a) => [k, a, [[0, x, y]]], walk = (k, ...at) => [k, 0, at], from = (k, x, y, t, a) => [k, a, [[0, x, y, 0], [t, x, y, 0], [t + .001, x, y]]], till = (k, x, y, t, a) => [k, a, [[0, x, y], [t, x, y], [t + .001, x, y, 0]]];
export const falls = (x, y, t, k = 'foe', then = 'fell') => [till(k, x, y, t), from(then, x, y, t)]; // 맞아서 바뀌는 사람
const FLY = .07; export const fire = ([x, y], [a, b], ...ts) => ts.map((t) => { const tilt = Math.atan2(b - y, a - x); return ['shot', tilt, [[0, x, y, 0], [t, x, y, 0], [t + .002, x + 8 * Math.cos(tilt), y + 8 * Math.sin(tilt)], [t + FLY, a, b], [t + FLY + .002, a, b, 0]]]; });
export const frames = (l) => { const f = ([t, x, y, o = 1, s = 1]) => ({ offset: t, opacity: o, transform: `translate(${x}px, ${y}px) scale(${Array.isArray(s) ? s : [s, s]})` }), out = l.map(f); if (out[0].offset) out.unshift({ ...out[0], offset: 0 }); if (out.at(-1).offset < 1) out.push({ ...out.at(-1), offset: 1 }); return out; };

/** 장면을 그린 svg와 돌리고(play) 한 때에 세워 두고(hold) 멈추는(stop) 함수. 멈춰 있을 때는 애니메이션이 하나도 없다 */
export function scene(svg, parts, ms = 3200) {
  const els = parts.map(([k, a, l]) => { const el = svg('g', {}, shape(svg, k, a)), f = frames(l)[0]; el.style.transform = f.transform; el.style.opacity = f.opacity; return el; }); let live = [];
  const play = () => { if (!live.length) live = els.flatMap((el, i) => (parts[i][2].length > 1 ? [el.animate(frames(parts[i][2]), { duration: ms, iterations: Infinity })] : [])); };
  return { el: svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, ...els), play, hold: (t) => { play(); for (const x of live) { x.pause(); x.currentTime = t * ms; } }, stop: () => { for (const x of live) x.cancel(); live = []; } };
}

// 끌어 보는 장면의 셈: 막는 것에 가렸는지
export const ground = (x) => { const [a, b, c, d, e, f] = SLOPE.find((q) => x <= q[4]) ?? SLOPE[2]; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if ((1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e < x) lo = t; else hi = t; } return (1 - lo) ** 2 * b + 2 * lo * (1 - lo) * d + lo * lo * f; };
/** 총알이 a에서 b로 갈 때 멈추는 자리. walls는 [x, y, 반지름], slope는 언덕 */
export function stops(a, b, walls = [], slope = false) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (walls.some((w) => Math.hypot(w[0] - x, w[1] - y) < w[2]) || (slope && y > ground(x))) return [x, y]; } return null;
}
