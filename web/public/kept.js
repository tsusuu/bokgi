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
// 상세 전적이 아직 없는 목록 줄의 때(ms). 줄은 그런 것만 읽는다
export async function bare(accounts) {
  const [rows, have] = await Promise.all([keys('row'), packed()]), l = rows.map((k) => k.split(/:(.*)/)).filter(([id, a]) => accounts.includes(a) && !have.has(id));
  return (await Promise.all(l.map(([id, a]) => load(`row:${id}:${a}`)))).map((x) => x?.at).filter(Boolean);
}
// 상세 전적과 목록 줄이 다 있는데 digest의 이 종류를 이 버전으로 세지 않은 것 [{ id, account, at }], 새 매치부터. fit(목록 한 줄): 셀 매치인지
export async function owed(kind, v, fit) {
  const have = await packed(), list = [];
  for (const k of await keys('row')) {
    const [id, account] = k.split(/:(.*)/); if (!have.has(id) || (await load(`${kind}:${k}`))?.v === v) continue;
    const r = await load(`row:${k}`); if (r && fit(r)) list.push({ id, account, at: r.at });
  }
  return list.sort((a, b) => b.at - a.at);
}
async function here(id, account, make) {
  const p = await unpack(id), i = p?.players.findIndex((x) => x.a === account) ?? -1; if (i < 0) return {};
  await rest(); // 압축을 풀어 읽은 일과 같은 프레임에 잇달아 하지 않는다
  const m = new Match(); await paced(m.read(p)); return { of: make(m, i) };
}
// 여러 판에서 한 사람의 값을 판마다 하나씩 뽑는다. make(Match, 그 사람 번호)의 결과를 PC에 남겨 다음에는 다시 풀지 않는다. make를 고치면 v를 올린다.
// make가 null이면 Worker로만 세고, 못 띄우면 그만둔다. 상세 전적이 없는 판과 그 사람이 없는 판은 뺀다. signal: 화면을 떠나면 멈춤, ready: 한 판을 풀기 전에 기다릴 것(앱이 앞에 올 때까지), step(끝낸 수, 전체)
// 세는 일은 tally.js가 화면과 따로 한다. Worker를 못 띄우면 null을 주고, 화면에서 센다. signal이 멈추면 세던 매치를 버리고 바로 끝낸다
function counter(kind, account, signal) {
  if (!globalThis.Worker) return null;
  const w = new Worker('tally.js', { type: 'module' }); let done;
  signal?.addEventListener?.('abort', () => { w.terminate(); done?.({}); }, { once: true });
  w.onmessage = ({ data }) => done(data); w.onerror = () => done(null);
  return { ask: (id) => new Promise((ok) => { done = ok; w.postMessage({ kind, id, account }); }), end: () => w.terminate() };
}
export async function digest(kind, v, account, ids, make, { signal, ready, step } = {}) {
  const have = await packed(), todo = ids.filter((id) => have.has(id)), out = []; let w;
  for (const [n, id] of todo.entries()) {
    const k = `${kind}:${id}:${account}`; let old = await load(k);
    if (old?.v !== v) {
      step?.(n, todo.length); await ready?.(); if (signal?.aborted) break;
      if (w === undefined) w = counter(kind, account, signal);
      let got = w && await w.ask(id); if (w && !got) { w.end(); w = null; } if (!got && !make) break;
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
// ── 휴지통 ── 지운 것은 30일 동안 둔다. trash:<지운 때>-<글자> 하나에 { kind, ids, ... }, 그 상세 전적은 bin:<판>. 지운 것이라 백업에는 넣지 않는다
const HOLD = 30 * 86_400_000;
const change = async (fn) => { const t = (await db).transaction('kept', 'readwrite'); fn(t.objectStore('kept')); return new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); };
const move = (s, from, to) => { const r = s.get(from); r.onsuccess = () => { if (!r.result) return; s.put(r.result, to); s.delete(from); }; }; // 한 묶음(transaction) 안이라 도중에 꺼져도 한쪽에는 남는다
const madeAt = (k) => Number(k.split('-')[0]);
// ids: 상세 전적도 함께 지울 판. 목록 한 줄은 작아서 남긴다
export const toss = (kind, data, ids = []) => change((s) => { s.put({ ...data, kind, ids }, `trash:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`); for (const id of ids) move(s, `pack:${id}`, `bin:${id}`); });
export const trashed = async () => (await Promise.all((await all('trash')).map(async (key) => ({ ...await kept('readonly', (s) => s.get(`trash:${key}`)), key, at: madeAt(key) })))).filter((x) => x.kind).sort((a, b) => b.at - a.at);
export const untoss = ({ key, ids }) => change((s) => { s.delete(`trash:${key}`); for (const id of ids) move(s, `bin:${id}`, `pack:${id}`); });
// 완전히 지운다. keys가 없으면 30일이 지난 것만. 다시 받았다가 또 지운 판은 남은 쪽이 쓰므로 둔다
export async function burn(keys) {
  const gone = new Set(keys ?? (await all('trash')).filter((k) => madeAt(k) < Date.now() - HOLD)); if (!gone.size) return;
  const list = await trashed(), used = new Set(list.filter((x) => !gone.has(x.key)).flatMap((x) => x.ids));
  await change((s) => { for (const x of list) if (gone.has(x.key)) { s.delete(`trash:${x.key}`); for (const id of x.ids) if (!used.has(id)) s.delete(`bin:${id}`); } });
}

// 저장된 것을 하나씩 모두 풀어 본다. 읽기만 한다. { good: [{ id, at, dur }], bad: 깨진 상세 전적의 판 번호, rows: 판 → { at, who: 계정들 }, torn: 깨진 목록 줄 [판, 계정] }
export async function audit(step, ready) {
  const get = (k) => kept('readonly', (s) => s.get(k)), good = [], bad = [], rows = new Map(), torn = [];
  for (const k of await all('row')) {
    const [, id, who] = k.match(/^([^:]*):?(.*)$/), r = await get(`row:${k}`).catch(() => null);
    if (!Number.isFinite(r?.at)) torn.push([id, who]); else rows.set(id, { at: r.at, who: [...rows.get(id)?.who ?? [], who] });
  }
  const ids = await all('pack');
  for (const [n, id] of ids.entries()) {
    step(n, ids.length); await ready(); await rest();
    const p = await get(`pack:${id}`).then(unzip).catch(() => null); // 파일이 깨진 것도, 읽히지 않는 것도
    if (p?.id === id && Number.isFinite(p.at) && Array.isArray(p.players) && Array.isArray(p.tracks)) good.push({ id, at: p.at, dur: p.dur }); else bad.push(id);
  }
  return { good, bad, rows, torn };
}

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
