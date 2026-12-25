// 통계의 교전 값(화면은 app.js). 한 매치를 이름마다 숫자 줄 하나로 줄여서, 여러 매치는 자리끼리 더하면 된다
import ITEMS from './items.js';
import { realDamage, struck } from './review.js';

const HURT = ITEMS.throws.filter((x) => x.hurt); // 셈의 칸이 이 순서다. 다치게 하는 투척물을 더하면 kept.js의 BRIEF를 올린다
export const FAR = [[0, 50], [50, 100], [100, 200], [200, Infinity]], FARS = FAR.map(([a, b]) => (b === Infinity ? `${a}m+` : `${a}~${b}m`));
export const HIGHS = ['10m+ 낮음', '3~10m 낮음', '비슷함', '3~10m 높음', '10m+ 높음'], WHENS = ['30초 안', '30초~1분', '1~2분', '2분 뒤'], GAPS = ['1분 안', '1~3분', '3~5분', '5분 뒤'], CROWD = ['1명', '2명', '3명 이상'], JOINS = ['한 명만', '일부', '모두'], SMOKES = ['부활', '반격', '회복', '이동', '기절', '제자리'], PARTS = ['머리', '팔', '몸통', '골반', '다리'], NADES = HURT.map((x) => x.name), STOCK = ['10개+', '5~9개', '4개 이하'];
export const SCOPES = ['기본 조준기', '레드 도트', '홀로그램', '2배율', '3배율', '4배율', '하이브리드', '6배율', '8배율', '15배율', '열화상'];
const LENS = [null, /Upper_DotSight/, /Upper_Holosight/, /Upper_Aimpoint/, /Upper_Scope3x/, /Upper_ACOG/, /Upper_DualOptic|Hybrid/, /Upper_Scope6x/, /Upper_CQBSS/, /Upper_PM2/, /Upper_Thermal/];
const BLAST = HURT.map((x) => new RegExp(x.hurt)), THROWN = HURT.map((x) => new RegExp(`^${x.id}`));
export const PHASES = 8, LATE = 5; // LATE: 후반으로 보는 첫 페이즈
const SOON = 50, CALM = 100, CHASE = 400, SMOKED = 150, HEAL = 300; // 5초, 10초, 15초, 30초(0.1초 단위)
const upto = (l, t) => { let a = 0, b = l.length; while (a < b) { const c = (a + b) >> 1; if (l[c][0] <= t) a = c + 1; else b = c; } return a - 1; };
const after = (l, t, span) => { const x = l[upto(l, t) + 1]; return x && x[0] <= t + span ? x : null; }; // t 다음 첫 기록이 span 안이면
const by = (n, l, k) => { const out = Array.from({ length: n }, () => []); for (const x of l) if (x[k] >= 0) out[x[k]].push(x); return out; };

// 이름마다 칸 수. 한 칸 안의 숫자 순서는 아래 combat에서 적는 곳에 있다
const SIZE = { size: 32, high: 10, late: 6, third: 8, when: 4, trade: 2, greed: 2, far: 24, hit: 20, hurt: 20, phase: 24, back: 16, poke: 5, car: 6, nade: HURT.length * 4, blast: HURT.length * 3, scope: 33, solo: 5, first: 12, gap: 5, join: 8, crowd: 6, flee: 3, burst: 2, floor: 2, own: HURT.length * 3, smoke: 6, drop: 8 };
const blank = () => ({ ...Object.fromEntries(Object.entries(SIZE).map(([k, n]) => [k, Array(n).fill(0)])), from: {} });

// 봇이 낀 기록과 다른 팀의 봇을 뺀 판. 봇이 없는 판이면 null
export function human(m, team) {
  const bot = m.players.map((p) => p.a.startsWith('ai.')); if (!bot.includes(true)) return null;
  const x = Object.create(m), us = (i) => m.team[i] === team, keep = (a, v) => !(bot[a] && !us(a)) && !(bot[v] && !us(v));
  x.dmg = m.dmg.filter((d) => keep(d[1], d[2])); x.knocks = m.knocks.filter((k) => keep(k[1], k[2])); x.kills = m.kills.filter((k) => keep(k[2], k[3])); x.real = undefined;
  x.downed = m.downed?.filter((d) => keep(d[1], d[2])) ?? null; x.guessed = true; // 빗나간 탄이 봇을 쏜 것인지 모르는 판
  x.shots = m.shots.map((s) => (bot[s[3]] && !us(s[3]) ? s.slice(0, 3) : s));
  x.teams = m.teams.map((t) => (t.id === team ? t : { ...t, members: t.members.filter((i) => !bot[i]) })).filter((t) => t.members.length);
  return x;
}

// 들고 있던 개수 (사람 번호, 때) → 개수. 주운 것에서 내려놓고 쓰고 던진 것을 뺀다. 되살아나면 0부터
export function stocked(m, re) {
  const bags = m.players.map(() => []), born = (i, t) => m.lives[i].findLast((l) => l[0] <= t)?.[0] ?? 0;
  const moves = [...m.items, ...m.uses.map((x) => [x[0], x[1], x[2], -1]), ...m.throws.map((x) => [x[0], x[1], x[2], -1])].filter((x) => x[1] >= 0 && re.test(m.strings[x[2]])).sort((a, b) => a[0] - b[0]);
  for (const [t, i, , c] of moves) { const old = bags[i].at(-1); bags[i].push([t, Math.max(0, (old && old[0] >= born(i, t) ? old[1] : 0) + c)]); }
  return (i, t) => { const x = bags[i][upto(bags[i], t)]; return x && x[0] >= born(i, t) ? x[1] : 0; };
}

// m: 판, me: 그 사람 번호, fought: 팀 번호 → 그 팀의 교전들(fights). 교전은 팀끼리, 나머지는 사람끼리 견준다.
// 돌려주는 것: [나나 우리 팀, 다른 팀 모두]
export function combat(m, me, fought) {
  const ours = blank(), others = blank(), us = m.team[me], n = m.players.length, people = new Set(m.teams.flatMap((t) => (t.id === us ? [me] : t.members)));
  const side = (i) => (i === me ? ours : people.has(i) ? others : null), sided = (team) => (team === us ? ours : others), won = (f) => (f.down > f.dead ? 1 : 0), told = (f) => f.down || f.dead;
  const real = realDamage(m), took = by(n, real, 2), gave = by(n, real, 1), knocked = by(n, m.knocks, 2), heals = by(n, m.uses.filter((u) => /^Item_Heal_/.test(m.strings[u[2]])), 1);
  const gap = (d) => { const a = m.pos(d[1], d[0]), b = m.pos(d[2], d[0]); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }, bin = (r) => FAR.findIndex(([, b]) => r < b), stage = (t) => Math.min(PHASES, Math.max(1, m.phase(t)?.n ?? 1));
  // 눕은 때: 기절과, 기절 없이 바로 죽은 것 [때, 눕힌 사람, 눕은 사람, 거리, 피해 종류]
  const direct = m.kills.filter((k) => !m.downs[k[3]].some(([a, b]) => a <= k[0] && b >= k[0])), fell = [...m.knocks.map((k) => [k[0], k[1], k[2], k[6], k[3]]), ...direct.map((k) => [k[0], k[2], k[3], k[7], k[4]])].sort((a, b) => a[0] - b[0]);
  const down = by(n, fell.filter((k) => m.foe(k[1], k[2])), 2), up = (team, t) => m.aliveIn(team, t).filter((i) => !m.down(i, t)).length;
  const put = (o, k, at, ...v) => { if (o) v.forEach((x, i) => { o[k][at + i] += x; }); };

  // ── 팀끼리
  const holding = stocked(m, /^Item_Weapon_(SmokeBomb|Grenade)_/);
  const joined = new Set(); // 남의 교전에 끼어든 교전
  for (const { id } of m.teams) for (const g of fought(id)) if (!g.small) for (const o of g.third) { const f = m.teams.some((t) => t.id === o.team) && fought(o.team).find((f) => f.t0 <= o.first && f.t1 >= o.first && f.foes.some((x) => x.team === id)); if (f) joined.add(f); }
  for (const { id } of m.teams) for (const f of fought(id)) {
    const o = sided(id), w = won(f);
    if (!f.small) {
      put(o, 'third', 6, 1, f.third.length ? 1 : 0); if (f.third.length) put(o, 'when', [300, 600, 1200, Infinity].findIndex((x) => f.third[0].first - f.t0 < x), 1);
      if (told(f)) put(o, 'third', f.third.length ? 2 : joined.has(f) ? 4 : 0, w, 1); // [둘만, 어나더 당함, 끼어듦]의 [이긴 수, 전체], [교전, 당한 교전]
    }
    const shot = new Map(); for (const e of f.ev) if (e.k === 'hit' && side(e.a) && m.team[e.a] === id) { const x = shot.get(e.a) ?? new Map(); x.set(e.v, (x.get(e.v) ?? 0) + e.n); shot.set(e.a, x); }
    for (const [i, l] of shot) {
      const v = [...l.values()], all = v.reduce((a, b) => a + b, 0);
      // 견제: 100m 밖에서 맞혔지만 그 교전에서 아무도 눕히지 못한 상대 [견제 피해, 모든 피해, 맞힌 상대, 30초 안에 회복템을 쓴 상대, 부순 방어구]
      put(side(i), 'poke', 1, all);
      for (const v of l.keys()) {
        if (f.ev.some((e) => e.k !== 'hit' && e.v === v)) continue;
        const hits = f.ev.filter((e) => e.k === 'hit' && e.a === i && e.v === v && gap([e.t, i, v]) >= 100); if (!hits.length) continue;
        put(side(i), 'poke', 0, hits.reduce((a, e) => a + e.n, 0)); put(side(i), 'poke', 2, 1, hits.some((e) => after(heals[v], e.t, HEAL)) ? 1 : 0, m.armor.filter((x) => x[1] === i && x[2] === v && x[0] >= f.t0 && x[0] <= f.t1).length);
      }
    }
    for (const l of f.lost) if (l.mate !== null) put(o, 'trade', 0, l.trade === null ? 0 : 1, 1);
    // 교전에서 피해를 주고받은 팀원. [나선 사람, 살아 있던 사람], 그리고 JOINS마다 [이긴 수, 전체]
    const live = m.aliveIn(id, f.t0), busy = live.filter((i) => f.ev.some((e) => e.k === 'hit' && (e.a === i || e.v === i))).length;
    if (!f.small && live.length > 1 && busy) { put(o, 'join', 0, busy, live.length); if (told(f)) put(o, 'join', 2 + (busy === live.length ? 2 : busy === 1 ? 0 : 1) * 2, w, 1); }
    if (!told(f)) continue;
    const mine = up(id, f.t0), foes = up(f.foes[0].team, f.t0), h = f.high; if (mine && foes) put(o, 'size', ((Math.min(4, mine) - 1) * 4 + Math.min(4, foes) - 1) * 2, w, 1);
    if (mine && foes) put(o, 'first', (m.team[f.ev.find((e) => e.k !== 'hit').v] === id ? 6 : 0) + (mine > foes ? 0 : mine === foes ? 2 : 4), w, 1); // 첫 기절을 [시킴, 당함] × 인원 [많음, 같음, 적음]의 [이긴 수, 전체]
    put(o, 'high', (h <= -10 ? 0 : h <= -3 ? 1 : h < 3 ? 2 : h < 10 ? 3 : 4) * 2, w, 1);
    if ((m.phase(f.t0)?.n ?? 0) >= LATE) { const c = m.aliveIn(id, f.t0).reduce((a, i) => a + holding(i, f.t0), 0); put(o, 'late', c >= 10 ? 0 : c >= 5 ? 2 : 4, w, 1); }
  }
  // 한 교전이 끝나고 다음 교전이 시작할 때까지. GAPS마다의 수, 끝은 초의 합. 스친 교전은 뺀다
  for (const { id } of m.teams) { const l = fought(id).filter((f) => !f.small); for (const [x, f] of l.slice(1).entries()) { const s = (f.t0 - l[x].t1) / 10; put(sided(id), 'gap', [60, 180, 300, Infinity].findIndex((b) => s < b), 1); put(sided(id), 'gap', 4, s); } }
  // 확킬 뒤 5초 안에 다른 팀에게 눕었는지
  for (const k of m.kills) if (k[1] >= 0 && m.foe(k[1], k[3]) && m.downs[k[3]].some(([a, b]) => a < k[0] && b >= k[0]) && (m.team[k[1]] === us || people.has(k[1]))) put(sided(m.team[k[1]]), 'greed', 0, after(down[k[1]], k[0], SOON) ? 1 : 0, 1);

  // ── 사람끼리
  // 거리 칸마다 [준 피해, 받은 피해, 눕힘, 눕음, 킬, 죽음]. 킬의 거리는 잡은 사람이 마지막으로 맞힌 때(없으면 킬 기록)의 것
  for (const d of real) {
    const r = bin(gap(d)), v = d[3] / 10, a = side(d[1]), b = side(d[2]), w = m.isGun(d) ? m.cause(d[4], d[5]) : KIND.find(([re]) => re.test(m.strings[d[4]]))?.[1] ?? '기타';
    put(a, 'far', r * 6, v); put(b, 'far', r * 6 + 1, v); put(a, 'phase', (stage(d[0]) - 1) * 3, v); if (b) b.from[w] = (b.from[w] ?? 0) + v;
    if (a && riding(m, d[1], d[0])) put(a, 'car', 2, v); if (b && riding(m, d[2], d[0])) put(b, 'car', 3, v);
    const g = BLAST.findIndex((re) => re.test(m.strings[d[4]])); if (g >= 0) put(a, 'nade', g * 4 + 1, v);
  }
  for (const k of fell) if (m.foe(k[1], k[2])) { const r = bin(k[3]); put(side(k[1]), 'far', r * 6 + 2, 1); put(side(k[2]), 'far', r * 6 + 3, 1); const g = BLAST.findIndex((re) => re.test(m.strings[k[4]])); if (g >= 0) put(side(k[1]), 'nade', g * 4 + 2, 1); }
  for (const k of m.kills) if (m.foe(k[2], k[3])) {
    const last = gave[k[2]].findLast((d) => d[2] === k[3] && d[0] <= k[0] && d[0] > k[0] - 3000), r = bin(last ? gap(last) : k[7]);
    put(side(k[2]), 'far', r * 6 + 4, 1); put(side(k[3]), 'far', r * 6 + 5, 1); put(side(k[2]), 'phase', (stage(k[0]) - 1) * 3 + 1, 1);
    const g = BLAST.findIndex((re) => re.test(m.strings[k[4]])); if (g >= 0) put(side(k[2]), 'nade', g * 4 + 3, 1);
  }
  for (const i of people) for (let p = 1; p <= PHASES; p++) { const c = p === 1 ? { t: 0 } : m.circles[p - 1]; if (c && m.alive(i, c.t)) put(side(i), 'phase', (p - 1) * 3 + 2, 1); } // 페이즈마다 [피해, 킬, 그때 살아 있던 판]
  // 맞힌 곳과 맞은 곳. 거리 칸마다 PARTS마다의 수. 목은 머리 피해가 아니라 몸통에 넣는다
  const shots = struck(m, real.filter((d) => m.isGun(d))), sights = worn(m);
  for (const d of shots) {
    const s = m.strings[d[6]], part = s === 'HeadShot' ? 0 : [, /Arm/, /Torso|Neck/, /Pelvis/, /Leg/].findIndex((re) => re?.test(s)), g = gap(d), r = bin(g); if (part >= 0) { put(side(d[1]), 'hit', r * 5 + part, 1); put(side(d[2]), 'hurt', r * 5 + part, 1); }
  }
  // 먼저 맞힌 뒤 5초 안에 반격당했는지. 앞 10초 동안 맞히지도 맞지도 않았을 때만. 거리 칸마다 [전체, 맞힌 상대, 그 팀원, 다른 팀]
  for (const i of people) for (const [x, d] of gave[i].entries()) {
    if (!m.isGun(d) || (x && d[0] - gave[i][x - 1][0] <= 100)) continue; const old = took[i][upto(took[i], d[0])]; if (old && d[0] - old[0] <= 100) continue;
    const r = bin(gap(d)) * 4, hit = after(took[i], d[0], SOON); put(side(i), 'back', r, 1); if (hit) put(side(i), 'back', r + (hit[1] === d[2] ? 1 : m.team[hit[1]] === m.team[d[2]] ? 2 : 3), 1);
  }
  // 총으로 맞힌 상대마다, 그 사람이 눕혔는지. 40초 안에 이어 맞힌 것은 한 명으로 세고(교전과 같은 간격), 상대가 누우면 거기서 끝난다. 거리 칸마다 [눕힘, 맞힌 상대]. 거리는 눕힌 때, 못 눕혔으면 마지막으로 맞힌 때
  for (const i of people) for (const l of Map.groupBy(gave[i].filter((d) => m.isGun(d)), (d) => d[2]).values()) {
    const fall = down[l[0][2]], runs = []; for (const d of l) { const r = runs.at(-1); if (r && d[0] - r.at(-1)[0] <= CHASE && !fall.some((k) => k[0] >= r.at(-1)[0] && k[0] < d[0])) r.push(d); else runs.push([d]); }
    for (const [x, r] of runs.entries()) { const z = r.at(-1), k = fall.find((k) => k[0] >= r[0][0] && k[0] <= z[0] + CHASE && !(runs[x + 1]?.[0][0] <= k[0])), won = k?.[1] === i; put(side(i), 'drop', bin(won ? k[3] : gap(z)) * 2, won ? 1 : 0, 1); }
  }
  // 배율마다 [맞힌 발, 쏜 발, 맞힌 거리 합]. 배그 기록에 쏜 방향이 없어, 그 사람이 피해를 주거나 받은 때의 앞뒤 5초에 쏜 것만 적에게 쏜 것으로 본다
  // 한 발은 몇 명을 맞혀도 한 번. 어느 탄이 맞았는지 모르는 예전 묶음은 맞힌 기록으로 센다. 빗나간 탄이 봇을 쏜 것인지 모르는 판은 뺀다
  if (!m.guessed) {
    const aim = (i, name, t, ...v) => { const k = side(i) ? sights(i, name, t) : -1; if (k >= 0) put(side(i), 'scope', k * 3, ...v); }, hits = (s) => s.length > 3 && m.foe(s[1], s[3]) && !m.downs[s[3]].some(([a, b]) => s[0] > a && s[0] <= b);
    for (const s of m.shots) if (side(s[1]) && [gave, took].some((l) => after(l[s[1]], s[0] - SOON - 1, SOON * 2 + 1))) { const hit = m.aimed && hits(s); aim(s[1], m.names[s[2]], s[0], hit ? 1 : 0, 1, hit ? gap([s[0], s[1], s[3]]) : 0); }
    if (!m.aimed) for (const d of shots) aim(d[1], m.names[d[5]], d[0], 1, 0, gap(d));
  }
  // 맞은 것을 10초 안에 이어진 것끼리 묶어, 그동안 때린 적의 수마다(CROWD) [끝나고 5초까지 눕지 않음, 전체].
  // 그 앞 10초 동안 맞힌 적이 없으면 먼저 맞은 것: [10초 뒤까지 한 대도 못 맞히고 살아 나감, 맞혔고 살아남음, 전체]
  const strung = (l) => l.reduce((a, d) => { if (a.length && d[0] - a.at(-1).at(-1)[0] <= CALM) a.at(-1).push(d); else a.push([d]); return a; }, []);
  for (const i of people) for (const l of strung(took[i])) {
    const a = l[0][0], b = l.at(-1)[0], up = down[i].some((k) => k[0] >= a && k[0] <= b + SOON) ? 0 : 1, last = gave[i][upto(gave[i], a - 1)], back = after(gave[i], a - 1, b - a + 1 + CALM);
    put(side(i), 'crowd', (Math.min(3, new Set(l.map((d) => d[1])).size) - 1) * 2, up, 1); if (!last || a - last[0] > CALM) put(side(i), 'flee', 0, up && !back ? 1 : 0, up && back ? 1 : 0, 1);
  }
  // 2초 안 간격으로 이어 쏜 것 가운데 1초 뒤까지 한 발이라도 맞힌 것 [맞힘, 전체]
  if (!m.guessed) for (const [i, l] of by(n, m.shots, 1).entries()) { if (!side(i)) continue; const guns = gave[i].filter((d) => m.isGun(d)), runs = []; for (const s of l) { const r = runs.at(-1); if (r && s[0] - r[1] <= 20) r[1] = s[0]; else runs.push([s[0], s[0]]); } for (const [a, b] of runs) put(side(i), 'burst', 0, after(guns, a - 1, b - a + 11) ? 1 : 0, 1); }
  // 총으로 맞힌 것 가운데 이미 기절한 적을 맞힌 것 [기절한 적, 모두]. 산탄 알갱이는 한 번
  if (m.downed) { const once = (l) => new Map(l.map((d) => [`${d[0]} ${d[1]} ${d[2]}`, d])).values(); for (const d of once(m.downed.filter((d) => m.foe(d[1], d[2]) && m.downs[d[2]].some(([a, b]) => d[0] > a && d[0] <= b)))) put(side(d[1]), 'floor', 0, 1, 1); for (const d of once(real.filter((d) => m.isGun(d)))) put(side(d[1]), 'floor', 1, 1); }
  // 내 투척물이 우리 팀에 입힌 피해. NADES마다 [나, 팀원, 눕힌 우리 팀]
  const own = (l, at, f) => { for (const d of l) { const g = BLAST.findIndex((re) => re.test(m.strings[d[at]])); if (g >= 0 && d[1] >= 0 && d[2] >= 0 && !m.foe(d[1], d[2])) f(side(d[1]), g * 3, d); } };
  own(m.dmg, 4, (o, k, d) => put(o, 'own', k + (d[1] === d[2] ? 0 : 1), d[3] / 10)); own(m.knocks, 3, (o, k) => put(o, 'own', k + 2, 1));
  // 연막탄을 던지고 15초 동안 먼저 해당하는 것 하나(SMOKES). 부활은 10초가 걸려 20초까지, 우리 팀 누구든. 반격은 총이나 투척물로 준 피해만: 쏜 기록에는 누구를 쐈는지가 없다. 10초 안에 이어 던진 것은 한 번
  const threw = by(n, m.throws.filter((x) => /^Item_Weapon_SmokeBomb/.test(m.strings[x[2]])), 1), fired = gave.map((l) => l.filter((d) => m.isGun(d) || BLAST.some((re) => re.test(m.strings[d[4]]))));
  for (const i of people) for (const [[t]] of strung(threw[i])) {
    const a = m.pos(i, t), b = m.pos(i, t + SMOKED), did = [m.revives.some((r) => r[0] > t && r[0] <= t + 200 && m.team[r[2]] === m.team[i]), after(fired[i], t, SMOKED), m.uses.some((u) => u[1] === i && u[0] > t && u[0] <= t + SMOKED && /^Item_(Heal|Boost)_/.test(m.strings[u[2]])), a && b && Math.hypot(a.x - b.x, a.y - b.y) >= 20, after(down[i], t, SMOKED)].findIndex(Boolean);
    put(side(i), 'smoke', did < 0 ? 5 : did, 1);
  }
  // 차에서 내린 뒤 5초 안에 눕었는지, 차가 터져 눕었는지 [내림, 눕음, 탄 채로 준 피해, 탄 채로 받은 피해, 폭발로 눕음, 모두 눕음]
  for (const i of people) for (const [x, r] of m.seats[i].entries()) {
    const next = m.seats[i][x + 1]; if (r[4] || AIR.test(m.strings[r[2]]) || !m.alive(i, r[0]) || m.down(i, r[0]) || (next?.[4] && next[0] - r[0] <= 10)) continue; // 자리를 옮긴 것은 뺀다
    put(side(i), 'car', 0, 1, after(down[i], r[0], SOON) ? 1 : 0);
  }
  for (const k of fell) put(side(k[2]), 'car', 4, /Explosion_Vehicle/.test(m.strings[k[4]]) ? 1 : 0, 1);
  // 투척물 종류마다 던진 것 [던짐, 피해, 눕힘, 킬]과, 맞은 것 [맞음, 5초 안에 눕지 않음, 피해]. 같은 사람이 던진 것에 10초 안에 이어 맞으면 한 번
  for (const x of m.throws) { const g = THROWN.findIndex((re) => re.test(m.strings[x[2]])); if (g >= 0) put(side(x[1]), 'nade', g * 4, 1); }
  for (const i of people) { const runs = []; for (const d of took[i]) { const g = BLAST.findIndex((re) => re.test(m.strings[d[4]])); if (g < 0) continue; const o = runs.findLast((o) => o.g === g && o.a === d[1]); if (o && d[0] - o.t1 <= 100) { o.t1 = d[0]; o.n += d[3] / 10; } else runs.push({ g, a: d[1], t0: d[0], t1: d[0], n: d[3] / 10 }); }
    for (const o of runs) put(side(i), 'blast', o.g * 3, 1, down[i].some((k) => k[0] >= o.t0 && k[0] <= o.t1 + SOON) ? 0 : 1, o.n); }
  // 팀원이 모두 죽고 혼자 남았을 때부터 [판, 버틴 초, 킬, 오른 순위, 치킨]
  for (const { id, members, rank } of m.teams) {
    const ends = members.map((i) => [i, Math.min(m.end, m.lives[i].at(-1)[1])]).sort((a, b) => b[1] - a[1]), [i, end] = ends[0], from = ends[1]?.[1]; if (from === undefined || end <= from || !side(i) || (id === us && i !== me)) continue;
    put(side(i), 'solo', 0, 1, (end - from) / 10, m.kills.filter((k) => k[2] === i && k[0] > from && m.foe(i, k[3])).length, Math.max(0, m.teams.filter((t) => m.aliveIn(t.id, from).length).length - rank), rank === 1 ? 1 : 0);
  }
  return [ours, others].map((o) => ({ ...Object.fromEntries(Object.keys(SIZE).map((k) => [k, o[k].map((v) => Math.round(v))])), from: Object.fromEntries(Object.entries(o.from).map(([k, v]) => [k, Math.round(v)])) }));
}
const KIND = [[/BlueZoneGrenade/, '블루존 수류탄'], [/Grenade/, '수류탄'], [/Molotov/, '화염병'], [/Vehicle/, '차량'], [/Punch|Kick|Melee/, '근접'], [/Panzer/, '판처파우스트']];
const AIR = /^parachute|Aircraft|EmergencyPickup|MortarPawn|Motorglider/, riding = (m, i, t) => { const r = m.ride(i, t); return r && r !== 'chute' && r !== 'glider'; };
// 그때 그 총에 달려 있던 배율(SCOPES 번호). 총을 든 기록이 없으면 -1
function worn(m) {
  const log = new Map();
  for (const [t, i, id, op, parent] of m.wears) {
    const s = m.strings[id], gun = op > 1, k = `${i}:${m.names[gun ? parent : id]}`, lens = gun ? LENS.findIndex((re) => re?.test(s)) : 0; if (gun ? lens < 0 : !/^Item_Weapon_/.test(s)) continue;
    if (!log.has(k)) log.set(k, []); const l = log.get(k), old = l.at(-1)?.[1] ?? -1;
    l.push([t, op === 3 ? lens : op === 2 ? (old === lens ? 0 : old) : op === 1 ? Math.max(0, old) : -1]);
  }
  return (i, name, t) => { const l = log.get(`${i}:${name}`); return l?.[upto(l, t)]?.[1] ?? -1; };
}

// ── 여러 매치를 합쳐 읽기. 값은 [나, 다른 사람]
export const total = (list, key) => [0, 1].map((s) => list.reduce((a, g) => a.map((v, i) => v + g.combat[s][key][i]), Array(SIZE[key]).fill(0)));
const cut = (l, size) => Array.from({ length: l.length / size }, (_, i) => l.slice(i * size, i * size + size));
// 칸마다 [나의 칸, 다른 사람의 칸]
export const tiles = (list, key, size) => { const [a, b] = total(list, key).map((l) => cut(l, size)); return a.map((x, i) => [x, b[i]]); };
// 비율(0~1)들이 모두 들어가는 눈금 [시작, 끝](%), 10 단위로 적어도 20 너비
export const scope = (l) => { if (!l.length) return [0, 100]; let a = Math.floor(Math.round(Math.min(...l) * 1000) / 100) * 10, b = Math.ceil(Math.round(Math.max(...l) * 1000) / 100) * 10; while (b - a < 20) { if (a > 0) a -= 10; if (b < 100 && b - a < 20) b += 10; } return [a, b]; };
// 값이 lo~hi 가운데 어디인지를 파랑, 초록, 빨강으로. 사이에 청록과 노랑을 넣어 중간이 탁해지지 않게 한다
const HEAT = [[58, 123, 255], [30, 178, 214], [52, 196, 104], [240, 190, 50], [240, 62, 62]];
export const heat = (v, lo, hi) => { const t = hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) * 4 : 2, i = Math.min(3, Math.floor(t)); return `rgb(${HEAT[i].map((c, k) => Math.round(c + (HEAT[i + 1][k] - c) * (t - i))).join(' ')})`; };
export const HEATS = `linear-gradient(90deg, ${HEAT.map((c) => `rgb(${c.join(' ')})`).join()})`;
export const plus = (l) => l.reduce((a, x) => a.map((v, i) => v + x[i]));
// 인원 차이마다 { label, ours: [이긴 수, 전체], others }와, 우리 인원 × 상대 인원 표 grid[우리-1][상대-1]
export function sizes(list) {
  const l = tiles(list, 'size', 2), pick = (f) => plus([[0, 0, 0, 0], ...l.map(([a, b], i) => (f(Math.floor(i / 4) - i % 4) ? [...a, ...b] : [0, 0, 0, 0]))]), rows = [['2명+ 많음', (d) => d >= 2], ['1명 많음', (d) => d === 1], ['같음', (d) => !d], ['1명 적음', (d) => d === -1], ['2명+ 적음', (d) => d <= -2]];
  return { rows: rows.map(([label, f]) => { const x = pick(f); return { label, ours: x.slice(0, 2), others: x.slice(2) }; }), grid: cut(l.map(([a]) => a), 4) };
}
// 받은 피해를 무기마다 [이름, 내가 받은 몫, 다른 사람이 받은 몫, 내가 받은 피해]. 많이 받은 순
export function sources(list) {
  const sum = [0, 1].map((s) => { const o = {}; for (const g of list) for (const [k, v] of Object.entries(g.combat[s].from)) o[k] = (o[k] ?? 0) + v; return o; }), all = sum.map((o) => Object.values(o).reduce((a, b) => a + b, 0));
  return all[0] ? Object.entries(sum[0]).map(([k, v]) => [k, v / all[0], all[1] ? (sum[1][k] ?? 0) / all[1] : null, v]).sort((a, b) => b[3] - a[3]) : [];
}
