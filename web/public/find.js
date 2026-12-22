// PC 앱의 닉네임 검색. 판 기록은 앱이 배그에서 바로 받아(desktop/main.cjs가 이어 준다) 추리고, 추린 것은 PC에 남긴다
import { packer, info, PACK } from './pack.js';
import { eachEvent } from './stream.js';
import { trend, unseen } from './rp.js';
import { Match, killers } from './review.js';
import { load, save, unpack, packed, past, digest } from './kept.js';
export { packed, past, digest };
import { deaths } from './deaths.js';

const post = async (path, body) => {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return r && (r.ok || r.status === 429) ? r.json() : { failed: r?.status ?? 0, code: (await r?.json().catch(() => null))?.code }; // code: 서버가 준 오류 코드
};
const found = new Map();
export async function search(name, again) {
  if (!again && found.has(name)) return found.get(name);
  const r = await post('/app/search', { name });
  if (r.id) { keepSums({ [name]: total(r) }); found.set(name, r); localStorage.found = JSON.stringify([name, ...names().filter((x) => x !== name)].slice(0, 8)); localStorage.who = JSON.stringify({ id: r.id, name }); }
  return r;
}
// 시작 화면에 보일 것: 사람마다 최근 순위, 이어 볼 매치
const box = (k, v) => { try { return JSON.parse(localStorage[k]); } catch { return v; } };
export const last = (name) => box('last', {})[name], opened = () => box('opened', []), as = (w) => { if (w) localStorage.who = JSON.stringify(w); };
export function remember(name, rows) { const l = rows.filter((g) => g.info?.rank); if (l.length) localStorage.last = JSON.stringify({ ...Object.fromEntries([...names(), ...stars()].filter((n) => last(n)).map((n) => [n, last(n)])), [name]: { at: l[0].at, ranks: l.slice(0, 6).map((g) => g.info.rank) } }); }
export function opening(id, i) { localStorage.opened = JSON.stringify([{ id, who: who(), map: i.map, rank: i.rank, kills: i.kills }, ...opened().filter((g) => g.id !== id)].slice(0, 4)); localStorage.fresh = JSON.stringify(fresh().filter((g) => g.id !== id)); }
// 마우스 사이드 버튼. 뒤로는 그 화면의 상위 화면(tools: 편의기능에서 열었으면 그 화면, list: 매치가 속한 목록), 앞으로는 그 화면에서 마지막에 연 하위 화면으로 한 단계
export const above = (hash, tools, list) => (/^#(s|deaths)\//.test(hash) ? hash.replace(/^#\w+/, '#p') : /^#(p\/|p$|tools$|$)/.test(hash) ? '#' : hash.startsWith('#tools/') ? '#tools' : hash.startsWith('#mortar') ? tools || '#tools/mortar' : hash === '#rp' ? tools || list : list);
const steps = () => { try { return JSON.parse(sessionStorage.steps); } catch { return {}; } }; // 상위 화면 → 거기서 마지막에 연 하위 화면
export const below = (hash) => steps()[hash];
export const entered = (hash, up) => { if (!/^#?(p|link-.*)?$/.test(hash)) sessionStorage.steps = JSON.stringify({ ...steps(), [up]: hash }); };
// 즐겨찾기. 검색 기록에서 밀려나거나 기록을 지워도 남는다
export const stars = () => box('stars', []);
export function star(name) { const l = stars(), on = !l.includes(name); localStorage.stars = JSON.stringify(on ? [...l, name] : l.filter((n) => n !== name)); if (!on && !names().includes(name)) localStorage.found = JSON.stringify([name, ...names()].slice(0, 8)); return on; } // 해제한 이름은 기록에 남겨 되돌릴 수 있게
// 즐겨찾기한 사람의 최근 15일 경쟁전 등락 합 { id, d: 합, n: 판 수 }. 배그가 아니라 우리 서버의 점수 기록에 한 번에 묻고 10분 동안 다시 묻지 않는다
const HOLD = 600_000, sums = () => box('sums', { at: 0, by: {} });
export const sum = (name) => sums().by[name];
const keepSums = (by, at = sums().at) => { const l = stars(); localStorage.sums = JSON.stringify({ at, by: Object.fromEntries(Object.entries({ ...sums().by, ...by }).filter(([n]) => l.includes(n))) }); };
const total = (r) => ({ id: r.id, d: (r.points ?? []).reduce((a, p) => a + p.delta, 0), n: r.points?.length ?? 0 });
let freshening = null, tried = new Map(); // tried: 번호를 모르는 이름을 마지막으로 물은 때
export const freshen = () => (freshening ??= (async () => {
  // shortcut: 번호를 모르는 이름은 열 때마다 5명, 등락은 50명까지. 즐겨찾기가 더 많은 사람이 생기면 나눠 묻는다
  const lost = stars().filter((n) => !sum(n) && Date.now() - (tried.get(n) ?? 0) > HOLD).slice(0, 5), old = Date.now() - sums().at > HOLD, ids = old ? stars().map((n) => sum(n)?.id).filter(Boolean).slice(0, 50) : [];
  const [all] = await Promise.all([ids.length ? post('/app/level', { sums: ids }) : null, ...lost.map(async (n) => { tried.set(n, Date.now()); const r = await post('/app/search', { name: n, auto: 1 }); if (r.id) keepSums({ [n]: total(r) }); })]);
  if (all?.sums) keepSums(Object.fromEntries(stars().filter((n) => ids.includes(sum(n)?.id)).map((n) => { const { id } = sum(n), s = all.sums[id]; return [n, { id, d: s?.d ?? 0, n: s?.n ?? 0 }]; })), Date.now());
  return lost.length > 0 || !!all?.sums;
})().catch(() => false).finally(() => { freshening = null; }));
// 이름을 주면 그 사람만, 없으면 모두 지운다
export function forget(name) {
  if (name === undefined) return ['found', 'last', 'season', 'opened', 'fresh', 'recent'].forEach((k) => localStorage.removeItem(k));
  for (const k of ['last', 'season']) { const l = box(k, {}); delete l[name]; localStorage[k] = JSON.stringify(l); }
  localStorage.found = JSON.stringify(names().filter((n) => n !== name)); for (const k of ['opened', 'fresh']) localStorage[k] = JSON.stringify(box(k, []).filter((g) => g.who?.name !== name));
}
export const names = () => JSON.parse(localStorage.found ?? '[]'), who = () => JSON.parse(localStorage.who ?? 'null');
export const tier = async (account) => { const r = await post(`/app/tier/${account}`); return r.wait ? { busy: true } : r; };
// 전적 맨 위의 시즌 기록. PC에 두고, 새 매치를 하지 않았으면 하루 동안 다시 묻지 않는다
// { tier, rp, rounds, kd, dmg, ..., at: 물은 때, first: 그때의 마지막 매치, since: 그 매치를 처음 본 때, log: 티어 추이의 재료 }. 못 물었으면 { busy, wait } · { failed }
const SETTLE = 600_000; // 끝난 매치가 시즌 기록에 늦게 들어올 수 있어, 새 매치를 보고 10분이 지난 뒤 한 번 더 묻는다
export const seasonOf = (name) => box('season', {})[name];
export async function season(name, id, first = '', points = []) {
  const old = seasonOf(name), now = Date.now();
  if (old && (now - old.at < SETTLE || (old.first === first && old.at - old.since > SETTLE && now - old.at < 86_400_000))) return old;
  const r = await post(`/app/tier/${id}`);
  if (r.wait || r.busy || r.failed !== undefined) return r;
  // 배그는 지금 점수만 주므로 물을 때마다 쌓는다. 봇이 재 온 점수(15일치)도 함께 남긴다. 판 수가 줄었으면 새 시즌
  const had = old && old.mode === r.mode && old.rounds <= r.rounds ? old.log ?? [] : [], log = r.rounds ? trend([...had, { at: Date.now(), rp: r.rp }], points, r.mode).slice(-300) : [];
  const s = { ...r, log, at: Date.now(), first, since: old?.first === first ? old.since : now }, keep = [...names(), ...stars()];
  localStorage.season = JSON.stringify({ ...Object.fromEntries(Object.entries(box('season', {})).filter(([n]) => keep.includes(n))), [name]: s });
  return s;
}
// '나'의 지금 점수(목표 티어). 저장해 둔 것보다 봇이 나중에 잰 점수가 있으면 그것. { rp } · {} 이번 시즌 기록 없음 · { wait } · { failed }
export async function myScore(name) {
  const old = seasonOf(name); if (old && Date.now() - old.at < SETTLE) return old.rounds ? { rp: old.rp } : {};
  const r = found.get(name) ?? await post('/app/search', { name, auto: 1 }); if (!r.id) return r;
  const s = await season(name, r.id, r.matches?.[0], r.points); if (!s.at) return s;
  const p = r.points?.find((x) => x.mode === s.mode);
  return s.rounds ? { rp: p?.at > s.at ? p.rp : s.rp } : {};
}
export const level = () => post('/app/level');
export const rp = async () => { const r = await post('/app/level', { rp: 1 }); return r.rp ?? { failed: 404, ...r }; }; // 점수 기준표
export const now = () => post('/app/level', { now: 1 }); // 편의기능 자료
// 디스코드 로그인(오른쪽 위 버튼). 열쇠는 이 앱에만 있고 서버는 해시만 안다. { key, name, pubg }
export const linked = () => box('link', null);
export const keep = (l) => { if (l) localStorage.link = JSON.stringify(l); else localStorage.removeItem('link'); };
export async function ask(act, more, key = linked()?.key) {
  const r = await post('/app/level', { ...more, act, key, guild: linked()?.guild });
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
  try { const i = info(packer(await match(id)).finish(), [account]); save(k, i); raw.delete(id); return { id, state: 'ok', at: i.at, info: i }; } catch { return old ? { id, state: 'ok', at: old.at, info: old } : { id, state: 'fail' }; }
}
export async function pack(id, signal) {
  const k = `pack:${id}`, old = await unpack(id);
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

// 정지 확인: 우리 팀을 기절시키거나 죽인 다른 팀 사람을 상세 전적에서 뽑아 30일 동안 지켜본다. 정지된 적이 있으면 계속 둔다. 명단은 PC에만 있고 서버에는 계정 번호만 묻는다
// { seen: { '판:내 계정': 판 시각 }, list: { 계정: { name, id, map, at, by: { id, name }, who: [잡힌 닉네임], ban, since, freed: [시작, 풀린 때, 시작을 봤는지] } } }. since: 정지된 것을 서버가 처음 본 때. 배그는 정지 종류만 알려 주고 기간과 끝나는 날은 알려 주지 않는다
const MONTH = 30 * 86_400_000, ASK = 10 * 60_000;
let book, polled = 0;
const foeBook = () => (book ??= load('foes').then((b) => b ?? { seen: {}, list: {} }));
// 지켜볼 닉네임: 내 닉네임과 즐겨찾기. 없으면 마지막에 찾은 사람
export const watched = () => { const l = [...new Set([mine(), ...stars()].filter(Boolean))]; return l.length ? l : names().slice(0, 1); };
export async function note(out, by) {
  const b = await foeBook(), k = `${out.id}:${by.id}`, team = out.players.find((p) => p.a === by.id)?.t;
  if (b.seen[k] || team === undefined) return;
  b.seen[k] = out.at;
  for (const { i } of killers(new Match(out), team)) {
    const { a, n } = out.players[i], old = b.list[a], who = [...new Set([...(old?.who ?? []), by.name])];
    if (a.startsWith('account.')) b.list[a] = old?.at > out.at ? { ...old, who } : { ...old, name: n, id: out.id, map: out.map, at: out.at, by, who };
  }
  polled = 0; await save('foes', b);
}
const watching = async () => { const b = await foeBook(), l = watched(); return Object.entries(b.list).filter(([, f]) => f.who.some((n) => l.includes(n))).sort((x, y) => y[1].at - x[1].at); };
// 첫 화면에 보일 것: 지켜보는 사람 수, 아직 모르는 사람 수, 정지된 사람, 풀린 사람(최근 것부터)
export async function foes() { const l = (await watching()).map(([, f]) => f); return { all: l.length, wait: l.filter((f) => !f.known).length, banned: l.filter((f) => f.ban).sort((x, y) => y.since - x.since), freed: l.filter((f) => !f.ban && f.freed).sort((x, y) => y.freed[1] - x.freed[1]) }; }
// 서버에 묻는다. 10분에 한 번. 바뀐 것이 있으면 true
export async function askBans() {
  if (Date.now() - polled < ASK) return false;
  const b = await foeBook(), now = Date.now(), old = JSON.stringify(b);
  for (const [k, at] of Object.entries(b.seen)) if (now - at > MONTH) delete b.seen[k];
  for (const [a, f] of Object.entries(b.list)) if (!f.ban && !f.freed && now - f.at > MONTH) delete b.list[a];
  const ids = (await watching()).slice(0, 1000).map(([a]) => a); // shortcut: 최근 1000명까지. 한 달에 더 많이 만나는 사람이 생기면 나눠 묻는다
  if (ids.length) {
    polled = now; const r = await post('/app/level', { bans: ids });
    if (!r.bans) { polled = 0; return false; }
    const wait = new Set(r.wait);
    for (const a of ids) if (!wait.has(a) && b.list[a]) { const f = b.list[a], [ban, at] = r.bans[a] ?? []; f.known = true; f.freed = r.freed?.[a] ?? (f.ban && !ban ? [f.since, now, 0] : f.freed); f.since = ban && (ban === f.ban ? Math.min(f.since, at) : at); f.ban = ban; }
  }
  if (JSON.stringify(b) === old) return false;
  await save('foes', b); return true;
}
// 최근 매치 확인 버튼: 지켜볼 닉네임마다 아직 안 본 최근 20판의 상세 전적을 받는다. 다시 누르면 그 전 20판. 창이 뒤로 가면 멈춘다
export async function scan(step) {
  const b = await foeBook(), people = await Promise.all(watched().map((n) => search(n, true))), bad = people.find((r) => !r.id), todo = people.filter((r) => r.id).flatMap((r) => r.matches.filter((id) => !b.seen[`${id}:${r.id}`]).slice(0, 20).map((id) => [id, r]));
  return bad && !todo.length ? bad : gather(todo, step);
}
// 상세 전적을 이어서 받아 PC에 남긴다. todo: [판 번호, { id: 계정, name }]. 창이 뒤로 가면 멈춘다. { done: 받은 수 } · { stopped, done } · { failed }
export async function gather(todo, step) {
  const stop = new AbortController(), off = () => { if (!document.hasFocus()) stop.abort(); };
  addEventListener('blur', off);
  try {
    let done = 0;
    for (const [n, [id, r]] of todo.entries()) {
      step(n, todo.length);
      const out = await pack(id, stop.signal);
      if (stop.signal.aborted || !document.hasFocus()) return { stopped: true, done };
      if (!out.failed) { save(`row:${id}:${r.id}`, info(out, [r.id])); await note(out, { id: r.id, name: r.name }); done++; }
    }
    return done || !todo.length ? { done } : { failed: 0 };
  } finally { removeEventListener('blur', off); }
}

// 경기 후 자동 새로고침: 내 닉네임의 새 매치를 찾아 목록 한 줄과 상세 전적을 미리 받아 둔다.
// 앱 창이 앞에 있을 때만 한다. 게임 중에는 창이 뒤에 있으므로 조회·계산·타이머가 모두 없고, 받던 것도 멈춘다
const GAP = 150_000, IDLE = 900_000, tries = new Map();
let tell = () => {}, timer, work = null, running = null, asked = 0, hold = 0, gap = GAP;
export const fresh = () => box('fresh', []); // 준비됐고 아직 열지 않은 매치
export const mine = () => localStorage.mine ?? linked()?.pubg ?? ''; // 끄면 빈 글자가 남는다
export const self = () => mine() || linked()?.pubg || ''; // 자동 새로고침을 꺼도 로그인한 닉네임은 남는다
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
      const g = await row(id, r.id), out = g.info && !gone() && await pack(id, signal), ok = out && !out.failed;
      if (gone()) break;
      if (ok) await note(out, { id: r.id, name });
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

// 자주 죽는 상황: 최근 경쟁전·일반전 20판의 죽음. 상세 전적이 없는 판만 배그에서 받고(조회 한도 없음), 창이 뒤로 가면 멈췄다가 돌아오면 이어 한다
// step({ list, done, failed, all })은 판마다, on()이 거짓이면 그만둔다
const LAST = 20, front = () => (document.hasFocus() ? null : new Promise((ok) => addEventListener('focus', ok, { once: true })));
export async function lastDeaths(name, on, step) {
  const r = await search(name); if (!r.id) return r;
  const rows = [], s = { id: r.id, list: [], done: 0, failed: 0, all: 0 };
  for (let i = 0; i < r.matches.length && rows.length < LAST; i += LAST) { await front(); if (!on()) return s; rows.push(...(await Promise.all(r.matches.slice(i, i + LAST).map((id) => row(id, r.id)))).filter((g) => ['competitive', 'official'].includes(g.info?.type) && /^(solo|duo|squad)(-fpp)?$/.test(g.info.mode))); }
  s.all = Math.min(rows.length, LAST); step(s);
  for (const g of rows.slice(0, LAST)) {
    let out, stop;
    do {
      await front(); if (!on()) return s;
      stop = new AbortController(); const off = () => { if (!document.hasFocus()) stop.abort(); }; addEventListener('blur', off);
      out = await pack(g.id, stop.signal); removeEventListener('blur', off);
    } while (out.failed && stop.signal.aborted);
    if (out.failed) s.failed++; else { s.list.push(...deaths(new Match(out), r.id).map((d) => ({ ...d, id: g.id, at: g.at, map: g.info.map }))); s.done++; }
    if (!on()) return s; step(s);
  }
  return s;
}
