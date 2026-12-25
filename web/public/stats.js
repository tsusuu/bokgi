// 내 통계 계산(화면은 app.js). 매치마다 brief로 줄이고 total로 합친다
import { fights, loadout, person, realDamage } from './review.js';
import { FLOORS, METRICS, floorOf } from './rp.js';
import { USE } from './names.js';
import { FAR, combat, human } from './combat.js';
import { grow } from './growth.js';
import { squad } from './squad.js';

export const BRIEF = 11; // brief가 남기는 값이 바뀌면 올린다
// 교전 하나를 [거리 칸, 먼저 맞혔는지, 이겼는지]로. 아무도 눕지 않은 교전은 뺀다
const bout = (f) => (f.down || f.dead ? [[FAR.findIndex(([, b]) => f.dist < b), f.opened ? 1 : 0, f.down > f.dead ? 1 : 0]] : []);
// 교전들을 칸마다 [이긴 수, 전체]로. 순서는 거리 칸 × (먼저 맞음, 먼저 맞힘)
const cells = (l) => { const out = FAR.flatMap(() => [[0, 0], [0, 0]]); for (const [far, first, won] of l) { const c = out[far * 2 + first]; c[0] += won; c[1]++; } return out; };
// 교전을 첫 피해부터 마지막 피해까지의 길이로 나눈다. LONGS는 칸 이름
const LONG = [300, 600, 1200, Infinity], longOf = (f) => LONG.findIndex((x) => f.t1 - f.t0 < x);
export const LONGS = ['30초 미만', '30초~1분', '1~2분', '2분 이상'];
// 길이 칸마다 [이긴 수, 누군가 누운 교전]
const longWon = (fs) => tally(fs.filter((f) => f.down || f.dead).map((f) => [longOf(f), f.down > f.dead]), LONG.length);
// 우리 팀이 길이 칸마다 쓴 것의 합 [교전, 준 피해, 받은 피해, 쏜 탄, 회복, 부스트, 투척]. 스친 교전은 뺀다. 탄은 앞뒤 5초까지, 회복과 부스트는 끝나고 1분이나 다음 교전까지
function longUsed(m, who, fs) {
  const out = LONG.map(() => [0, 0, 0, 0, 0, 0, 0]), of = (l) => l.filter((x) => who.includes(x[1])), shots = of(m.shots), uses = of(m.uses);
  for (const [n, f] of fs.entries()) {
    if (f.small) continue;
    const end = Math.min(f.t1 + 600, fs[n + 1]?.t0 ?? Infinity), used = (re) => uses.filter((u) => u[0] >= f.t0 && u[0] < end && re.test(m.strings[u[2]])).length;
    [1, f.dealt, f.taken, shots.filter((s) => s[0] >= f.t0 - 50 && s[0] <= f.t1 + 50).length, used(/^Item_Heal_/), used(/^Item_Boost_/), sum(Object.values(f.util), (v) => v)].forEach((v, k) => { out[longOf(f)][k] += v; });
  }
  return out;
}
// 기절마다 [팀원 거리 칸, 부활했는지]. 살려 줄 팀원이 없던 기절과 판이 끝나 결과를 모르는 기절은 뺀다
const NEAR = [25, 50, 100, Infinity], tally = (l, size) => { const out = Array.from({ length: size }, () => [0, 0]); for (const [k, ok] of l) { out[k][0] += ok ? 1 : 0; out[k][1]++; } return out; };
const downs = (fs) => tally(fs.flatMap((f) => f.lost).filter((d) => d.mate !== null && d.end !== '끝').map((d) => [NEAR.findIndex((x) => d.mate < x), d.end === '부활']), 4);
const felled = (m, fs) => tally(fs.flatMap((f) => f.won).filter((d) => d.end !== '끝' && m.mate(d.who, d.t) !== null).map((d) => [0, d.end === '부활']), 1);
// 다섯째 팀이 떨어져 네 팀이 남은 순간의 생존 인원(1~4)마다 [이긴 수, 전체]. 스쿼드만
function last4(m, teams) {
  const out = m.teams.map((t) => Math.max(...t.members.map((i) => Math.min(m.end, m.lives[i].at(-1)[1])))).sort((a, b) => b - a), at = out[4];
  return tally(!/^squad/.test(m.mode) || m.teams.length < 9 ? [] : teams.filter((t) => t.rank <= 4).map((t) => [Math.min(4, m.aliveIn(t.id, at).length) - 1, t.rank === 1]).filter(([n]) => n >= 0), 4);
}
// 연사: 자동 총을 0.3초 안 간격으로 8발 넘게 쏘고 100m 안의 적을 한 발이라도 맞힌 것. 총마다 [초탄 명중, 발, 2~5발 명중, 발, 그 뒤 명중, 발]
const AUTO = /Beryl|AUG|HK416|SCAR|ACE32|AK47|Groza|_K2|G36C|QBZ|FAMAS|M249|DP28|RPD|MG3|P90|Vector|UMP|UZI|MP5K|MP9|JS9|Bizon|Thompson/;
function sprays(m, who) {
  const out = {}, shots = new Map(who.map((i) => [i, []]));
  for (const s of m.shots) if (AUTO.test(m.strings[s[2]])) shots.get(s[1])?.push(s);
  const hit = ([t, i, , v]) => { if (v === undefined || !m.foe(i, v)) return 0; const a = m.pos(i, t), b = m.pos(v, t); return Math.hypot(a.x - b.x, a.y - b.y) < 100 ? 1 : 0; };
  for (const l of shots.values()) {
    let run = [];
    const done = () => {
      const hits = run.length < 8 ? [] : run.map(hit); if (!hits.includes(1)) return;
      const x = out[m.names[run[0][2]]] ??= [0, 0, 0, 0, 0, 0]; hits.forEach((v, n) => { const k = n ? n < 5 ? 2 : 4 : 0; x[k] += v; x[k + 1]++; });
    };
    for (const s of l) { if (run.length && (s[0] - run.at(-1)[0] > 3 || s[2] !== run[0][2])) { done(); run = []; } run.push(s); }
    done();
  }
  return out;
}
// 그 사람들이 쓴 총마다의 합과, 마지막으로 쏠 때 달려 있던 부착물(앞 글자는 SLOT의 번호)
const SLOT = [/_Muzzle_/, /_Lower_/, /_Upper_/];
function arsenal(m, who) {
  const out = {}, last = new Map(); let n = 0;
  for (const s of m.shots) last.set(`${s[1]}:${m.names[s[2]]}`, s);
  for (const i of who) {
    const l = person(m, i).guns.filter((g) => g.shots); if (l.length) n++;
    for (const g of l) {
      const s = last.get(`${i}:${g.name}`), id = m.strings[s[2]], x = out[g.name] ??= { id, users: 0, shots: 0, hits: 0, head: 0, dmg: 0, knocks: 0, parts: {} }; x.users++;
      for (const k of ['shots', 'hits', 'head', 'dmg', 'knocks']) x[k] += g[k];
      for (const o of loadout(m, i, s[0]).guns.find((o) => o.name === g.name)?.parts ?? []) { const k = SLOT.findIndex((re) => re.test(o.id)); if (k >= 0) x.parts[k + o.name] = (x.parts[k + o.name] ?? 0) + 1; }
    }
  }
  for (const x of Object.values(out)) x.dmg = Math.round(x.dmg);
  return { n, guns: out };
}
// 다시 볼 만한 장면 { t, k, who, me, n, w, d }. 눕힌 것과, 기절 없이 바로 잡은 것으로 센다
export const SCENES = { multi: '30초 안에 3명', nade: '투척 기절', far: '300m 넘는 기절', solo: '혼자 남아 기절' };
function scenes(m, team, me) {
  const out = [];
  for (const i of team) {
    const direct = m.kills.filter((k) => k[2] === i && m.foe(i, k[3]) && !m.knocks.some((x) => x[2] === k[3] && x[0] <= k[0] && x[0] > k[0] - 1800)).map((k) => [k[0], k[4], k[5], k[7]]);
    const l = [...m.knocks.filter((k) => k[1] === i && m.foe(i, k[2])).map((k) => [k[0], k[3], k[4], k[6]]), ...direct].sort((a, b) => a[0] - b[0]);
    // 30초 안에 이어진 같은 종류는 한 장면
    const add = (k, x) => { const o = out.findLast((o) => o.k === k && o.i === i); if (o && x[0] - o.t <= 300) o.n++; else out.push({ t: x[0], k, i, who: m.name(i), me: i === me, n: 1, w: m.cause(x[1], x[2]), d: x[3] }); };
    for (let a = 0; a < l.length; a++) { const n = l.slice(a).filter((x) => x[0] <= l[a][0] + 300).length; if (n >= 3) { for (const x of l.slice(a, a + n)) add('multi', x); a += n - 1; } }
    for (const x of l) {
      if (/Grenade|Molotov/.test(m.strings[x[1]])) add('nade', x); else if (x[3] >= 300) add('far', x);
      if (team.length > 1 && m.aliveIn(m.team[i], x[0]).every((j) => j === i || m.down(j, x[0]))) add('solo', x);
    }
  }
  return out.map(({ i, ...x }) => x).sort((a, b) => a.t - b.t);
}
// 봇이 있던 매치에는 봇 상대 기록을 뺀 값(bare)을 함께 남긴다
export function brief(m, i) { const all = summed(m, i), x = human(m, m.players[i].t); return x ? { ...all, bare: fair(m, x, i) } : all; }
function fair(m, x, i) {
  const { kills, dmg, guns, at, map, mode, type, rank, st, foes, mates, last, ...g } = summed(x, i), bot = (v) => v >= 0 && m.foe(i, v) && m.players[v].a.startsWith('ai.');
  // 빗나간 탄은 누구를 쏜 것인지 몰라서 명중률에서는 이 매치를 뺀다(shots: null). 상대가 쓴 총은 봇을 맞힌 것까지 그대로 센다
  return { ...g, shots: null, guns: guns.map((w) => ({ ...w, shots: w.shots && null })), arsenal: arsenal(m, x.teams.flatMap((t) => (t.id === m.team[i] ? [] : t.members))),
    kills: Math.max(0, kills - m.kills.filter((k) => k[2] === i && bot(k[3])).length), dmg: Math.max(0, Math.round(dmg - sum(realDamage(m).filter((d) => d[1] === i && bot(d[2])), (d) => d[3] / 10))) };
}
// 매치들을 봇 뺀 값으로 바꾼다
export const barely = (list) => list.map((g) => (g.bare ? { ...g, ...g.bare } : g));
function summed(m, i) {
  const p = m.players[i], x = person(m, i), item = (name) => m.strings.find((s, n) => m.names[n] === name && /^Item_Weapon_/.test(s)) ?? '';
  const mine = m.teams.find((t) => t.id === p.t), rest = m.teams.filter((t) => t !== mine), foes = rest.flatMap((t) => t.members), every = new Map(m.teams.map((t) => [t.id, fights(m, t.id)])), our = every.get(p.t), their = rest.flatMap((t) => every.get(t.id));
  return { at: m.at, map: m.map, mode: m.mode, type: m.type, rank: p.r, kills: p.k, dmg: p.dm, shots: x.shots, hits: x.hits, head: x.head,
    guns: x.guns.filter((g) => g.shots || g.hits).map((g) => ({ ...g, id: item(g.name) })),
    st: METRICS.map(([, f]) => f(p) ?? 0), foes: m.type === 'competitive' ? foes.map((o) => m.players[o].a).filter((a) => /^account\./.test(a)) : [], mates: mine.members.filter((o) => o !== i).map((o) => [m.players[o].a, m.name(o)]),
    // 우리 팀(연사는 나)과, 같은 매치의 다른 팀 모두
    ours: cells(our.flatMap(bout)), others: cells(their.flatMap(bout)), long: [longWon(our), longWon(their)], used: longUsed(m, mine.members, our), down: [downs(our), downs(their)], fell: [felled(m, our), felled(m, their)], last: [last4(m, [mine]), last4(m, rest)],
    downed: !!m.downed, spray: m.aimed ? [sprays(m, [i]), sprays(m, foes)] : null, arsenal: arsenal(m, foes), scenes: scenes(m, mine.members, i), combat: combat(m, i, (id) => every.get(id)), grow: grow(m, i, x), squad: squad(m, i, (id) => every.get(id)) };
}
// 복기할 매치: 아쉽게 진 판(2·3위)과, 딜량이 평소의 1.5배가 넘는데 5위 밖인 판. 이미 본 매치는 뺀다. 셋까지, 최근 것부터
export function advise(rows, viewed) {
  const ok = rows.filter((g) => g.state === 'ok' && g.info.rank), usual = [...ok].map((g) => g.info.dmg).sort((a, b) => a - b)[ok.length >> 1];
  return ok.filter((g) => !g.thin && !viewed.includes(g.id)).flatMap((g) => { const { rank, dmg } = g.info, k = dmg / usual; return rank === 2 || rank === 3 ? [{ g, why: `${rank}등으로 끝남` }] : ok.length >= 5 && usual > 0 && k >= 1.5 && rank > 5 ? [{ g, why: `딜량이 평소의 ${k.toFixed(1)}배, ${rank}등` }] : []; }).sort((a, b) => b.g.at - a.g.at).slice(0, 3);
}
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), mean = (l, f) => (l.length ? sum(l, f) / l.length : null), rate = (a, b) => (b ? a / b : null);
// 큰 숫자이자 그래프로 고를 수 있는 것 [이름, 매치들 → 값, 보이는 꼴, 낮을수록 좋음]
const one = (v) => v.toFixed(1), whole = (v) => Math.round(v).toLocaleString('ko-KR'), per = (v) => `${(v * 100).toFixed(1)}%`;
export const NUMS = [['평균 딜량', (l) => mean(l, (g) => g.dmg), whole], ['평균 킬', (l) => mean(l, (g) => g.kills), one], ['평균 순위', (l) => mean(l.filter((g) => g.rank), (g) => g.rank), one, true],
  ['명중률', (l) => { const x = l.filter((g) => g.shots !== null); return rate(sum(x, (g) => g.hits), sum(x, (g) => g.shots)); }, per], ['헤드샷', (l) => rate(sum(l, (g) => g.head), sum(l, (g) => g.hits)), per], ['K/D', (l) => (l.length ? sum(l, (g) => g.kills) / Math.max(1, sum(l, (g) => g.grow.died)) : null), (v) => v.toFixed(2)]];
// 총마다 합친 것, 딜량이 많은 순. sure: 쏜 탄을 아는 매치의 명중(명중률은 sure / shots)
export function guns(list) {
  const by = new Map();
  for (const g of list) for (const w of g.guns) {
    const x = by.get(w.name) ?? { name: w.name, id: '', games: 0, shots: 0, sure: 0, hits: 0, head: 0, dmg: 0, knocks: 0 };
    x.id ||= w.id; x.games++; for (const k of ['shots', 'hits', 'head', 'dmg', 'knocks']) x[k] += w[k];
    if (w.shots !== null) x.sure += w.hits; by.set(w.name, x);
  }
  return [...by.values()].sort((a, b) => b.dmg - a.dmg || b.shots - a.shots);
}
// 맵마다의 매치들, 많이 한 순
export const maps = (list) => [...Map.groupBy(list, (g) => g.map)].sort((a, b) => b[1].length - a[1].length);
// 주마다의 매치들, 오래된 주부터 [월요일, 매치들]. 하루처럼 아침 6시에 바뀐다. 안 한 주는 빠진다
export function weeks(list) {
  const monday = (t) => { const d = new Date(t - 6 * 3600_000); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
  return [...Map.groupBy(list, (g) => monday(g.at))].sort((a, b) => a[0] - b[0]);
}
// 같이 한 사람마다의 매치들 [{ id, name, games }], 많이 한 순. 이름은 가장 최근 것
export function mates(list, least = 3) {
  const by = new Map();
  for (const g of [...list].sort((a, b) => b.at - a.at)) for (const [id, name] of g.mates) { if (!by.has(id)) by.set(id, { id, name, games: [] }); by.get(id).games.push(g); }
  return [...by.values()].filter((x) => x.games.length >= least).sort((a, b) => b.games.length - a.games.length);
}
// 나를 뺀 팀원이 똑같은 매치들 { who: [[계정, 이름]], games, wins, rank: 평균 순위, rp: 내 점수 등락 평균, sum: 등락 합 }. points: 검색 결과의 점수 기록. 등락을 아는 매치가 least보다 적으면 rp와 sum은 null
export function combos(list, points = [], least = 3) {
  const by = new Map(), moved = new Map(points.map((p) => [p.id, p.delta]));
  for (const g of [...list].sort((a, b) => b.at - a.at)) { if (!g.mates.length) continue; const k = g.mates.map(([id]) => id).sort().join(); if (!by.has(k)) by.set(k, { who: g.mates, games: [] }); by.get(k).games.push(g); }
  return [...by.values()].filter((x) => x.games.length >= least).map((x) => ({ ...x, ...teamed(x.games, moved, least) }));
}
function teamed(games, moved, least) {
  const known = games.filter((g) => moved.has(g.id)), all = known.length >= least ? sum(known, (g) => moved.get(g.id)) : null;
  return { wins: games.filter((g) => g.rank === 1).length, rank: mean(games.filter((g) => g.rank), (g) => g.rank), rp: all === null ? null : all / known.length, sum: all };
}
// 조합 순위의 기준 [이름, 값, 낮을수록 좋음]
export const CREWED = { rp: ['점수 등락', (x) => x.rp], rank: ['평균 순위', (x) => x.rank, true], win: ['치킨 비율', (x) => x.wins / x.games.length] };
export const ranked = (list, key) => { const [, f, low] = CREWED[key]; return list.filter((x) => f(x) !== null).sort((a, b) => (f(b) - f(a)) * (low ? -1 : 1) || b.games.length - a.games.length); };
// 교전 승률. 맨 앞은 모두 합친 것, 그다음 거리 칸마다 { label, ours: [먼저 맞음, 먼저 맞힘], others }. 값은 [이긴 수, 전체]
export function bouts(list) {
  const total = (side, first, ns) => ns.reduce(([w, n], far) => list.reduce(([a, b], g) => { const c = g[side][far * 2 + first]; return [a + c[0], b + c[1]]; }, [w, n]), [0, 0]);
  const row = (label, ns) => ({ label, ours: [0, 1].map((k) => total('ours', k, ns)), others: [0, 1].map((k) => total('others', k, ns)) });
  return [row('전체', FAR.map((_, n) => n)), ...FAR.map(([a, b], n) => row(b === Infinity ? `${a}m+` : `${a}~${b}m`, [n]))];
}
// 티어 비교에 쓸 최근 경쟁전 20판의 평균. 값의 순서는 rp.js의 METRICS
export function lately(list, mode) {
  const l = list.filter((g) => g.type === 'competitive' && g.mode === mode).sort((a, b) => b.at - a.at).slice(0, 20);
  return { n: l.length, avg: l.length ? METRICS.map((_, i) => mean(l, (g) => g.st[i])) : [] };
}
// [내 것, 다른 팀] 칸마다의 [성공, 전체]를 매치끼리 더한다. key: down(부활한 기절)·fell(부활한 상대)·last(네 팀이 남았을 때)
export const pairs = (list, key) => (list[0]?.[key] ?? []).map((cells, side) => cells.map((_, i) => [0, 1].map((k) => sum(list, (g) => g[key][side][i][k]))));
// 길이 칸마다 { label, ours: [이긴 수, 전체], others, n: 교전 수, avg: 교전 한 번의 [준 피해, 받은 피해, 쏜 탄, 회복, 부스트, 투척] }. 교전이 없던 칸은 뺀다
export function lengths(list) {
  const [ours, others] = pairs(list, 'long');
  return LONGS.map((label, i) => { const [n, ...rest] = [0, 1, 2, 3, 4, 5, 6].map((k) => sum(list, (g) => g.used[i][k])); return { label, ours: ours[i], others: others[i], n, avg: rest.map((v) => rate(v, n)) }; }).filter((x) => x.n);
}
export const NEARS = ['25m 안', '25~50m', '50~100m', '100m+'];
// 연사 명중률 { name, mine: [초탄 명중, 발, 2~5발 명중, 발, 그 뒤 명중, 발], others }. 맨 앞은 모든 총을 합친 것, 그다음 내가 많이 연사한 총부터
export function bursts(list) {
  const zero = () => [0, 0, 0, 0, 0, 0], all = { name: '전체', mine: zero(), others: zero() }, by = new Map(), add = (a, b) => b.forEach((v, i) => { a[i] += v; });
  for (const g of list) if (g.spray) ['mine', 'others'].forEach((side, n) => { for (const [name, v] of Object.entries(g.spray[n])) { if (!by.has(name)) by.set(name, { name, mine: zero(), others: zero() }); add(by.get(name)[side], v); add(all[side], v); } });
  return [all, ...[...by.values()].filter((x) => x.mine[1]).sort((a, b) => b.mine[1] - a.mine[1])];
}
// 다른 참가자들이 쓴 총, 많이 쓴 순 { n: 총을 쏜 사람, list: [{ name, id, users, shots, hits, head, dmg, knocks, best: [총구, 손잡이, 조준경] }] }. best는 [이름, 단 사람] 또는 없음
export function armory(list) {
  const by = new Map();
  for (const g of list) for (const [name, w] of Object.entries(g.arsenal.guns)) {
    if (!w.hits) continue; // 신호탄·연막탄처럼 총알이 아닌 것
    const x = by.get(name) ?? { name, id: w.id, users: 0, shots: 0, hits: 0, head: 0, dmg: 0, knocks: 0, parts: {} }; by.set(name, x);
    for (const k of ['users', 'shots', 'hits', 'head', 'dmg', 'knocks']) x[k] += w[k];
    for (const [k, n] of Object.entries(w.parts)) x.parts[k] = (x.parts[k] ?? 0) + n;
  }
  const best = (parts, k) => { const l = Object.entries(parts).filter(([id]) => id[0] === String(k)).sort((a, b) => b[1] - a[1])[0]; return l && [l[0].slice(1), l[1]]; };
  return { n: sum(list, (g) => g.arsenal.n), list: [...by.values()].map(({ parts, ...x }) => ({ ...x, best: SLOT.map((_, k) => best(parts, k)) })).sort((a, b) => b.users - a.users) };
}
// 이어진 매치 몇 개에서 매칭된 사람들의 점수. l: find.js의 met에서 고른 것 { from, to, of: 만난 상대, all: 점수들, mine: 내 평균 점수, mid: 가운데 80%의 [아래, 위], share: FLOORS마다 몇 명 }
export function matched(l) {
  const all = l.flatMap((x) => x.all).sort((a, b) => a - b), at = (f) => all[Math.round((all.length - 1) * f)], when = l.map((x) => x.at);
  return { from: Math.min(...when), to: Math.max(...when), of: sum(l, (x) => x.of), all, mine: mean(l, (x) => x.mine), mid: [at(.1), at(.9)], share: FLOORS.map(([, f]) => all.filter((s) => floorOf(s)[1] === f).length) };
}
// 이어서 한 몇 번째 매치인지마다의 매치들 [이름, 매치들]. 앞 매치가 시작하고 90분 안에 시작하면 이어서 한 것
export function streaks(list, ok = () => true) {
  const out = ['1', '2', '3', '4', '5', '6+'].map((k) => [k, []]); let n = 0, last = -Infinity;
  for (const g of [...list].sort((a, b) => a.at - b.at)) { n = g.at - last > 90 * 60_000 ? 0 : Math.min(5, n + 1); last = g.at; if (ok(g)) out[n][1].push(g); }
  return out;
}

// ── 팀의 최근 매치 버릇(양각, 미사용 소모품). 웹은 봇이 src/detail.js로, 앱은 habit으로 판마다 뽑고, 둘 다 flankHabit과 leftovers로 모은다
const add = (o, k, n) => { o[k] = (o[k] ?? 0) + n; };
// i번 사람 팀의 한 판: { accounts, flank: { n: 맞은 교전 수, list: [[교전 번호, 교전 시작 뒤 초, 맞은 계정, 거리(m), 다른 팀이면 1]] }, bag: { 이름: { used, left } } }. src/detail.js와 같은 규칙
export function habit(m, i) {
  const { members } = m.teams.find((x) => x.id === m.team[i]), ours = new Set(members), acc = (j) => m.players[j].a, flank = { n: 0, list: [] }, bag = {};
  const hits = m.dmg.filter((d) => d[1] >= 0 && d[2] >= 0 && ours.has(d[1]) !== ours.has(d[2])), bouts = [];
  for (const h of hits) { const f = bouts.at(-1); if (f && h[0] - f.at(-1)[0] <= 600) f.push(h); else bouts.push([h]); } // 1분 끊기면 다른 교전
  for (const f of bouts) if (f.some((h) => ours.has(h[2]))) {
    const front = {}, done = new Set(), no = flank.n++;
    for (const [t, a, v] of f) {
      const hurt = ours.has(v), [me, foe] = hurt ? [v, a] : [a, v], p = m.pos(me, t), q = m.pos(foe, t); if (!p || !q) continue;
      const dx = q.x - p.x, dy = q.y - p.y, old = front[me], on = old && t - old.t <= 300;
      if (hurt && on && old.foe !== foe && dx * old.dx + dy * old.dy < 0 && !done.has(me)) { done.add(me); flank.list.push([no, Math.round((t - f[0][0]) / 10), acc(me), Math.round(Math.hypot(dx, dy)), m.team[foe] === m.team[old.foe] ? 0 : 1]); }
      if (!hurt || !on || old.foe === foe) front[me] = { t, foe, dx, dy };
    }
  }
  // 죽거나 판이 끝났을 때 남은 것. 다시 살아나 싸운 사람은 마지막 목숨 기준
  const name = (id) => USE[m.strings[id]], bags = {}, left = {}, some = (k) => (bag[k] ??= { used: 0, left: 0 });
  const steps = [...m.items.map((x) => [x[0], x[1], x[2], x[3]]), ...m.uses.filter((x) => /^Item_(Heal|Boost)_/.test(m.strings[x[2]])).map((x) => [x[0], x[1], x[2], -1, 1]), ...m.throws.map((x) => [x[0], x[1], x[2], -1, 1]), ...m.kills.map((x) => [x[0], x[3]])].filter((x) => ours.has(x[1])).sort((a, b) => a[0] - b[0]);
  for (const [, j, id, n, used] of steps) {
    if (id === undefined) { left[j] = bags[j]; delete bags[j]; continue; }
    const k = name(id); if (!k) continue;
    add((n < 0 && !bags[j] && left[j]) || (bags[j] ??= {}), k, n); if (used) some(k).used++;
  }
  for (const j of members) for (const [k, n] of Object.entries(bags[j] ?? left[j] ?? {})) if (n > 0) some(k).left += n;
  return { accounts: members.map(acc), flank, bag };
}
// 웹의 habits(web/src/index.js)와 같은 모양. list: 새 매치부터의 habit들, accounts: 볼 팀
export function habits(list, accounts) {
  const l = list.filter((g) => g.accounts.filter((a) => accounts.includes(a)).length >= Math.min(2, accounts.length)), bags = l.slice(0, 10).map((g) => g.bag);
  return { accounts, flank: flankHabit(l.slice(0, 20).map((g) => g.flank)), games: bags.length, left: leftovers(bags) };
}
// 양각: 최근 판들의 flank → 맞은 교전 n번 중 걸린 교전 수, 걸리기까지(초)와 거리(m) 평균, 어나더와 같은 팀 측면 횟수, [[계정, 횟수]]
export function flankHabit(games) {
  const list = games.flatMap((g) => g.list), avg = (i) => Math.round(list.reduce((a, x) => a + x[i], 0) / list.length), third = list.filter((x) => x[4]).length, by = {};
  for (const x of list) add(by, x[2], 1);
  return { games: games.length, n: games.reduce((a, g) => a + g.n, 0), fights: games.reduce((a, g) => a + new Set(g.list.map((x) => x[0])).size, 0), ...(list.length ? { after: avg(1), dist: avg(3) } : {}), third, same: list.length - third, by: Object.entries(by).sort((a, b) => b[1] - a[1]) };
}

// 최근 판들의 bag → 안 쓰고 남기는 소모품. left·used는 판마다 평균, n은 남긴 판 수, bad는 쓴 것보다 자주 많이 남기는 것. 많이 남긴 순
export function leftovers(bags) {
  const by = {};
  for (const b of bags) for (const [k, v] of Object.entries(b)) {
    const s = (by[k] ??= { used: 0, left: 0, n: 0 });
    s.used += v.used; s.left += v.left; if (v.left) s.n++;
  }
  const avg = (n) => Math.round(n / bags.length * 10) / 10;
  return Object.entries(by).filter(([, s]) => s.left).sort((a, b) => b[1].left - a[1].left)
    .map(([name, s]) => ({ name, left: avg(s.left), used: avg(s.used), n: s.n, bad: s.left > s.used && s.n * 2 > bags.length }));
}

// 매치 목록에서 펼친 칸(app.js의 unfold). 팀원과 전체 순위는 매치 요약만으로, 주 무기(준 피해가 가장 큰 총)와 그 사람의 나머지 지표(me)는 상세 전적으로 낸다. peek이 내는 값을 바꾸면 PEEK를 올린다
export const PEEK = 1;
export function ranking(players, team) {
  const teams = new Map(), more = (a, b) => b.k - a.k || b.dm - a.dm;
  for (const p of players) { if (!teams.has(p.t)) teams.set(p.t, { t: p.t, rank: p.r, k: 0, dm: 0, who: [] }); const x = teams.get(p.t); x.k += p.k; x.dm += p.dm; x.who.push([p.a, p.n]); }
  return { team, mates: players.filter((p) => p.t === team).sort(more), teams: [...teams.values()].sort((a, b) => a.rank - b.rank) };
}
export function peek(m, i) {
  const r = ranking(m.players, m.team[i]), id = (g) => ({ ...g, id: m.strings.find((s, n) => m.names[n] === g.name && /^Item_Weapon_/.test(s)) ?? '' });
  const all = new Map(r.mates.map((p) => [p.a, person(m, m.players.indexOf(p))])), { shots, hits, head, taken, utilDmg, downs, heals, boosts, blue, guns } = all.get(m.players[i].a);
  return { ...r, mates: r.mates.map((p) => { const [g] = all.get(p.a).guns; return { ...p, gun: g ? id(g) : null }; }), me: { shots, hits, head, taken, utilDmg, downs, heals, boosts, blue, guns: guns.map(id) } };
}
