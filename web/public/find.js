// PC 앱의 닉네임 검색. 판 기록은 앱이 배그에서 바로 받아(desktop/main.cjs가 이어 준다) 추리고, 추린 것은 PC에 남긴다
import { packer, info, PACK, PUB } from './pack.js';
import { eachEvent } from './stream.js';
import { METRICS, trend, unseen } from './rp.js';
import { useOf } from './uses.js';
import { cleanSens } from './sens.js';
import { Match, killers } from './review.js';
import { load, save, unpack, packed, bare, past, owed, digest, zip, dump, restore as unload, packs, toss, trashed, untoss, burn, audit } from './kept.js';
export { packed, past, digest, packs, trashed, burn };
import { deaths, whyOf } from './deaths.js';
import { BESTS } from './growth.js';
import { brief, BRIEF, habit, habits as team, peek, PEEK, ranking } from './stats.js';

const post = async (path, body) => {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return r && (r.ok || r.status === 429) ? r.json() : { failed: r?.status ?? 0, code: (await r?.json().catch(() => null))?.code }; // code: 서버가 준 오류 코드
};
// '나'는 서버가 2분, 다른 사람은 10~15분 동안 같은 답을 준다
const seek = async (name, auto) => { const r = await post('/app/search', { name, auto, me: name === self() ? 1 : undefined }); if (r.matches && name === self()) donate(r.matches); return r; };
const found = new Map();
const keepId = (name, id) => { if (group(name).length && box('ids', {})[name] !== id) localStorage.ids = JSON.stringify({ ...box('ids', {}), [name]: id }); }; // 내 닉네임의 계정. 첫 화면이 배그에 묻지 않고 내 매치를 세게
// aside: 내 계정을 합쳐 볼 때. 최근 검색에 넣지 않고, 보던 사람도 바꾸지 않는다
export async function search(name, again, aside) {
  if (!again && found.has(name)) { if (!aside) as({ id: found.get(name).id, name }); return found.get(name); } // 그사이 다른 사람의 매치를 봤어도 다시 이 사람으로
  const r = await seek(name);
  if (r.id) { keepSums({ [name]: total(r) }); keepId(name, r.id); found.set(name, r); if (aside) return r; localStorage.found = JSON.stringify([name, ...names().filter((x) => x !== name)].slice(0, 8)); localStorage.who = JSON.stringify({ id: r.id, name }); }
  return r;
}
// 시작 화면에 보일 것: 사람마다 최근 순위, 이어 볼 매치
const box = (k, v) => { try { return JSON.parse(localStorage[k]); } catch { return v; } };
export const last = (name) => box('last', {})[name], opened = () => box('opened', []), as = (w) => { if (w) localStorage.who = JSON.stringify(w); };
export function remember(name, rows) { const l = rows.filter((g) => g.info?.rank); if (l.length) localStorage.last = JSON.stringify({ ...Object.fromEntries([...names(), ...stars()].filter((n) => last(n)).map((n) => [n, last(n)])), [name]: { at: l[0].at, ranks: l.slice(0, 6).map((g) => g.info.rank) } }); }
export const viewed = () => box('viewed', []); // 다시보기로 연 매치. 복기 추천에서 뺀다
export function opening(id, i) { localStorage.viewed = JSON.stringify([id, ...viewed().filter((x) => x !== id)].slice(0, 300)); localStorage.opened = JSON.stringify([{ id, who: who(), map: i.map, rank: i.rank, kills: i.kills }, ...opened().filter((g) => g.id !== id)].slice(0, 4)); localStorage.fresh = JSON.stringify(fresh().filter((g) => g.id !== id)); }
// 마우스 사이드 버튼. 뒤로는 그 화면의 상위 화면(tools: 편의기능에서 열었으면 그 화면, list: 매치가 속한 목록), 앞으로는 그 화면에서 마지막에 연 하위 화면으로 한 단계
export const above = (hash, tools, list) => (/^#(s|deaths)\//.test(hash) ? hash.replace(/^#\w+/, '#p') : hash.startsWith('#day/') ? hash.replace(/^#day\/([^/]*).*/, '#s/$1') : /^#(vs$|meta(\/|$))/.test(hash) ? tools || '#' : /^#(p\/|p$|all$|tools$|saved$|folder\/|$)/.test(hash) ? '#' : hash.startsWith('#tools/') ? '#tools' : hash.startsWith('#mortar') ? tools || '#tools/mortar' : hash === '#rp' ? tools || list : list);
const steps = () => { try { return JSON.parse(sessionStorage.steps); } catch { return {}; } }; // 상위 화면 → 거기서 마지막에 연 하위 화면
export const below = (hash) => steps()[hash];
export const entered = (hash, up) => { if (!/^#?(p|link-.*)?$/.test(hash)) sessionStorage.steps = JSON.stringify({ ...steps(), [up]: hash }); };
// 연 기능의 횟수 { 이름: n }(uses.js). 동의한 사람만 세고(localStorage.count: '1' 동의, '0' 동의 안 함, 없으면 아직 안 고름), 돌아가거나 같은 기능 안에서 옮긴 것은 세지 않는다
export const counting = () => localStorage.count;
export function count(on) { localStorage.count = on ? '1' : '0'; if (!on) localStorage.removeItem('uses'); }
// 동의하고 내는 것: sens 감도, games 매치 번호. 열쇠는 이 앱에만 있고 서버는 해시만 안다. 로그인과 이어지지 않으며, 그만두면 이 열쇠로 낸 것을 서버에서 지운다
export const giving = (what) => box('give', {})[what] === true, answered = (what) => typeof box('give', {})[what] === 'boolean'; // answered: 동의하든 안 하든 한 번 골랐는지
export const refuse = (what) => { localStorage.give = JSON.stringify({ ...box('give', {}), [what]: false }); }; // 낸 적이 없을 때. 서버에 알릴 것이 없다
let gift = Promise.resolve(); // 내는 중에 그만둬도 차례를 지켜, 지운 뒤에 다시 쌓이지 않는다
export const give = (what, on, more) => (gift = gift.catch(() => {}).then(async () => {
  const key = box('give', {}).key ?? [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  localStorage.give = JSON.stringify({ ...box('give', {}), key }); // 답을 못 받아도 지울 수 있게 먼저 남긴다
  const r = await post('/app/level', { give: on ? what : `no${what}`, who: key, ...more });
  if (r.done) { localStorage.give = JSON.stringify({ ...box('give', {}), [what]: on }); if (!on && what === 'games') localStorage.removeItem('gave'); }
  return r;
}));
function donate(list) { // 나를 검색할 때마다 아직 내지 않은 매치만
  if (!giving('games')) return; const gave = box('gave', []), ids = list.filter((id) => !gave.includes(id)).slice(0, 100); if (!ids.length) return;
  gift = gift.catch(() => {}).then(async () => { if (!giving('games')) return; const r = await post('/app/level', { give: 'games', who: box('give', {}).key, ids }); if (r.done) localStorage.gave = JSON.stringify([...ids, ...gave].slice(0, 500)); });
}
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
// 매치 폴더. 조건만 남기고 매치는 목록에서 그때그때 고른다. [{ name, map, type, size, rank, kills, dmg, sv }], 이름은 겹치지 않는다
// map·type·size는 ''이면 모두, 나머지는 [최소, 최대](null이면 제한 없음). kills·dmg는 팀 합계, sv는 생존 시간(분)
export const SPANS = ['rank', 'kills', 'dmg', 'sv'];
export const folders = () => box('folders', []), keepFolders = (l) => { localStorage.folders = JSON.stringify(l); };
// 화면이나 백업에서 온 것을 정해진 모양으로. 이름이나 조건이 없으면 null
export function tidyFolder(o) {
  const text = (v, re) => (typeof v === 'string' && re.test(v) ? v : ''), num = (v) => (Number.isInteger(v) && v >= 0 && v <= 99_999 ? v : null), f = { name: text(o?.name, /\S/).trim().slice(0, 20), map: text(o?.map, /^\w{1,40}$/), type: text(o?.type, /^(competitive|official)$/), size: text(o?.size, /^(solo|duo|squad)$/) };
  for (const k of SPANS) { const [a, b] = Array.isArray(o?.[k]) ? [num(o[k][0]), num(o[k][1])] : [null, null]; f[k] = a !== null && b !== null && a > b ? [b, a] : [a, b]; }
  return f.name && (f.map || f.type || f.size || SPANS.some((k) => limited(f[k]))) ? f : null;
}
const limited = ([a, b]) => a !== null || b !== null;
export const timed = (f) => limited(f.sv); // 생존 시간을 보는 폴더
// i: 목록 한 줄의 info. 값을 모르는 매치는 그 조건에 들지 않는다
export const inFolder = (f, i) => (!f.map || i.map === f.map) && (!f.type || i.type === f.type) && (!f.size || !!i.mode?.split('-').includes(f.size)) && SPANS.every((k) => { const [a, b] = f[k], v = k === 'sv' ? i.sv / 60 : i[k]; return !limited(f[k]) || (i[k] != null && (a === null || v >= a) && (b === null || v <= b)); });
// 내 계정 모두의 목록 줄 가운데 PC에 있는 것. 두 계정이 함께 한 매치는 한 번만. 계정을 아직 모르면 한 번 찾는다
export async function mineRows() {
  const all = new Map(); for (const name of group(self())) { const id = box('ids', {})[name] ?? (await search(name, false, true)).id; if (id) for (const g of await past(id)) if (!all.has(g.id)) all.set(g.id, { ...g, who: { id, name } }); }
  return [...all.values()];
}
// 매치마다 글 메모 하나 { 매치: { map, at, who, text } }
export const notes = () => box('notes', {});
export function keepNote(id, g, text) { const { [id]: _, ...all } = notes(); localStorage.notes = JSON.stringify(text ? { ...all, [id]: { ...g, text } } : all); }
// 메모와 닉네임, 맵 이름에서 글자로 찾는다. 최근 매치부터. mapName: 맵 → 이름
export const findNotes = (q, mapName, all = notes()) => { const words = q.toLowerCase().split(/\s+/).filter(Boolean); return Object.entries(all).map(([id, g]) => ({ ...g, id })).sort((a, b) => b.at - a.at).filter((g) => { const s = `${g.text} ${mapName(g.map)} ${g.who?.name ?? ''}`.toLowerCase(); return words.every((w) => s.includes(w)); }); };
// 백업에서 온 메모. 모양이 맞는 것만 받는다
export function tidyNotes(all) {
  const out = {};
  for (const [id, g] of Object.entries(all && typeof all === 'object' ? all : {})) if (/^[\w-]{1,64}$/.test(id) && typeof g?.map === 'string' && Number.isFinite(g.at) && typeof g.text === 'string' && g.text) out[id] = { map: g.map.slice(0, 40), at: g.at, who: /^account\.\w+$/.test(g.who?.id) && NAME.test(g.who.name) ? { id: g.who.id, name: g.who.name } : null, text: g.text.slice(0, 200) };
  return out;
}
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
// 이름을 주면 그 사람만, 없으면 모두 지운다. 지운 것은 휴지통에
export function forget(name) {
  const mine = (k) => { const l = box(k, {}); return name === undefined ? l : l[name] ? { [name]: l[name] } : {}; }, lost = { names: name === undefined ? names() : [name], last: mine('last'), season: mine('season'), opened: opened().filter((g) => name === undefined || g.who?.name === name) };
  if (lost.names.length || lost.opened.length || Object.keys(lost.season).length) toss('who', lost).catch(console.error);
  if (name === undefined) return ['found', 'last', 'season', 'opened', 'viewed', 'fresh', 'recent'].forEach((k) => localStorage.removeItem(k));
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
  return [team(await digest('habit', 2, account, [out.id, ...ids], habit, { signal, ready: front }), squad)];
}
// 모두에게 같은 값. 서버가 때마다 만들어 둔 것을 받아 PC에 두고, 그동안은 다시 묻지 않는다. 물을 때는 가진 것을 모두 한 번에 확인해 바뀐 것만 받는다. 기능 횟수는 하루에 한 번 여기 얹어 보내 요청이 늘지 않는다
const SHARED = ['now', 'level', 'rp', 'board', 'streamers', 'clans', 'posts', 'sens', 'nicks', 'feels'], got = {}, hour = 3600_000; // got: { at: 서버가 만든 때, data, seen: 확인한 때 }
let line = Promise.resolve(); // 동시에 물어도 차례로 하나씩
const share = (kind) => (line = line.catch(() => {}).then(async () => {
  const k = (x) => `pub:${PUB}:${x}`, now = Date.now(); for (const x of SHARED) got[x] ??= await load(k(x));
  const old = got[kind], age = old ? Math.abs(now - old.seen) : Infinity;
  if (age < hour && (kind !== 'board' || age < hour / 6 || now < old.data.at + 2 * hour) && (kind !== 'posts' || age < hour / 6)) return old.data; // 랭킹은 봇이 2시간마다 새로 읽는다. 그때가 지나면 10분마다 확인
  const ask = SHARED.filter((x) => x === kind || got[x]), uses = Math.abs(now - box('usesAt', 0)) > 24 * hour && box('uses', null) || undefined, r = await post('/app/level', { have: Object.fromEntries(ask.map((x) => [x, got[x]?.at ?? 0])), uses });
  if (!r.have) return old?.data ?? r; // 못 물었으면 가진 것을 쓰고 다음에 다시 묻는다
  if (uses) { localStorage.usesAt = now; localStorage.uses = JSON.stringify(Object.fromEntries(Object.entries(box('uses', {})).map(([x, n]) => [x, n - (uses[x] ?? 0)]).filter(([, n]) => n > 0))); } // 보내는 사이 더 센 것은 남긴다
  for (const x of ask) { got[x] = { ...(r.have[x] ?? got[x]), seen: now }; save(k(x), got[x]); }
  return got[kind].data;
}));
export const level = () => share('level'), now = () => share('now'), streamers = () => share('streamers'), board = () => share('board'), clanBoard = () => share('clans'), posts = () => share('posts'), sens = () => share('sens'), nicks = () => share('nicks'), feels = () => share('feels'); // 티어별 평균, 편의기능 자료, 스스로 등록한 스트리머, 아시아 경쟁전 상위 500위, 클랜 랭킹(web/src/ladder.js), 게시판 글, 이용자 감도, 고친 유저 지명, 프로·스트리머 감도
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
// 생존 시간이 없는 예전 목록 줄을 채운다. 상세 전적이 있으면 통계가 남긴 값(없으면 새로 센다), 없으면 14일 안의 매치만 요약을 다시 받는다. ready: 묶음마다 기다릴 것
export async function survive(rows, account, ready, signal) {
  const lack = rows.filter((g) => g.info.sv === undefined); if (!lack.length) return;
  const at = METRICS.findIndex(([k]) => k === '생존'), known = new Map((await digest('brief', BRIEF, account, lack.map((g) => g.id), brief, { ready, signal })).map((g) => [g.id, g.st[at]]));
  const fill = async (g) => {
    let sv = known.get(g.id);
    if (sv === undefined && Date.now() - g.at < 14 * 86_400_000) { sv = await match(g.id).then((m) => info(packer(m).finish(), [account]).sv, () => undefined); raw.delete(g.id); }
    if (sv !== undefined) { g.info.sv = sv; await save(`row:${g.id}:${account}`, g.info); }
  };
  while (lack.length) { await ready(); if (signal.aborted) return; await Promise.all(lack.splice(0, 5).map(fill)); }
}
// aimed: 어느 탄이 맞았는지나 기절한 사람을 맞힌 기록이 없는 예전 묶음이면 다시 받는다
export async function pack(id, signal, aimed) {
  const k = `pack:${id}`, old = await unpack(id);
  if (old?.v === PACK && (!aimed || old.aimed > 1)) return old;
  try {
    const m = await match(id), p = packer(m), t = await fetch(`/telemetry${new URL(m.included.find((x) => x.type === 'asset').attributes.URL).pathname}`, { signal });
    if (!t.ok) throw new Error(`telemetry ${t.status}`);
    await eachEvent(t.body, p.take);
    const out = p.finish();
    if (!out.zones.length) throw new Error('기록이 비어 있음');
    save(k, await zip(out)); planAhead();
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
    if (!r.id) return r; keepId(name, r.id);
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
export function watch(f, more = {}) { // more: { busy(): 매치를 보는 중, kept(받은 수) } 사라질 매치 보관이 쓴다
  tell = f; Object.assign(calm, more);
  addEventListener('focus', () => { gap = GAP; wake(); guardOld(); planAhead(); pour(); });
  addEventListener('blur', () => { if (!document.hasFocus()) { clearTimeout(timer); work?.abort(); guarding?.abort(); } }); // 유튜브 칸을 누른 것은 창을 떠난 것이 아니다
  const p = poured(); if (p && !p.halt) calm.poured?.(p);
  wake(); guardOld(); planAhead(); pour(); burn().catch(console.error); // 휴지통에서 30일이 지난 것은 앱을 켤 때 지운다
}

// 사라질 매치 보관: 배그가 지우는 14일의 절반이 지난 매치 중 PC에 없는 것을 오래된 것부터 받는다. 자동 새로고침이 놓친 것까지 챙긴다.
// 앱 창이 앞에 있고, 매치를 보고 있지 않고, 10초 동안 손대지 않았을 때만 하나씩 받는다. 창이 뒤로 가면(게임 중) 멈추고, 할 일이 없으면 타이머도 없다.
// 목록은 한 사람에 사흘에 한 번만 묻는다. 이레 남았을 때부터 받으므로 그 사이에 빠지는 매치가 없다. 남은 일은 localStorage.olds에 { 닉네임: { at: 물은 때, id: 계정, ids: 아직 없는 매치(오래된 것부터), next: 다음 매치가 이레가 되는 때 } }
const HALF = 7 * 86_400_000, EVERY = 3 * 86_400_000, STILL = 10_000, missed = new Map(), calm = { busy: () => false, kept: () => {} };
let guarding = null;
export const guard = () => { const v = localStorage.guard ?? 'all'; return v === 'me' ? 'all' : v; }; // '' 끄기, star 별표한 매치만, all 내 매치(부계정까지)와 즐겨찾기한 사람의 매치, 별표한 매치. me는 예전의 '나만'
export function setGuard(v) { localStorage.guard = v; guarding?.abort(); guardOld(); }
const ripe = (b) => !b || Date.now() - b.at > EVERY || (b.ids.length > 0 && Date.now() >= (b.next ?? 0));
async function guardOld() {
  if (guarding || catching || !guard() || !document.hasFocus()) return;
  const people = () => [...new Set((guard() === 'all' ? [self(), ...accounts(), ...stars()] : []).filter(Boolean))], put = (n, b) => { const l = box('olds', {}); localStorage.olds = JSON.stringify(Object.fromEntries([...Object.entries(l).filter(([x]) => x !== n && people().includes(x)), [n, b]])); };
  const todo = people().filter((n) => ripe(box('olds', {})[n])), marked = saved().filter((g) => g.who?.id && !((missed.get(g.id) ?? 0) > 2)); if (!todo.length && !marked.length) return;
  const my = guarding = new AbortController(), { signal } = my, done = new AbortController(); let got = 0, last = Date.now();
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { last = Date.now(); }, { passive: true, signal: done.signal });
  const quiet = async () => { // 손을 뗄 때까지
    while (!signal.aborted && (Date.now() - last < STILL || running || calm.busy())) await new Promise((ok) => { setTimeout(ok, Math.max(1000, last + STILL - Date.now())); });
    return !signal.aborted && document.hasFocus();
  };
  // 하나 받기. 'got' 받음, 'stop' 그만둠, 'lost' 세 번 해도 안 됨
  const pull = async (id, who) => {
    const r = await gather([[id, who]], () => {}); if (signal.aborted || r.stopped) return 'stop';
    if (r.done) { got++; return 'got'; } missed.set(id, (missed.get(id) ?? 0) + 1); return missed.get(id) < 3 ? 'stop' : 'lost';
  };
  try {
    const own = marked.length ? await packed() : null;
    for (const { id, who } of marked) { // 별표한 매치는 이레를 기다리지 않는다
      if (own.has(id)) continue;
      if (!await quiet() || await globalThis.desktop?.over?.()) return;
      const g = await row(id, who.id); if (!g.info || g.at < Date.now() - 2 * HALF) { missed.set(id, 3); continue; } // 이미 사라짐
      if (await pull(id, who) === 'stop') return;
    }
    for (const name of todo) {
      if (!await quiet()) return;
      let b = box('olds', {})[name];
      if (!b || Date.now() - b.at > EVERY) {
        let r = await seek(name, 1); if (r.id && !r.at && !signal.aborted) r = await seek(name); // 봇에 등록한 사람의 자동 확인은 최근 20판뿐이라 14일치를 한 번 더 묻는다
        if (r.none || r.hidden) { put(name, { at: Date.now(), ids: [] }); continue; }
        if (!r.id) return; // 조회 한도나 통신 실패. 다음에 앱을 볼 때 다시
        const have = await packed(); put(name, b = { at: Date.now(), id: r.id, ids: r.matches.filter((id) => !have.has(id)).reverse() });
      }
      const have = await packed();
      for (const id of b.ids) {
        const drop = () => put(name, b = { ...b, ids: b.ids.filter((x) => x !== id) });
        if (have.has(id)) { drop(); continue; }
        if (!await quiet() || await globalThis.desktop?.over?.()) return; // over: 설정한 메모리 한도를 넘음
        const g = await row(id, b.id); if (g.at > Date.now() - HALF) { put(name, b = { ...b, next: g.at + HALF }); break; }
        if (signal.aborted || await pull(id, { id: b.id, name }) === 'stop') return; drop();
      }
    }
  } finally { done.abort(); if (guarding === my) guarding = null; if (got) calm.kept(got); if (signal.aborted) guardOld(); } // 설정을 바꿔 멈췄으면 새로 시작한다
}

// 지난 14일 한 번에: 매치 기부에 동의하면(app.js의 GIFT) 내 계정들의 14일치 매치 중 PC에 없는 것을 새것부터 하나씩 받는다. 앱 창이 앞에 있고 매치를 보지 않을 때만, 3초씩 쉬며 받아 게임 중에는 돌지 않는다.
// 사람 목록만 배그 조회 한도를 쓴다(계정마다 한 번). 남은 것은 localStorage.pour에 { names: 아직 묻지 않은 닉네임, ids: [[매치, 계정, 닉네임]], got, of, halt: 사람이 멈춤, full: 저장 공간 부족 }. 끝나면 지운다
const REST = 3000, ROOM = 300e6; let catching = null, soon; // ROOM: 남은 공간이 이보다 적으면 멈춘다
export const poured = () => box('pour', null);
const pourSay = (p) => { if (p) localStorage.pour = JSON.stringify(p); else localStorage.removeItem('pour'); calm.poured?.(p); };
export function pourStart() { const names = [...new Set([self(), ...accounts()].filter(Boolean))]; if (names.length) { pourSay({ names, ids: [], got: 0, of: 0 }); pour(); } }
export function pourHalt(halt) { const p = poured(); if (!p) return; pourSay({ ...p, halt, full: false }); if (halt) catching?.abort(); else pour(); }
export async function pour() {
  clearTimeout(soon); let p = poured(); if (!p || p.halt || p.full || catching || !document.hasFocus()) return;
  const { signal } = catching = new AbortController(), off = () => { if (!document.hasFocus()) catching?.abort(); }, put = (more) => { if (!poured()) return; p = { ...p, ...more }; pourSay(p); }; let wait = 0;
  addEventListener('blur', off); guarding?.abort();
  try {
    while (!signal.aborted) {
      if (calm.busy() || running || await globalThis.desktop?.over?.()) { wait = 10_000; return; }
      if (p.names.length) {
        const [name] = p.names, r = await seek(name); if (signal.aborted) return;
        if (r.wait || !(r.id || r.none || r.hidden)) { wait = (r.wait ?? 60) * 1000; return; } // 조회가 몰렸거나 통신 실패
        const have = await packed(), ids = [...p.ids, ...(r.matches ?? []).filter((id) => !have.has(id)).map((id) => [id, r.id, name])]; put({ names: p.names.slice(1), ids, of: p.got + ids.length }); continue;
      }
      const [one] = p.ids; if (!one) break;
      const [id, account, name] = one, room = await globalThis.navigator?.storage?.estimate?.().catch(() => null); if (room?.quota && room.quota - room.usage < ROOM) return put({ full: true });
      if (!(await packed()).has(id)) {
        const out = await pack(id, signal); if (signal.aborted) return;
        if (!out.failed) { await save(`row:${id}:${account}`, info(out, [account])); await note(out, { id: account, name }); }
        put({ ids: p.ids.slice(1), ...(out.failed ? { of: p.of - 1 } : { got: p.got + 1 }) }); // 이미 사라졌거나 못 받은 것은 세지 않는다. 사라질 매치 보관이 나중에 다시 해 본다
      } else put({ ids: p.ids.slice(1), got: p.got + 1 });
      await new Promise((ok) => { setTimeout(ok, REST); signal.addEventListener('abort', ok, { once: true }); });
    }
    if (!signal.aborted) { const n = p.got; pourSay(null); calm.done?.(n); }
  } finally { removeEventListener('blur', off); catching = null; if (wait) soon = setTimeout(() => { pour().catch(console.error); }, wait); else if (!poured()) guardOld(); else if (signal.aborted && document.hasFocus() && !poured().halt) pour(); }
}

// 밀린 매치 미리 계산: PC를 3분 동안 쓰지 않으면, 받아 둔 매치 중 통계(brief)를 아직 세지 않았거나 예전 버전인 것을 Worker(tally.js)에서 하나씩 센다. 통계 화면이 남기는 것과 같은 값, 같은 자리다. 서버와 배그에는 묻지 않는다.
// 매치마다 앱(desktop/main.cjs의 idle)에 다시 물어, 배그가 켜져 있거나 켜졌는지 모르면 다음에 앱을 볼 때까지 그만둔다. PC를 다시 쓰거나 배터리이거나 메모리 한도를 넘으면 멈췄다가 나중에 잇는다. idle이 없는 예전 앱과 브라우저에서는 하지 않는다
const AWAY = 180, passed = new Set(); let ahead = false, later; // AWAY: 초, passed: 이번에 켠 동안 해 본 것(셀 수 없는 매치를 되풀이하지 않게)
function planAhead(s = AWAY) { clearTimeout(later); if (!ahead && globalThis.desktop?.idle) later = setTimeout(() => { countAhead().catch(console.error); }, s * 1000); }
async function countAhead() {
  const stop = new AbortController(), { signal } = stop; let again = 0; ahead = true; // again: 몇 초 뒤에 다시 볼지. 0이면 앱을 다시 보거나 새 매치를 받을 때
  const halt = (s) => { if (!signal.aborted) { again = s; stop.abort(); } };
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focus', 'blur']) addEventListener(e, () => halt(AWAY), { passive: true, signal });
  const ready = async () => {
    const s = await globalThis.desktop.idle(AWAY).catch((e) => (console.error(e), null));
    if (!s) halt(0); else if (s.away < AWAY) halt(AWAY - s.away); else if (s.battery) halt(AWAY); else if (s.game !== false) halt(0); else if (calm.busy() || await globalThis.desktop.over?.()) halt(AWAY);
  };
  try {
    for (await ready(); !signal.aborted;) {
      const list = (await owed('brief', BRIEF, (r) => ['competitive', 'official'].includes(r.type))).filter((x) => !passed.has(`${x.id}:${x.account}`)); if (!list.length) return;
      for (const [account, l] of Map.groupBy(list, (x) => x.account)) { await digest('brief', BRIEF, account, l.map((x) => x.id), null, { signal, ready }); if (signal.aborted) break; for (const x of l) passed.add(`${x.id}:${account}`); }
    }
  } finally { ahead = false; stop.abort(); if (again) planAhead(again); }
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

// 통계의 기록 탭: 최고 기록 { 계정: { 종류: [값, 매치, 때, 맵] } }, 기준선으로 고른 매치 { 계정: [매치] }
export const bests = (id) => box('bests', {})[id], keepBests = (id, best) => { localStorage.bests = JSON.stringify({ ...box('bests', {}), [id]: best }); };
export const lines = (id) => box('lines', {})[id], keepLines = (id, l) => { localStorage.lines = JSON.stringify({ ...box('lines', {}), [id]: l }); };
// 통계의 팀 비교에서 고른 두 팀 { 계정: [팀원 계정을 이은 것, 또 하나] }
export const squads = (id) => box('squads', {})[id], keepSquads = (id, l) => { localStorage.squads = JSON.stringify({ ...box('squads', {}), [id]: l }); };
// 저장 공간 정리(설정). 즐겨찾기한 매치, 기준선으로 고른 매치, 메모가 있는 매치, 언제 했는지 모르는 매치는 남긴다
export const older = (list, days) => { const keep = new Set([...saved().map((g) => g.id), ...Object.values(box('lines', {})).flat(), ...Object.keys(notes())]); return list.filter((g) => g.at < Date.now() - days * 86_400_000 && !keep.has(g.id)); };
export async function erase(list) { const ids = new Set(list.map((g) => g.id)); await toss('packs', { size: list.reduce((n, g) => n + g.size, 0), opened: opened().filter((g) => ids.has(g.id)) }, [...ids]); localStorage.opened = JSON.stringify(opened().filter((g) => !ids.has(g.id))); } // 이어 보기에서도 뺀다
// 잘못 남긴 순간 표시. t: 적힌 시각(ms), map: 어느 맵이었는지(휴지통에 보일 것)
export async function unflag(t, map) { await toss('flag', { t, map }); await globalThis.desktop.moments({ drop: t }); }
// 휴지통에서 되살린다. 그사이 새로 생긴 것이 먼저다
export async function revive(x) {
  if (x.kind === 'flag') await globalThis.desktop.moments([x.t]);
  if (x.names) {
    localStorage.found = JSON.stringify([...new Set([...x.names, ...names()])]); localStorage.last = JSON.stringify({ ...x.last, ...box('last', {}) });
    const s = box('season', {}); for (const [n, old] of Object.entries(x.season)) s[n] = s[n] ? seasons(s[n], old) : old; localStorage.season = JSON.stringify(s);
  }
  if (x.opened) localStorage.opened = JSON.stringify([...opened(), ...x.opened.filter((g) => !opened().some((y) => y.id === g.id))].slice(0, 4));
  await untoss(x);
}
// 내 계정 묶음(부계정). 본계정까지 든 닉네임 목록이고, 부계정이 없으면 비어 있다. group: 그 닉네임이 내 것이면 묶음, 아니면 빈 목록
// 자료 검사(설정). 읽기만 한다. { count: 검사한 상세 전적 수, list: [{ kind, id, who: 계정들, at, fix }] }
// kind: pack 깨진 상세 전적, row 깨진 목록 줄, note·saved 매치가 없는 메모·즐겨찾기, flag 매치가 없는 순간 표시, box 깨진 설정 기록(name)
// fix: get 다시 받을 수 있음, wait 그 매치를 받으면 이어짐, backup 백업에서만, no 없음(배그는 14일이 지난 매치를 주지 않는다)
const BOXES = { stars: '즐겨찾기', clans: '즐겨찾기한 클랜', saved: '즐겨찾기한 매치', notes: '메모', season: '시즌 기록', accounts: '부계정', bests: '최고 기록', lines: '추이', squads: '스쿼드 비교', sens: '내 감도', bp: '목표 BP', folders: '매치 폴더', cross: '조준선', crosses: '저장한 조준선' };
export async function inspect(step) {
  const { good, bad, rows, torn } = await audit(step, front), have = new Map(good.map((g) => [g.id, g])), young = (at) => Date.now() - at < 14 * 86_400_000, list = [];
  const add = (kind, id, at, who = rows.get(id)?.who ?? []) => list.push({ kind, id, at, who, fix: at === undefined || young(at) ? 'get' : 'no' }); // 언제 한 매치인지 모르면 받아 본다
  for (const id of bad) add('pack', id, rows.get(id)?.at);
  for (const [id, who] of torn) { const g = have.get(id); add('row', id, g?.at, [who]); if (g) list.at(-1).fix = 'get'; } // 상세 전적이 있으면 오래된 것도 다시 만든다
  const lost = (id) => !have.has(id) && !bad.includes(id); // 깨진 것은 위에서 이미 셌다
  for (const [id, g] of Object.entries(notes())) if (lost(id)) add('note', id, g.at, [g.who?.id].filter(Boolean));
  for (const g of saved()) if (lost(g.id)) add('saved', g.id, rows.get(g.id)?.at, [g.who?.id].filter(Boolean));
  for (const t of await globalThis.desktop?.moments?.() ?? []) if (!good.some((g) => t >= g.at && t <= g.at + g.dur * 1000)) list.push({ kind: 'flag', at: t, who: [], fix: young(t) ? 'wait' : 'no' });
  for (const [k, name] of Object.entries(BOXES)) try { JSON.parse(localStorage[k] ?? 'null'); } catch { list.push({ kind: 'box', name, who: [], fix: 'backup' }); }
  return { count: good.length + bad.length, list };
}
// 받을 수 있는 것(fix가 get)만 다시 받는다. 받지 못하면 있던 것을 그대로 둔다. { done: 받은 수, lost: 받지 못한 판 번호들 }
export async function mend(list, step) {
  const by = new Map(); for (const x of list) if (x.fix === 'get') by.set(x.id, new Set([...by.get(x.id) ?? [], ...x.who])); let n = 0; const lost = [];
  for (const [id, who] of by) { step(n++, by.size); const p = await pack(id); if (p.failed) { lost.push(id); continue; } for (const a of who) if (p.players.some((x) => x.a === a)) await save(`row:${id}:${a}`, info(p, [a])); }
  return { done: by.size - lost.length, lost };
}
export const MOST = 5, accounts = () => box('accounts', []);
export const group = (name) => (accounts().includes(name) ? accounts() : name && name === self() ? [name] : []);
// 내 계정들의 매치 중 상세 전적을 아직 받지 않은 것의 때(사라지기 전 알림)
export const lacking = () => { const seen = [...opened(), ...fresh()].map((g) => g.who); return bare([self(), ...accounts()].map((n) => found.get(n)?.id ?? box('olds', {})[n]?.id ?? seen.find((w) => w?.name === n)?.id).filter(Boolean)); };
export const join = (name, alt) => { localStorage.accounts = JSON.stringify([...new Set([...accounts(), name, alt])].slice(0, MOST)); };
export const leave = (name) => { const l = accounts().filter((n) => n !== name); localStorage.accounts = JSON.stringify(l.length > 1 ? l : []); };
// 메뉴 편집(설정). off: 숨긴 첫 화면 칸과 편의기능, order: 첫 화면 칸의 순서. 편의기능의 순서는 그 화면에서 끌어서 바꾼다(tools, toolsRest)
export const menu = () => ({ off: [], order: [], ...box('menu', {}) }), setMenu = (m) => { localStorage.menu = JSON.stringify(m); };
// 기록 백업(설정). 넣을 것만 고른다: 로그인 열쇠(link, linking)와 화면 설정은 넣지 않고, 불러올 때도 여기 있는 것만 받는다
const FILM = /^(tube|film):[\w-]{1,64}/, NAME = /^[\w-]{2,30}$/;
export const backup = async (step) => dump({ found: names(), stars: stars(), clans: clanStars(), saved: saved(), folders: folders(), notes: notes(), tools: box('tools', []), toolsRest: box('toolsRest', []), menu: menu(), accounts: accounts(), season: box('season', {}), films: Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => FILM.test(k))), foes: await foeBook(), aim: localStorage.aim, guess: box('guess', null), bp: box('bp', null), bests: box('bests', {}), lines: box('lines', {}), squads: box('squads', {}), sens: box('sens', null), cross: box('cross', null), crosses: box('crosses', []), give: box('give', null), loud: box('loud', null), facing: localStorage.facing, hunts: localStorage.hunts, pair: box('pair', null), moments: await globalThis.desktop?.moments?.() ?? [] }, step, front);
// 이 PC에 있는 것이 먼저고, 없는 것만 더한다
export async function restore(file, step) {
  const r = await unload(file, step, front); if (r.error) return r;
  const { found: names2 = [], stars: stars2 = [], clans: clans2 = [], saved: kept2 = [], folders: folders2, notes: notes2 = {}, tools = [], toolsRest = [], season: s2 = {}, films = {}, foes = {}, aim, guess, bp, bests: bests2 = {}, lines: lines2 = {}, squads: squads2 = {}, sens: sens2, cross, crosses, give: give2, loud, facing, hunts, pair, moments, menu: menu2, accounts: accounts2 } = r.more, both = (a, b) => [...new Set([...a, ...b.filter((n) => NAME.test(n))])];
  localStorage.stars = JSON.stringify(both(stars(), stars2)); localStorage.found = JSON.stringify(both(names(), names2).slice(0, 8)); localStorage.tools = JSON.stringify(both(box('tools', []), tools)); localStorage.toolsRest = JSON.stringify(both(box('toolsRest', []), toolsRest));
  if (!localStorage.menu && Array.isArray(menu2?.off) && Array.isArray(menu2.order)) setMenu({ off: both([], menu2.off), order: both([], menu2.order) }); if (!accounts().length && Array.isArray(accounts2)) localStorage.accounts = JSON.stringify(both([], accounts2).slice(0, MOST));
  localStorage.clans = JSON.stringify([...clanStars(), ...clans2.filter((c) => /^clan\.\w{1,64}$/.test(c?.id) && typeof c.name === 'string' && !clanStars().some((x) => x.id === c.id)).map((c) => ({ id: c.id, name: c.name.slice(0, 60), tag: typeof c.tag === 'string' ? c.tag.slice(0, 20) : null }))]);
  localStorage.saved = JSON.stringify([...saved(), ...kept2.filter((g) => /^[\w-]{1,64}$/.test(g?.id) && !saved().some((x) => x.id === g.id))]);
  if (Array.isArray(folders2)) for (const f of folders2.map(tidyFolder)) if (f && !folders().some((x) => x.name === f.name)) keepFolders([...folders(), f]);
  localStorage.notes = JSON.stringify({ ...tidyNotes(notes2), ...notes() });
  const s = box('season', {});
  for (const [n, theirs] of Object.entries(s2)) if (NAME.test(n) && theirs?.at) s[n] = s[n] ? seasons(s[n], theirs) : theirs;
  localStorage.season = JSON.stringify(s);
  for (const [k, v] of Object.entries(films)) if (FILM.test(k) && localStorage.getItem(k) === null) localStorage.setItem(k, v);
  if (!localStorage.aim && Number.isInteger(Number(aim)) && aim >= 1000 && aim <= 9999) localStorage.aim = aim; // 목표 점수
  if (!localStorage.facing && facing === 'own') localStorage.facing = facing; // 맞은 방향 기준
  if (!localStorage.hunts && hunts === 'web') localStorage.hunts = hunts; // 킬 관계도 보기
  if (!localStorage.pair && pair?.at > 0 && pair.at < 1) localStorage.pair = JSON.stringify({ col: pair.col === true, at: pair.at }); // 비슷한 매치 비교의 나누는 방향과 크기
  if (!localStorage.guess && [guess?.n, guess?.me, guess?.app].every((v) => Number.isInteger(v) && v >= 0)) localStorage.guess = JSON.stringify({ n: guess.n, me: guess.me, app: guess.app }); // 자기장 맞히기
  if (!localStorage.loud && loud) localStorage.loud = JSON.stringify((await import('./film.js')).loudOf(JSON.stringify(loud))); // 큰 소리 장면
  if (!localStorage.bp && bp) localStorage.bp = JSON.stringify((await import('./bp.js')).tidy(bp)); // 목표 BP
  const whose = (o) => Object.entries(o ?? {}).filter(([a]) => /^account\.\w{1,64}$/.test(a)), game = (id) => /^[\w-]{1,64}$/.test(id);
  for (const [a, o] of whose(bests2)) { const old = bests(a) ?? {}; keepBests(a, { ...old, ...Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => Object.hasOwn(BESTS, k) && Array.isArray(v) && Number.isFinite(v[0]) && game(v[1]) && Number.isFinite(v[2]) && typeof v[3] === 'string' && v[0] > (old[k]?.[0] ?? 0)).map(([k, v]) => [k, v.slice(0, 4)])) }); }
  for (const [a, l] of whose(lines2)) if (!lines(a) && Array.isArray(l)) keepLines(a, l.filter(game).slice(0, 3));
  for (const [a, l] of whose(squads2)) if (!squads(a) && Array.isArray(l) && l.length === 2 && l.every((k) => /^account\.\w{1,64}(,account\.\w{1,64}){0,2}$/.test(k))) keepSquads(a, l);
  if (!localStorage.sens && sens2) { const v = cleanSens(sens2); if (v) localStorage.sens = JSON.stringify(v); } // 내 감도
  if ((cross && !localStorage.cross) || crosses?.length) { const c = await import('./crosshair.js'), mine = c.cleanSaves(box('crosses', [])); if (cross && !localStorage.cross) localStorage.cross = JSON.stringify(c.tidy(cross)); localStorage.crosses = JSON.stringify([...mine, ...c.cleanSaves(crosses).filter((s) => !mine.some((m) => m.name === s.name))].slice(0, c.SAVES)); } // 조준선. 캡처는 크기 때문에 백업하지 않는다
  if (!localStorage.give && /^[0-9a-f]{64}$/.test(give2?.key)) localStorage.give = JSON.stringify({ key: give2.key, sens: give2.sens === true, games: give2.games === true }); // 동의와, 낸 것을 지울 열쇠
  if (Array.isArray(moments) && moments.length) await globalThis.desktop?.moments?.(moments); // 순간 표시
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
