// 지도 등고선. 박격포의 높이 지도로 선을 만들고, 보이는 곳만 조각 그림으로 그려 둔다. 모두 화면과 따로(Worker) 하고 화면은 그림만 붙여, 지도를 끌거나 재생해도 선을 다시 긋지 않는다
import { N, READY, heights } from './mortar.js';
import { MAPS } from './review.js';

const PART = 512, DEEP = 8; // 조각 한 변의 픽셀, 가장 크게 볼 때의 단계. l단계에서 지도 한 변은 조각 2^l개
const gaps = (l) => (l < 1 ? [50, 100] : l < 3 ? [20, 100] : [10, 50]); // 선 간격과 굵은 선 간격(m)

// 높이 격자 h(한 변 n칸, 칸 가운데의 값, 한 칸 s미터)에서 gap미터마다의 선. 답: [{ v: 높이, p: [x, y, x, y, …], box }]. min보다 점이 적은 선은 기록의 흔들림이라 버린다
export function lines(h, n, s, gap, min = 8) {
  const levels = new Map(), out = []; // 높이마다 칸 변 → 이어진 칸 변들. 변 번호는 가로 2k, 세로 2k+1
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
    const k = y * n + x, a = h[k], b = h[k + 1], c = h[k + n + 1], d = h[k + n], hi = Math.max(a, b, c, d);
    for (let v = (Math.floor(Math.min(a, b, c, d) / gap) + 1) * gap; v <= hi; v += gap) {
      const A = a >= v, B = b >= v, C = c >= v, D = d >= v, e = [];
      if (A !== B) e.push(2 * k); if (B !== C) e.push(2 * k + 3); if (C !== D) e.push(2 * (k + n)); if (D !== A) e.push(2 * k + 1);
      if (e.length === 4 && (a + b + c + d) / 4 >= v === A) e.push(e.shift()); // 안장: 가운데 높이로 어느 쪽끼리 이을지 정한다
      let to = levels.get(v); if (!to) levels.set(v, to = new Map());
      const tie = (i, j) => { const l = to.get(i); if (l) l.push(j); else to.set(i, [j]); };
      for (let i = 0; i < e.length; i += 2) { tie(e[i], e[i + 1]); tie(e[i + 1], e[i]); }
    }
  }
  for (const [v, to] of levels) {
    const trace = (e) => {
      const p = [], box = [Infinity, Infinity, -Infinity, -Infinity], first = e; let loop = false;
      for (;;) {
        const k = e >> 1, q = k + (e & 1 ? n : 1), t = (v - h[k]) / (h[q] - h[k]), x = (k % n + (e & 1 ? 0 : t) + .5) * s, y = (Math.floor(k / n) + (e & 1 ? t : 0) + .5) * s;
        p.push(x, y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
        const l = to.get(e); to.delete(e); const next = l.find((i) => to.has(i)); if (next === undefined) { loop = p.length > 4 && l.includes(first); break; } e = next;
      }
      if (loop) p.push(p[0], p[1]); if (p.length >= min * 2) out.push({ v, p, box });
    };
    for (const [e, l] of [...to]) if (l.length === 1 && to.has(e)) trace(e); // 지도 끝에서 끊긴 선부터, 남은 것은 고리
    for (const e of [...to.keys()]) if (to.has(e)) trace(e);
  }
  return out;
}

// 칸마다의 흔들림을 고른다(1 2 1 두 번)
export function soften(h, n) {
  for (let r = 0; r < 2; r++) for (const s of [1, n]) { const o = h.slice(); for (let k = s; k < h.length - s; k++) if (s === n || (k % n && k % n < n - 1)) h[k] = (o[k - s] + 2 * o[k] + o[k + s]) / 4; }
  return h;
}

// 그리는 쪽. 받는 것: { map } 다음부터 { l, x, y, d(기기 픽셀 비율) }
function painter() {
  let size, h; const sets = new Map(), set = (gap) => { if (!sets.has(gap)) sets.set(gap, lines(h, N, size / N, gap)); return sets.get(gap); };
  return async (q) => {
    if (q.map) { size = MAPS[q.map][1]; const f = await heights(q.map); h = soften(Float32Array.from({ length: N * N }, (_, k) => f.at(k)), N); return null; }
    if (!h) return null;
    const { l, x, y, d } = q, [gap, bold] = gaps(l), z = PART * 2 ** l / size, u = x * PART, v = y * PART, pad = 24 * d, cv = new OffscreenCanvas(PART, PART), g = cv.getContext('2d'), thin = new Path2D(), thick = new Path2D(), tags = [];
    for (const { v: high, p, box } of set(gap)) {
      if (box[0] * z - u > PART + pad || box[1] * z - v > PART + pad || box[2] * z - u < -pad || box[3] * z - v < -pad) continue;
      const path = high % bold ? thin : thick, X = (i) => p[i] * z - u, Y = (i) => p[i + 1] * z - v, end = p.length - 2;
      path.moveTo(X(0), Y(0)); for (let i = 2; i < end; i += 2) path.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 2)) / 2, (Y(i) + Y(i + 2)) / 2); path.lineTo(X(end), Y(end));
      if (high % bold) continue;
      // 높이 숫자: 선을 따라 일정한 거리마다. 자리가 조각과 상관없이 같아 이웃 조각과 이어진다
      let run = 0; for (let i = 2; i <= end; i += 2) { run += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) * z; if (run < 260 * d) continue; run = -260 * d; const a = Math.max(0, i - 6), b = Math.min(end, i + 6), tx = X(i), ty = Y(i); if (tx > -pad && ty > -pad && tx < PART + pad && ty < PART + pad) { const w = Math.atan2(Y(b) - Y(a), X(b) - X(a)); tags.push([String(high), tx, ty, Math.abs(w) > Math.PI / 2 ? w + Math.PI : w]); } }
    }
    g.lineJoin = g.lineCap = 'round';
    for (const [path, w, ink] of [[thin, 1, 'rgb(255 236 190 / .7)'], [thick, 1.8, 'rgb(255 236 190 / .95)']]) { g.strokeStyle = 'rgb(20 14 4 / .35)'; g.lineWidth = (w + 1.4) * d; g.stroke(path); g.strokeStyle = ink; g.lineWidth = w * d; g.stroke(path); }
    g.font = `600 ${11 * d}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffecbe'; g.strokeStyle = 'rgb(20 14 4 / .9)'; g.lineWidth = 3.5 * d;
    for (const [s, tx, ty, w] of tags) { g.save(); g.translate(tx, ty); g.rotate(w); g.strokeText(s, 0, 0); g.fillText(s, 0, 0); g.restore(); }
    return { l, x, y, d, img: cv.transferToImageBitmap() };
  };
}
if (globalThis.WorkerGlobalScope) {
  const paint = painter(); let turn = Promise.resolve();
  onmessage = ({ data }) => { turn = turn.then(() => paint(data)).then((a) => a && postMessage(a, [a.img]), (e) => postMessage({ error: String(e?.stack ?? e) })); };
}

// 화면 쪽. 높이 지도가 있는 맵의 이름(MAPS의 키). 없으면 undefined
export const hilly = (name) => READY.find((k) => MAPS[k][0] === name);
export function contour(map, ready) {
  const w = new Worker('contour.js', { type: 'module' }), tiles = new Map(); let shown = null, dpr = 0; // tiles: 'l/x/y' → 그림. 아직이면 null. 오래 안 쓴 것이 앞
  const clear = () => { for (const t of tiles.values()) t?.img.close(); tiles.clear(); shown = null; };
  w.onerror = (e) => console.error('등고선 실패', e.message); w.postMessage({ map });
  w.onmessage = ({ data: t }) => { if (t.error) return console.error('등고선 실패', t.error); const k = `${t.l}/${t.x}/${t.y}`; if (t.d !== dpr || !tiles.has(k)) return t.img.close(); tiles.set(k, t); ready(); };
  return {
    // x, y, side: 지도가 놓일 자리와 크기. w, h: 보이는 넓이. d: 그 단위 하나가 몇 픽셀인지
    draw(g, x, y, side, wide, tall, d) {
      if (d !== dpr) { clear(); dpr = d; }
      const l = Math.max(0, Math.min(DEEP, Math.round(Math.log2(side * d / PART)))), n = 2 ** l, a = side / n, from = (v) => Math.max(0, Math.floor(-v / a)), to = (v, len) => Math.min(n - 1, Math.floor((len - v) / a)); let whole = true, seen = 0;
      for (let j = from(y); j <= to(y, tall); j++) for (let i = from(x); i <= to(x, wide); i++) { const k = `${l}/${i}/${j}`, t = tiles.get(k); seen++; if (t === undefined) w.postMessage({ l, x: i, y: j, d }); if (!t) whole = false; tiles.delete(k); tiles.set(k, t ?? null); }
      if (whole || shown === null) shown = l; // 배율이 바뀌면 새 조각이 다 올 때까지 앞 단계를 둔다
      const s = side / 2 ** shown; for (const t of tiles.values()) if (t?.l === shown) { const u = x + t.x * s, v = y + t.y * s; if (u < wide && v < tall && u + s > 0 && v + s > 0) g.drawImage(t.img, u, v, s, s); }
      if (whole) for (const [k, t] of tiles) { if (tiles.size <= seen + 16) break; t?.img.close(); tiles.delete(k); }
    },
    end() { w.terminate(); clear(); },
  };
}
