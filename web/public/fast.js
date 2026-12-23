// 무거운 계산을 WebAssembly(web/rust)로 돌린다. 못 쓰는 곳(WebAssembly를 막아 둔 1.3.8까지의 앱)에서는 원본인 자바스크립트(flight.js, odds.js)가 그대로 한다. 값은 같다(web/test/fast.test.js)
import * as js from './flight.js';
let w = null, asked = null, room = [0, 0];
// 불러오기. 한 번만 받고, 쓸 수 있으면 true. 부르기 전이나 받는 동안에도 아래 함수는 자바스크립트로 답한다
export const load = () => (asked ??= import('./core.js').then(async ({ default: b }) => { w = (await WebAssembly.instantiate(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))).instance.exports; return true; }).catch(() => false));

// 히트맵 한 장(w×w칸). p: 숫자들(win.rs의 field), 뒤의 수는 각 묶음의 개수. 아직 못 쓰면 null
export function field(p, counts, soft, size) {
  if (!w) return null; const need = p.length * 8 + (soft?.length ?? 0) * 4 + size * size * 4; if (room[1] < need) room = [w.alloc(need), need]; // 받은 자리는 다시 쓴다
  const at = room[0], ground = at + p.length * 8, out = ground + (soft?.length ?? 0) * 4; new Float64Array(w.memory.buffer, at, p.length).set(p); if (soft) new Float32Array(w.memory.buffer, ground, soft.length).set(soft);
  w.field(at, ...counts, ground, size, out); return new Float32Array(w.memory.buffer, out, size * size).slice();
}

// 캡처 읽기. 받은 자리를 돌려주지 않으니 끝나면 사라지는 Worker(capture.js)에서만 부른다
const bytes = (d) => { const p = w.alloc(d.byteLength); new Uint8Array(w.memory.buffer, p, d.byteLength).set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); return p; };
const nums = (l) => bytes(Float64Array.from(l)), circle = (l) => l && { x: l[0], y: l[1], r: l[2], score: l[3] };
const call = (f, ...a) => { const out = w.alloc(160), n = w[f](...a, out); return n ? [...new Float64Array(w.memory.buffer, out, n)] : null; }; // 답은 많아야 20개
const pics = (maps, cells) => nums(Object.entries(maps).flatMap(([k, m]) => [bytes(m.data), m.w, m.h, cells?.[k] ?? 0])), place = (l, maps) => l && { map: Object.keys(maps)[l[0]], x: l[1], y: l[2], v: l[3], score: l[4] };
const round = (z) => (z ? nums([z.x, z.y, z.r]) : 0);
export function grid(s) { if (!w) return js.grid(s); const l = call('grid', bytes(s.data), s.w, s.h); return l && { x: [l[0], l[1]], y: [l[2], l[3]] }; }
export const gridded = (s, g, maps, cells) => (w ? place(call('gridded', bytes(s.data), s.w, s.h, nums([...g.x, ...g.y]), pics(maps, cells), Object.keys(maps).length), maps) : js.gridded(s, g, maps, cells));
export const locate = (s, maps) => (w ? place(call('locate', bytes(s.data), s.w, s.h, pics(maps), Object.keys(maps).length), maps) : js.locate(s, maps));
export function route(shot, map, n) { if (!w) return js.route(shot, map, n); const l = call('route', bytes(shot), bytes(map), n); return l && { line: [[l[0], l[1]], [l[2], l[3]]], sure: Math.abs(l[4] - l[5]) > .05, ends: [l[4], l[5]], score: l[6] }; }
export const ring = (shot, map, n, zone = null) => (w ? circle(call('ring', bytes(shot), bytes(map), n, round(zone))) : js.ring(shot, map, n, zone));
export const blue = (shot, map, n, most) => (w ? circle(call('blue', bytes(shot), bytes(map), n, most)) : js.blue(shot, map, n, most));
export function mates(shot, n, zone = null) { if (!w) return js.mates(shot, n, zone); const l = call('mates', bytes(shot), n, round(zone)) ?? []; return Array.from({ length: l.length / 5 }, (_, i) => l.slice(i * 5, i * 5 + 5)).map(([no, x, y, score, dim]) => ({ no, x, y, score, dim: dim > 0 })); }
