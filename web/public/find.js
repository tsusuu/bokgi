// PC 앱의 닉네임 검색. 판 기록은 앱이 배그에서 바로 받아(desktop/main.cjs가 이어 준다) 추리고, 추린 것은 PC에 남긴다
import { packer, info, PACK } from './pack.js';
import { eachEvent } from './stream.js';

// shortcut: 한 번 연 판은 지우지 않는다(판당 약 0.15MB). 수천 판을 여는 사람이 생기면 오래된 것부터 지운다
const db = new Promise((ok, no) => { const r = indexedDB.open('bokgi', 1); r.onupgradeneeded = () => r.result.createObjectStore('kept'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kept = async (mode, fn) => { const r = fn((await db).transaction('kept', mode).objectStore('kept')); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
// 저장소를 못 써도 화면은 나온다
const load = (k) => kept('readonly', (s) => s.get(k)).catch(() => undefined), save = (k, v) => kept('readwrite', (s) => s.put(v, k)).catch(() => {});

const post = async (path, body) => {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return r && (r.ok || r.status === 429) ? r.json() : { failed: r?.status ?? 0 };
};
const found = new Map();
export async function search(name, again) {
  if (!again && found.has(name)) return found.get(name);
  const r = await post('/app/search', { name });
  if (r.id) { found.set(name, r); localStorage.found = JSON.stringify([name, ...names().filter((x) => x !== name)].slice(0, 8)); localStorage.who = JSON.stringify({ id: r.id, name }); }
  return r;
}
export const names = () => JSON.parse(localStorage.found ?? '[]'), who = () => JSON.parse(localStorage.who ?? 'null');
export const tier = async (account) => { const r = await post(`/app/tier/${account}`); return r.wait ? { busy: true } : r; };
export const level = () => post('/app/level');
export const rp = async () => (await post('/app/level', { rp: 1 })).rp ?? { failed: 404 }; // 점수 기준표
export const clans = (body) => post('/app/clans', JSON.parse(body));

const raw = new Map();
function match(id) {
  if (!raw.has(id)) raw.set(id, fetch(`/pubg/matches/${id}`).then((r) => { if (!r.ok) throw new Error(`match ${r.status}`); return r.json(); }).catch((e) => { raw.delete(id); throw e; }));
  return raw.get(id);
}
// 목록 한 줄. account의 팀이 우리 팀
export async function row(id, account) {
  const k = `row:${id}:${account}`, old = await load(k);
  if (old?.v === PACK) return { id, state: 'ok', at: old.at, info: old };
  try { const i = info(packer(await match(id)).finish(), [account]); save(k, i); raw.delete(id); return { id, state: 'ok', at: i.at, info: i }; } catch { return { id, state: 'fail' }; }
}
export async function pack(id) {
  const k = `pack:${id}`, zip = await load(k), old = zip && await new Response(zip.stream().pipeThrough(new DecompressionStream('gzip'))).json().catch(() => null);
  if (old?.v === PACK) return old;
  try {
    const m = await match(id), p = packer(m), t = await fetch(`/telemetry${new URL(m.included.find((x) => x.type === 'asset').attributes.URL).pathname}`);
    if (!t.ok) throw new Error(`telemetry ${t.status}`);
    await eachEvent(t.body, p.take);
    const out = p.finish();
    if (!out.zones.length) throw new Error('기록이 비어 있음');
    save(k, await new Response(new Blob([JSON.stringify(out)]).stream().pipeThrough(new CompressionStream('gzip'))).blob());
    return out;
  } catch (e) { console.error(e); return old ?? { failed: 404 }; } finally { raw.delete(id); } // 형식이 바뀌었는데 배그에서 지워진 판은 저장해 둔 것을 쓴다
}
