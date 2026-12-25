// 통계의 팀 값(화면은 growview.js): 집중 사격, 물자 분배, 탄종과 부착물 겹침. 한 매치를 작은 숫자로 줄이고(squad) 여러 매치를 합쳐 읽는다
import { NADE, THROW } from './names.js';
import { ammo, loadout } from './review.js';
import { stocked } from './combat.js';
import { bandOf, floorOf, tierOf } from './rp.js';

export const TOGETHER = [10, 30, 50]; // 함께 맞힌 것으로 보는 사이(0.1초 단위). 가운데 것이 review.js의 포커싱과 같다
export const HELD = ['연막탄', '구급·키트', '부스트', '투척'], SHARED = ['회복', '부스트', '투척', '부착물', '총·방어구', '탄약'], SLOTS = ['조준경', '총구', '손잡이', '탄창', '개머리판'];
const HOLD = [/^Item_Weapon_SmokeBomb/, /^Item_Heal_(FirstAid|MedKit)/, /^Item_Boost_/, NADE];
const GIVE = [/^Item_Heal_/, /^Item_Boost_/, THROW, /^Item_Attach_/, /^Item_(Weapon|Head|Armor|Back|BulletproofShield)_/, /^Item_Ammo_/];
const PART = [/_Upper_/, /_Muzzle_/, /_Lower_/, /_Magazine_/, /_Stock_/], SOON = 600, REACH = 5; // 1분, 5m
export const FIRED = 10; // 주력 탄을 정하는 데 필요한 발 수
const zeros = (n) => Array(n).fill(0), sum = (l) => l.reduce((a, b) => a + b, 0), most = (l) => l.reduce((a, b) => (b[1] > a[1] ? b : a));

// 물건을 내려놓은 것(트렁크에 넣은 것도)과 그것을 1분 안에 5m 안에서 주운 팀원 [때, 준 사람, 받은 사람, SHARED 번호]. 건넨 기록이 없어 어림한 것이다
export function given(m, members) {
  const mine = new Set(members), l = [...m.items, ...(m.rounds ?? [])].filter((x) => mine.has(x[1])).sort((a, b) => a[0] - b[0]), used = new Set(), out = [];
  for (const [n, d] of l.entries()) {
    if (d[3] >= 0) continue;
    for (let k = n; k < l.length && l[k][0] <= d[0] + SOON; k++) {
      const g = l[k]; if (g[3] <= 0 || g[1] === d[1] || g[2] !== d[2] || used.has(g)) continue;
      const a = m.pos(d[1], d[0]), b = m.pos(g[1], g[0]); if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > REACH) continue;
      const kind = GIVE.findIndex((re) => re.test(m.strings[d[2]])); used.add(g); if (kind >= 0) out.push([d[0], d[1], g[1], kind]); break;
    }
  }
  return out;
}

// m: 판, me: 그 사람 번호, fought: 팀 번호 → 그 팀의 교전들(fights). 짝지은 값은 [우리 팀, 다른 팀 모두]. 혼자인 팀은 뺀다
export function squad(m, me, fought) {
  const us = m.team[me], pair = (n) => [zeros(n), zeros(n)], put = (o, at, ...v) => v.forEach((y, k) => { o[at + k] += y; });
  const focus = pair(6), held = [zeros(5), zeros(5), zeros(5)], tilt = pair(HELD.length * 4), gave = pair(SHARED.length + 2), same = pair(8), parts = pair(SLOTS.length * 2), mix = [{}, {}], who = [], stock = HOLD.map((re) => stocked(m, re));
  const last = new Map(), shots = new Map(); // 사람마다 총별 발 수, 총마다 마지막으로 쏜 때
  for (const [t, i, id] of m.shots) { if (!shots.has(i)) shots.set(i, new Map()); const g = shots.get(i); g.set(id, (g.get(id) ?? 0) + 1); last.set(`${i}:${id}`, t); }
  for (const { id, members, rank } of m.teams) {
    if (members.length < 2) continue; const s = id === us ? 0 : 1, row = new Map(members.map((i) => [i, zeros(7)])); // 사람마다 [센 순간, HELD 넷, 준 것, 받은 것]
    // 교전에서 맞힌 적마다 서로 다른 팀원 둘이 맞힌 가장 짧은 사이 [맞힌 적, 1초, 3초, 5초, 3초 안에 함께 맞혀 눕힘, 나머지 가운데 눕힘]
    for (const f of fought(id)) if (!f.small && f.size > 1) {
      const by = new Map(); for (const e of f.ev) if (e.k === 'hit' && m.team[e.a] === id) { if (!by.has(e.v)) by.set(e.v, []); by.get(e.v).push(e); }
      for (const [v, l] of by) {
        const seen = new Map(); let gap = Infinity; for (const e of l) { for (const [a, t] of seen) if (a !== e.a) gap = Math.min(gap, e.t - t); seen.set(e.a, e.t); }
        const fell = f.ev.some((e) => e.k !== 'hit' && e.v === v) ? 1 : 0, both = gap <= TOGETHER[1]; put(focus[s], 0, 1, ...TOGETHER.map((x) => (gap <= x ? 1 : 0)), both ? fell : 0, both ? 0 : fell);
      }
    }
    // 2페이즈부터 새 원이 나온 순간마다 들고 있던 것. 편중은 고루 들면 0, 한 명이 다 들면 1000(한 사람에 하나꼴로 있을 때만) [편중 합, 번, 없는 사람, 사람]
    for (const c of m.circles.slice(1)) {
      const live = m.aliveIn(id, c.t); if (live.length < 2) continue; for (const i of live) row.get(i)[0]++;
      stock.forEach((of, k) => {
        const v = live.map((i) => of(i, c.t)), all = sum(v), even = 1 / live.length; live.forEach((i, n) => { row.get(i)[k + 1] += v[n]; });
        if (all >= live.length) put(tilt[s], k * 4, Math.round((Math.max(...v) / all - even) / (1 - even) * 1000), 1, v.filter((x) => !x).length, live.length);
      });
    }
    for (const [, a, b, kind] of given(m, members)) { gave[s][kind]++; row.get(a)[5]++; row.get(b)[6]++; }
    put(gave[s], SHARED.length, 1, m.rounds ? 1 : 0);
    for (const [i, r] of row) put(held[i === me ? 0 : s + 1], 0, ...r.slice(0, 5));
    // 주력 탄: 가장 많이 쏜 탄. 같은 탄을 쓴 가장 큰 무리의 사람 수마다 [팀, 순위 합]
    const fired = ammo(m, members).filter((x) => x.name !== '기타 탄'), main = new Map(members.map((i) => { const l = fired.map((x) => [x.name, x.who[i] ?? 0]); return [i, sum(l.map((x) => x[1])) >= FIRED ? most(l)[0] : null]; })), kinds = [...main.values()].filter(Boolean);
    if (members.length === 4 && kinds.length === 4) {
      const n = Object.entries(Object.groupBy(kinds, (x) => x)).map(([k, l]) => [k, l.length]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), k = n.map(([x, c]) => `${x}×${c}`).join(' ');
      put(same[s], (n[0][1] - 1) * 2, 1, rank); const o = (mix[s][k] ??= [0, 0]); o[0]++; o[1] += rank;
    }
    // 가장 많이 쏜 총에 마지막으로 달려 있던 부착물. 자리마다 [다른 팀원과 같은 것을 단 사람, 단 사람]
    const worn = members.filter((i) => shots.has(i)).map((i) => { const [id] = most([...shots.get(i)]), g = loadout(m, i, last.get(`${i}:${id}`)).guns.find((x) => x.id === m.strings[id]); return PART.map((re) => g?.parts.find((x) => re.test(x.id))?.id); });
    PART.forEach((_, k) => { const l = worn.map((x) => x[k]).filter(Boolean); if (l.length > 1) put(parts[s], k * 2, l.filter((x) => l.indexOf(x) !== l.lastIndexOf(x)).length, l.length); });
    if (!s) for (const [i, r] of row) who.push([m.players[i].a, m.name(i), main.get(i), ...r]);
  }
  const mine = m.players.filter((p) => p.t === us);
  return { focus, held, tilt, gave, same, parts, mix, who, all: [sum(mine.map((p) => p.dm)), sum(mine.map((p) => p.k)), Math.max(...mine.map((p) => p.sv))] };
}

// ── 여러 매치를 합쳐 읽기. list는 stats.js의 brief들
const add = (a, b) => a.map((v, i) => v + b[i]);
// size개씩 끊은 줄 [우리 팀, 다른 팀]
export const joined = (list, key, size) => { const [a, b] = [0, 1].map((s) => list.map((g) => g.squad[key][s]).reduce(add)); return Array.from({ length: a.length / size }, (_, i) => [a, b].map((l) => l.slice(i * size, i * size + size))); };
// HELD마다 새 원이 나온 순간 한 사람이 들고 있던 평균 [나, 팀원, 다른 팀]
export const carried = (list) => { const t = [0, 1, 2].map((s) => list.map((g) => g.squad.held[s]).reduce(add)); return HELD.map((_, k) => t.map((x) => (x[0] ? x[k + 1] / x[0] : null))); };
// 우리 팀 사람마다 { id, name, games, held: HELD마다 평균, gave, got }, 많이 한 순. 이름은 가장 최근 것. 나는 맨 앞
export function people(list, me, least = 3) {
  const by = new Map();
  for (const g of [...list].sort((a, b) => b.at - a.at)) for (const [id, name, , ...v] of g.squad.who) { const x = by.get(id) ?? { id, name, games: 0, v: zeros(7) }; by.set(id, x); x.games++; x.v = add(x.v, v); }
  return [...by.values()].filter((x) => x.id === me || x.games >= least).sort((a, b) => (b.id === me) - (a.id === me) || b.games - a.games)
    .map(({ v, ...x }) => ({ ...x, held: HELD.map((_, k) => (v[0] ? v[k + 1] / v[0] : null)), gave: v[5], got: v[6] }));
}
// 네 명의 주력 탄 조합마다 { name, n: 팀, rank: 평균 순위 }, 평균 순위가 좋은 순. least팀이 안 되면 뺀다
export function mixes(list, least = 20) {
  const by = new Map(); for (const g of list) g.squad.mix.forEach((o) => { for (const [k, v] of Object.entries(o)) { const x = by.get(k) ?? { name: k, all: [0, 0] }; by.set(k, x); x.all = add(x.all, v); } });
  return [...by.values()].filter((x) => x.all[0] >= least).map(({ all, ...x }) => ({ ...x, n: all[0], rank: all[1] / all[0] })).sort((a, b) => a.rank - b.rank);
}
// 매치 요약의 팀원들 → 매치 점수(높은 순) [{ p, pts, by: [딜량, 킬, 부활, 생존] }]. 딜량 100, 킬 1, 부활 1, 생존 10분이 1점씩. 같으면 딜량, 그것도 같으면 계정 순(앱과 봇이 같은 사람을 뽑게). 맨 앞이 MVP
export const valued = (mates) => mates.map((p) => { const by = [p.dm / 100, p.k, p.rv, p.sv / 600]; return { p, by, pts: sum(by) }; }).sort((a, b) => b.pts - a.pts || b.p.dm - a.p.dm || (a.p.a < b.p.a ? -1 : 1));
// 승급까지 남은 점수. wide: 티어(400점), 아니면 단계(100점) { next: 다음 이름, left, done: 지금 칸을 지나온 비율 }. 마스터는 null
export function climbing(rp, wide) {
  if (rp >= 3400) return null; const now = wide ? floorOf(rp)[1] : bandOf(rp), up = now + (wide ? 400 : 100);
  return { next: wide ? tierOf(up).tier : tierOf(up).sub, left: up - rp, done: Math.max(0, (rp - now) / (up - now)) };
}
