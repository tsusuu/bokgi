// PC 앱의 닉네임 검색. 판 기록은 앱이 배그에서 바로 받아(desktop/main.cjs가 이어 준다) 추리고, 추린 것은 PC에 남긴다
import { packer, info, PACK, PUB } from './pack.js';
import { eachEvent } from './stream.js';
import { trend, unseen } from './rp.js';
import { useOf } from './uses.js';
import { Match, killers } from './review.js';
import { load, save, unpack, packed, past, digest, zip, dump, restore as unload, packs, drop } from './kept.js';
export { packed, past, digest, packs };
import { deaths, whyOf } from './deaths.js';
import { habit, habits as team, peek, PEEK, ranking } from './stats.js';

const post = async (path, body) => {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return r && (r.ok || r.status === 429) ? r.json() : { failed: r?.status ?? 0, code: (await r?.json().catch(() => null))?.code }; // code: 서버가 준 오류 코드
};
// '나'는 서버가 2분, 다른 사람은 10~15분 동안 같은 답을 준다
const seek = (name, auto) => post('/app/search', { name, auto, me: name === self() ? 1 : undefined });
const found = new Map();
export async function search(name, again) {
  if (!again && found.has(name)) { as({ id: found.get(name).id, name }); return found.get(name); } // 그사이 다른 사람의 매치를 봤어도 다시 이 사람으로
  const r = await seek(name);
  if (r.id) { keepSums({ [name]: total(r) }); found.set(name, r); localStorage.found = JSON.stringify([name, ...names().filter((x) => x !== name)].slice(0, 8)); localStorage.who = JSON.stringify({ id: r.id, name }); }
  return r;
}
// 시작 화면에 보일 것: 사람마다 최근 순위, 이어 볼 매치
const box = (k, v) => { try { return JSON.parse(localStorage[k]); } catch { return v; } };
export const last = (name) => box('last', {})[name], opened = () => box('opened', []), as = (w) => { if (w) localStorage.who = JSON.stringify(w); };
export function remember(name, rows) { const l = rows.filter((g) => g.info?.rank); if (l.length) localStorage.last = JSON.stringify({ ...Object.fromEntries([...names(), ...stars()].filter((n) => last(n)).map((n) => [n, last(n)])), [name]: { at: l[0].at, ranks: l.slice(0, 6).map((g) => g.info.rank) } }); }
export function opening(id, i) { localStorage.opened = JSON.stringify([{ id, who: who(), map: i.map, rank: i.rank, kills: i.kills }, ...opened().filter((g) => g.id !== id)].slice(0, 4)); localStorage.fresh = JSON.stringify(fresh().filter((g) => g.id !== id)); }
// 마우스 사이드 버튼. 뒤로는 그 화면의 상위 화면(tools: 편의기능에서 열었으면 그 화면, list: 매치가 속한 목록), 앞으로는 그 화면에서 마지막에 연 하위 화면으로 한 단계
export const above = (hash, tools, list) => (/^#(s|deaths)\//.test(hash) ? hash.replace(/^#\w+/, '#p') : /^#(p\/|p$|vs$|tools$|saved$|meta(\/|$)|$)/.test(hash) ? '#' : hash.startsWith('#tools/') ? '#tools' : hash.startsWith('#mortar') ? tools || '#tools/mortar' : hash === '#rp' ? tools || list : list);
const steps = () => { try { return JSON.parse(sessionStorage.steps); } catch { return {}; } }; // 상위 화면 → 거기서 마지막에 연 하위 화면
export const below = (hash) => steps()[hash];
export const entered = (hash, up) => { if (!/^#?(p|link-.*)?$/.test(hash)) sessionStorage.steps = JSON.stringify({ ...steps(), [up]: hash }); };
// 연 기능의 횟수 { 이름: n }(uses.js). 동의한 사람만 세고(localStorage.count: '1' 동의, '0' 동의 안 함, 없으면 아직 안 고름), 돌아가거나 같은 기능 안에서 옮긴 것은 세지 않는다
export const counting = () => localStorage.count;
export function count(on) { localStorage.count = on ? '1' : '0'; if (!on) localStorage.removeItem('uses'); }
export function used(hash, old) {
  const k = useOf(hash); if (counting() !== '1' || !k || k === useOf(old) || below(hash) === old) return;
  const l = box('uses', {}); localStorage.uses = JSON.stringify({ ...l, [k]: (l[k] ?? 0) + 1 });
}
// 즐겨찾기. 검색 기록에서 밀려나거나 기록을 지워도 남는다
export const stars = () => box('stars', []);
// 즐겨찾기한 클랜 [{ id, name, tag }]
export const clanStars = () => box('clans', []);
export function starClan({ id, name, tag }) { const l = clanStars(), on = !l.some((c) => c.id === id); localStorage.clans = JSON.stringify(on ? [...l, { id, name, tag }] : l.filter((c) => c.id !== id)); return on; }
// 클랜이 이름이나 태그를 바꿨으면 즐겨찾기도 바꾼다
export function knownClan({ id, name, tag }) { if (name && clanStars().some((c) => c.id === id)) localStorage.clans = JSON.stringify(clanStars().map((c) => (c.id === id ? { id, name, tag } : c))); }
export function star(name) { const l = stars(), on = !l.includes(name); localStorage.stars = JSON.stringify(on ? [...l, name] : l.filter((n) => n !== name)); if (!on && !names().includes(name)) localStorage.found = JSON.stringify([name, ...names()].slice(0, 8)); return on; } // 해제한 이름은 기록에 남겨 되돌릴 수 있게
// 즐겨찾기한 매치 [{ id, who, map, rank, kills }], 나중에 넣은 것부터. who: 누구의 매치로 볼지(목록 한 줄 row:<판>:<계정>을 찾는 데도 쓴다). 매치 기록은 kept.js에 있다
export const saved = () => box('saved', []);
export function saveMatch(id, who, i) { const l = saved(), rest = l.filter((g) => g.id !== id), on = rest.length === l.length; localStorage.saved = JSON.stringify(on ? [{ id, who, map: i.map, rank: i.rank, kills: i.kills }, ...l] : rest); return on; }
// 즐겨찾기한 매치의 목록 줄, 최근에 한 매치부터. lacks: 상세 전적이 없음, thin: 없는데 배그에서도 지워짐(14일)
export async function savedRows() {
  const have = await packed(), rows = await Promise.all(saved().map(async ({ id, who }) => { const g = await row(id, who?.id), lacks = !have.has(id); return { ...g, who, lacks, thin: lacks && Date.now() - g.at > 14 * 86_400_000 }; }));
  return rows.filter((g) => g.info).sort((a, b) => b.at - a.at);
}
// 즐겨찾기한 사람의 최근 15일 경쟁전 등락 합 { id, d: 합, n: 판 수 }. 배그가 아니라 우리 서버의 점수 기록에 한 번에 묻고 10분 동안 다시 묻지 않는다
const HOLD = 600_000, sums = () => box('sums', { at: 0, by: {} });
export const sum = (name) => sums().by[name];
const keepSums = (by, at = sums().at) => { const l = stars(); localStorage.sums = JSON.stringify({ at, by: Object.fromEntries(Object.entries({ ...sums().by, ...by }).filter(([n]) => l.includes(n))) }); };
const total = (r) => ({ id: r.id, d: (r.points ?? []).reduce((a, p) => a + p.delta, 0), n: r.points?.length ?? 0 });
let freshening = null, tried = new Map(); // tried: 번호를 모르는 이름을 마지막으로 물은 때
export const freshen = () => (freshening ??= (async () => {
  // shortcut: 번호를 모르는 이름은 열 때마다 5명, 등락은 50명까지. 즐겨찾기가 더 많은 사람이 생기면 나눠 묻는다
  const lost = stars().filter((n) => !sum(n) && Date.now() - (tried.get(n) ?? 0) > HOLD).slice(0, 5), old = Date.now() - sums().at > HOLD, ids = old ? stars().map((n) => sum(n)?.id).filter(Boolean).slice(0, 50) : [];
  const [all] = await Promise.all([ids.length ? post('/app/level', { sums: ids }) : null, ...lost.map(async (n) => { tried.set(n, Date.now()); const r = await seek(n, 1); if (r.id) keepSums({ [n]: total(r) }); })]);
  if (all?.sums) keepSums(Object.fromEntries(stars().filter((n) => ids.includes(sum(n)?.id)).map((n) => { const { id } = sum(n), s = all.sums[id]; return [n, { id, d: s?.d ?? 0, n: s?.n ?? 0 }]; })), Date.now());
  return lost.length > 0 || !!all?.sums;
})().catch(() => false).finally(() => { freshening = null; }));
// 즐겨찾기한 사람 { id, name }. 아는 번호면 묻지 않는다. 모르면 자동 확인, 그래도 모르면 검색 한 번
export async function starred(name) { if (!sum(name)) await freshen(); return sum(name) ? { id: sum(name).id, name } : search(name); }
// 상세 전적이 PC에 있을 만한 그 사람의 경쟁전·일반전 판 번호. 짝의 목록에서 같은 팀이었던 판도 쓴다. more: 검색으로 안 판 번호. lack: 그중 받아야 하는 것
export async function kept(me, mate, more = []) {
  const [mine, his, have] = await Promise.all([past(me.id), mate ? past(mate.id) : [], packed()]), rows = [...mine, ...his.filter((g) => g.info.names?.includes(me.name))];
  const other = new Set(rows.filter((g) => !['competitive', 'official'].includes(g.info.type)).map((g) => g.id)), ids = [...new Set([...more, ...rows.map((g) => g.id)])].filter((id) => !other.has(id));
  return { ids: ids.filter((id) => have.has(id)), lack: more.filter((id) => !have.has(id) && !other.has(id)) };
}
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
  const r = found.get(name) ?? await seek(name, 1); if (!r.id) return r;
  const s = await season(name, r.id, r.matches?.[0], r.points); if (!s.at) return s;
  const p = r.points?.find((x) => x.mode === s.mode);
  return s.rounds ? { rp: p?.at > s.at ? p.rp : s.rp } : {};
}
// 한 사람의 최근 14일 경쟁전 { id, games: [{ id, at, rank, kills, assists, delta?, s? }] }, 새 판부터. 매치 정보만 받고(상세 전적은 안 받음) 뽑은 것은 PC에 남긴다. delta는 봇이 잰 판만. played: BP를 주는 모든 매치(목표 BP)
// shortcut: 최근 200매치까지. 14일에 그보다 많이 하는 사람은 하루 판 수가 적게 잡힌다
export async function myGames(name, on) {
  const r = found.get(name) ?? await seek(name, 1); if (!r.id) return r;
  const ids = r.matches.slice(0, 200), out = [], real = new Map((r.points ?? []).map((p) => [p.id, p])); let lost = 0;
  for (let i = 0; i < ids.length; i += 10) {
    await front(); if (!on()) return { stopped: true };
    out.push(...await Promise.all(ids.slice(i, i + 10).map(async (id) => {
      const k = `game:${id}:${r.id}`, old = await load(k); if (old?.sv != null) return { id, ...old };
      try { const p = packer(await match(id)).finish(), x = p.players.find((y) => y.a === r.id), g = { at: p.at, type: p.type, rank: x.r, kills: x.k, assists: x.as, dmg: x.dm, sv: x.sv, teams: new Set(p.players.map((y) => y.t)).size }; raw.delete(id); save(k, g); return { id, ...g }; } catch { if (old) return { id, ...old }; lost++; return null; }
    })));
  }
  if (lost && lost === ids.length) return { failed: 0 };
  return { id: r.id, lost, played: out.filter((g) => g?.sv != null && !['custom', 'training'].includes(g.type) && Date.now() - g.at < 14 * 86_400_000), games: out.filter((g) => g?.type === 'competitive' && g.rank && Date.now() - g.at < 14 * 86_400_000).map((g) => { const p = real.get(g.id); return p ? { ...g, delta: p.delta, s: p.rp - p.delta } : g; }).sort((a, b) => b.at - a.at) };
}
// 그 매치들에서 죽은 상황 [{ id, why: [이름표] }]. 상세 전적을 받아 둔 매치만
export const whys = (account, ids, on) => digest('why', 1, account, ids, (m) => whyOf(m, account), { ready: front, signal: { get aborted() { return !on(); } } });
// 상세 전적의 양각과 미사용 소모품: 이 매치와 그전 매치(같은 종류·모드) 30개까지. 웹의 /api/habits와 같은 모양. out: 상세 전적, signal: 화면을 떠나면 멈춤
export async function habits(out, account, signal) {
  const me = out.players.find((p) => p.a === account); if (!me) return [];
  const squad = out.players.filter((p) => p.t === me.t).map((p) => p.a), ids = (await past(account, [out.id])).filter((g) => !g.thin && g.at < out.at && g.info.type === out.type && g.info.mode === out.mode).slice(0, 29).map((g) => g.id);
  return [team(await digest('habit', 1, account, [out.id, ...ids], habit, { signal, ready: front }), squad)];
}
// 모두에게 같은 값. 서버가 때마다 만들어 둔 것을 받아 PC에 두고, 그동안은 다시 묻지 않는다. 물을 때는 가진 것을 모두 한 번에 확인해 바뀐 것만 받는다. 기능 횟수는 하루에 한 번 여기 얹어 보내 요청이 늘지 않는다
const SHARED = ['now', 'level', 'rp', 'board', 'streamers', 'clans'], got = {}, hour = 3600_000; // got: { at: 서버가 만든 때, data, seen: 확인한 때 }
let line = Promise.resolve(); // 동시에 물어도 차례로 하나씩
const share = (kind) => (line = line.catch(() => {}).then(async () => {
  const k = (x) => `pub:${PUB}:${x}`, now = Date.now(); for (const x of SHARED) got[x] ??= await load(k(x));
  const old = got[kind], age = old ? Math.abs(now - old.seen) : Infinity;
  if (age < hour && (kind !== 'board' || age < hour / 6 || now < old.data.at + 2 * hour)) return old.data; // 랭킹은 봇이 2시간마다 새로 읽는다. 그때가 지나면 10분마다 확인
  const ask = SHARED.filter((x) => x === kind || got[x]), uses = Math.abs(now - box('usesAt', 0)) > 24 * hour && box('uses', null) || undefined, r = await post('/app/level', { have: Object.fromEntries(ask.map((x) => [x, got[x]?.at ?? 0])), uses });
  if (!r.have) return old?.data ?? r; // 못 물었으면 가진 것을 쓰고 다음에 다시 묻는다
  if (uses) { localStorage.usesAt = now; localStorage.uses = JSON.stringify(Object.fromEntries(Object.entries(box('uses', {})).map(([x, n]) => [x, n - (uses[x] ?? 0)]).filter(([, n]) => n > 0))); } // 보내는 사이 더 센 것은 남긴다
  for (const x of ask) { got[x] = { ...(r.have[x] ?? got[x]), seen: now }; save(k(x), got[x]); }
  return got[kind].data;
}));
export const level = () => share('level'), now = () => share('now'), streamers = () => share('streamers'), board = () => share('board'), clanBoard = () => share('clans'); // 티어별 평균, 편의기능 자료, 스스로 등록한 스트리머, 아시아 경쟁전 상위 500위, 클랜 랭킹(web/src/ladder.js)
export const rp = async () => { const r = await share('rp'); return r.rp ?? { failed: 404, ...r }; }; // 점수 기준표
// 경쟁전마다 내 시작 점수와, 상대 가운데 서버가 점수를 아는 사람들의 점수 [{ at, mine, all, of: 상대 수 }]. list: brief들, points: 검색 결과의 점수 기록.
// 상대 점수는 판이 끝나고 몇 시간에 걸쳐 모이므로 12시간이 지난 것만 PC에 남긴다
export async function met(list, points = []) {
  const mine = new Map(points.map((p) => [p.id, p.rp - p.delta])), out = [], ask = [];
  for (const g of list.filter((g) => g.foes.length).sort((a, b) => b.at - a.at)) { const old = await load(`met:${g.id}`); if (old) out.push(old); else if (mine.has(g.id)) ask.push(g); }
  for (let i = 0; i < Math.min(60, ask.length); i += 20) { // 한 번 열 때 세 번까지만 묻는다
    const part = ask.slice(i, i + 20), r = await post('/app/level', { met: part.map((g) => [g.at, g.mode, g.foes]) }); if (!r.met) break;
    for (const [n, g] of part.entries()) { const x = { at: g.at, mine: mine.get(g.id), all: r.met[n], of: g.foes.length }; out.push(x); if (Date.now() - g.at > 12 * 3600_000) save(`met:${g.id}`, x); }
  }
  return out;
}
// 디스코드 로그인(오른쪽 위 버튼). 열쇠는 이 앱에만 있고 서버는 해시만 안다. { key, name, pubg }
export const linked = () => box('link', null);
export const keep = (l) => { if (l) localStorage.link = JSON.stringify(l); else localStorage.removeItem('link'); };
export async function ask(act, more, key = linked()?.key) {
  const r = await post('/app/level', { ...more, act, key, guild: linked()?.guild });
  if (r.none && key === linked()?.key) keep(null); // 서버에서 풀린 연결
  return r;
}
export const clan = (id) => post('/app/level', { clan: id }); // 클랜 화면
// 이름이나 태그가 q로 시작하는 클랜. 못 물었으면 빈 목록이고 기억하지 않는다
const hits = new Map();
export async function findClans(q) {
  const k = q.toLowerCase(); if (q.length < 2) return [];
  if (!hits.has(k)) { const { clans } = await post('/app/level', { find: q }); if (!clans) return []; hits.set(k, clans); }
  return hits.get(k);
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
// aimed: 어느 탄이 맞았는지가 없는 예전 묶음이면 다시 받는다
export async function pack(id, signal, aimed) {
  const k = `pack:${id}`, old = await unpack(id);
  if (old?.v === PACK && (!aimed || old.aimed)) return old;
  try {
    const m = await match(id), p = packer(m), t = await fetch(`/telemetry${new URL(m.included.find((x) => x.type === 'asset').attributes.URL).pathname}`, { signal });
    if (!t.ok) throw new Error(`telemetry ${t.status}`);
    await eachEvent(t.body, p.take);
    const out = p.finish();
    if (!out.zones.length) throw new Error('기록이 비어 있음');
    save(k, await zip(out));
    return out;
  } catch (e) { if (!signal?.aborted) console.error(e); return old ?? { failed: 404 }; } finally { raw.delete(id); } // 형식이 바뀌었는데 배그에서 지워진 판은 저장해 둔 것을 쓴다
}

// 매치 목록에서 펼친 칸. 상세 전적이 PC에 있으면 그것으로 센다(두 번째부터는 남긴 값). 없으면 매치 요약만으로 내고, 그때는 me가 없다
export async function peeked(id, account) {
  const [old] = await digest('peek', PEEK, account, [id], peek); if (old) return old;
  const { players } = packer(await match(id)).finish(); return ranking(players, players.find((p) => p.a === account).t);
}

// 정지 확인: 우리 팀을 기절시키거나 죽인 다른 팀 사람을 상세 전적에서 뽑아 30일 동안 지켜본다. 정지된 적이 있으면 계속 둔다. 명단은 PC에만 있고 서버에는 계정 번호만 묻는다
// { seen: { '판:내 계정': 판 시각 }, list: { 계정: { name, id, map, at, by: { id, name }, who: [잡힌 닉네임], ban, since, freed: [시작, 풀린 때, 시작을 봤는지] } } }. since: 정지된 것을 서버가 처음 본 때. 배그는 정지 종류만 알려 주고 기간과 끝나는 날은 알려 주지 않는다
const MONTH = 30 * 86_400_000, ASK = 10 * 60_000;
let book, polled = 0;
const foeBook = () => (book ??= load('foes').then((b) => b ?? { seen: {}, list: {} }));
// 지켜볼 닉네임: 내 닉네임과 즐겨찾기. 없으면 마지막에 찾은 사람
export const watched = () => { const l = [...new Set([mine(), ...stars()].filter(Boolean))]; return l.length ? l : names().slice(0, 1); };
export async function note(out, by, m) { // m: 이미 읽은 판(Match). 없으면 새로 읽는다
  const b = await foeBook(), k = `${out.id}:${by.id}`, team = out.players.find((p) => p.a === by.id)?.t;
  if (b.seen[k] || team === undefined) return;
  b.seen[k] = out.at;
  for (const { i } of killers(m ?? new Match(out), team)) {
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
export async function gather(todo, step, aimed) {
  const stop = new AbortController(), off = () => { if (!document.hasFocus()) stop.abort(); };
  addEventListener('blur', off);
  try {
    let done = 0;
    for (const [n, [id, r]] of todo.entries()) {
      step(n, todo.length);
      const out = await pack(id, stop.signal, aimed);
      if (aimed && out.aimed) await save(`brief:${id}:${r.id}`, null); // 통계를 다시 계산하게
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
    const r = await seek(name, force ? undefined : 1);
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
    return { found: rows.length, at: r.at };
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

// 저장 공간 정리(설정). 즐겨찾기한 매치와 언제 했는지 모르는 매치는 남긴다
export const older = (list, days) => { const keep = new Set(saved().map((g) => g.id)); return list.filter((g) => g.at < Date.now() - days * 86_400_000 && !keep.has(g.id)); };
export async function erase(list) { const ids = new Set(list.map((g) => g.id)); await drop(ids); localStorage.opened = JSON.stringify(opened().filter((g) => !ids.has(g.id))); } // 이어 보기에서도 뺀다
// 기록 백업(설정). 넣을 것만 고른다: 로그인 열쇠(link, linking)와 화면 설정은 넣지 않고, 불러올 때도 여기 있는 것만 받는다
const FILM = /^(tube|film):[\w-]{1,64}/, NAME = /^[\w-]{2,30}$/;
export const backup = async (step) => dump({ found: names(), stars: stars(), clans: clanStars(), saved: saved(), tools: box('tools', []), toolsRest: box('toolsRest', []), season: box('season', {}), films: Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => FILM.test(k))), foes: await foeBook(), aim: localStorage.aim, guess: box('guess', null), bp: box('bp', null) }, step, front);
// 이 PC에 있는 것이 먼저고, 없는 것만 더한다
export async function restore(file, step) {
  const r = await unload(file, step, front); if (r.error) return r;
  const { found: names2 = [], stars: stars2 = [], clans: clans2 = [], saved: kept2 = [], tools = [], toolsRest = [], season: s2 = {}, films = {}, foes = {}, aim, guess, bp } = r.more, join = (a, b) => [...new Set([...a, ...b.filter((n) => NAME.test(n))])];
  localStorage.stars = JSON.stringify(join(stars(), stars2)); localStorage.found = JSON.stringify(join(names(), names2).slice(0, 8)); localStorage.tools = JSON.stringify(join(box('tools', []), tools)); localStorage.toolsRest = JSON.stringify(join(box('toolsRest', []), toolsRest));
  localStorage.clans = JSON.stringify([...clanStars(), ...clans2.filter((c) => /^clan\.\w{1,64}$/.test(c?.id) && typeof c.name === 'string' && !clanStars().some((x) => x.id === c.id)).map((c) => ({ id: c.id, name: c.name.slice(0, 60), tag: typeof c.tag === 'string' ? c.tag.slice(0, 20) : null }))]);
  localStorage.saved = JSON.stringify([...saved(), ...kept2.filter((g) => /^[\w-]{1,64}$/.test(g?.id) && !saved().some((x) => x.id === g.id))]);
  const s = box('season', {});
  for (const [n, theirs] of Object.entries(s2)) if (NAME.test(n) && theirs?.at) s[n] = s[n] ? seasons(s[n], theirs) : theirs;
  localStorage.season = JSON.stringify(s);
  for (const [k, v] of Object.entries(films)) if (FILM.test(k) && localStorage.getItem(k) === null) localStorage.setItem(k, v);
  if (!localStorage.aim && Number.isInteger(Number(aim)) && aim >= 1000 && aim <= 9999) localStorage.aim = aim; // 목표 점수
  if (!localStorage.guess && [guess?.n, guess?.me, guess?.app].every((v) => Number.isInteger(v) && v >= 0)) localStorage.guess = JSON.stringify({ n: guess.n, me: guess.me, app: guess.app }); // 자기장 맞히기
  if (!localStorage.bp && bp) localStorage.bp = JSON.stringify((await import('./bp.js')).tidy(bp)); // 목표 BP
  const b = await foeBook(); b.seen = { ...foes.seen, ...b.seen };
  for (const [a, f] of Object.entries(foes.list ?? {})) b.list[a] = b.list[a] ? { ...f, ...b.list[a], who: [...new Set([...b.list[a].who, ...f.who])] } : f;
  polled = 0; await save('foes', b);
  return r;
}
// 같은 사람의 시즌 기록 둘: 나중 것을 쓰고, 같은 시즌이면 티어 추이를 합친다
function seasons(a, b) {
  const [old, now] = a.at < b.at ? [a, b] : [b, a];
  return old.mode === now.mode && old.rounds <= now.rounds ? { ...now, log: trend([...(old.log ?? []), ...(now.log ?? [])], [], now.mode).slice(-300) } : now;
}
