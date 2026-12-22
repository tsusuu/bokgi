// 내 통계 계산(화면은 app.js). 매치마다 brief로 줄이고 total로 합친다
import { person } from './review.js';

export const BRIEF = 1; // brief가 남기는 값이 바뀌면 올린다
export function brief(m, i) {
  const p = m.players[i], x = person(m, i), item = (name) => m.strings.find((s, n) => m.names[n] === name && /^Item_Weapon_/.test(s)) ?? '';
  return { at: m.at, map: m.map, type: m.type, rank: p.r, kills: p.k, dmg: p.dm, shots: x.shots, hits: x.hits, head: x.head,
    guns: x.guns.filter((g) => g.shots || g.hits).map((g) => ({ ...g, id: item(g.name) })), ranges: x.ranges };
}
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), mean = (l, f) => (l.length ? sum(l, f) / l.length : null), rate = (a, b) => (b ? a / b : null);
// 큰 숫자이자 그래프로 고를 수 있는 것 [이름, 매치들 → 값, 보이는 꼴, 낮을수록 좋음]
const one = (v) => v.toFixed(1), whole = (v) => Math.round(v).toLocaleString('ko-KR'), per = (v) => `${(v * 100).toFixed(1)}%`;
export const NUMS = [['평균 딜량', (l) => mean(l, (g) => g.dmg), whole], ['평균 킬', (l) => mean(l, (g) => g.kills), one], ['평균 순위', (l) => mean(l.filter((g) => g.rank), (g) => g.rank), one, true],
  ['명중률', (l) => rate(sum(l, (g) => g.hits), sum(l, (g) => g.shots)), per], ['헤드샷', (l) => rate(sum(l, (g) => g.head), sum(l, (g) => g.hits)), per]];
// 총마다 합친 것, 딜량이 많은 순
export function guns(list) {
  const by = new Map();
  for (const g of list) for (const w of g.guns) {
    const x = by.get(w.name) ?? { name: w.name, id: '', games: 0, shots: 0, hits: 0, head: 0, dmg: 0, knocks: 0 };
    x.id ||= w.id; x.games++; for (const k of ['shots', 'hits', 'head', 'dmg', 'knocks']) x[k] += w[k];
    by.set(w.name, x);
  }
  return [...by.values()].sort((a, b) => b.dmg - a.dmg || b.shots - a.shots);
}
export const ranges = (list) => (list[0]?.ranges ?? []).map((r, i) => ({ label: r.label, dmg: sum(list, (g) => g.ranges[i].dmg), hits: sum(list, (g) => g.ranges[i].hits) }));
// 맵마다의 매치들, 많이 한 순
export const maps = (list) => [...Map.groupBy(list, (g) => g.map)].sort((a, b) => b[1].length - a[1].length);
// 주마다의 매치들, 오래된 주부터 [월요일, 매치들]. 하루처럼 아침 6시에 바뀐다. 안 한 주는 빠진다
export function weeks(list) {
  const monday = (t) => { const d = new Date(t - 6 * 3600_000); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
  return [...Map.groupBy(list, (g) => monday(g.at))].sort((a, b) => a[0] - b[0]);
}
