// GIF 한 장씩 만들기. 장마다 색을 255개로 줄이고(많이 쓴 색 상자를 반씩 나눔), 앞 장과 같은 점은 투명으로 두어 줄인다. 색은 빨강·초록·파랑 5비트씩만 본다
const CLEAR = 255;
function colors(bins, count) { // bins: 점마다의 색 칸(15비트). 답: { list: 색들, of: 칸 → 색 번호 }
  const used = []; for (let b = 0; b < 32768; b++) if (count[b]) used.push(b);
  const make = (l) => { let n = 0, wide = -1, axis = 0; for (const b of l) n += count[b]; for (const a of [10, 5, 0]) { let lo = 31, hi = 0; for (const b of l) { const v = (b >> a) & 31; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > wide) { wide = hi - lo; axis = a; } } return { l, n, axis, wide, rank: wide * Math.sqrt(n) }; };
  const boxes = used.length ? [make(used)] : [];
  while (boxes.length < CLEAR) {
    const i = boxes.reduce((a, x, k) => (x.wide > 0 && (a < 0 || x.rank > boxes[a].rank) ? k : a), -1); if (i < 0) break;
    const { l, n, axis } = boxes[i]; l.sort((a, b) => ((a >> axis) & 31) - ((b >> axis) & 31)); let sum = 0, cut = 0; while (cut < l.length - 1 && (sum += count[l[cut]]) < n / 2) cut++;
    cut = Math.max(1, cut); boxes.splice(i, 1, make(l.slice(0, cut)), make(l.slice(cut)));
  }
  const of = new Uint8Array(32768), list = new Uint8Array(768);
  boxes.forEach(({ l, n }, i) => { let r = 0, g = 0, b = 0; for (const x of l) { of[x] = i; r += (x >> 10) * count[x]; g += ((x >> 5) & 31) * count[x]; b += (x & 31) * count[x]; } list.set([r, g, b].map((v) => Math.round(v / n * 255 / 31)), i * 3); });
  return { list, of };
}
function lzw(px) {
  const out = [8]; let block = [], bits = 0, held = 0, size = 9, next = 258, table = new Map(), was = px[0];
  const byte = (v) => { block.push(v); if (block.length === 255) { out.push(255, ...block); block = []; } }, put = (c) => { held |= c << bits; bits += size; while (bits >= 8) { byte(held & 255); held >>>= 8; bits -= 8; } };
  put(256);
  for (let i = 1; i < px.length; i++) {
    const k = was << 8 | px[i], c = table.get(k); if (c !== undefined) { was = c; continue; }
    put(was); if (next < 4096) { if (next === 1 << size && size < 12) size++; table.set(k, next++); } else { put(256); table = new Map(); next = 258; size = 9; }
    was = px[i];
  }
  put(was); if (next === 1 << size && size < 12) size++; put(257); if (bits) byte(held & 255); if (block.length) out.push(block.length, ...block); out.push(0);
  return out;
}
const two = (v) => [v & 255, v >> 8];
// 차례로: head(), frame(그림의 RGBA, 1/100초)…, tail
export function gif(w, h) {
  let old = null;
  return {
    head: () => Uint8Array.from([...'GIF89a'].map((c) => c.charCodeAt(0)).concat(two(w), two(h), [0x70, 0, 0], [0x21, 0xff, 11], [...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), [3, 1, 0, 0, 0])),
    frame(rgba, wait) {
      const n = w * h, bins = new Uint16Array(n), count = new Uint32Array(32768); for (let i = 0; i < n; i++) { const b = (rgba[i * 4] >> 3) << 10 | (rgba[i * 4 + 1] >> 3) << 5 | rgba[i * 4 + 2] >> 3; bins[i] = b; if (!old || old[i] !== b) count[b]++; }
      const { list, of } = colors(bins, count), px = new Uint8Array(n); for (let i = 0; i < n; i++) px[i] = old && old[i] === bins[i] ? CLEAR : of[bins[i]]; old = bins;
      const data = lzw(px), top = [0x21, 0xf9, 4, 0x05, ...two(wait), CLEAR, 0, 0x2c, 0, 0, 0, 0, ...two(w), ...two(h), 0x87], out = new Uint8Array(top.length + 768 + data.length);
      out.set(top); out.set(list, top.length); out.set(data, top.length + 768); return out;
    },
    tail: Uint8Array.of(0x3b),
  };
}
