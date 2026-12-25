// 스트리머 모드: 켜 둔 동안 화면에 그리는 닉네임, 클랜, 서버, 폴더, 녹화 파일 이름만 바꾼다. 저장한 것, 주소, 서버로 보내는 값, 백업은 그대로다
// 바꿀 말은 여기서만 정한다. name: 내 것이 아닌 닉네임(팀원도). n은 매치 안에서는 numbers, 밖에서는 계정마다 하나
export const RULE = { mine: '나', name: (n) => `Unknown#${n}`, clan: (n) => `클랜 ${n}`, guild: (n) => `서버 ${n}`, path: (n) => `폴더 ${n}`, file: (n) => `녹화 ${n}` };

const read = (k, v, from = globalThis.localStorage) => { try { return JSON.parse(from[k]) ?? v; } catch { return v; } };
let live = false, me = false, mates = false, turn = 0, login = ''; // me·mates: 내·팀원 닉네임 공개, turn: 바뀔 때마다 하나씩, login: 웹에 로그인한 디스코드 이름
export const on = () => live, picks = () => ({ me: read('pref', {}).veilMe === true, mates: read('pref', {}).veilMates === true });
export const signed = (name) => { login = name; };
// 저장된 설정을 다시 읽는다. 화면을 다시 그려야 하면 true
export function sync() {
  const was = [live, live && me, live && mates].join(); live = read('pref', {}).veil === true; ({ me, mates } = picks());
  globalThis.document?.documentElement?.classList.toggle('veiled', live); const changed = was !== [live, live && me, live && mates].join(); if (changed) turn++; return changed;
}
sync();

const nicks = () => [globalThis.localStorage?.mine, read('link', null)?.pubg, ...read('accounts', [])].filter(Boolean), handles = () => [read('link', null)?.name, login].filter(Boolean); // 배그 닉네임, 디스코드 이름(늘 가린다)
const nickIds = () => { const ids = read('ids', {}); return nicks().map((n) => ids[n]).filter(Boolean); };
const own = (name, id) => nicks().includes(name) || (!!id && nickIds().includes(id));

// 처음 보인 차례대로 번호를 준다. 앱을 켜 둔 동안(sessionStorage)은 화면을 새로 읽어도 같은 번호다
const seen = {}; let due = false;
function nth(kind, name) {
  const m = seen[kind] ??= new Map(read(`veil:${kind}`, [], globalThis.sessionStorage).map((n, i) => [n, i + 1])); if (m.has(name)) return m.get(name);
  m.set(name, m.size + 1);
  if (!due) { due = true; queueMicrotask(() => { due = false; try { for (const [k, x] of Object.entries(seen)) sessionStorage[`veil:${k}`] = JSON.stringify([...x.keys()]); } catch { /* 저장하지 못하면 새로 읽을 때 번호가 바뀔 뿐이다 */ } }); }
  return m.size;
}
export const alias = (kind, text) => (live && text ? RULE[kind](nth(kind, text)) : text);
// 매치 밖의 이름. 거기서는 팀원도 다른 사람이다
export const who = (name, id) => (!live || !name ? name : own(name, id) ? (me ? name : RULE.mine) : handles().includes(name) ? RULE.mine : alias('name', name));
export const known = (name) => (live && !me && own(name) ? RULE.mine : name); // 공개 순위에서는 나만 가린다
export const bare = (name, id) => !live || (me && own(name, id)); // 원래 닉네임으로 보이는 사람
// 목록 한 줄의 우리 팀. 내가 있는 팀이면 팀원 설정을 따른다
export const crew = (names) => { const ours = live && mates && names.some((n) => own(n)); return names.map((n) => (ours && !own(n) ? n : who(n))); };

// ── 매치 안의 번호 ── 팀 번호 순서, 같은 팀은 계정 번호 순서로 1부터 끊김 없이. 나와 팀원도 자기 번호를 차지해 공개해도 남의 번호가 바뀌지 않는다.
// 배그가 주는 참가자 순서는 받을 때마다 다를 수 있어 쓰지 않는다(2026-12-25, 같은 매치를 네 번씩 받아 4개 중 3개가 달랐다). 게임 화면과 다르면 여기만 고친다
export function numbers(players) {
  const out = []; players.map((p, i) => [p, i]).sort(([a], [b]) => a.t - b.t || (a.a < b.a ? -1 : a.a > b.a ? 1 : 0)).forEach(([, i], k) => { out[i] = k + 1; }); return out;
}
// 매치 안에서 보일 이름. 원래 닉네임 그대로면 공개한 사람이다. players: 그 매치의 모두 { a, n, t }
export function faces(players) {
  const names = new Set(nicks()), ids = new Set(nickIds()), my = players.map((p) => names.has(p.n) || ids.has(p.a)), ours = new Set(players.filter((_, i) => my[i]).map((p) => p.t)), no = numbers(players);
  return players.map((p, i) => (my[i] ? (me ? p.n : RULE.mine) : mates && ours.has(p.t) ? p.n : RULE.name(no[i])));
}
// open(i): 이름을 공개한 사람인지(태그도 그때만 보인다)
export function mask(m) { let l, at; const face = (i) => { if (at !== turn) { l = faces(m.players); at = turn; } return l[i]; }; m.mask = (i) => (live ? face(i) : null); m.open = (i) => !live || face(i) === m.players[i].n; return m; }

// 직접 쓴 글(메모, 폴더 이름) 속의 아는 닉네임. in: 보고 있는 매치
export function scrub(text, m) {
  if (!live || !text) return text;
  const to = new Map(), put = (n, v) => { if (n?.length > 1 && !to.has(n.toLowerCase())) to.set(n.toLowerCase(), v ?? who(n)); };
  m?.players.forEach((p, i) => put(p.n, m.mask(i))); for (const n of [...nicks(), ...handles(), ...read('found', []), ...read('stars', []), ...read('crew', []), ...seen.name?.keys() ?? []]) put(n);
  const l = [...to.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'));
  return l.length ? text.replace(new RegExp(l.join('|'), 'gi'), (x) => { const v = to.get(x.toLowerCase()); return v.toLowerCase() === x.toLowerCase() ? x : v; }) : text; // 공개한 이름은 적은 그대로 둔다
}

// 링크: 마우스를 올리면 보이는 주소에 닉네임이 있어 #~번호로 바꿔 두고, 누를 때 진짜 주소로 간다
const links = [];
export const to = (href) => { if (!live || !/^#(p|s|deaths|day|folder)\//.test(href)) return href; let i = links.indexOf(href); if (i < 0) i = links.push(href) - 1; return `#~${i}`; };
export const real = (href) => (href?.startsWith('#~') ? links[href.slice(2)] ?? null : null);
