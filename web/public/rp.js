// 점수 기준표 계산(화면은 app.js). rows: [{ mode, s: 판 시작 점수, rank, kills, assists(모르면 null), delta, foe, mine }]
export const FLOORS = [['브론즈', 1000], ['실버', 1400], ['골드', 1800], ['플래티넘', 2200], ['크리스탈', 2600], ['다이아몬드', 3000], ['마스터', 3400]];
export const RANKS = [['1등', 1, 1], ['2~3등', 2, 3], ['4~6등', 4, 6], ['7~10등', 7, 10], ['11등 아래', 11, Infinity]];

// 점수 → 단계가 시작하는 점수(100점 단위, 마스터는 하나, 브론즈 아래는 브론즈 4)
export const bandOf = (rp) => (rp >= 3400 ? 3400 : Math.max(1000, Math.floor(rp / 100) * 100));
// 점수 → { tier: '다이아몬드', sub: '다이아몬드 4' }
export function tierOf(rp) {
  const b = bandOf(rp), [t, f] = FLOORS.findLast(([, x]) => b >= x);
  return { tier: t, sub: t === '마스터' ? t : `${t} ${4 - (b - f) / 100}` };
}

// 이 성적을 이어 가면 목표까지 { n: 판 수, x: 그때 점수 }. 목표에 못 가고 멈추면 x < aim
export function climb(model, s, aim, rank, k, a) {
  let n = 0, x = s; while (x < aim && n < 999) { const d = model.at(x, rank, k, a); if (d <= 0) break; x += d; n++; }
  return { n, x };
}

const avg = (l) => (l.length ? Math.round(l.reduce((n, r) => n + r.delta, 0) / l.length) : null);
export const byRank = (rows) => RANKS.map(([, lo, hi]) => avg(rows.filter((r) => r.rank >= lo && r.rank <= hi)));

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

// 단계별 묶음(높은 단계부터)
export function bands(rows) {
  const m = new Map();
  for (const r of rows) { const b = bandOf(r.s); if (!m.has(b)) m.set(b, []); m.get(b).push(r); }
  return [...m].sort((a, b) => b[0] - a[0]).map(([band, l]) => ({ band, ...tierOf(band), rows: l }));
}

// 등락 추정. 기록을 보면 오르면 +15부터, 떨어지면 -15부터 시작하고(그 사이 값이 거의 없다) 거기에 등수·킬·어시스트·시작 점수 몫이 붙는다.
// 킬은 4, 어시스트는 3부터 더 해도 거의 같다. 등수가 낮을수록(6등까지) 킬·어시스트 몫이 크다
export const JUMP = 15;
const NEED = 60, terms = (s, rank, k, a) => { const m = Math.min(rank, 6) + 2; return [1, rank, Math.max(rank - 4, 0), Math.max(rank - 7, 0), (s - 2500) / 100, Math.min(k, TOP.kills) * m, Math.min(a, TOP.assists) * m]; };
export const TOP = { kills: 4, assists: 5 };
const dot = (x, w) => x.reduce((n, v, i) => n + v * w[i], 0);
// 연립방정식(가우스 소거)
function solve(A, y) {
  const n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let i = 0; i < n; i++) {
    const p = M.reduce((b, r, j) => (j >= i && Math.abs(r[i]) > Math.abs(M[b][i]) ? j : b), i); [M[i], M[p]] = [M[p], M[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
// 기록이 모자라면 null. 팀원 이탈처럼 크게 벗어난 판은 덜 믿는다(반복 가중 최소제곱)
export function fit(all) {
  const rows = all.filter((r) => r.assists != null); if (rows.length < NEED) return null;
  const X = rows.map((r) => terms(r.s, r.rank, r.kills, r.assists)), y = rows.map((r) => r.delta - JUMP * Math.sign(r.delta)); let w;
  for (let t = 0; t < 40; t++) {
    const g = X.map((x, i) => (w ? Math.min(1, 4 / Math.max(Math.abs(y[i] - dot(x, w)), 1e-9)) : 1));
    w = solve(X[0].map((_, a) => X[0].map((__, b) => X.reduce((n, x, i) => n + g[i] * x[a] * x[b], a === b ? 1e-3 : 0))), X[0].map((_, a) => X.reduce((n, x, i) => n + g[i] * x[a] * y[i], 0)));
  }
  const exact = (s, rank, k, a) => { const z = dot(terms(s, rank, k, a), w); return z + JUMP * (z < 0 ? -1 : 1); }, at = (...q) => Math.round(exact(...q)), off = rows.map((r) => Math.abs(at(r.s, r.rank, r.kills, r.assists) - r.delta)).sort((a, b) => a - b);
  return { at, exact, rows, per: w[4], off: off[off.length >> 1], hit: rows.filter((r) => at(r.s, r.rank, r.kills, r.assists) > 0 === r.delta > 0).length / rows.length, lo: Math.floor(Math.min(...rows.map((r) => r.s)) / 10) * 10, hi: Math.ceil(Math.max(...rows.map((r) => r.s)) / 10) * 10 };
}
// 그 칸과 같은 기록(near: 한 칸 옆까지)
export const same = (rows, rank, k, a, near = 0) => rows.filter((r) => Math.abs(r.rank - rank) <= near && Math.abs(Math.min(r.kills, TOP.kills) - k) <= near && Math.abs(Math.min(r.assists, TOP.assists) - a) <= near);

// 동 티어 비교 [이름, 판 기록의 사람 → 값, 낮을수록 좋음]. 순서는 서버의 avg와 같다
export const METRICS = [['순위', (p) => p.r, true], ['킬', (p) => p.k], ['딜량', (p) => p.dm], ['어시스트', (p) => p.as], ['기절시킴', (p) => p.kn], ['헤드샷 킬', (p) => p.hs], ['부활', (p) => p.rv], ['생존', (p) => p.sv], ['최장 킬', (p) => p.lk ?? 0]];
export const floorOf = (rp) => FLOORS.findLast(([, f]) => rp >= f) ?? FLOORS[0];
// 평균보다 10% 넘게 좋으면 1, 나쁘면 -1
export const versus = (v, avg, low) => { const d = (v - avg) * (low ? -1 : 1); return Math.abs(d) <= avg * 0.1 ? 0 : Math.sign(d); };

// ── 자동 새로고침(find.js)과 첫 화면 요약의 계산 ──
// 새 판(오래된 것부터, 10판까지). list는 새 판부터 온다. 아는 판보다 앞에 있는 것만 새 판이고, tried는 받다가 실패해 다시 해 볼 판
export function unseen(list, known, tried = new Map()) {
  const cut = list.findIndex((id) => known.includes(id));
  return list.filter((id, i) => !known.includes(id) && (cut < 0 || i < cut || tried.has(id))).slice(0, 10).reverse();
}
// 마지막으로 게임한 날과 그 전 매치. 하루는 아침 6시에 바뀐다(자정을 넘긴 판도 같은 날). 전 매치는 그날 한 종류(경쟁전·일반전)만
export const dayKey = (t) => new Date(t - 6 * 3600_000).toDateString();
export function lastDay({ rows, points }) {
  const l = rows.filter((g) => ['competitive', 'official'].includes(g.info.type) && g.info.rank).sort((a, b) => b.at - a.at), key = l.length && dayKey(l[0].at), day = l.filter((g) => dayKey(g.at) === key), kinds = day.map((g) => g.info.type), rp = points.filter((p) => dayKey(p.at) === key);
  return day.length ? { at: l[0].at, day, before: l.filter((g) => !day.includes(g) && kinds.includes(g.info.type)), rp: rp.length ? rp.reduce((n, p) => n + p.delta, 0) : null } : null;
}

// 티어 추이의 점 [{ at, rp, id? }], 오래된 것부터. log: 앱이 물을 때마다 쌓은 점수, points: 봇이 판마다 잰 점수(id가 있다). 점수가 그대로면 하나로 본다
export function trend(log, points, mode) {
  const all = new Map(log.map((p) => [p.at, p])); for (const { id, at, rp, mode: m } of points) if (m === mode) all.set(at, { at, rp, id });
  return [...all.values()].sort((a, b) => a.at - b.at).filter((p, i, l) => p.id || p.rp !== l[i - 1]?.rp);
}
