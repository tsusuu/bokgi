// 게임 지도 캡처 한 장 읽기: 어느 맵의 어디인지, 비행기 경로, 블루존, 흰 원, 팀원. 계산이 무거워 화면과 따로 도는 Worker이고, tools.js가 한 장마다 새로 띄운다
// 받는 것: { file, zone(자기장을 읽을지, 아니면 비행기 경로), places: { 맵: { pic, side } } }. 답의 자리와 크기는 모두 맵 한 변을 1로 본 값
import { extend, painted } from './flight.js';
import { blue, grid, gridded, load, locate, mates, ring, route } from './fast.js';

const pixels = (pic, [x, y, w, h = w], n, m = n) => { const c = new OffscreenCanvas(n, m), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(pic, x, y, w, h, 0, 0, n, m); return { data: g.getImageData(0, 0, n, m).data, w: n, h: m }; };
const picture = async (url) => createImageBitmap(await (await fetch(url)).blob());
// 캡처가 어느 맵의 어디인지 찾고, 같은 자리의 앱 지도를 나란히 준다
async function onMap(file, places, zone) {
  const pic = await createImageBitmap(file), { width: w, height: h } = pic, small = {}, cells = {};
  await Promise.all(Object.entries(places).map(async ([m, p]) => { const b = await picture(`maps/${p.pic}_s.webp`); small[m] = pixels(b, [0, 0, b.width], b.width); cells[m] = p.side / 102; }));
  // 격자가 보이면 격자로 자리와 화면이 늘어난 비율(wide)을 정한다. 안 보이면 그림으로 찾고, 16:10과 4:3을 16:9로 늘인 화면도 본다
  const all = pixels(pic, [0, 0, w, h], w, h), g = grid(all); let at = g && gridded(all, g, small, cells), wide = at ? g.x[0] / g.y[0] : 1, square = at && [(w - h * wide) / 2, 0, h * wide, h];
  // 전체 지도는 조금 늘어나도 웬만큼 닮아 보여, 비율을 모두 견줘 가장 잘 맞는 것을 쓴다. 맵은 처음 찾은 것만 다시 본다
  for (const v of at ? [] : [1, 10 / 9, 4 / 3]) { const side = Math.min(w / v, h), cut = [(w - side * v) / 2, (h - side) / 2, side * v, side], q = locate(pixels(pic, cut, 480), at ? { [at.map]: small[at.map] } : small); if (q && !(at?.score >= q.score)) { at = q; square = cut; } }
  if (!at) return null;
  const big = await picture(`maps/${places[at.map].pic}.webp`), k = big.width, [x0, y0, sw, sh] = square;
  // 확대한 지도는 화면 양옆까지 이어진다. 블루존이 가장 많이 보이는 쪽을 보고, 팀원은 양옆에서도 찾는다
  const view = (dx, n = 1000) => { const a = { ...at, x: at.x + dx / sw * at.v }; return { at: a, left: (x0 + dx) / sw, wide: w / sw, shot: pixels(pic, [x0 + dx, y0, sw, sh], n).data, ref: pixels(big, [a.x * k, a.y * k, a.v * k], n).data }; };
  const room = zone && at.v < .9 ? Math.min(x0, w - x0 - sw) : 0; if (room < sw * .05) return view(0);
  const bare = (dx) => { const { shot, ref } = view(dx, 200), d = painted(shot, ref, 200); let c = 0; for (let i = 0; i < 40000; i++) if (ref[i * 4 + 3] && !d[i]) c++; return c; };
  const best = [0, -.5, .5, -1, 1].map((v) => [v * room, bare(v * room)]).reduce((a, b) => (b[1] > a[1] * 1.1 + 200 ? b : a))[0];
  return { ...view(best), sides: [-room, 0, room].filter((dx) => dx !== best).map((dx) => view(dx)) };
}
// 낙하지점: { map, line: 비행기 경로의 두 끝 }
function plane(o) {
  const { at } = o, r = route(o.shot, o.ref, 1000); if (!r) return { map: at.map };
  // 확대한 지도에서 화면 끝에 걸린 쪽은 잘린 것이라 이어 준다
  const cut = r.line.map((p) => at.v < .95 && p.some((v) => v < .03 || v > .97));
  return { map: at.map, line: extend(r.line.map(([x, y]) => [at.x + x * at.v, at.y + y * at.v]), cut) };
}
// 캡처에서 살아 있는 팀원의 자리(맵 한 변을 1로). 확대한 지도는 양옆 화면에서도 찾아, 가운데에서 못 찾은 번호만 채운다. 화면 구석의 팀원 목록, 킬 기록, 보급 안내, 체력은 가린다
function crew(views, zone) {
  const got = [], tinted = zone ? null : painted(views[0].shot, views[0].ref, 1000).reduce((a, b) => a + b, 0) > 3e5 ? { x: 0, y: 0, r: 0 } : null;
  for (const { at, shot, left = 0, wide = 1 } of views) {
    const d = shot.slice(); for (let y = 0; y < 1000; y++) for (let x = 0; x < 1000; x++) { const l = left + x / 1000, r = wide - l; if ((l < .25 && y > 760) || (r < .27 && y > 790) || (r < .42 && y < 130) || (y > 930 && Math.abs(l - r) < .5)) d.fill(0, (y * 1000 + x) * 4, (y * 1000 + x) * 4 + 4); }
    for (const q of mates(d, 1000, zone ? { x: (zone.x - at.x) / at.v, y: (zone.y - at.y) / at.v, r: zone.r / at.v } : tinted)) if (!got[q.no] && !(q.dim && got.main)) got[q.no] = { ...q, x: at.x + q.x * at.v, y: at.y + q.y * at.v };
    got.main = true; // 흐린 표시는 가운데 화면에서만 믿는다
  }
  return got.filter(Boolean);
}
// 자기장: { at, blue: 블루존, white: 흰 원, crew: 팀원 }
function circles(o) {
  const { at: a } = o, real = (c) => c && { x: a.x + c.x * a.v, y: a.y + c.y * a.v, r: c.r * a.v }, b = blue(o.shot, o.ref, 1000, 1000 / a.v), w = ring(o.shot, o.ref, 1000, b), zone = real(b);
  return { at: a, blue: zone, white: real(w), crew: crew([o, ...o.sides ?? []], zone) };
}
onmessage = async ({ data: { file, zone, places } }) => {
  try { await load(); const o = await onMap(file, places, zone); postMessage({ answer: o && (zone ? circles(o) : plane(o)) }); } catch (e) { postMessage({ error: String(e?.stack ?? e) }); }
};
