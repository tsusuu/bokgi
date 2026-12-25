// 판 하나를 복기용으로 분석한다. 화면 없이 계산만 하며 시간은 판 시작 뒤 0.1초 단위, 거리는 m. 기록에 없는 것(시선, 벽에 가림, 음성)은 추측하지 않는다.
export const clock = (t) => `${String(Math.floor(t / 600)).padStart(2, '0')}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}`;
export const MAPS = { Baltic_Main: ['에란겔', 8160, 'Erangel_8160'], Erangel_Main: ['에란겔', 8160, 'Erangel_8160'], Desert_Main: ['미라마', 8160, 'Miramar_Main'], Tiger_Main: ['태이고', 8160, 'Taego_Main'], Neon_Main: ['론도', 8160, 'Rondo_Main'], DihorOtok_Main: ['비켄디', 8160, 'Vikendi_Main'], Kiki_Main: ['데스턴', 8160, 'Deston_Main'], Savage_Main: ['사녹', 4080, 'Sanhok_Main'], Chimera_Main: ['파라모', 3060, 'Paramo_Main'], Summerland_Main: ['카라킨', 2040, 'Karakin_Main'], Heaven_Main: ['헤이븐', 1020, null] };
import ITEMS from './items.js';
import { label } from './pack.js';
const KINDS = [[/BlueZoneGrenade/, '블루존 수류탄'], [/BlueZone/, '자기장'], [/RedZone|BlackZone/, '폭격'], [/Drown/, '익사'], [/Fall/, '추락'], [/Vehicle/, '차량'], [/Grenade/, '수류탄'], [/Molotov|Fire/, '화염'], [/Panzer/, '판처파우스트'], [/Punch|Kick|Melee/, '근접'], [/Mortar/, '박격포'], [/DBNO|Groggy/, '과다출혈']];
for (const x of ITEMS.throws) if (x.hurt) KINDS.push([new RegExp(x.hurt), x.name]); // 위의 이름에 걸리지 않는 것만
const THROWS = new Set(ITEMS.throws.map((x) => x.id)), UTIL = new RegExp(['Grenade|Molotov|Fire|Panzer|Mortar|C4|Sticky', ...ITEMS.throws.flatMap((x) => x.hurt ?? [])].join('|'));
// 탈것 모양. 기록의 이름으로 나누고, 나머지 탈것은 차로 본다(박격포는 탈것이 아님)
const RIDE = [[/^(parachute|MortarPawn)/, null], [/BRDM/, 'brdm'], [/Motorglider/, 'glider'], [/EmergencyPickup/, 'pickup'], [/RedeployAircraft/, 'redeploy'], [/Aircraft/, 'air'], [/Airboat/i, 'airboat'], [/AquaRail/, 'aqua'], [/Boat|PG117/, 'boat'], [/Bicycle|MountainBike/, 'bicycle'], [/Scooter/, 'scooter'], [/ATV/, 'atv'], [/Snowmobile|Snowbike/, 'snow'], [/Motorbike|Dirt_?bike|Bike|Panigale|RoadGlide/i, 'moto'], [/Buggy/, 'buggy'],
  [/Van_|PicoBus|Tuk|LootTruck/, 'van'], [/Pickup|Porter|Rony/, 'truck'], [/Uaz|Niva|Urus|Cayenne|DBX|Blanc/i, 'suv'], [/./, 'car']];
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
// 정렬된 배열에서 v 이하인 마지막 자리(없으면 -1)
export function upto(l, v, key = (x) => x) { let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (key(l[m]) <= v) lo = m + 1; else hi = m; } return lo - 1; }

// 도핑 게이지 충전량. 배그 기록에 게이지가 없어 먹은 시각으로 계산한다: 3초에 1씩 줄고 기절하거나 죽으면 0
const BOOST = Object.fromEntries(ITEMS.heals.filter((x) => x.power).map((x) => [x.id, x.power]));

// 대회 순위 점수(SUPER 규정). 킬은 1점
export const PLACE = [10, 6, 5, 4, 3, 2, 1, 1];

// 무거운 계산은 조금씩 나눠 할 수 있게 만든 것(function*)이 있다. run: 한 번에 끝까지, paced: 2ms마다 화면에 자리를 내주며 끝까지(on이 거짓이 되면 그만두고 undefined). 답은 같다
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
export const rest = () => globalThis.scheduler?.yield?.() ?? new Promise((ok) => { setTimeout(ok); });
export async function paced(g, on = () => true) { for (let end = performance.now() + 2; ;) { const r = g.next(); if (r.done) return r.value; if (performance.now() > end) { await rest(); if (!on()) return; end = performance.now() + 2; } } }

// 2026-12-24 전에 받은 묶음: 상자의 일부만 꺼내면 실제로 꺼낸 수 바로 뒤에 상자의 전체 수가 한 줄 더 있다. 뒤의 것을 뺀다
function single(rows) {
  const last = new Map();
  return rows.filter((r) => { const k = `${r[1]}:${r[2]}`, p = last.get(k); last.set(k, r); if (!p || p[3] <= 0 || r[3] <= p[3] || r[0] - p[0] > 1) return true; if (r[4]) p[4] = 1; return false; });
}

// new Match(판), 또는 나눠서: const m = new Match(); await paced(m.read(판))
export class Match {
  constructor(p) { if (p) run(this.read(p)); }
  * read(p) {
    Object.assign(this, { v: p.v, aimed: !!p.aimed, id: p.id, map: p.map, at: p.at, mode: p.mode, type: p.type, players: p.players, names: p.strings.map((x) => (x ? label(x) : '')), strings: p.strings });
    [this.mapName, this.size, this.mapFile] = MAPS[p.map] ?? [p.map, 8160, null];
    const back = (rows) => { let t = 0; return rows.map(([d, ...r]) => [t += d, ...r]); };
    for (const k of ['zones', 'phases', 'shots', 'dmg', 'knocks', 'kills', 'revives', 'throws', 'uses', 'items', 'wears', 'rides', 'drops', 'armor', 'cars']) { this[k] = back(p[k]); yield; }
    this.rounds = p.ammo ? back(p.ammo) : null; // 주운 탄. 예전 묶음에는 없다
    this.downed = p.downed ? back(p.downed) : null; // 기절한 사람을 맞힌 것. 이것도 예전 묶음에는 없다
    if (!p.once) { this.items = single(this.items); this.rounds &&= single(this.rounds); const n = new Map(this.rounds?.map((r) => [r.slice(0, 3).join(), r[3]])); for (const r of this.items) if (r[4]) r[3] = n.get(r.slice(0, 3).join()) ?? r[3]; }
    const each = function* (l, f) { const out = []; for (const [i, x] of l.entries()) { out.push(f(x, i)); yield; } return out; };
    this.tracks = yield* each(p.tracks, (f) => { const l = []; let a = [0, 0, 0, 0]; for (let i = 0; i < f.length; i += 6) { a = a.map((v, k) => v + f[i + k]); l.push({ t: a[0], x: a[1], y: a[2], z: a[3], hp: f[i + 4], st: f[i + 5] }); } return l; });
    this.end = Math.max(p.dur * 10, this.kills.at(-1)?.[0] ?? 0);
    this.team = this.players.map((x) => x.t);
    this.teams = [...new Set(this.team)].map((t) => ({ id: t, rank: this.players.find((x) => x.t === t).r, members: this.players.flatMap((x, i) => (x.t === t ? [i] : [])) })).sort((a, b) => a.rank - b.rank);
    // 사람마다 살아 있던 구간. 죽은 뒤 5초 넘게 지나 다시 자리가 찍히면 되살아난 것(부활 비행기 등)
    this.lives = yield* each(this.tracks, (tr, i) => {
      const out = []; let from = 0;
      for (const k of this.kills.filter((x) => x[3] === i)) {
        if (k[0] < from) continue;
        out.push([from, k[0]]);
        from = tr.find((q) => q.t > k[0] + 50 && q.hp > 0)?.t ?? Infinity;
        if (from === Infinity) return out;
      }
      const last = tr.at(-1)?.t ?? 0;
      out.push([from, last > this.end - 600 ? this.end + 1 : last + 100]); // 중간에 나간 사람
      return out;
    });
    // 기절해 있던 구간 [시작, 끝, 눕힌 사람, 끝난 까닭]
    this.downs = yield* each(this.players, (_, i) => this.knocks.filter((k) => k[2] === i).map((k) => {
      const up = this.revives.find((r) => r[2] === i && r[0] >= k[0])?.[0] ?? Infinity, dead = this.kills.find((r) => r[3] === i && r[0] >= k[0])?.[0] ?? Infinity;
      return [k[0], Math.min(up, dead, this.end), k[1], up < dead ? '부활' : dead < Infinity ? '사망' : '끝'];
    }));
    // 착지한 때(낙하산에서 내린 첫 기록). 기록이 없으면 1분 30초로 본다
    this.landed = yield* each(this.players, (_, i) => this.rides.find((r) => r[1] === i && this.strings[r[2]] === 'parachute')?.[0] ?? 900);
    this.seats = yield* each(this.players, (_, i) => this.rides.filter((r) => r[1] === i));
    this.boosts = yield* each(this.players, (_, i) => {
      const out = [], add = [...this.uses.filter((u) => u[1] === i).map((u) => [u[0], BOOST[this.strings[u[2]]]]).filter((x) => x[1]), ...this.downs[i].map((d) => [d[0], 0]), ...this.lives[i].map((l) => [l[1], 0])].sort((a, b) => a[0] - b[0]);
      for (const [t, n] of add) { const [t0, v] = out.at(-1) ?? [t, 0]; out.push([t, n && Math.min(100, Math.max(0, v - (t - t0) / 30) + n)]); }
      return out;
    });
    this.circles = this.#circles();
  }
  alive(i, t) { return this.lives[i].some(([a, b]) => t >= a && t < b); }
  down(i, t) { return this.downs[i].some(([a, b]) => t >= a && t < b); }
  boost(i, t) { const l = this.boosts[i], r = l[upto(l, t, (x) => x[0])]; return r ? Math.max(0, r[1] - (t - r[0]) / 30) : 0; }
  // 그 순간 타고 있던 탈것: car·bike·boat·air, 걷는 중이면 null
  // 비상 호출이나 부활 비행기에서 뛰어내리면 착지할 때까지 낙하산. 착지 기록이 없을 때를 위해 2분까지만
  ride(i, t) {
    const l = this.seats[i], r = l[upto(l, t, (x) => x[0])];
    if (r && !r[4] && t - r[0] < 1200 && /EmergencyPickup|RedeployAircraft/.test(this.strings[r[2]])) return 'chute';
    return r?.[4] ? RIDE.find(([re]) => re.test(this.strings[r[2]]))[1] : null;
  }
  // 그 순간의 자리. 기록 사이가 30초를 넘으면 잇지 않고 마지막 자리에 둔다
  pos(i, t) {
    const tr = this.tracks[i], k = upto(tr, t, (q) => q.t);
    if (k < 0) return tr[0] ?? null;
    const a = tr[k], b = tr[k + 1];
    if (!b || b.t - a.t > 300 || this.lives[i].some((l) => l[1] >= a.t && l[1] < b.t)) return a;
    const f = (t - a.t) / (b.t - a.t), mix = (k2) => a[k2] + (b[k2] - a[k2]) * f;
    return { t, x: mix('x'), y: mix('y'), z: mix('z'), hp: a.hp, st: a.st };
  }
  // 그때의 파란 원(b)과 흰 원(w). 파란 원은 10초마다 찍힌 것을 잇는다
  zone(t) {
    const k = upto(this.zones, t, (z) => z[0]), a = this.zones[Math.max(0, k)], b = this.zones[k + 1];
    if (!a) return null;
    const f = b && k >= 0 ? (t - a[0]) / (b[0] - a[0]) : 0, m = (i) => a[i] + ((b?.[i] ?? a[i]) - a[i]) * f;
    return { b: { x: m(1), y: m(2), r: m(3) }, w: a[6] ? { x: a[4], y: a[5], r: a[6] } : null, red: a[9] ? { x: a[7], y: a[8], r: a[9] } : null };
  }
  // 흰 원이 나온 때(t), 파란 원이 줄기 시작한 때(from), 다 줄어든 때(to)
  #circles() {
    const out = [];
    for (const z of this.zones) {
      const c = out.at(-1);
      if (z[6] && (!c || Math.abs(c.r - z[6]) > 3 || Math.hypot(c.x - z[4], c.y - z[5]) > 3)) { if (c) c.to ??= z[0]; out.push({ n: out.length + 1, t: z[0], x: z[4], y: z[5], r: z[6], blue: z[3], from: null, to: null }); continue; }
      if (!c) continue;
      if (c.from === null && z[3] < c.blue - 3) c.from = z[0] - 100;
      if (c.from !== null && c.to === null && z[3] <= c.r + 3) c.to = z[0];
    }
    return out;
  }
  aliveIn(team, t) { return this.teams.find((x) => x.id === team).members.filter((i) => this.alive(i, t)); }
  center(ids, t) { const l = ids.map((i) => this.pos(i, t)).filter(Boolean); return l.length ? { x: avg(l.map((p) => p.x)), y: avg(l.map((p) => p.y)), z: avg(l.map((p) => p.z)) } : null; }
  // 가장 가까운 살아 있는 팀원까지의 거리(혼자면 null)
  mate(i, t) { const me = this.pos(i, t), l = this.aliveIn(this.team[i], t).filter((j) => j !== i && !this.down(j, t)).map((j) => hyp(me, this.pos(j, t))); return l.length ? Math.min(...l) : null; }
  cause(kind, causer) { const k = this.strings[kind]; return /^Damage_Gun/.test(k) ? this.names[causer] : KINDS.find(([re]) => re.test(k))?.[1] ?? '기타'; }
  isGun(d) { return /^Damage_Gun/.test(this.strings[d[4]]); }
  foe(a, b) { return a >= 0 && b >= 0 && this.team[a] !== this.team[b]; }
  name(i) { return this.players[i] ? this.mask?.(i) ?? this.players[i].n : '자기장·환경'; } // mask: 스트리머 모드에서 보일 이름(veil.js)
  // 최종 등수가 미리 보이지 않게 등수가 아니라 팀 번호로 부른다
  tag(i) { return `${this.team[i]}팀 ${this.name(i)}`; }
  // 사람마다 그 시점까지 한 킬·어시스트·기절. 예전에 저장한 판에는 어시스트 때가 없다(null)
  tally(t) {
    const out = this.players.map(() => ({ k: 0, a: this.v >= 2 ? 0 : null, d: 0 }));
    for (const k of this.kills) { if (k[0] > t) break; if (this.foe(k[2], k[3])) out[k[2]].k++; if (this.v >= 2) for (const i of k.slice(9)) out[i].a++; }
    for (const k of this.knocks) { if (k[0] > t) break; if (this.foe(k[1], k[2])) out[k[1]].d++; }
    return out;
  }
  // 팀 이름: 팀원이 가장 많이 속한 클랜, 없으면 명단 첫 사람의 닉네임. clans: { 계정: 클랜 이름 }
  teamName(id, clans = {}) {
    const l = this.teams.find((x) => x.id === id).members, n = new Map();
    for (const i of l) { const c = clans[this.players[i].a]; if (c && (this.open?.(i) ?? true)) n.set(c, (n.get(c) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? this.name(l[0]);
  }
  // 그 시점의 순위(PGC 중계 방식): 킬 점수 + 지금까지 확보한 등수 점수. 탈락해도 점수가 높으면 제자리
  standings(t) {
    const kills = new Map(this.teams.map((x) => [x.id, 0]));
    for (const k of this.kills) { if (k[0] > t) break; if (this.foe(k[2], k[3])) kills.set(this.team[k[2]], kills.get(this.team[k[2]]) + 1); }
    const rows = this.teams.map((x) => ({ ...x, kills: kills.get(x.id), out: t >= this.end || x.members.every((i) => t >= this.lives[i].at(-1)[1]) }));
    if (rows.filter((x) => !x.out).length === 1) for (const x of rows) x.out = true; // 한 팀만 남으면 등수가 모두 정해진 것
    const left = rows.filter((x) => !x.out).length;
    for (const x of rows) x.pts = (PLACE[(x.out ? x.rank : left) - 1] ?? 0) + x.kills;
    return rows.sort((a, b) => b.pts - a.pts || a.out - b.out || (a.out ? a.rank - b.rank : b.kills - a.kills || a.id - b.id));
  }
  // 지금 페이즈와 자기장이 움직이기 시작하거나 멈출 때까지 남은 시간
  phase(t) {
    const k = upto(this.circles, t, (c) => c.t), c = this.circles[k];
    if (!c) return null;
    const move = c.from !== null && t >= c.from && t < (c.to ?? this.end), next = c.from !== null && t < c.from ? c.from : move ? c.to : this.circles[k + 1]?.t;
    return { n: c.n, move, left: next == null ? null : next - t };
  }
}

// 이미 기절한 사람에게 들어간 피해는 빼고 센다(배그 전적의 피해량과 같은 기준)
export function realDamage(m) {
  return (m.real ??= m.dmg.filter((d) => m.foe(d[1], d[2]) && !m.downs[d[2]].some(([a, b]) => d[0] > a && d[0] <= b)));
}

const GAP = 400, TRADE = 100; // 40초 끊기면 다른 교전 · 10초 안에 되갚으면 트레이드
// 한 팀의 교전들. 서로 피해를 주고받은 기록을 시간으로 묶는다. not: 이 팀과 싸운 기록은 뺀다
export const fights = (m, team, not) => run(fighting(m, team, not));
function* fighting(m, team, not) {
  const ours = new Set(m.teams.find((x) => x.id === team).members), has = (a, b) => m.foe(a, b) && (ours.has(a) || ours.has(b)) && m.team[a] !== not && m.team[b] !== not;
  const ev = [...realDamage(m).filter((d) => has(d[1], d[2])).map((d) => ({ t: d[0], k: 'hit', a: d[1], v: d[2], n: d[3] / 10, w: m.cause(d[4], d[5]), head: m.strings[d[6]] === 'HeadShot', gun: m.isGun(d) })),
    ...m.knocks.filter((d) => has(d[1], d[2])).map((d) => ({ t: d[0], k: 'knock', a: d[1], v: d[2], w: m.cause(d[3], d[4]), dist: d[6], head: m.strings[d[5]] === 'HeadShot' })),
    ...m.kills.filter((d) => has(d[1], d[3])).map((d) => ({ t: d[0], k: 'kill', a: d[1], v: d[3], w: m.cause(d[4], d[5]), dist: d[7] }))].sort((a, b) => a.t - b.t);
  const groups = [];
  for (const e of ev) { const g = groups.at(-1); if (g && e.t - g.at(-1).t <= GAP) g.push(e); else groups.push([e]); }
  yield; const one = (g, n) => {
    const t0 = g[0].t, t1 = g.at(-1).t, by = new Map(), other = (e) => (ours.has(e.a) ? e.v : e.a);
    for (const e of g) {
      const id = m.team[other(e)], o = by.get(id) ?? { team: id, first: e.t, dealt: 0, taken: 0, down: 0, lost: 0, rank: m.players[other(e)].r, who: new Set() }, mine = ours.has(e.a);
      o.who.add(other(e));
      if (e.k === 'hit') o[mine ? 'dealt' : 'taken'] += e.n;
      if (e.k === 'knock') o[mine ? 'down' : 'lost']++;
      by.set(id, o);
    }
    const foes = [...by.values()].sort((a, b) => (b.dealt + b.taken) - (a.dealt + a.taken)), sum = (k) => foes.reduce((a, o) => a + o[k], 0);
    // 기절 없이 바로 죽은 것(혼자 남은 사람)까지 친 쓰러뜨린 수
    const felled = (mine) => new Set(g.filter((e) => e.k !== 'hit' && ours.has(e.a) === mine).map((e) => e.v)).size;
    const members = m.aliveIn(team, t0), pts = members.map((i) => m.pos(i, t0)), main = foes[0];
    let spread = 0; pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => { spread = Math.max(spread, hyp(a, b)); }));
    // 우리 기절: 10초 안에 눕힌 사람을 복수했는지, 그때 팀원이 얼마나 떨어져 있었는지
    const lost = g.filter((e) => e.v >= 0 && ours.has(e.v) && (e.k === 'knock' || (e.k === 'kill' && !m.knocks.some((x) => x[2] === e.v && x[0] <= e.t && x[0] > e.t - 1800)))).map((e) => {
      const back = ev.find((x) => x.k !== 'hit' && x.v === e.a && ours.has(x.a) && x.a !== e.v && x.t >= e.t && x.t <= e.t + TRADE), d = m.downs[e.v].find((x) => x[0] === e.t);
      return { t: e.t, who: e.v, by: e.a, w: e.w, dist: e.dist, trade: back ? (back.t - e.t) / 10 : null, tradeBy: back?.a ?? null, mate: m.mate(e.v, e.t), end: d?.[3] ?? '사망', took: d ? (d[1] - d[0]) / 10 : 0 };
    });
    const won = g.filter((e) => e.k === 'knock' && ours.has(e.a)).map((e) => { const d = m.downs[e.v].find((x) => x[0] === e.t); return { t: e.t, who: e.v, by: e.a, w: e.w, dist: e.dist, end: d?.[3] ?? '끝', took: d ? (d[1] - d[0]) / 10 : 0 }; });
    // 집중 사격: 우리가 맞힌 적 가운데 3초 안에 두 명 이상이 같이 맞힌 비율
    const shot = g.filter((e) => e.k === 'hit' && ours.has(e.a)), targets = [...new Set(shot.map((e) => e.v))], both = targets.filter((v) => { const l = shot.filter((e) => e.v === v); return l.some((e) => l.some((x) => x.a !== e.a && Math.abs(x.t - e.t) <= 30)); });
    const util = {};
    for (const x of m.throws) if (x[0] >= t0 - 100 && x[0] <= t1 + 50 && ours.has(x[1])) util[m.names[x[2]]] = (util[m.names[x[2]]] ?? 0) + 1;
    const down = felled(true), dead = felled(false), first = g.find((e) => e.k === 'hit') ?? g[0], a1 = m.pos(ours.has(first.a) ? first.a : first.v, first.t), b1 = m.pos(ours.has(first.a) ? first.v : first.a, first.t);
    const f = { n, team, t0, t1, ev: g, foes, dealt: Math.round(sum('dealt')), taken: Math.round(sum('taken')), down, dead, opener: first.a, opened: ours.has(first.a), size: members.length, spread, dist: hyp(a1, b1), high: a1.z - b1.z, at: a1, foeAt: b1,
      lost, won, targets: targets.length, focus: both.length, util, third: foes.filter((o) => o !== main && o.first > main.first + 50).sort((a, b) => a.first - b.first), result: down > dead ? '승' : down < dead ? '패' : '무' };
    f.small = !down && !dead && f.dealt + f.taken < 60;
    f.notes = judge(m, f);
    return f;
  }, out = []; for (const g of groups) { out.push(one(g, out.length)); yield; }
  // 다음 교전에서 난 확킬이 앞 교전에도 적히지 않게 뒤에서부터 쓴다
  for (let i = out.length - 1, dead = new Set(); i >= 0; i--) if (!out[i].small) { out[i].log = story(m, out[i], ours, team, dead); yield; }
  return out;
}

// 보급의 종류: big(비행기 보급), flare(플레어건으로 부른 무기 보급), brdm(플레어건으로 부른 장갑차), small(테이고 작은 보급 등). 형식 3까지는 종류를 저장하지 않아 총이 들었으면 큰 보급으로 본다
export function crate(m, [, , , id, ...items]) {
  const s = m.strings[id] ?? ''; if (/^BP_/.test(s)) return 'brdm';
  if (/^Car[ae]package/.test(s)) return /SmallPackage/.test(s) ? 'small' : /FlareGun/.test(s) ? 'flare' : 'big';
  return /^Item_Weapon_/.test(s) && items.some((i) => /^Item_Ammo_/.test(m.strings[i])) ? 'big' : 'small';
}
// 떨어진 장갑차에 처음 누가 탄 때. 그 뒤로는 탄 사람과 함께 움직이므로 떨어진 자리에는 그리지 않는다
export function boarded(m, [at, x, y]) {
  return Math.min(...m.seats.flatMap((l, i) => l.filter((r) => r[0] >= at && r[4] && /BRDM/.test(m.strings[r[2]])).filter((r) => { const p = m.pos(i, r[0]); return p && Math.hypot(p.x - x, p.y - y) < 60; }).map((r) => r[0])));
}
// 판 전체의 교전. 팀마다 묶은 것(fights)에서 같은 싸움을 한 번만 남긴다: 우리 팀이 본 것, 기록이 많은 것, 이긴 쪽이 본 것 순.
// 앞에서 남긴 교전에 없는 기절·킬이 있거나 절반 넘게 새 기록이면 다른 교전이다
export function* brawls(m, team, fs) {
  const seen = new Set(), key = (e) => `${e.k} ${e.t} ${e.a} ${e.v}`, rest = []; for (const x of m.teams) if (x.id !== team) rest.push(...yield* fighting(m, x.id, team));
  rest.sort((a, b) => b.ev.length - a.ev.length || (b.down - b.dead) - (a.down - a.dead));
  return [...fs, ...rest].filter((f) => {
    if (f.small) return false;
    const fresh = f.ev.filter((e) => !seen.has(key(e))); if (f.team !== team && !fresh.some((e) => e.k !== 'hit') && fresh.length * 2 <= f.ev.length) return false;
    for (const e of f.ev) seen.add(key(e)); return true;
  }).sort((a, b) => a.t0 - b.t0);
}
// 모든 팀의 킬로그(기절·킬·확킬·사망)와 우리 팀의 부활. mine: 우리 팀이 한 쪽이라도 낀 줄
export function killfeed(m, team) {
  const has = (i) => m.team[i] === team, tag = (i) => (m.players[i] ? m.tag(i) : m.name(i));
  const line = (t, a, v, w, dist, what) => ({ t, a: what === '사망' || a < 0 || a === v ? null : a, v, w, dist, tag: what, mine: has(a) || has(v), good: has(v) ? -1 : has(a) ? 1 : 0, text: what === '사망' || a < 0 || a === v ? `${tag(v)} ${what}` : `${tag(a)} → ${tag(v)} ${what}`, sub: `${w}${dist ? ` ${dist}m` : ''}` });
  return [...m.knocks.map((k) => line(k[0], k[1], k[2], m.cause(k[3], k[4]), k[6], '기절')),
    ...m.kills.map((k) => line(k[0], k[1], k[3], m.cause(k[4], k[5]), k[7], !m.foe(k[1], k[3]) ? '사망' : m.downs[k[3]].some((d) => d[0] < k[0] && d[1] >= k[0]) ? '확킬' : '킬')),
    ...m.revives.filter((r) => has(r[2])).map((r) => ({ t: r[0], a: r[1], v: r[2], tag: '부활', mine: true, good: 1, text: `${tag(r[1])} → ${tag(r[2])} 부활`, sub: '' }))].sort((a, b) => a.t - b.t);
}

// 교전 한 번의 진행: 선공 → 기절·부활·확킬·어나더 → 종료. 기절한 사람이 나중에 부활하거나 죽은 것까지 넣는다
function story(m, f, ours, team, dead) {
  const out = [], n = (i) => (m.players[i] && !ours.has(i) ? m.tag(i) : m.name(i)), add = (t, k, good, text, sub, who, x) => out.push({ t, k, good, text, sub, who, ...x }), side = (v) => (ours.has(v) ? -1 : 1), list = (...l) => l.filter(Boolean).join(', '), gun = (w, dist, head) => list(`${w}${dist ? ` ${dist}m` : ''}`, head && '헤드샷');
  const first = f.ev.find((e) => e.k === 'hit') ?? f.ev[0];
  add(f.t0, 'open', f.opened ? 1 : -1, f.opened ? '선공' : '선공 허용', `${n(first.a)} → ${n(first.v)}, ${gun(first.w, Math.round(f.dist), first.head)}`, undefined, { a: first.a, v: first.v, w: first.w, dist: Math.round(f.dist), tag: '선공' });
  for (const x of f.third) add(x.first, 'third', -1, '어나더', n([...x.who][0]));
  const kill = (t, a, v, w, dist) => {
    if (dead.has(`${v} ${t}`)) return;
    dead.add(`${v} ${t}`);
    const tag = !m.foe(a, v) ? '사망' : m.downs[v].some((d) => d[0] < t && d[1] >= t) ? '확킬' : '킬';
    add(t, 'kill', side(v), tag === '사망' ? `${n(v)} 사망` : `${n(a)} → ${n(v)} ${tag}`, gun(w, dist), v, { a: tag === '사망' ? null : a, v, w, dist, tag });
  };
  for (const e of f.ev) {
    if (e.k === 'kill') kill(e.t, e.a, e.v, e.w, e.dist);
    if (e.k !== 'knock') continue;
    const l = f.lost.find((x) => x.t === e.t && x.who === e.v);
    add(e.t, 'knock', side(e.v), `${n(e.a)} → ${n(e.v)} 기절`, list(gun(e.w, e.dist, e.head), l && (l.trade === null ? '노 트레이드' : `트레이드 ${l.trade.toFixed(1)}초 ${n(l.tradeBy)}`), l && l.mate !== null && `백업 ${Math.round(l.mate)}m`), undefined, { a: e.a, v: e.v, w: e.w, dist: e.dist, tag: '기절', note: l && list(l.trade === null ? '노 트레이드' : `트레이드 ${l.trade.toFixed(1)}초 ${n(l.tradeBy)}`, l.mate !== null && `백업 ${Math.round(l.mate)}m`) });
  }
  for (const l of [...f.lost, ...f.won]) {
    const r = l.end === '부활' && m.revives.find((x) => x[2] === l.who && x[0] >= l.t), k = l.end === '사망' && m.kills.find((x) => x[3] === l.who && x[0] >= l.t);
    if (r) add(r[0], 'revive', -side(l.who), `${n(r[1])} → ${n(l.who)} 부활`, `기절 ${Math.round(l.took)}초`, undefined, { a: r[1], v: l.who, tag: '부활' });
    if (k) kill(k[0], k[1], k[3], m.cause(k[4], k[5]), k[7]);
  }
  const end = Math.max(f.t1, ...out.map((x) => x.t));
  add(end, 'end', f.down - f.dead, `교전 종료 ${f.down}:${f.dead}`, `${Math.round((end - f.t0) / 10)}초, 생존 ${m.aliveIn(team, end + 1).length}/${f.size}`);
  return out.sort((a, b) => a.t - b.t);
}

// 숫자로 확인되는 것만 말한다. [좋음 1 · 나쁨 -1, 글]
function judge(m, f) {
  const out = [], s = (x) => `${Math.round(x)}`;
  if (f.small) return out;
  if (f.opened && f.down > f.dead) out.push([1, '선공 후 교전 승']);
  if (!f.opened && f.dead) out.push([-1, `선공 허용 (${m.name(f.opener)})`]);
  const un = f.lost.filter((l) => l.trade === null);
  if (f.lost.length && !un.length) out.push([1, `트레이드 ${f.lost.length}/${f.lost.length}`]);
  else if (un.length) out.push([-1, `트레이드 ${f.lost.length - un.length}/${f.lost.length}`]);
  for (const l of f.lost.filter((x) => x.mate > 80)) out.push([-1, `${m.name(l.who)} 고립: 백업 ${s(l.mate)}m`]);
  if (f.third.length) out.push([-1, `어나더 +${s((f.third[0].first - f.t0) / 10)}초${f.third.length > 1 ? `, ${f.third.length}팀` : ''}`]);
  const up = f.won.filter((w) => w.end === '부활');
  if (up.length) out.push([-1, `확킬 실패 ${up.length}/${f.won.length}`]);
  if (f.targets >= 2 && f.size >= 2) { const p = f.focus / f.targets; if (p >= 0.5) out.push([1, `포커싱 ${f.focus}/${f.targets}`]); else if (!f.focus) out.push([-1, `포커싱 0/${f.targets}`]); }
  if (Math.abs(f.high) >= 8) out.push([f.high > 0 ? 1 : -1, `${f.high > 0 ? '고지대 +' : '저지대 -'}${s(Math.abs(f.high))}m`]);
  if (f.dead && !Object.keys(f.util).length) out.push([-1, '투척 미사용']);
  return out;
}

// 자기장 단계마다 한 팀이 언제 들어갔고 어디에 자리 잡았는지
export const rotations = (m, team) => run(rotating(m, team));
function* rotating(m, team) {
  const members = m.teams.find((x) => x.id === team).members;
  const one = (c, i) => {
    const live = members.filter((p) => m.alive(p, c.t)), open = Math.max(c.t, ...live.map((p) => m.landed[p])), close = c.to ?? m.circles[i + 1]?.t ?? m.end, next = m.circles[i + 1]?.t ?? m.end;
    if (!live.length) return null;
    const at = m.center(live, open), gap = Math.hypot(at.x - c.x, at.y - c.y) - c.r, inside = (p, t) => { const q = m.pos(p, t); return Math.hypot(q.x - c.x, q.y - c.y) <= c.r; };
    let first = null, last = null, move = null;
    for (let t = open; t <= next && last === null; t += 10) {
      const l = live.filter((p) => m.alive(p, t));
      if (!l.length) break;
      const now = m.center(l, t);
      if (move === null && hyp(now, at) > 80) move = t;
      const n = l.filter((p) => inside(p, t)).length;
      if (n && first === null) first = t;
      if (n === l.length) last = t;
    }
    const left = live.filter((p) => m.alive(p, close)), end = left.length ? m.center(left, close) : null;
    const others = end ? m.teams.filter((x) => x.id !== team).flatMap((x) => { const l = x.members.filter((p) => m.alive(p, close)); return l.length ? [{ team: x.id, n: l.length, d: hyp(m.center(l, close), end) }] : []; }).sort((a, b) => a.d - b.d) : [];
    const blue = m.dmg.filter((d) => d[0] >= c.t && d[0] < next && live.includes(d[2]) && m.strings[d[4]] === 'Damage_BlueZone').reduce((a, d) => a + d[3] / 10, 0);
    const ride = live.some((p) => m.tracks[p].some((q) => q.t >= c.t && q.t < close && q.st & 1));
    const rel = end ? Math.hypot(end.x - c.x, end.y - c.y) / c.r : null;
    // 자기장이 멈춘 때의 팀별 자리(원 중심 0,0, 반지름 1)
    const spots = m.teams.flatMap((x) => { const p = m.center(x.members.filter((q) => m.alive(q, close)), close); return p ? [{ team: x.id, x: (p.x - c.x) / c.r, y: (p.y - c.y) / c.r }] : []; });
    return { spots, n: c.n, t: c.t, from: c.from, to: c.to, gap, move, first, last, spare: last !== null && c.to ? (c.to - last) / 10 : null, blue: Math.round(blue), ride, rel, place: rel === null ? null : rel > 1 ? '서클 밖' : rel > 0.66 ? '외곽' : rel > 0.33 ? '중간' : '중앙', near: others.filter((o) => o.d <= 300).length, nearest: others[0] ?? null, alive: live.length, left: left.length, teams: m.teams.filter((x) => x.members.some((p) => m.alive(p, c.t))).length };
  }, out = []; for (const [i, c] of m.circles.entries()) { out.push(one(c, i)); yield; }
  return out.filter(Boolean);
}

const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
// 교전 하나에서 우리를 맞힌 팀(맞힌 순서대로)과 쓴 물건, 다른 팀 상자에서 챙긴 물건. 쓴 것은 끝나고 1분, 챙긴 것은 3분까지(다음 교전이 먼저 시작되면 그때까지)
export function fightDetail(m, team, fs, f) {
  const ours = new Set(m.teams.find((x) => x.id === team).members), next = fs.find((x) => x.t0 > f.t1)?.t0 ?? Infinity, hits = new Map(), used = {}, got = {};
  for (const e of f.ev) if (e.k === 'hit' && ours.has(e.v)) {
    const id = m.team[e.a];
    if (!hits.has(id)) { const a = m.pos(e.a, e.t), v = m.pos(e.v, e.t); hits.set(id, { team: id, t: e.t, late: 0, dist: hyp(a, v), dir: DIRS[(Math.round(Math.atan2(a.x - v.x, v.y - a.y) / (Math.PI / 4)) + 8) % 8], taken: 0, who: new Set() }); }
    const x = hits.get(id); x.taken += e.n; x.who.add(e.a);
  }
  const by = [...hits.values()], put = (o, l, end, n) => { for (const x of l) if (x[0] >= f.t0 && x[0] <= Math.min(end, next) && ours.has(x[1])) o[m.names[x[2]]] = (o[m.names[x[2]]] ?? 0) + n(x); };
  for (const x of by) x.late = (x.t - by[0].t) / 10;
  put(used, m.uses, f.t1 + 600, () => 1); put(used, m.throws, f.t1 + 600, () => 1); put(got, m.items.filter((x) => x[4]), f.t1 + 1800, (x) => x[3]);
  return { hits: by, used, got: m.v >= 2 ? got : null }; // 예전에 저장한 판에는 어디서 주웠는지가 없다
}

// 싸운 팀마다 주고받은 피해. 많이 주고받은 순
export function exchange(fs) {
  const by = new Map();
  for (const o of fs.flatMap((f) => f.foes)) { const x = by.get(o.team) ?? { team: o.team, dealt: 0, taken: 0, down: 0, lost: 0 }; for (const k of ['dealt', 'taken', 'down', 'lost']) x[k] += o[k]; by.set(o.team, x); }
  return [...by.values()].sort((a, b) => b.dealt + b.taken - a.dealt - a.taken);
}

// 우리를 기절시키거나 죽인 다른 팀 사람. 많이 한 순
export function killers(m, team) {
  const by = new Map();
  const add = (a, v, k, w, dist) => { if (m.team[v] !== team || !m.foe(a, v)) return; const x = by.get(a) ?? { i: a, knock: 0, kill: 0, how: new Set() }; x[k]++; x.how.add(`${m.name(v)} ${w}${dist ? ` ${dist}m` : ''}`); by.set(a, x); };
  for (const k of m.knocks) add(k[1], k[2], 'knock', m.cause(k[3], k[4]), k[6]);
  for (const k of m.kills) add(k[1], k[3], 'kill', m.cause(k[4], k[5]), k[7]);
  return [...by.values()].sort((a, b) => b.knock + b.kill - a.knock - a.kill);
}

// 탄마다 [이름, 쏘는 총]. 2026-12-24에 경쟁전 1,550판에서 총마다 쏜 사람이 주운 탄, 장전한 탄과 견줬다(M1911·Rhino·L6는 주운 기록이 없어 확인 못 함)
export const ROUNDS = Object.fromEntries(ITEMS.ammo.map((a) => [a.id, [a.name, ITEMS.guns.filter((g) => g.ammo === a.id).flatMap((g) => [g.id, ...(g.skins ?? [])]).join(' ')]]));
// 총 → 탄종 이름. 여기 없는 총(새로 나온 총, 유탄·신호탄)은 '기타 탄'
const CALIBER = Object.fromEntries(Object.values(ROUNDS).flatMap(([name, guns]) => guns.split(' ').map((g) => [g, name])));
// 탄종 글자를 색 있는 조각으로. 색과 순서는 어디서나 같다. '7.62mm×3 5.56mm×1' → 5.56mm ×1, 7.62mm ×3
export const TINT = Object.fromEntries(ITEMS.ammo.filter((x) => x.tint).map((x) => [x.name, x.tint])), ORDER = Object.values(ROUNDS).map(([name]) => name);
export const roundsOf = (text) => [...text.matchAll(/(.+?)(?:×(\d+)(?: |$)|$)/g)].map(([, name, n]) => [name, n]).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
export const rounds = (h, text) => h('span.rounds', {}, roundsOf(text).flatMap(([name, n]) => [h('span', { style: `--c:${TINT[name] ?? '#b9c4cc'}` }, name, n && h('b', {}, `×${n}`)), ' ']));
// 탄종마다 누가 몇 발 쐈는지(from부터 to까지). 많이 쏜 탄부터
export function ammo(m, members, from = 0, to = Infinity) {
  const by = new Map();
  for (const [t, i, id] of m.shots) if (members.includes(i) && t >= from && t <= to) {
    const c = CALIBER[m.strings[id].match(/^Item_Weapon_(.+?)(?:_1)?_C$/)?.[1]] ?? '기타 탄', x = by.get(c) ?? { name: c, n: 0, who: {} };
    x.n++; x.who[i] = (x.who[i] ?? 0) + 1; by.set(c, x);
  }
  return [...by.values()].sort((a, b) => b.n - a.n);
}

const RANGES = [[0, 50], [50, 100], [100, 200], [200, Infinity]];
// 산탄총은 알갱이마다 피해가 적힌다. 명중은 한 발에 한 번만 세고, 알갱이 하나라도 머리면 헤드샷으로 본다
const PELLETS = /^Weap(Saiga12|Winchester|Berreta686|DP12|OriginS12|Sawnoff)/;
export function struck(m, gun) {
  const by = new Map();
  for (const d of gun) { const s = m.strings[d[5]], k = PELLETS.test(s) ? `${d[0]}${s}` : d, x = by.get(k); if (!x || (m.strings[d[6]] === 'HeadShot' && m.strings[x[6]] !== 'HeadShot')) by.set(k, d); }
  return [...by.values()];
}
// 한 사람의 판 전체 수치
export function person(m, i) {
  const hits = realDamage(m), mine = hits.filter((d) => d[1] === i), gun = mine.filter((d) => m.isGun(d)), hit = struck(m, gun), took = hits.filter((d) => d[2] === i), shots = m.shots.filter((s) => s[1] === i), guns = new Map();
  const g = (n) => { if (!guns.has(n)) guns.set(n, { name: n, shots: 0, hits: 0, dmg: 0, knocks: 0, head: 0 }); return guns.get(n); };
  for (const s of shots) g(m.names[s[2]]).shots++;
  for (const d of gun) g(m.names[d[5]]).dmg += d[3] / 10;
  for (const d of hit) { const x = g(m.names[d[5]]); x.hits++; if (m.strings[d[6]] === 'HeadShot') x.head++; }
  for (const k of m.knocks) if (k[1] === i && m.foe(i, k[2]) && /^Damage_Gun/.test(m.strings[k[3]])) g(m.names[k[4]]).knocks++;
  const ranges = RANGES.map(([a, b]) => { const near = (d) => { const r = hyp(m.pos(d[1], d[0]), m.pos(d[2], d[0])); return r >= a && r < b; }, l = gun.filter(near); return { label: b === Infinity ? `${a}m+` : `${a}~${b}m`, hits: hit.filter(near).length, dmg: Math.round(l.reduce((s, d) => s + d[3] / 10, 0)) }; });
  const apart = []; let blue = 0;
  for (const [a, b] of m.lives[i]) for (let t = Math.max(a, m.landed[i]); t < b; t += 50) { const d = m.mate(i, t), p = m.pos(i, t); if (p?.st & 2) blue += 5; if (d !== null) apart.push(d); }
  apart.sort((a, b) => a - b);
  const util = mine.filter((d) => UTIL.test(m.strings[d[4]])), thrown = {};
  for (const x of m.throws) if (x[1] === i) thrown[m.names[x[2]]] = (thrown[m.names[x[2]]] ?? 0) + 1;
  return { i, shots: shots.length, hits: hit.length, head: hit.filter((d) => m.strings[d[6]] === 'HeadShot').length, dealt: Math.round(mine.reduce((s, d) => s + d[3] / 10, 0)), taken: Math.round(took.reduce((s, d) => s + d[3] / 10, 0)), utilDmg: Math.round(util.reduce((s, d) => s + d[3] / 10, 0)), thrown, guns: [...guns.values()].sort((a, b) => b.dmg - a.dmg || b.shots - a.shots), ranges,
    mate: apart[apart.length >> 1] ?? null, apart: apart.length ? apart.filter((d) => d > 100).length / apart.length : 0, blue, downs: m.downs[i].length, heals: m.uses.filter((u) => u[1] === i && /^Item_Heal/.test(m.strings[u[2]])).length, boosts: m.uses.filter((u) => u[1] === i && /^Item_Boost/.test(m.strings[u[2]])).length };
}

const NOT_GUN = /Bomb|Grenade|Molotov|FlashBang|C4|Pickaxe|Zipline|_Pan_|Machete|Sickle|Cowbar|Crowbar|Repair|Flare|Shield|TraumaBag|Drone|Spotter/;
const SLOTS = ['_Upper_', '_SideRail_', '_Muzzle_', '_Lower_', '_Magazine_', '_Stock_'], BAG = ['MedKit', 'FirstAid', 'Bandage', 'Adrenaline', 'PainKiller', 'EnergyDrink', 'Weapon_Grenade', 'Smoke', 'Molotov', 'Flash', 'Bluezone'];
// 그 순간 들고 있던 총과 부착물, 방어구, 소모품
export function loadout(m, i, t) {
  const guns = new Map(), gear = new Map(), bag = new Map(), born = m.lives[i].findLast((l) => l[0] <= t)?.[0] ?? 0;
  for (const [at, p, id, op, parent] of m.wears) {
    if (at > t) break;
    if (p !== i || at < born) continue;
    const s = m.strings[id];
    if (op === 1) { if (/^Item_Weapon/.test(s)) { if (NOT_GUN.test(s) || THROWS.has(s)) continue; if (!guns.has(s)) guns.set(s, { id: s, name: m.names[id], parts: new Set() }); } else gear.set(s.split('_')[1], id); }
    else if (op === 0) { guns.delete(s); if (gear.get(s.split('_')[1]) === id) gear.delete(s.split('_')[1]); }
    else { const w = guns.get(m.strings[parent]); if (w) op === 3 ? w.parts.add(id) : w.parts.delete(id); }
  }
  const put = (id, n) => { if ((THROWS.has(m.strings[id]) || /^Item_(Heal|Boost)|Bomb|Grenade|Molotov|FlashBang|C4/.test(m.strings[id])) && !/_Ammo/.test(m.strings[id])) bag.set(id, Math.max(0, (bag.get(id) ?? 0) + n)); };
  for (const [l, f] of [[m.items, (x) => x[3]], [m.uses, () => -1], [m.throws, () => -1]]) for (const x of l) { if (x[0] > t) break; if (x[1] === i && x[0] >= born) put(x[2], f(x)); }
  const it = (id) => ({ id: m.strings[id], name: m.names[id] }), nth = (list, s) => list.findIndex((x) => s.includes(x));
  const have = [...bag].filter((x) => x[1]).map(([id, n]) => ({ ...it(id), n })).sort((a, b) => nth(BAG, a.id) - nth(BAG, b.id)), heal = (x) => /^Item_(Heal|Boost)/.test(x.id);
  return { guns: [...guns.values()].map((g) => ({ ...g, parts: [...g.parts].map(it).sort((a, b) => nth(SLOTS, a.id) - nth(SLOTS, b.id)) })), gear: ['Head', 'Armor', 'Back'].filter((k) => gear.has(k)).map((k) => it(gear.get(k))), heal: have.filter(heal), nade: have.filter((x) => !heal(x)) };
}

// 위험한 자리로 갈 때 쓸 전술 아이템: smoke(연막탄), m79(연막을 쏘는 총. 남은 탄은 기록에 없다), shield(방패), cover(긴급엄폐 신호탄). 신호탄은 던지면 버린 것으로도 적혀서 throws에서 또 빼지 않는다
export function tactics(m, i, t) {
  const born = m.lives[i].findLast((l) => l[0] <= t)?.[0] ?? 0, have = { smoke: 0, m79: 0, shield: 0, cover: 0 }, kind = (id) => { const s = m.strings[id]; return /^Item_Weapon_SmokeBomb/.test(s) ? 'smoke' : /^Item_BulletproofShield/.test(s) ? 'shield' : /^Item_Weapon_CoverStruct/.test(s) ? 'cover' : null; }, all = [];
  for (const [l, f] of [[m.items, (x) => x[3]], [m.uses, () => -1], [m.throws, (_, k) => (k === 'smoke' ? -1 : 0)]]) for (const x of l) { if (x[0] > t) break; if (x[1] !== i || x[0] < born) continue; const k = kind(x[2]); if (k) all.push([x[0], k, f(x, k)]); }
  for (const [, k, n] of all.sort((a, b) => a[0] - b[0] || b[2] - a[2])) have[k] = Math.max(0, have[k] + n);
  have.m79 = loadout(m, i, t).guns.some((g) => /_M79_/.test(g.id)) ? 1 : 0; return have;
}

// 복기할 만한 순간을 시간순으로
export function moments(m, team, fs = fights(m, team), rs = rotations(m, team)) {
  const ours = m.teams.find((x) => x.id === team).members, out = [];
  for (const f of fs) {
    if (f.small) continue;
    out.push({ t: f.t0, k: 'fight', good: f.result === '승' ? 1 : f.result === '패' ? -1 : 0, text: `교전 ${f.result} ${f.down}:${f.dead}`, sub: `딜 ${f.dealt} / 피격 ${f.taken}`, log: f.log });
  }
  for (const r of rs) if (r.blue >= 20) out.push({ t: r.from ?? r.t, k: 'zone', good: -1, text: `페이즈 ${r.n} 자기장 딜 ${r.blue}`, sub: '팀 합계' });
  for (const k of m.kills) if (ours.includes(k[3]) && !out.some((x) => x.log?.some((e) => e.k === 'kill' && e.t === k[0] && e.who === k[3]))) out.push({ t: k[0], k: 'dead', good: -1, text: `${m.name(k[3])} 사망`, sub: m.cause(k[4], k[5]) });
  return out.sort((a, b) => a.t - b.t);
}
// 한 팀을 볼 때 쓰는 것: 교전, 자기장, 장면
export function* reading(m, team) { const fights = yield* fighting(m, team), rots = yield* rotating(m, team); yield; return { fights, rots, mom: moments(m, team, fights, rots) }; }

// ── 리플레이 묶음 ──
const NEAR = 300, PASS = 150, SPLIT = 100; // 주변 교전으로 볼 거리, 근접 팀으로 볼 거리, 팀 라인이 빨개지는 거리(m)
// 볼 것이 있는 구간 [시작, 끝]: 우리 팀이 낀 피해·기절·킬·부활, 300m 안의 다른 팀 교전. 나머지는 빨리 넘겨도 된다
export function busy(m, team) {
  const members = m.teams.find((x) => x.id === team).members, has = (i) => m.team[i] === team, at = [];
  const close = (t, i) => { const p = i >= 0 && m.pos(i, t); return !!p && members.some((j) => { const q = m.alive(j, t) && m.pos(j, t); return q && hyp(p, q) < NEAR; }); };
  for (const [l, a, v] of [[m.dmg, 1, 2], [m.knocks, 1, 2], [m.kills, 1, 3], [m.revives, 1, 2]]) for (const x of l) if (has(x[a]) || has(x[v]) || (m.foe(x[a], x[v]) && close(x[0], x[v]))) at.push(x[0]);
  const out = []; for (const t of at.sort((a, b) => a - b)) { const o = out.at(-1), from = Math.max(0, t - 100), to = t + 60; if (o && from <= o[1]) o[1] = Math.max(o[1], to); else out.push([from, to]); }
  return out;
}
// 합류 병목: 팀이 이동을 시작한 뒤(서클 공개 후 80m) 모두가 다시 서로 100m 안으로 이어질 때까지 20초 넘게 걸린 구간 { t, to, who: 늦은 사람들, far: 가장 멀 때(m), foot: 걸어서였는지, took: 그동안 주운 횟수 }
// 팀이 200m 넘게 옮겨 간 것만. 늦은 사람이 도중에 눕거나 죽으면 합류가 아니라서 뺀다. rs: rotations
export function* joins(m, team, rs) {
  const members = m.teams.find((x) => x.id === team).members, out = [];
  // 100m 안으로 이어진 무리들. 큰 무리가 앞
  const packs = (t) => { const left = members.filter((i) => t >= m.landed[i] && m.alive(i, t) && !m.down(i, t)).map((i) => [i, m.pos(i, t)]), l = []; while (left.length) { const p = [left.pop()]; for (const [, a] of p) for (let k = left.length - 1; k >= 0; k--) if (hyp(a, left[k][1]) <= SPLIT) p.push(...left.splice(k, 1)); l.push(p); } return l.sort((a, b) => b.length - a.length); };
  let free = 0;
  for (const [k, r] of rs.entries()) {
    if (r.move === null) continue; const stop = rs[k + 1]?.move ?? m.end; let from = null, was = null;
    for (let t = Math.max(r.move, free); t <= m.end && (from !== null || t < stop); t += 20) {
      yield; const l = packs(t);
      if (l.length > 1) { from ??= t; was = l; free = t; continue; }
      if (from === null) continue;
      const at = l.length && m.center(l[0].map((x) => x[0]), t), all = was.flat().length, a = m.center(members.filter((i) => m.alive(i, r.move)), r.move);
      // 무리의 크기가 같으면 모인 곳에서 더 먼 쪽이 늦은 쪽
      const off = (p) => hyp(m.center(p.map((x) => x[0]), t - 60), at), late = at && (was[0].length > was[1].length ? was.slice(1).flat() : was.filter((p) => p.length === was[0].length).sort((x, y) => off(x) - off(y)).slice(1).flat()).map((x) => x[0]);
      if (at && l[0].length >= all && t - from >= 200 && hyp(a, at) > 200) {
        let foot = 0, n = 0, far = 0; for (let u = from; u < t; u += 20) for (const i of late) { n++; if (!m.ride(i, u)) foot++; const d = m.mate(i, u), rest = members.filter((j) => !late.includes(j) && m.alive(j, u)).map((j) => hyp(m.pos(i, u), m.pos(j, u))); far = Math.max(far, rest.length ? Math.min(...rest) : d ?? 0); }
        out.push({ t: from, to: t, who: late, far, foot: foot * 2 > n, took: m.items.filter((x) => x[0] >= from && x[0] < t && x[3] > 0 && late.includes(x[1])).length });
      }
      from = null; free = t + 20;
    }
  }
  return out;
}
// 근접 팀: 150m 안까지 왔지만 앞뒤 1분 동안 서로 피해를 주고받지 않은 팀 { team, t(가장 가까웠던 때), d, i(우리 쪽), j(그 팀 쪽), from, to }
export function* passed(m, team) {
  const mine = m.teams.find((x) => x.id === team).members, open = new Map(), out = [], up = (l, t) => l.filter((i) => t >= m.landed[i] && m.alive(i, t)).map((i) => [i, m.pos(i, t)]).filter(([, p]) => p);
  for (let t = 600; t <= m.end; t += 20) {
    yield; const us = up(mine, t); if (!us.length) continue;
    for (const x of m.teams) {
      if (x.id === team) continue; let d = PASS, by = null;
      for (const [j, q] of up(x.members, t)) for (const [i, p] of us) { const v = hyp(p, q); if (v < d) { d = v; by = [i, j]; } }
      if (!by) continue;
      let o = open.get(x.id); if (!o || t - o.to > 600) { o = { team: x.id, t, d, i: by[0], j: by[1], from: t, to: t }; open.set(x.id, o); out.push(o); }
      o.to = t; if (d < o.d) Object.assign(o, { t, d, i: by[0], j: by[1] });
    }
  }
  const met = m.dmg.filter((e) => m.foe(e[1], e[2]) && (m.team[e[1]] === team || m.team[e[2]] === team));
  return out.filter((o) => !met.some((e) => e[0] >= o.from - 600 && e[0] <= o.to + 600 && (m.team[e[1]] === o.team || m.team[e[2]] === o.team)));
}
// 던진 것 하나(throws의 줄)가 다른 팀에 준 피해. 터진 때를 모르면 0
const BLAST = new Map(ITEMS.throws.filter((x) => x.hurt).map((x) => [x.id, new RegExp(x.hurt)]));
export function blast(m, [, who, item, from, , , to]) {
  const kind = BLAST.get(m.strings[item]); if (from === undefined || !kind) return 0;
  return Math.round(m.dmg.reduce((a, d) => (d[0] >= from - 1 && d[0] <= to + 1 && d[1] === who && m.foe(who, d[2]) && kind.test(m.strings[d[4]]) ? a + d[3] / 10 : a), 0));
}
// 우리 팀이 알던 적: 10초 안에 우리와 피해를 주고받은 사람
export function known(m, team, t) {
  const out = new Set();
  for (let k = upto(m.dmg, t, (d) => d[0]); k >= 0 && m.dmg[k][0] > t - 100; k--) { const [, a, v] = m.dmg[k]; if (m.foe(a, v)) { if (m.team[a] === team) out.add(v); else if (m.team[v] === team) out.add(a); } }
  return out;
}
// 팀끼리의 킬 [잡은 팀, 잡힌 팀, 수]. 많은 순
export function hunts(m) {
  const by = new Map(); for (const k of m.kills) if (m.foe(k[2], k[3])) { const a = m.team[k[2]], b = m.team[k[3]], key = `${a}:${b}`, o = by.get(key) ?? [a, b, 0]; o[2]++; by.set(key, o); }
  return [...by.values()].sort((x, y) => y[2] - x[2]);
}
// 교전에서 가장 많이 주고받은 팀과의 흐름, 1초마다. near: [때, 서 있는 사람끼리 가장 가까운 거리], men: 싸울 수 있는(기절하지 않은) 인원이 바뀐 때 [때, 우리, 상대]
export function flow(m, f) {
  const up = (id, t) => m.aliveIn(id, t).filter((i) => !m.down(i, t)), near = [], men = [], foe = f.foes[0].team;
  for (let t = f.t0; ; t = Math.min(t + 10, f.t1)) {
    const a = up(f.team, t), b = up(foe, t), l = a.flatMap((i) => b.map((j) => { const p = m.pos(i, t), q = m.pos(j, t); return p && q ? hyp(p, q) : Infinity; })), d = Math.min(...l), was = men.at(-1);
    if (d < Infinity) near.push([t, d]); if (was?.[1] !== a.length || was?.[2] !== b.length) men.push([t, a.length, b.length]); if (t >= f.t1) return { foe, near, men };
  }
}
// 한 사람의 체력 교환 { t, n: 잃은 것은 음수, by: 때린 사람(-1 환경), w: 무엇에, hp: 그 뒤 체력 } 또는 { t, k: '기절'·'부활'·'사망' }. 회복은 기록된 체력이 오른 만큼이고 w는 그동안 쓴 물건들
export function ledger(m, i) {
  const out = [], hits = m.dmg.filter((d) => d[2] === i && !m.downs[i].some(([a, b]) => d[0] > a && d[0] <= b)), uses = m.uses.filter((u) => u[1] === i && /^Item_(Heal|Boost)_/.test(m.strings[u[2]]));
  // 맞은 기록에는 맞기 직전 체력이 함께 적힌다. 같은 때의 줄은 첫 줄만 본다
  const tr = m.tracks[i].filter((q, k, l) => q.t >= m.landed[i] && q.t !== l[k - 1]?.t), after = (t) => tr[upto(tr, t, (q) => q.t) + 1]?.hp ?? null;
  for (const d of hits) { const w = m.cause(d[4], d[5]), o = out.at(-1), hp = after(d[0]); if (o && o.by === d[1] && o.w === w && d[0] - o.end <= 50) { o.n -= d[3] / 10; o.end = d[0]; o.hp = hp; } else out.push({ t: d[0], end: d[0], n: -d[3] / 10, by: d[1], w, hp }); }
  let run = null, h = 0;
  for (let k = 1; k < tr.length; k++) {
    const [a, b] = [tr[k - 1], tr[k]]; let lost = 0; while (h < hits.length && hits[h][0] < b.t) { if (hits[h][0] >= a.t) lost += hits[h][3] / 10; h++; }
    if (lost) run = null; if (a.st & 4 || b.st & 4 || !m.lives[i].some(([x, y]) => a.t >= x && b.t < y)) { run = null; continue; }
    const n = b.hp - a.hp + lost; if (lost ? n < 2 : n <= 0) continue; // 피해와 섞인 1은 반올림일 수 있다
    if (run && a.t - run.end <= 300) { run.n += n; run.end = b.t; run.hp = b.hp; } else out.push(run = { t: a.t, end: b.t, n, heal: true, hp: b.hp });
  }
  const heals = out.filter((o) => o.heal).sort((a, b) => a.t - b.t); heals.forEach((o, k) => { const names = uses.filter((u) => u[0] > (heals[k - 1]?.end ?? 0) && u[0] <= o.end).map((u) => m.names[u[2]]); o.w = [...new Set(names)].map((x) => { const c = names.filter((y) => y === x).length; return c > 1 ? `${x} ${c}` : x; }).join(', '); });
  for (const [a, b, , end] of m.downs[i]) { out.push({ t: a, end: a, k: '기절' }); if (end === '부활') out.push({ t: b, end: b, k: '부활' }); }
  for (const k of m.kills) if (k[3] === i) out.push({ t: k[0], end: k[0], k: '사망' });
  return out.sort((a, b) => a.t - b.t || !!a.k - !!b.k).map(({ heal, ...o }) => (o.k ? o : { ...o, n: Math.round(o.n) || Math.sign(o.n) }));
}
// 배그 기록에는 보는 방향이 없다. t 직전 5초 안에 총으로 맞힌 상대가 있으면 그쪽을 앞으로 본다. 없으면 null
// 기준은 50매치의 총 명중으로 쟀다: 5초 안에 맞힌 상대 쪽은 95%쯤이 실제로 겨눈 쪽과 45도 안. 움직인 쪽은 절반쯤만 맞아 쓰지 않는다(영서 지시)
function facing(m, i, t) {
  const rad = (a, b) => Math.atan2(b.x - a.x, a.y - b.y), hits = realDamage(m).filter((d) => d[1] === i && d[0] <= t && t - d[0] <= 50 && m.strings[d[4]] === 'Damage_Gun');
  for (const d of hits.reverse()) { const a = m.pos(i, d[0]), v = m.pos(d[2], d[0]); if (a && v && hyp(a, v) >= 5) return rad(a, v); }
  return null;
}
const SIDES = ['앞', '앞 오른쪽', '오른쪽', '뒤 오른쪽', '뒤', '뒤 왼쪽', '왼쪽', '앞 왼쪽'];
// 맞은 방향 여덟(시계 방향)마다 받은 피해. 북부터, own이면 그 사람의 앞부터이고, 앞을 모르는 피해는 lost. 5m 안에서 맞은 것은 방향이 없어 close로 따로
export function bearings(m, i, own = false) {
  const dirs = (own ? SIDES : DIRS).map((name) => ({ name, n: 0 })); let close = 0, lost = 0;
  for (const d of realDamage(m)) {
    if (d[2] !== i) continue; const a = m.pos(d[1], d[0]), v = m.pos(i, d[0]), n = d[3] / 10; if (!a || !v) continue; if (hyp(a, v) < 5) { close += n; continue; }
    const front = own ? facing(m, i, d[0]) : 0; if (front === null) lost += n; else dirs[(Math.round((Math.atan2(a.x - v.x, v.y - a.y) - front) / (Math.PI / 4)) + 16) % 8].n += n;
  }
  return { dirs, close, lost };
}
// 중계: 때마다 가장 활발한 교전 [시작, 끝, 팀, 팀, 싸우는 사람들]. 5초 전부터 10초 뒤까지 주고받은 피해에 기절과 킬은 50씩 더해 견준다
// 한번 비추면 8초는 머물고, 그 뒤에도 1.5배 넘게 활발한 곳이 있을 때만 옮긴다
export function* airing(m) {
  const ev = [...realDamage(m).map((d) => [d[0], d[1], d[2], d[3] / 10]), ...m.knocks.filter((k) => m.foe(k[1], k[2])).map((k) => [k[0], k[1], k[2], 50]), ...m.kills.filter((k) => m.foe(k[1], k[3])).map((k) => [k[0], k[1], k[3], 50])].sort((a, b) => a[0] - b[0]), out = [];
  let now = null, lo = 0; const end = (t) => { if (now) out.push([now.t, t, ...now.key.split(':').map(Number), [...now.who]]); now = null; };
  for (let t = 0; t <= m.end; t += 20) {
    yield; while (lo < ev.length && ev[lo][0] < t - 50) lo++; const by = new Map();
    for (let k = lo; k < ev.length && ev[k][0] <= t + 100; k++) { const [, a, v, n] = ev[k], key = [m.team[a], m.team[v]].sort((x, y) => x - y).join(':'), o = by.get(key) ?? { key, n: 0, who: new Set() }; o.n += n; o.who.add(a).add(v); by.set(key, o); }
    const best = [...by.values()].sort((a, b) => b.n - a.n)[0], cur = now && by.get(now.key);
    if (now && cur) for (const i of cur.who) now.who.add(i);
    if (!best) { end(t); continue; } if (now && cur && (best.key === now.key || t - now.t < 80 || best.n < cur.n * 1.5)) continue;
    end(t); now = { t, key: best.key, who: new Set(best.who) };
  }
  end(m.end); return out;
}
// 교전 앞뒤의 물자. 끝난 뒤 1분까지(다음 교전이 먼저면 그때까지) 바뀐 것만. 총은 빼고 그동안 쓴 탄(spent)을 준다 { who, spent, rows: [{ id, name, n: [앞, 뒤] 또는 null(그새 사망) }] }
export function stock(m, f, next = Infinity) {
  const end = Math.min(f.t1 + 600, next - 1, m.end), who = m.teams.find((x) => x.id === f.team).members.filter((i) => m.alive(i, f.t0 - 1)), rows = new Map();
  who.forEach((i, c) => {
    const read = (t) => { const l = loadout(m, i, t); return [...l.guns.flatMap((g) => g.parts.map((p) => ({ ...p, n: 1 }))), ...l.gear.map((g) => ({ ...g, n: 1 })), ...l.heal, ...l.nade]; };
    for (const [k, l] of [[0, read(f.t0 - 1)], [1, m.alive(i, end) ? read(end) : []]]) for (const x of l) { if (!rows.has(x.id)) rows.set(x.id, { id: x.id, name: x.name, n: who.map(() => [0, 0]) }); rows.get(x.id).n[c][k] += x.n; }
  });
  const dead = who.map((i) => !m.alive(i, end)); for (const r of rows.values()) r.n = r.n.map((v, c) => (dead[c] ? null : [v[0], v[1]]));
  const hp = who.map((i, c) => [f.t0 - 1, end].map((t, k) => (k && dead[c] ? '사망' : m.down(i, t) ? '기절' : Math.max(0, m.pos(i, t)?.hp ?? 0))));
  return { who, end, hp, spent: ammo(m, who, f.t0 - 1, end), rows: [...rows.values()].filter((r) => r.n.some((v) => v && v[0] !== v[1])) };
}
