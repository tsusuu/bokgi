// 점수 기준표 계산(화면은 app.js). rows: [{ mode, s: 판 시작 점수, rank, kills, delta, foe, mine }]
export const FLOORS = [['브론즈', 1000], ['실버', 1400], ['골드', 1800], ['플래티넘', 2200], ['크리스탈', 2600], ['다이아몬드', 3000], ['마스터', 3400]];
export const KILLS = [['0킬', 0, 0], ['1~2킬', 1, 2], ['3~4킬', 3, 4], ['5킬 이상', 5, Infinity]];
export const RANKS = [['1등', 1, 1], ['2~3등', 2, 3], ['4~6등', 4, 6], ['7~10등', 7, 10], ['11등 아래', 11, Infinity]];

// 점수 → 단계가 시작하는 점수(100점 단위, 마스터는 하나, 브론즈 아래는 브론즈 4)
export const bandOf = (rp) => (rp >= 3400 ? 3400 : Math.max(1000, Math.floor(rp / 100) * 100));
// 점수 → { tier: '다이아몬드', sub: '다이아몬드 4' }
export function tierOf(rp) {
  const b = bandOf(rp), [t, f] = FLOORS.findLast(([, x]) => b >= x);
  return { tier: t, sub: t === '마스터' ? t : `${t} ${4 - (b - f) / 100}` };
}

const avg = (l) => (l.length ? Math.round(l.reduce((n, r) => n + r.delta, 0) / l.length) : null);
const pick = (rows, [, lo, hi], [, a, b] = [0, 0, Infinity]) => rows.filter((r) => r.rank >= lo && r.rank <= hi && r.kills >= a && r.kills <= b);
// 등수(줄) × 킬(칸) 평균 등락과 판 수
export const grid = (rows) => RANKS.map((rk) => KILLS.map((k) => { const l = pick(rows, rk, k); return { avg: avg(l), n: l.length }; }));
export const byRank = (rows) => RANKS.map((rk) => { const l = pick(rows, rk); return { avg: avg(l), n: l.length }; });

// '이 등수까지 오르고 그 아래는 떨어졌다'로 나눴을 때 가장 많이 맞는 등수
export function cut(l) {
  if (!l.length) return null;
  if (l.every((r) => r.delta > 0)) return { all: 'up', rank: Math.max(...l.map((r) => r.rank)), n: l.length };
  if (l.every((r) => r.delta <= 0)) return { all: 'down', rank: Math.min(...l.map((r) => r.rank)), n: l.length };
  const hit = (c) => l.filter((r) => (r.rank <= c) === (r.delta > 0)).length;
  let best = 1;
  for (let c = 2; c <= 30; c++) if (hit(c) > hit(best)) best = c;
  return { rank: best, hit: hit(best), n: l.length };
}
export const cuts = (rows) => KILLS.map((k) => ({ name: k[0], ...cut(rows.filter((r) => r.kills >= k[1] && r.kills <= k[2])) }));

// 단계별 묶음(높은 단계부터)
export function bands(rows) {
  const m = new Map();
  for (const r of rows) { const b = bandOf(r.s); if (!m.has(b)) m.set(b, []); m.get(b).push(r); }
  return [...m].sort((a, b) => b[0] - a[0]).map(([band, l]) => ({ band, ...tierOf(band), rows: l }));
}

// 처음 보여 줄 구간: 내 단계가 8판 이상이면 단계, 티어가 5판 이상이면 티어, 아니면 전체
export function start(rows, rp) {
  if (rp == null) return {};
  const b = bandOf(rp), t = tierOf(rp).tier;
  if (rows.filter((r) => bandOf(r.s) === b).length >= 8) return { tier: t, band: b };
  if (rows.filter((r) => tierOf(r.s).tier === t).length >= 5) return { tier: t };
  return {};
}
export const within = (rows, { tier, band }) => rows.filter((r) => (band != null ? bandOf(r.s) === band : !tier || tierOf(r.s).tier === tier));

// 동 티어 비교 [이름, 판 기록의 사람 → 값, 낮을수록 좋음]. 순서는 web/src/level.js의 avg와 같다
export const METRICS = [['순위', (p) => p.r, true], ['킬', (p) => p.k], ['딜량', (p) => p.dm], ['어시스트', (p) => p.as], ['기절시킴', (p) => p.kn], ['헤드샷 킬', (p) => p.hs], ['부활', (p) => p.rv], ['생존', (p) => p.sv], ['최장 킬', (p) => p.lk ?? 0]];
export const floorOf = (rp) => FLOORS.findLast(([, f]) => rp >= f) ?? FLOORS[0];
// 평균보다 10% 넘게 좋으면 1, 나쁘면 -1
export const versus = (v, avg, low) => { const d = (v - avg) * (low ? -1 : 1); return Math.abs(d) <= avg * 0.1 ? 0 : Math.sign(d); };
