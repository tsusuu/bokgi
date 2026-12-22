// 앱이 PC(IndexedDB)에 남긴 매치. 받은 것은 배그에서 지워진 뒤(14일)에도 남는다. 여러 매치를 모아 보는 화면은 digest로 읽는다.
// row:<판>:<계정> 목록 한 줄 · pack:<판> 상세 전적(gzip) · <종류>:<판>:<계정> digest가 남긴 계산 결과
import { Match } from './review.js';

// shortcut: 한 번 연 판은 지우지 않는다(판당 약 0.15MB). 수천 판을 여는 사람이 생기면 오래된 것부터 지운다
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
// 여러 판에서 한 사람의 값을 판마다 하나씩 뽑는다. make(Match, 그 사람 번호)의 결과를 PC에 남겨 다음에는 다시 풀지 않는다. make를 고치면 v를 올린다.
// 상세 전적이 없는 판과 그 사람이 없는 판은 뺀다. signal: 화면을 떠나면 멈춤, ready: 한 판을 풀기 전에 기다릴 것(앱이 앞에 올 때까지), step(끝낸 수, 전체)
export async function digest(kind, v, account, ids, make, { signal, ready, step } = {}) {
  const have = await packed(), todo = ids.filter((id) => have.has(id)), out = [];
  for (const [n, id] of todo.entries()) {
    const k = `${kind}:${id}:${account}`; let old = await load(k);
    if (old?.v !== v) {
      step?.(n, todo.length); await ready?.(); if (signal?.aborted) break;
      const p = await unpack(id), i = p?.players.findIndex((x) => x.a === account) ?? -1;
      if (i < 0) continue;
      try { old = { v, of: make(new Match(p), i) }; } catch (e) { console.error(e); continue; }
      await save(k, old);
    }
    if (signal?.aborted) break;
    out.push({ id, ...old.of });
  }
  return out;
}
