// 승리 확률의 히트맵, 차지한 땅, 추천 위치를 화면과 따로(Worker) 계산한다. 화면에서 하면 켤 때 0.1초, 재생 중에는 1초마다 멈칫한다. app.js가 thinker로 띄우고, 승리 확률을 끄거나 매치에서 나가면 끝내 메모리를 돌려준다
import { better, terrain, tint, turf, winMap } from './odds.js';
import { heights } from './mortar.js';
import { load } from './fast.js';

// 계산하는 쪽. 받는 것: { land(자리 점수 파일의 내용) }, { high(높이 지도의 맵) }, { o(rivals), team, size, fine }, { bag(사람마다 전술 아이템), team: 바로 앞 o의 추천 위치 }
function solver() {
  let land = null, high = null, o = null, sent = [];
  return async (q) => {
    if (q.land) { land = terrain(q.land); sent = []; return null; }
    if (q.high) { high = await heights(q.high); return { high: true }; }
    if (q.bag) return { b: better(o, q.team, land, high, (i) => q.bag[i]) };
    o = q.o; const { at, parts, ...f } = winMap(o, q.team, q.size, land, q.fine), late = o.n > 3 ? 1 : 0, soft = land && !sent[late] ? { late, ...land.soft[late] } : null; if (soft) sent[late] = true; // 번진 자리 점수는 커서 자리의 확률을 화면에서 낼 때 쓴다. 한 번만 보낸다
    return { ...f, soft, parts: parts.map((p) => ({ x: p.x, y: p.y, side: p.side, img: tint(p, f.lo, f.hi, f.mid) })), turf: turf(o, q.team, '#fff') };
  };
}
const answers = (solve) => (q) => solve(q).catch((e) => ({ error: String(e?.stack ?? e) })).then((a) => a && { ...a, set: !q.o && !q.bag });
if (globalThis.WorkerGlobalScope) {
  const answer = answers(solver()), wasm = load();
  onmessage = async ({ data }) => {
    await wasm; const a = await answer(data); if (!a) return; const l = [...(a.parts ?? []), ...(a.turf ? [a.turf] : [])];
    for (const p of l) p.img = p.img.transferToImageBitmap(); postMessage(a, l.map((p) => p.img));
  };
}
// 화면 쪽. ready: 높이 지도가 와서 다시 물을 때. tell: 자료 주기, land: 자리 점수(한 번만 보낸다), ask: 묻기(하나씩 하고, 밀리면 마지막 것만 한다), end: 끝내기
export function thinker(ready) {
  let w = new Worker('heat.js', { type: 'module' }), here = null, busy = null, next = null, gone = false, landed = false; const told = [];
  const done = (a) => {
    if (gone || !a) return; if (a.set) return a.error ? console.error(a.error) : ready();
    const { then } = busy; busy = next; next = null; if (busy) post(busy.q); if (a.error) console.error(a.error); else then(a);
  };
  const post = (q) => { if (w) w.postMessage(q); else here(q).then(done); };
  w.onmessage = ({ data }) => done(data); w.onerror = () => { w.terminate(); w = null; here = answers(solver()); for (const q of [...told, ...(busy ? [busy.q] : [])]) post(q); }; // Worker를 못 띄우면 화면에서 한다
  const tell = (q) => { told.push(q); post(q); };
  return { tell, land(buffer) { if (!landed) { landed = true; tell({ land: buffer }); } }, ask(q, then) { if (busy) next = { q, then }; else { busy = { q, then }; post(q); } }, end() { gone = true; w?.terminate(); } };
}
