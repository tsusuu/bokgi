// 앱이 PC(IndexedDB)에 남긴 매치. 받은 것은 배그에서 지워진 뒤(14일)에도 남는다. 여러 매치를 모아 보는 화면은 digest로 읽는다.
// row:<판>:<계정> 목록 한 줄 · pack:<판> 상세 전적(gzip) · <종류>:<판>:<계정> digest가 남긴 계산 결과
import { Match, paced, rest } from './review.js';

// 한 번 연 판은 저절로 지우지 않는다(판당 약 0.15MB). 사람이 설정에서 오래된 것을 지운다(packs, drop)
const db = new Promise((ok, no) => { const r = indexedDB.open('bokgi', 1); r.onupgradeneeded = () => r.result.createObjectStore('kept'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kept = async (mode, fn) => { const r = fn((await db).transaction('kept', mode).objectStore('kept')); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
// 저장소를 못 써도 화면은 나온다
export const load = (k) => kept('readonly', (s) => s.get(k)).catch(() => undefined), save = (k, v) => kept('readwrite', (s) => s.put(v, k)).catch(() => {});
// '<종류>:'로 시작하는 이름에서 종류를 뺀 나머지
const keys = async (kind) => (await kept('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(`${kind}:`, `${kind};`))).catch(() => [])).map((k) => k.slice(kind.length + 1));

// 상세 전적 하나. 없거나 깨졌으면 null
export async function unpack(id) {
  const zip = await load(`pack:${id}`);
  return zip ? new Response(zip.stream().pipeThrough(new DecompressionStream('gzip'))).json().catch(() => null) : null;
}
// 상세 전적이 있는 판 번호들
export const packed = async () => new Set(await keys('pack'));
// 그 계정의 목록 줄 전부, 새 매치부터. not: 뺄 판 번호. thin: 상세 전적은 없음
export async function past(account, not = []) {
  const skip = new Set(not), [rows, have] = await Promise.all([keys('row'), packed()]), ids = rows.filter((k) => k.endsWith(`:${account}`)).map((k) => k.slice(0, -account.length - 1)).filter((id) => !skip.has(id));
  const list = await Promise.all(ids.map(async (id) => { const info = await load(`row:${id}:${account}`); return info && { id, state: 'ok', at: info.at, info, thin: !have.has(id) }; }));
  return list.filter(Boolean).sort((a, b) => b.at - a.at);
}
async function here(id, account, make) {
  const p = await unpack(id), i = p?.players.findIndex((x) => x.a === account) ?? -1; if (i < 0) return {};
  await rest(); // 압축을 풀어 읽은 일과 같은 프레임에 잇달아 하지 않는다
  const m = new Match(); await paced(m.read(p)); return { of: make(m, i) };
}
// 여러 판에서 한 사람의 값을 판마다 하나씩 뽑는다. make(Match, 그 사람 번호)의 결과를 PC에 남겨 다음에는 다시 풀지 않는다. make를 고치면 v를 올린다.
// 상세 전적이 없는 판과 그 사람이 없는 판은 뺀다. signal: 화면을 떠나면 멈춤, ready: 한 판을 풀기 전에 기다릴 것(앱이 앞에 올 때까지), step(끝낸 수, 전체)
// 세는 일은 tally.js가 화면과 따로 한다. Worker를 못 띄우면 null을 주고, 화면에서 센다
function counter(kind, account) {
  if (!globalThis.Worker) return null;
  const w = new Worker('tally.js', { type: 'module' }); let done;
  w.onmessage = ({ data }) => done(data); w.onerror = () => done(null);
  return { ask: (id) => new Promise((ok) => { done = ok; w.postMessage({ kind, id, account }); }), end: () => w.terminate() };
}
export async function digest(kind, v, account, ids, make, { signal, ready, step } = {}) {
  const have = await packed(), todo = ids.filter((id) => have.has(id)), out = []; let w;
  for (const [n, id] of todo.entries()) {
    const k = `${kind}:${id}:${account}`; let old = await load(k);
    if (old?.v !== v) {
      step?.(n, todo.length); await ready?.(); if (signal?.aborted) break;
      if (w === undefined) w = counter(kind, account);
      let got = w && await w.ask(id); if (w && !got) { w.end(); w = null; }
      try { got ??= await here(id, account, make); } catch (e) { got = { error: e }; }
      if (got.error) console.error(got.error); if (!got.of) continue;
      old = { v, of: got.of };
      await save(k, old);
    }
    if (signal?.aborted) break;
    out.push({ id, ...old.of });
  }
  w?.end(); return out;
}

// 상세 전적마다 { id, size: 바이트, at: 매치를 한 때(목록 한 줄이 없으면 모름) }
export async function packs() {
  const get = (k) => kept('readonly', (s) => s.get(k)), at = new Map(), ids = await all('pack');
  await Promise.all((await all('row')).map(async (k) => { const r = await get(`row:${k}`); if (r?.at) at.set(k.split(':')[0], r.at); }));
  return Promise.all(ids.map(async (id) => ({ id, size: (await get(`pack:${id}`))?.size ?? 0, at: at.get(id) })));
}
// 상세 전적만 지운다. 목록 한 줄은 작아서 남긴다
export async function drop(ids) { const t = (await db).transaction('kept', 'readwrite'), s = t.objectStore('kept'); for (const id of ids) s.delete(`pack:${id}`); return new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); }

// 백업 파일: MAGIC · 목록 크기(uint32) · 목록(gzip JSON) · 상세 전적들을 이어 붙인 것. 상세 전적은 한 판씩만 읽어 수백 MB여도 메모리를 쓰지 않는다
// 목록: { v, rows: { '<판>:<계정>': 목록 한 줄 }, packs: [[판, 크기]], ...more }. digest가 남긴 것은 다시 계산할 수 있어 뺀다
const MAGIC = 'BOKGIBAK', V = 1;
export const zip = (d) => new Response(new Blob([JSON.stringify(d)]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
const unzip = (b) => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).json();
// 화면용 load·save·keys와 달리 실패를 숨기지 않는다. 빠진 백업이 다 된 것처럼 보이면 안 된다
const all = async (kind) => (await kept('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(`${kind}:`, `${kind};`)))).map((k) => k.slice(kind.length + 1));
const put = async (list) => { const t = (await db).transaction('kept', 'readwrite'), s = t.objectStore('kept'); for (const [k, v] of list) s.put(v, k); return new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); };
// ready: 판마다 기다릴 것(창이 뒤로 가면 쉰다). { file, count: 매치 수, bad: 읽지 못한 상세 전적 수 }
export async function dump(more, step, ready) {
  const rows = {}, packs = [], parts = [], ids = await all('pack'); let bad = 0;
  for (const k of await all('row')) rows[k] = await kept('readonly', (s) => s.get(`row:${k}`));
  for (const [n, id] of ids.entries()) {
    step(n, ids.length); await ready();
    const b = await kept('readonly', (s) => s.get(`pack:${id}`));
    try { await b.arrayBuffer(); } catch (e) { console.error(e); bad++; continue; } // 읽히지 않는 것이 섞이면 파일 전체를 못 만든다
    packs.push([id, b.size]); parts.push(b);
  }
  const head = await zip({ v: V, rows, packs, ...more });
  return { file: new Blob([MAGIC, new Uint32Array([head.size]), head, ...parts]), count: new Set([...ids, ...Object.keys(rows).map((k) => k.split(':')[0])]).size, bad };
}
// PC에 없는 것만 넣는다. { count: 새로 넣은 매치 수, bad: 손상된 상세 전적 수, more: 목록의 나머지 }. 백업 파일이 아니면 { error }
export async function restore(file, step, ready) {
  const top = await file.slice(0, 12).arrayBuffer(), wrong = { error: '백업 파일이 아니거나 손상됨' };
  if (top.byteLength < 12 || new TextDecoder().decode(top.slice(0, 8)) !== MAGIC) return wrong;
  let at = 12 + new DataView(top).getUint32(8, true), d;
  try { d = await unzip(file.slice(12, at)); } catch { return wrong; }
  if (d?.v > V) return { error: '앱 업데이트 필요' };
  const { v, rows, packs, ...more } = d ?? {};
  if (v !== V || !rows || !Array.isArray(packs)) return wrong;
  const have = new Set(await all('pack')), old = new Set(await all('row')), added = new Set(); let bad = 0;
  const fresh = Object.entries(rows).filter(([k, i]) => /^[\w-]{1,64}:account\.\w{1,64}$/.test(k) && Number.isFinite(i?.at) && !old.has(k));
  await put(fresh.map(([k, i]) => [`row:${k}`, i])); for (const [k] of fresh) added.add(k.split(':')[0]);
  for (const [n, [id, size]] of packs.entries()) {
    const part = file.slice(at, at += size); if (have.has(id)) continue;
    step(n, packs.length); await ready();
    const p = await unzip(part).catch(() => null);
    if (p?.id !== id || !Array.isArray(p.players)) { bad++; continue; }
    await put([[`pack:${id}`, part]]); added.add(id);
  }
  return { count: added.size, bad, more };
}
