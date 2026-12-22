// PC 앱의 닉네임 검색. 판 기록은 앱이 배그에서 바로 받아(desktop/main.cjs가 이어 준다) 추리고, 추린 것은 PC에 남긴다
import { packer, info, PACK } from './pack.js';
import { eachEvent } from './stream.js';
import { unseen } from './rp.js';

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
// 시작 화면에 보일 것: 사람마다 최근 순위, 이어 볼 매치
const box = (k, v) => { try { return JSON.parse(localStorage[k]); } catch { return v; } };
export const last = (name) => box('last', {})[name], opened = () => box('opened', []), as = (w) => { if (w) localStorage.who = JSON.stringify(w); };
export function remember(name, rows) { const l = rows.filter((g) => g.info?.rank); if (l.length) localStorage.last = JSON.stringify({ ...Object.fromEntries(names().filter((n) => last(n)).map((n) => [n, last(n)])), [name]: { at: l[0].at, ranks: l.slice(0, 6).map((g) => g.info.rank) } }); }
export function opening(id, i) { localStorage.opened = JSON.stringify([{ id, who: who(), map: i.map, rank: i.rank, kills: i.kills }, ...opened().filter((g) => g.id !== id)].slice(0, 4)); localStorage.fresh = JSON.stringify(fresh().filter((g) => g.id !== id)); }
// 이름을 주면 그 사람만, 없으면 모두 지운다
export function forget(name) {
  if (name === undefined) return ['found', 'last', 'opened', 'fresh', 'recent'].forEach((k) => localStorage.removeItem(k));
  const l = box('last', {}); delete l[name];
  localStorage.found = JSON.stringify(names().filter((n) => n !== name)); localStorage.last = JSON.stringify(l); for (const k of ['opened', 'fresh']) localStorage[k] = JSON.stringify(box(k, []).filter((g) => g.who?.name !== name));
}
export const names = () => JSON.parse(localStorage.found ?? '[]'), who = () => JSON.parse(localStorage.who ?? 'null');
export const tier = async (account) => { const r = await post(`/app/tier/${account}`); return r.wait ? { busy: true } : r; };
export const level = () => post('/app/level');
export const rp = async () => (await post('/app/level', { rp: 1 })).rp ?? { failed: 404 }; // 점수 기준표
export const now = () => post('/app/level', { now: 1 }); // 편의기능 자료
// 디스코드 로그인(오른쪽 위 버튼). 열쇠는 이 앱에만 있고 서버는 해시만 안다. { key, name, pubg }
export const linked = () => box('link', null);
export const keep = (l) => { if (l) localStorage.link = JSON.stringify(l); else localStorage.removeItem('link'); };
export async function ask(act, more, key = linked()?.key) {
  const r = await post('/app/level', { ...more, act, key });
  if (r.none && key === linked()?.key) keep(null); // 서버에서 풀린 연결
  return r;
}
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
export async function pack(id, signal) {
  const k = `pack:${id}`, zip = await load(k), old = zip && await new Response(zip.stream().pipeThrough(new DecompressionStream('gzip'))).json().catch(() => null);
  if (old?.v === PACK) return old;
  try {
    const m = await match(id), p = packer(m), t = await fetch(`/telemetry${new URL(m.included.find((x) => x.type === 'asset').attributes.URL).pathname}`, { signal });
    if (!t.ok) throw new Error(`telemetry ${t.status}`);
    await eachEvent(t.body, p.take);
    const out = p.finish();
    if (!out.zones.length) throw new Error('기록이 비어 있음');
    save(k, await new Response(new Blob([JSON.stringify(out)]).stream().pipeThrough(new CompressionStream('gzip'))).blob());
    return out;
  } catch (e) { if (!signal?.aborted) console.error(e); return old ?? { failed: 404 }; } finally { raw.delete(id); } // 형식이 바뀌었는데 배그에서 지워진 판은 저장해 둔 것을 쓴다
}

// 경기 후 자동 준비: 내 닉네임의 새 매치를 찾아 목록 한 줄과 상세 전적을 미리 받아 둔다.
// 앱 창이 앞에 있을 때만 한다. 게임 중에는 창이 뒤에 있으므로 조회·계산·타이머가 모두 없고, 받던 것도 멈춘다
const GAP = 150_000, IDLE = 900_000, tries = new Map();
let tell = () => {}, timer, work = null, running = null, asked = 0, hold = 0, gap = GAP;
export const fresh = () => box('fresh', []); // 준비됐고 아직 열지 않은 매치
export const mine = () => localStorage.mine ?? linked()?.pubg ?? ''; // 끄면 빈 글자가 남는다
export function setMine(name) { localStorage.mine = name; work?.abort(); asked = hold = 0; gap = GAP; wake(); }
function wake() { clearTimeout(timer); if (!work && mine() && document.hasFocus()) timer = setTimeout(() => { if (document.hasFocus()) run(); }, Math.max(0, hold - Date.now(), asked + gap - Date.now())); }
// force: 새로고침 버튼. 봇이 모은 판 대신 배그에 바로 묻는다. { found: 새 매치 수 } · { wait: 초 } · { failed } · { stopped }
async function look(force) {
  const name = mine(), { signal } = work = new AbortController(), rows = [], gone = () => signal.aborted || !document.hasFocus(); // 유튜브 칸에서 바로 다른 창으로 가면 blur가 오지 않는다
  asked = Date.now();
  try {
    const r = await post('/app/search', force ? { name } : { name, auto: 1 });
    if (r.wait) hold = Date.now() + r.wait * 1000;
    if (gone()) return { stopped: true };
    if (!r.id) return r;
    const old = box('known', null), first = old?.name !== name, ids = first ? r.matches.slice(1) : old.ids; // 처음에는 마지막 한 판만
    for (const id of unseen(r.matches, ids, tries)) {
      const g = await row(id, r.id), ok = g.info && !gone() && !(await pack(id, signal)).failed;
      if (gone()) break;
      tries.set(id, (tries.get(id) ?? 0) + 1);
      if (ok) rows.unshift(g);
      if (ok || tries.get(id) >= 3) { ids.unshift(id); tries.delete(id); } // 기록이 늦게 올라올 수 있어 세 번까지 해 본다
    }
    if (name !== mine()) return { stopped: true };
    localStorage.known = JSON.stringify({ name, ids: ids.slice(0, 500) });
    if (rows.length) {
      localStorage.fresh = JSON.stringify([...rows.map((g) => ({ id: g.id, who: { id: r.id, name }, map: g.info.map, rank: g.info.rank, kills: g.info.kills })), ...fresh()].slice(0, 3));
      const f = found.get(name); if (f) f.matches = [...new Set([...rows.map((g) => g.id), ...f.matches])];
    }
    const was = localStorage.recent;
    if (!gone()) { // 첫 화면 요약의 재료. 한 번 받은 판은 PC에 남아 있다
      const l = (await Promise.all(r.matches.slice(0, 30).map((id) => row(id, r.id)))).filter((g) => g.info);
      if (name === mine()) localStorage.recent = JSON.stringify({ name, rows: l.map(({ at, info: { type, rank, kills, dmg } }) => ({ at, info: { type, rank, kills, dmg } })), points: (r.points ?? []).map(({ at, delta }) => ({ at, delta })) });
    }
    gap = rows.length ? GAP : Math.min(gap * 1.5, IDLE); // 새 판이 없으면 점점 드물게
    tell(name, rows, r.points ?? [], was !== localStorage.recent);
    return { found: rows.length };
  } finally { work = null; wake(); }
}
const run = (force) => (running ??= look(force).catch((e) => (console.error(e), { failed: 0 })).finally(() => { running = null; }));
export const refresh = () => { clearTimeout(timer); return run(true); };
export const recent = () => { const r = box('recent', null); return r?.name === mine() ? r : null; };
export function watch(f) {
  tell = f;
  addEventListener('focus', () => { gap = GAP; wake(); });
  addEventListener('blur', () => { if (!document.hasFocus()) { clearTimeout(timer); work?.abort(); } }); // 유튜브 칸을 누른 것은 창을 떠난 것이 아니다
  wake();
}
