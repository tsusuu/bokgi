// 스팀 녹화를 <video>로 튼다. 스팀은 영상과 소리를 3초쯤 되는 조각으로 따로 두어, 보는 자리 둘레의 조각만 받아 이어 준다
const AHEAD = 20, BEHIND = 40; // 초
export function strip({ steam, id }) {
  const ms = new MediaSource(), v = document.createElement('video'), src = URL.createObjectURL(ms); let over = false, tracks = [];
  const fail = (e) => { if (over) return; console.error('스팀 녹화', e); v.dispatchEvent(new Event('error')); }, settled = (b, work) => new Promise((ok, no) => { const end = () => { b.removeEventListener('updateend', end); b.removeEventListener('error', no); ok(); }; b.addEventListener('updateend', end); b.addEventListener('error', no); work(); });
  const piece = async (t, i) => { const r = await fetch(`film/${id}/${t.n}`, { headers: { Range: `bytes=${t.at[i]}-${t.at[i + 1] - 1}` } }); if (!r.ok) throw new Error(`조각 ${r.status}`); return r.arrayBuffer(); }; // 0번 조각은 머리말(init)
  async function pump(t) {
    if (t.busy) return void (t.again = true); t.busy = true;
    try {
      do {
        t.again = false; const now = v.currentTime, first = Math.max(0, t.starts.findLastIndex((s) => s <= now + 0.01));
        for (let i = first; i < t.starts.length && t.starts[i] < v.currentTime + AHEAD && !t.again && !over; i++) if (!t.have.has(i)) { const b = await piece(t, i + 1); if (over) return; await settled(t.buf, () => t.buf.appendBuffer(b)); t.have.add(i); }
        const old = t.starts.filter((s, i) => t.have.has(i) && (s < now - BEHIND || s > now + AHEAD * 3)); // 지나간 조각은 비운다
        for (const s of old) { const i = t.starts.indexOf(s); await settled(t.buf, () => t.buf.remove(s, t.starts[i + 1] ?? t.end)); t.have.delete(i); }
      } while (t.again && !over);
      if (tracks.every((x) => x.have.has(x.starts.length - 1) && (!x.busy || x === t)) && ms.readyState === 'open' && tracks.every((x) => !x.buf.updating)) ms.endOfStream();
    } finally { t.busy = false; }
  }
  const all = () => { for (const t of tracks) pump(t).catch(fail); };
  ms.addEventListener('sourceopen', async () => {
    if (tracks.length) return;
    try {
      tracks = steam.map((t, n) => { let sum = 0; return { ...t, n, at: [0, ...t.sizes.map((s) => (sum += s))], have: new Set(), buf: ms.addSourceBuffer(`${n ? 'audio' : 'video'}/mp4; codecs="${t.codecs}"`) }; });
      ms.duration = Math.max(...steam.map((t) => t.end)); for (const t of tracks) { const b = await piece(t, 0); await settled(t.buf, () => t.buf.appendBuffer(b)); }
      if (v.currentTime < steam[0].starts[0]) v.currentTime = steam[0].starts[0]; all(); // 앞 조각이 지워진 녹화는 0초에 그림이 없다
    } catch (e) { fail(e); }
  });
  Object.assign(v, { src, controls: true, playsInline: true }); for (const k of ['seeking', 'timeupdate']) v.addEventListener(k, all);
  return { v, close() { over = true; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); } };
}
