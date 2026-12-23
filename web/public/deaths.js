// 한 판에서 한 사람이 죽은 까닭. 기록으로 확인되는 상황만 붙이고 겹치면 모두 붙인다. 시간은 0.1초, 거리는 m
import { fights, realDamage } from './review.js';

// 보이는 순서가 아니라 이름만. 순서는 많이 나온 것부터
export const WHYS = { cross: '양각', third: '어나더', late: '늦은 인서클', apart: '팀원과 떨어짐', alone: '혼자 남음', burst: '순식간에 쓰러짐', far: '장거리 피격', nade: '투척', car: '차량 이동 중', early: '낙하 직후', plain: '그 외 교전', other: '그 외' };
const NADE = /Grenade|Molotov|C4|Panzer|Mortar/;
const turn = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d) * 180 / Math.PI; };

// 죽은 때가 아니라 그 죽음으로 이어진 기절 때를 본다. t: 그때, by: 눕힌 사람(자기장 등은 null), w: 쓴 것, why: WHYS의 이름표들
export function deaths(m, account) {
  const i = m.players.findIndex((p) => p.a === account); if (i < 0) return [];
  const team = m.team[i], mine = m.kills.filter((k) => k[3] === i); if (!mine.length) return [];
  const real = realDamage(m), fs = fights(m, team);
  return mine.map((k) => {
    const down = m.downs[i].findLast((d) => d[0] <= k[0] && d[1] >= k[0]), kn = down && m.knocks.find((x) => x[2] === i && x[0] === down[0]);
    const [t, a, , kind, causer] = kn ?? [k[0], k[2], i, k[4], k[5]], foe = m.foe(a, i) ? a : null, me = m.pos(i, t), way = (j, at) => { const p = m.pos(j, at); return { r: Math.atan2(p.y - me.y, p.x - me.x), d: Math.hypot(p.x - me.x, p.y - me.y) }; };
    const why = [], mate = m.mate(i, t), out = (c, p) => c && Math.hypot(p.x - c.x, p.y - c.y) > c.r, z = m.zone(t);
    // 10초 안에 맞힌 적들이 60도 넘게 벌어져 있었나. 10m 안쪽은 방향이 흔들려 뺀다
    const shot = real.filter((d) => d[2] === i && d[0] <= t && d[0] > t - 100).map((d) => ({ a: d[1], ...way(d[1], d[0]) })).filter((x) => x.d >= 10);
    if (shot.some((x) => shot.some((y) => x.a !== y.a && turn(x.r, y.r) >= 60))) why.push('cross');
    const f = foe !== null && fs.find((x) => x.t0 <= t && x.t1 >= t);
    if (f && f.third.some((o) => o.first <= t && real.some((d) => d[2] === i && m.team[d[1]] === o.team && d[0] <= t && d[0] >= f.t0))) why.push('third');
    // 자기장 피해를 받던 중이거나, 흰 원 밖에서 20초 안에 자기장이 닿을 자리
    if (m.dmg.some((d) => d[2] === i && d[0] <= t && d[0] > t - 300 && m.strings[d[4]] === 'Damage_BlueZone') || out(z?.b, me) || (out(z?.w, me) && out(m.zone(t + 200).b, me))) why.push('late');
    if (mate === null && m.teams.find((x) => x.id === team).members.length > 1) why.push('alone'); else if (mate > 80) why.push('apart');
    if (foe !== null) {
      const from = f?.t0 ?? t, hit = real.find((d) => d[2] === i && m.team[d[1]] === m.team[foe] && d[0] >= from);
      if (m.isGun([0, 0, 0, 0, kind]) && t - (hit?.[0] ?? t) <= 30 && !real.some((d) => d[1] === i && m.team[d[2]] === m.team[foe] && d[0] >= from && d[0] <= t)) why.push('burst');
      if (way(foe, t).d > 200) why.push('far');
    }
    if (NADE.test(m.strings[kind])) why.push('nade');
    if (m.ride(i, t - 10) && m.ride(i, t - 10) !== 'chute') why.push('car');
    if (t - m.landed[i] < 1200) why.push('early');
    if (!why.length) why.push(foe !== null ? 'plain' : 'other');
    return { t, by: foe === null ? null : m.name(foe), w: m.cause(kind, causer), d: foe === null ? null : Math.round(way(foe, t).d), mate: mate === null ? null : Math.round(mate), why };
  });
}
// 한 판에서 죽은 상황의 이름표들
export const whyOf = (m, account) => ({ why: [...new Set(deaths(m, account).flatMap((d) => d.why))] });
