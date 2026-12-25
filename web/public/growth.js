// 통계의 기록·운영 탭과 흐름 탭의 값(화면은 app.js). 한 매치를 작은 숫자들로 줄이고(grow), 여러 매치를 견준다
import { NADE } from './names.js';
import { PLACE } from './review.js';

export const TRIP = 5; // TRIP: 이동 비용 한 칸의 숫자 수
export const PHASES = 8, SPENT = ['교전', '차량', '파밍', '도보', '대기'], RINGS = ['중앙', '중간', '외곽', '원 밖'], PLACES = ['원 안', '400m 안', '400m 밖'], ACTS = ['교전', '차로 이동', '걸어서 이동', '제자리'];
export const STEP = 120, STEPS = 18; // 생존 곡선의 칸: 2분씩 36분까지. web/src/level.js의 base와 같아야 한다
const NEAR = 400, WAIT = 600; // 원에서 400m, 원이 나온 뒤 1분(0.1초 단위)
const AIR = /^parachute|Aircraft|EmergencyPickup|MortarPawn|Motorglider/, THROWN = NADE, SMOKE = /^Item_Weapon_SmokeBomb/;
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), sum = (l, f) => l.reduce((a, x) => a + f(x), 0), zeros = (n) => Array(n).fill(0);
const by = (n, l, k) => { const out = Array.from({ length: n }, () => []); for (const x of l) if (x[k] >= 0) out[x[k]].push(x); return out; };
const driven = (m, r) => r?.[4] && !AIR.test(m.strings[r[2]]);

// i가 페이즈 2~7의 흰 원이 나온 순간에 있던 상황과 1분 안에 한 일 [때, 페이즈, 살아 있는 팀원 수(나 포함), PLACES, ACTS, 다음 원까지 살았는지]. learn/alike.mjs도 이것으로 고티어를 센다
export function scenes(m, i) {
  const out = [];
  for (const c of m.circles.slice(1, 7)) {
    if (!m.alive(i, c.t) || m.down(i, c.t)) continue;
    const next = m.circles[c.n]?.t ?? m.end, until = Math.min(c.t + WAIT, m.lives[i].find(([a, b]) => c.t >= a && c.t < b)[1]), p = m.pos(i, c.t), gap = far(p, c) - c.r, on = (x) => x[0] >= c.t && x[0] <= until;
    const act = m.dmg.some((d) => on(d) && (d[1] === i || d[2] === i) && m.foe(d[1], d[2])) ? 0 : driven(m, m.seats[i].findLast((r) => r[0] <= c.t)) || m.seats[i].some((r) => on(r) && driven(m, r)) ? 1 : far(p, m.pos(i, until)) > 80 ? 2 : 3;
    out.push([c.t, c.n, Math.min(4, m.aliveIn(m.team[i], c.t).length), gap <= 0 ? 0 : gap <= NEAR ? 1 : 2, act, m.alive(i, next) ? 1 : 0]);
  }
  return out;
}

// m: 판, me: 그 사람 번호, x: review.js의 person(m, me). 짝지은 값은 [나나 우리 팀, 다른 사람이나 다른 팀 모두]
export function grow(m, me, x) {
  const n = m.players.length, us = m.team[me], people = m.teams.flatMap((t) => (t.id === us ? [me] : t.members)), pair = (size) => [zeros(size), zeros(size)], put = (o, at, ...v) => v.forEach((y, k) => { o[at + k] += y; });
  const fate = pair(PHASES * 2), spent = pair(SPENT.length + 1), out = pair(PHASES * 3), jump = pair(10), ring = pair(RINGS.length * 2), cars = pair(6), trip = pair(PHASES * 2 * TRIP), stage = (t) => Math.min(PHASES, Math.max(1, m.phase(t)?.n ?? 1)) - 1;
  const starts = [0, ...m.circles.slice(1).map((c) => c.t)], hit = m.dmg.filter((d) => m.foe(d[1], d[2])), busy = [by(n, hit, 1), by(n, hit, 2), by(n, m.shots, 1)], loot = [by(n, m.items.filter((r) => r[3] > 0), 1), by(n, (m.rounds ?? []).filter((r) => r[3] > 0), 1)], gas = by(n, m.dmg.filter((d) => m.strings[d[4]] === 'Damage_BlueZone'), 2), away = zeros(n), pain = by(n, m.dmg, 2), meds = by(n, m.uses.filter((u) => /^Item_Heal_/.test(m.strings[u[2]])), 1);
  const secs = Math.ceil(m.end / 10) + 1, slots = new Uint8Array(secs); // 1초마다 하던 일. SPENT의 앞엣것이 이긴다(번호가 작을수록 앞)
  const mark = (a, b, k) => { for (let s = Math.max(0, Math.floor(a / 10)), z = Math.min(secs - 1, Math.floor(b / 10)); s <= z; s++) if (slots[s] > k) slots[s] = k; };
  for (const i of people) {
    const s = i === me ? 0 : 1;
    // 페이즈마다 [시작할 때 살아 있음, 그 페이즈에 죽음]
    starts.forEach((t, k) => { const at = Math.min(PHASES - 1, k) * 2; if (m.alive(i, t)) put(fate[s], at, k < PHASES ? 1 : 0, m.alive(i, starts[k + 1] ?? m.end) ? 0 : 1); });
    // 시간: 착지부터 죽을 때까지
    slots.fill(4); const tr = m.tracks[i], live = m.lives[i].map(([a, b]) => [Math.max(a, m.landed[i]), Math.min(b, m.end)]).filter(([a, b]) => b > a);
    for (let k = 1; k < tr.length; k++) {
      const a = tr[k - 1], b = tr[k], d = b.t - a.t; if (d <= 0 || d > 300) continue;
      if (far(a, b) / d > .1) mark(a.t, b.t - 1, 3);
      if (a.st & 2 && a.t >= m.landed[i] && m.alive(i, a.t)) { away[i] += d / 10; put(out[s], stage(a.t) * 3, d / 10); }
    }
    // 이동 구간: 멈춤이 10초를 넘지 않고 150m 넘게 간 것. 시작한 페이즈 × [도보, 차량](더 멀리 간 쪽)마다 [번, m, 잃은 체력, 그중 자기장, 회복템]. 회복템은 끝나고 1분이나 다음 이동까지
    const trips = trek(m, i);
    for (const [k, x] of trips.entries()) {
      const until = Math.min(x.t1 + WAIT, trips[k + 1]?.t0 ?? Infinity), lost = pain[i].filter((d) => d[0] >= x.t0 && d[0] <= x.t1 && !m.down(i, d[0] - 1));
      put(trip[s], (stage(x.t0) * 2 + (x.car > x.foot ? 1 : 0)) * TRIP, 1, x.foot + x.car, sum(lost, (d) => d[3] / 10), sum(lost.filter((d) => m.strings[d[4]] === 'Damage_BlueZone'), (d) => d[3] / 10), meds[i].filter((u) => u[0] >= x.t0 && u[0] < until).length);
    }
    for (const l of loot) for (const r of l[i]) mark(r[0] - 50, r[0] + 50, 2);
    m.seats[i].forEach((r, k, l) => { if (driven(m, r)) mark(r[0], l[k + 1]?.[0] ?? m.end, 1); });
    for (const l of busy) for (const r of l[i]) mark(r[0] - 50, r[0] + 50, 0); for (const d of m.downs[i]) mark(d[0], d[1], 0);
    for (const [a, b] of live) for (let k = Math.ceil(a / 10); k < b / 10; k++) spent[s][slots[k]]++; spent[s][SPENT.length]++;
    // 자기장: 페이즈마다 [밖에 있던 초, 받은 피해, 그때 살아 있던 판]
    for (const d of gas[i]) put(out[s], stage(d[0]) * 3 + 1, d[3] / 10);
    starts.slice(0, PHASES).forEach((t, k) => { if (m.alive(i, t)) put(out[s], k * 3 + 2, 1); });
    // 새 흰 원 밖에 있었을 때. 튕김: 원이 갈 수 있는 거리의 절반 넘게, 내가 있던 쪽의 반대로 간 것. [튕김, 그 밖] × [번, 들어감, 들어가기까지 초, 다음 원까지 생존, 순위]
    for (const c of m.circles.slice(1)) {
      if (!m.alive(i, c.t)) continue; const p = m.pos(i, c.t); if (far(p, c) <= c.r) continue;
      const old = m.circles[c.n - 2], dx = c.x - old.x, dy = c.y - old.y, back = Math.hypot(dx, dy) >= (old.r - c.r) / 2 && (p.x - old.x) * dx + (p.y - old.y) * dy < 0, next = m.circles[c.n]?.t ?? m.end, got = tr.find((q) => q.t >= c.t && q.t <= next && m.alive(i, q.t) && far(q, c) <= c.r);
      put(jump[s], back ? 0 : 5, 1, got ? 1 : 0, got ? (got.t - c.t) / 10 : 0, m.alive(i, next) ? 1 : 0, m.players[i].r);
    }
  }
  for (const { id, members, rank } of m.teams) {
    const s = id === us ? 0 : 1, seen = zeros(RINGS.length);
    // 원이 다 줄었을 때마다의 팀 자리 가운데 가장 잦은 곳(같으면 바깥쪽)과 순위 [순위 합, 팀 수]
    for (const [k, c] of m.circles.entries()) { const t = c.to ?? m.circles[k + 1]?.t ?? m.end, p = m.center(m.aliveIn(id, t), t); if (p) { const r = far(p, c) / c.r; seen[r > 1 ? 3 : r > .66 ? 2 : r > .33 ? 1 : 0]++; } }
    if (Math.max(...seen)) put(ring[s], seen.lastIndexOf(Math.max(...seen)) * 2, rank, 1);
    // 둘 이상이 30초 넘게 함께 차를 탄 이동. 달리는 차마다 운전석(0번)에 한 사람이 있으므로 운전한 팀원 수가 차의 수다. [한 대, 여러 대] × [번, 10초 뒤까지 아무도 안 죽음(기절은 산 것), 1분 안에 전멸]
    let run = null; const done = () => {
      if (run && run.t1 - run.t0 >= 300 && run.t1 + 600 < m.end) { const { t0, t1, who } = run; put(cars[s], run.many * 2 > run.n ? 3 : 0, 1, m.kills.some((k) => who.has(k[3]) && k[0] >= t0 && k[0] <= t1 + 100) ? 0 : 1, m.aliveIn(id, t1 + 600).length ? 0 : 1); } run = null; };
    if (members.length > 1 && members.some((i) => m.seats[i].some((r) => driven(m, r)))) for (let t = 600; t <= m.end; t += 50) {
      const on = members.map((i) => [i, m.seats[i].findLast((r) => r[0] <= t)]).filter(([i, r]) => driven(m, r) && m.alive(i, t));
      if (on.length < 2) { if (run && t - run.t1 > 100) done(); continue; }
      run ??= { t0: t, t1: t, n: 0, many: 0, who: new Set() }; run.t1 = t; run.n++; if (on.filter(([, r]) => r[3] === 0).length > 1) run.many++; for (const [i] of on) run.who.add(i);
    }
    done();
  }
  // 성향: 같은 매치 사람들 가운데 몇 번째인지(0~100, 50이 가운데). 순서는 STYLE
  const p = m.players, smokes = zeros(n); for (const t of m.throws) if (t[1] >= 0 && SMOKE.test(m.strings[t[2]])) smokes[t[1]]++;
  const place = (f) => { const v = f(me); let low = 0, same = 0; for (let i = 0; i < n; i++) if (i !== me) { const o = f(i); if (o < v) low++; else if (o === v) same++; } return Math.round((low + same / 2) / Math.max(1, n - 1) * 100); };
  const style = [(i) => p[i].dm, (i) => p[i].k, (i) => p[i].kn, (i) => p[i].sv, (i) => -away[i] / Math.max(60, p[i].sv), (i) => (p[i].ft ?? 0) + (p[i].rd ?? 0), (i) => p[i].as, (i) => p[i].rv, (i) => smokes[i]].map(place);
  const curve = zeros(STEPS); for (const i of people) if (i !== me) curve[Math.min(STEPS - 1, Math.floor(p[i].sv / STEP))]++;
  const mine = (re) => m.throws.filter((t) => t[1] === me && re.test(m.strings[t[2]])).length, round = (l) => l.map((o) => o.map((v) => Math.round(v)));
  return { teams: m.teams.length, died: m.kills.filter((k) => k[3] === me).length, fate, spent, out: round(out), jump: round(jump), ring, cars, trip: round(trip), crew: crew(m, us), style, curve, scenes: scenes(m, me),
    did: { smoke: mine(SMOKE), nade: mine(THROWN), heal: x.heals, boost: x.boosts, away: Math.round(away[me]), mate: x.mate === null ? null : Math.round(x.mate) } };
}

// 걷거나 차로 이어서 간 구간들 [{ t0, t1, foot, car }](m). 낙하산과 비행기는 뺀다
function trek(m, i) {
  const out = [], tr = m.tracks[i], seats = m.seats[i]; let run = null, k = -1;
  const done = () => { if (run && run.foot + run.car >= 150) out.push(run); run = null; };
  for (let n = 1; n < tr.length; n++) {
    const a = tr[n - 1], b = tr[n], d = b.t - a.t; while (seats[k + 1]?.[0] <= a.t) k++;
    if (d <= 0) continue; if (run && b.t - run.t1 > 100 + d) done();
    const v = far(a, b) / d, r = seats[k], car = driven(m, r); if (d > 300 || v <= .1 || a.t < m.landed[i] || (r?.[4] && !car) || (!car && v > 1)) continue; // 10m/s 넘게 걷는 사람은 없다
    if (!m.alive(i, a.t) || m.down(i, a.t)) { done(); continue; }
    run ??= { t0: a.t, t1: a.t, foot: 0, car: 0 }; run.t1 = b.t; run[car ? 'car' : 'foot'] += far(a, b);
  }
  done(); return out;
}
// 살아 있는 팀원이 처음 줄어든 때. n번 칸은 (인원 - n)명 아래가 된 것 { ours: [2분 칸, 끝까지 안 줄면 STEPS], others: 인원이 같은 다른 팀들의 칸 × (STEPS + 1) 팀 수 }
function crew(m, us) {
  const size = m.teams.find((t) => t.id === us).members.length, others = zeros(size * (STEPS + 1));
  const first = ({ members }) => {
    const out = Array(size).fill(STEPS); let on = size;
    for (const [t, d] of members.flatMap((i) => m.lives[i].flatMap(([a, b], k) => [...(k ? [[a, 1]] : []), ...(b <= m.end ? [[b, -1]] : [])])).sort((a, b) => a[0] - b[0])) { on += d; if (d < 0) out[size - on - 1] = Math.min(out[size - on - 1], STEPS - 1, Math.floor(t / 10 / STEP)); }
    return out;
  };
  for (const t of m.teams) if (t.id !== us && t.members.length === size) first(t).forEach((v, k) => { others[k * (STEPS + 1) + v]++; });
  return { ours: first(m.teams.find((t) => t.id === us)), others };
}

// ── 여러 매치를 모아 견주는 것. list는 stats.js의 brief들
const mean = (l) => (l.length ? sum(l, (v) => v) / l.length : null), HOUR = 3600_000; export const dawn = (t) => { const d = new Date(t - 6 * HOUR); d.setHours(0, 0, 0, 0); return d.getTime(); };
// grow의 짝지은 값을 매치끼리 더한 것 [나, 다른 사람]
export const added = (list, key) => [0, 1].map((s) => list.reduce((a, g) => a.map((v, i) => v + g.grow[key][s][i]), Array(list[0]?.grow[key][s].length ?? 0).fill(0)));
// size개씩 끊은 줄들
export const rowsOf = (l, size) => Array.from({ length: l.length / size }, (_, i) => l.slice(i * size, i * size + size));

// 요일(월요일부터) × 3시간 칸마다의 매치들. 하루는 아침 6시에 바뀐다
export function hours(list) {
  const out = Array.from({ length: 7 }, () => Array.from({ length: 8 }, () => []));
  for (const g of list) { const d = new Date(g.at - 6 * HOUR); out[(d.getDay() + 6) % 7][Math.floor(d.getHours() / 3)].push(g); }
  return out;
}
// 달력: 최근 1년을 주마다 [월요일, 요일마다의 매치들(앞으로 올 날은 null)], 이번 주가 마지막
export function calendar(list, now = Date.now()) {
  const today = dawn(now), by = Map.groupBy(list, (g) => dawn(g.at)), last = new Date(today); last.setDate(last.getDate() - (last.getDay() + 6) % 7);
  return Array.from({ length: 53 }, (_, w) => { const at = (d) => { const x = new Date(last); x.setDate(x.getDate() - (52 - w) * 7 + d); return x.getTime(); }; return [at(0), Array.from({ length: 7 }, (_, d) => (at(d) > today ? null : by.get(at(d)) ?? []))]; });
}
// 칸의 진하기 1~4. 많이 한 날이 사람마다 달라, 그 사람의 날들 가운데 몇 번째인지로 나눈다
export const shades = (vals) => (v) => Math.ceil(vals.reduce((n, x) => n + (x < v ? 1 : x === v ? .5 : 0), 0) / vals.length * 4);
// 이동평균 [[마지막 매치의 때, 값]]. 누구나 ROLL매치씩, 매치가 그보다 적으면 null
export const ROLL = 20;
export function moving(list, f) {
  if (list.length < ROLL) return null; const l = [...list].sort((a, b) => a.at - b.at);
  return l.slice(ROLL - 1).map((g, i) => [g.at, f(l.slice(i, i + ROLL))]).filter(([, v]) => v !== null);
}

// 최고 기록 [이름, 값, 보이는 단위]. st의 순서는 rp.js의 METRICS
export const BESTS = { far: ['최장 킬', (g) => Math.round(g.st[8]), 'm'], dmg: ['딜량', (g) => g.dmg, ''], kills: ['킬', (g) => g.kills, ''], knocks: ['기절시킴', (g) => g.st[4], ''], heads: ['헤드샷 킬', (g) => g.st[5], ''], assists: ['어시스트', (g) => g.st[3], ''], revives: ['부활', (g) => g.st[6], ''] };
// old({ 종류: [값, 매치, 때, 맵] })에 새 매치들을 더한다 { best, fresh: 새로 깨진 종류들 }
export function renew(old, list) {
  const best = { ...old }, fresh = new Set();
  for (const g of [...list].sort((a, b) => a.at - b.at)) for (const [k, [, f]] of Object.entries(BESTS)) { const v = f(g); if (v > (best[k]?.[0] ?? 0)) { best[k] = [v, g.id, g.at, g.map]; fresh.add(k); } }
  return { best, fresh: [...fresh] };
}
// 다음 큰 숫자: 10·25·50·100·250·500·1000…
export function nextBig(n) { for (let k = 10; ; k *= 10) for (const x of [k, k * 2.5, k * 5]) if (x > n) return x; }

// 견줄 지표 [이름, 매치의 값(모르면 null), 보이는 꼴, 좋은 쪽(1 높을수록, -1 낮을수록, 0 없음), 시간에 따라 느는 수인지]
const one = (v) => v.toFixed(1), whole = (v) => Math.round(v).toLocaleString('ko-KR'), per = (v) => `${(v * 100).toFixed(1)}%`, won = (g) => { const c = [...g.ours], n = sum(c, (x) => x[1]); return n ? sum(c, (x) => x[0]) / n : null; }, part = (k) => (g) => (g.grow.spent[0][5] ? g.grow.spent[0][k] / sum(g.grow.spent[0].slice(0, 5), (v) => v) : null);
export const MEASURES = [['딜량', (g) => g.dmg, whole, 1, 1], ['킬', (g) => g.kills, one, 1, 1], ['기절시킴', (g) => g.st[4], one, 1, 1], ['어시스트', (g) => g.st[3], one, 1, 1], ['순위', (g) => g.rank || null, one, -1], ['생존(분)', (g) => g.st[7] / 60, one, 1],
  ['명중률', (g) => (g.shots >= 10 ? g.hits / g.shots : null), per, 1], ['헤드샷', (g) => (g.hits >= 5 ? g.head / g.hits : null), per, 1], ['팀 교전 승률', won, per, 1], ['연막탄', (g) => g.grow.did.smoke, one, 1, 1], ['투척', (g) => g.grow.did.nade, one, 1, 1], ['부스트', (g) => g.grow.did.boost, one, 1, 1],
  ['자기장 밖(초)', (g) => g.grow.did.away, whole, -1, 1], ['팀원 거리(m)', (g) => g.grow.did.mate, whole, -1], ['교전 시간', part(0), per, 0], ['차량 시간', part(1), per, 0], ['파밍 시간', part(2), per, 0]];
// 두 무리의 지표들 [{ name, a, b, text, dir, z }]. z: 차이를 판마다의 흔들림으로 나눈 것(양수면 a가 큼). rate: 시간에 따라 느는 수는 10분당으로(2분보다 짧은 매치는 2분으로 본다), 순위와 생존은 뺀다
export function contrast(a, b, rate = false) {
  return MEASURES.filter(([k]) => !rate || !/^(순위|생존)/.test(k)).map(([name, f, text, dir, grows]) => {
    const [x, y] = [a, b].map((l) => l.map((g) => { const v = f(g); return v !== null && rate && grows ? v / Math.max(120, g.st[7]) * 600 : v; }).filter((v) => v !== null)), all = [...x, ...y], m = mean(all), sd = Math.sqrt(sum(all, (v) => (v - m) ** 2) / Math.max(1, all.length - 1));
    return { name: rate && grows ? `${name.replace(/\(.*/, '')}/10분` : name, a: mean(x), b: mean(y), text, dir, z: x.length && y.length && sd ? (mean(x) - mean(y)) / (sd * Math.sqrt(1 / x.length + 1 / y.length)) : 0 };
  }).filter((x) => x.a !== null && x.b !== null);
}
// 흩어진 정도 { mean, sd, cv: 표준편차 ÷ 평균, low·mid·high: 4분의 1·가운데·4분의 3, far: 평소 범위 [아래, 위](가운데 절반에서 그 폭의 1.5배까지) }
export function spread(values) {
  const l = [...values].sort((a, b) => a - b), m = mean(l), sd = Math.sqrt(sum(l, (v) => (v - m) ** 2) / Math.max(1, l.length - 1)), at = (p) => { const k = (l.length - 1) * p, i = Math.floor(k); return l[i] + ((l[i + 1] ?? l[i]) - l[i]) * (k - i); }, [low, mid, high] = [.25, .5, .75].map(at), w = (high - low) * 1.5;
  return { mean: m, sd, cv: m ? sd / m : null, low, mid, high, far: [low - w, high + w] };
}
export const LEAST = 20; // 평소 범위를 말할 수 있는 매치 수
const valued = (list, f) => list.map((g) => [g, f(g)]).filter(([, v]) => v !== null);
// 지표마다의 흩어짐 [{ name, text, all, now: 최근 20매치(그 전에도 20매치가 있을 때만) }]
export function swings(list) {
  const l = [...list].sort((a, b) => a.at - b.at);
  return MEASURES.filter(([, , , dir]) => dir).map(([name, f, text]) => { const v = valued(l, f).map((x) => x[1]); return { name, text, n: v.length, all: v.length >= LEAST ? spread(v) : null, now: v.length >= LEAST * 2 ? spread(v.slice(-LEAST)) : null }; }).filter((x) => x.all);
}
// 팀 인원이 size명이던 매치들의 생존 인원. 줄마다(size명, size-1명 이상, …) 2분 칸이 시작할 때 한 번도 그 아래로 줄지 않은 비율 { n, teams, rows: [[우리 팀, 다른 팀]] }
export function crewed(list, size) {
  const l = list.filter((g) => g.grow.crew.ours.length === size), W = STEPS + 1;
  return { n: l.length, teams: sum(l, (g) => sum(g.grow.crew.others.slice(0, W), (v) => v)), rows: Array.from({ length: size }, (_, k) => [alive(l.reduce((a, g) => { a[g.grow.crew.ours[k]]++; return a; }, zeros(W))), alive(l.reduce((a, g) => a.map((v, i) => v + g.grow.crew.others[k * W + i]), zeros(W)))]) };
}
const score = (g) => (PLACE[g.rank - 1] ?? 0) + g.kills;
// 잘한 매치 순(대회 점수, 같으면 딜량)
export const byScore = (list) => [...list].sort((a, b) => score(b) - score(a) || b.dmg - a.dmg);
// 최근 판들과, 그 전에 이어서 가장 잘한 같은 수의 판들 { now, best }. 20판씩, 모자라면 절반씩. 10판이 안 되면 null
export function slump(list) {
  const l = [...list].sort((a, b) => a.at - b.at), n = Math.min(20, Math.floor(l.length / 2)); if (n < 10) return null;
  const old = l.slice(0, -n); let best = null, top = -1; for (let i = 0; i + n <= old.length; i++) { const w = old.slice(i, i + n), s = sum(w, score); if (s > top) { top = s; best = w; } }
  return { now: l.slice(-n), best };
}
// 상위 4분의 1에 든 매치와, 절반도 못 가 끝난 매치
export const ends = (list) => [list.filter((g) => g.rank && g.rank <= g.grow.teams / 4), list.filter((g) => g.rank > g.grow.teams / 2)];
// PC 라이브 서버에 밸런스가 바뀐 날(점검 시작, 배그 공지). 새 패치는 서버의 now.patches로 온다
export const PATCHES = { 43.1: Date.UTC(2026, 8, 10), 43.2: Date.UTC(2026, 9, 14), 44.1: Date.UTC(2026, 10, 4), 44.2: Date.UTC(2026, 11, 2) };
// 패치마다 { name, at, before: 앞 패치부터의 매치들, after: 다음 패치까지의 매치들 }, 새 것부터
export function patched(list, more = {}) {
  const l = Object.entries({ ...PATCHES, ...more }).map(([name, at]) => ({ name, at })).sort((a, b) => a.at - b.at);
  return l.map((p, i) => ({ ...p, before: list.filter((g) => g.at < p.at && g.at >= (l[i - 1]?.at ?? 0)), after: list.filter((g) => g.at >= p.at && g.at < (l[i + 1]?.at ?? Infinity)) })).reverse();
}

// 성향: 같은 매치 사람들 가운데 자리(0~100)의 평균 아홉과, 세 갈래 가운데 가장 높던 매치 수
export const STYLE = ['딜량', '킬', '기절', '생존', '자기장 안 비율', '이동', '어시스트', '부활', '연막'], SIDES = ['공격', '운영', '지원'];
export function styled(list) {
  const side = (v) => [0, 3, 6].map((k) => mean(v.slice(k, k + 3))), days = [0, 0, 0]; for (const g of list) { const v = side(g.grow.style); days[v.indexOf(Math.max(...v))]++; }
  const avg = STYLE.map((_, i) => mean(list.map((g) => g.grow.style[i]))); return { avg, sides: side(avg), days };
}
// 랭킹(rows: [등수, 닉네임, 점수, 판 수, 승리, 평균 딜량, 킬])에서 판당 딜량·킬·승률이 가장 가까운 사람 셋
export function similar(rows, list) {
  const of = (r) => [r[5], r[6] / r[3], r[4] / r[3]], all = rows.filter((r) => r[3] >= 20).map((r) => [r, of(r)]); if (all.length < 10 || !list.length) return [];
  const me = [mean(list.map((g) => g.dmg)), mean(list.map((g) => g.kills)), list.filter((g) => g.rank === 1).length / list.length], sd = me.map((_, i) => { const m = mean(all.map(([, v]) => v[i])); return Math.sqrt(mean(all.map(([, v]) => (v[i] - m) ** 2))) || 1; });
  return all.map(([r, v]) => ({ rank: r[0], name: r[1], dmg: v[0], kills: v[1], win: v[2], gap: Math.hypot(...v.map((x, i) => (x - me[i]) / sd[i])) })).sort((a, b) => a.gap - b.gap).slice(0, 3);
}
// 생존 곡선: 2분 칸마다 죽은 수 → 그 칸이 시작할 때 남아 있던 비율
export const alive = (counts) => { const n = sum(counts, (v) => v); let left = n; return n ? counts.map((v) => { const x = left / n; left -= v; return x; }) : null; };
export const stepsOf = (list) => list.reduce((a, g) => { a[Math.min(STEPS - 1, Math.floor(g.st[7] / STEP))]++; return a; }, zeros(STEPS));
