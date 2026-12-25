// 녹화 영상과 매치를 잇는 계산. 화면도 영상 도구도 쓰지 않는다. 시각: 매치는 0.1초(t), 영상은 초(s). 둘 사이는 offset(0.1초): t = s * 10 + offset
// 바꾸기 쉬운 값은 여기 한곳에. 녹화 매칭과 킬 장면의 값은 영서가 정한 것이 아니라 추천안이다
export const SET = {
  lead: 10, tail: 5, // 킬 장면: 몇 초 전부터 몇 초 뒤까지
  pad: 10, // 교전만 남길 때 교전 앞뒤(초)
  loud: { lead: 10, tail: 5, over: 10, gap: 20, most: 8 }, // 소리 큰 순간: 앞뒤 몇 초(설정에서 고른다), 둘레 1분의 가운데 값보다 몇 dB 큰지, 서로 몇 초 떨어질지, 몇 개까지
  sync: { least: 8, share: 0.6, over: 1.25, wide: 45, room: 180 }, // 총성: 발사가 적어도 몇 번, 그중 맞은 몫, 둘째 후보보다 몇 배, 어림한 시각 앞뒤 몇 초, 긴 녹화에서 매치 앞뒤로 더 들을 초
  fps: 60, gif: { wide: 480, fps: 12, most: 20 }, only: { size: 1080, fps: 30 }, // 내보내기: 초당 장수 상한, GIF의 넓이·장수·길이(초), 지도만
  views: 4, chapter: 10, caption: 2.5, // 여러 시점의 수, 유튜브 챕터의 짧은 길이(초, 유튜브 규칙), 자막이 남는 초
};
// 설정에서 고를 수 있는 큰 소리 장면의 값. raw: localStorage.loud
export const LOUD = { lead: [5, 10, 15, 20, 30], tail: [3, 5, 10, 15, 20], over: [6, 8, 10, 12, 15] };
export function loudOf(raw) { let o = null; try { o = JSON.parse(raw ?? 'null'); } catch { /* 처음 값 */ } return Object.fromEntries(Object.entries(LOUD).map(([k, l]) => [k, l.includes(o?.[k]) ? o[k] : SET.loud[k]])); }
// ── 녹화를 시작한 때 ──
// 파일 이름의 시각(이 컴퓨터의 시간대). OBS '2026-12-24 21-03-11', 지포스 '2026.12.24 - 21.03.11.02', 스팀 'bg_578080_20261224_120311'
export function named(name) {
  const x = /(?<!\d)(20\d\d)[-._ ]?(\d\d)[-._ ]?(\d\d)[-._ T]*(\d\d)[-._ h]?(\d\d)[-._ m]?(\d\d)(?!\d{3})/.exec(name); if (!x) return null;
  const [y, mo, d, h, mi, s] = x.slice(1).map(Number); return mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59 ? null : [y, mo - 1, d, h, mi, s];
}
// 실마리마다 시작 시각을 내고, 서로 3초 안에서 가장 많이 맞는 것을 고른다. dur: 초, ended: 파일이 마지막으로 바뀐 때, born: 만든 때, made: 파일 안에 적힌 때(모두 ms)
// 저장한 때를 이름에 적는 프로그램(리플레이 버퍼, 즉시 다시보기)도 있어 길이를 뺀 것도 본다
// start: 앱이 자동으로 녹화한 것은 시작한 때를 적어 두었다
export function began({ name, dur, ended, born, made, steam, start }) {
  if (start) return { at: start, from: '자동 녹화', agree: 3, of: 3 };
  const len = dur * 1000, n = named(name), l = [];
  const add = (from, at) => { if (Number.isFinite(at) && at > 0) l.push({ from, at }); };
  add('끝난 때', ended - len); if (n) { add('이름', +new Date(...n)); add('이름', +new Date(...n) - len); if (steam) add('이름', Date.UTC(...n)); }
  add('파일 안', made); add('파일 안', made - len); add('만든 때', born);
  if (!l.length) return null;
  for (const x of l) x.agree = new Set(l.filter((y) => Math.abs(y.at - x.at) <= 3000).map((y) => y.from)).size;
  const best = l.reduce((a, b) => (b.agree > a.agree ? b : a)); return { at: best.at, from: best.from, agree: best.agree, of: new Set(l.map((x) => x.from)).size };
}
export const shared = (at, dur, from, to) => Math.max(0, Math.min(at + dur * 1000, to) - Math.max(at, from)) / 1000; // 매치와 겹치는 초

// 여러 매치가 든 긴 녹화에서 이 매치가 든 곳(영상의 초). 시각을 믿을 만할 때만 자르고, 아니면 null(전체). 다른 매치의 총소리에 맞춰지지 않게 이 안에서만 듣는다
export function part(b, dur, from, to) { if (!b || b.agree < 2) return null; const { room } = SET.sync, l = [Math.max(0, (from - b.at) / 1000 - room), Math.min(dur, (to - b.at) / 1000 + room)]; return l[1] > l[0] && l[1] - l[0] < dur - room ? l : null; }
// 자동 녹화가 가장 늦을 수 있는 초 [시작, 끝]. 로그를 every초마다 보므로 접속도 끝도 그만큼 늦게 알 수 있다
export const lateBy = (delay, every) => [Math.max(0, every - delay), every];

// ── 총성 ── hits: 소리가 갑자기 커진 정도(1초에 hz칸, 영상 from초부터), shots: 발사한 때(매치의 초)
// 발사들을 통째로 밀어 보며 커진 소리와 가장 잘 겹치는 자리를 찾는다. 답: { offset, hit: 맞은 발사, of: 견준 발사, over: 둘째 후보보다 몇 배, sure }
export function align({ hits, hz, from = 0 }, shots, guess = null) {
  const { sync } = SET, n = hits.length; if (!n || !shots.length) return null;
  // 기록이 0.1초 단위라 소리를 그만큼 번지게 해 두고 견준다
  const w = Math.round(hz * 0.12), bell = Array.from({ length: 2 * w + 1 }, (_, i) => Math.exp(-(((i - w) / (hz * 0.04)) ** 2) / 2)), soft = new Float32Array(n);
  let sum = 0; for (const v of hits) sum += v; const mean = sum / n; let dev = 0; for (const v of hits) dev += (v - mean) ** 2; dev = Math.sqrt(dev / n) || 1;
  for (let i = 0; i < n; i++) { const v = Math.min(4, (hits[i] - mean) / dev); if (v > 0.5) for (let k = -w; k <= w; k++) if (i + k >= 0 && i + k < n) soft[i + k] = Math.max(soft[i + k], v * bell[k + w]); }
  const at = shots.map((s) => Math.round(s * hz)), base = Math.round(from * hz);
  // lag: 매치 시각 - 영상 시각(칸)
  const lo = guess === null ? at[0] - base - n : Math.round((guess / 10 - sync.wide) * hz), hi = guess === null ? at.at(-1) - base : Math.round((guess / 10 + sync.wide) * hz);
  const score = new Float32Array(Math.max(0, hi - lo + 1)); let best = -1;
  for (let k = 0; k < score.length; k++) { let v = 0, c = 0; for (const s of at) { const i = s - lo - k - base; if (i >= 0 && i < n) { v += soft[i]; c++; } } score[k] = c >= Math.max(3, at.length * 0.3) ? v / Math.sqrt(c) : 0; if (best < 0 || score[k] > score[best]) best = k; }
  if (best < 0 || !score[best]) return null;
  let next = 0; for (let k = 0; k < score.length; k++) if (Math.abs(k - best) > hz) next = Math.max(next, score[k]);
  const lag = lo + best, inside = at.map((s) => s - lag - base).filter((i) => i >= 0 && i < n), hit = inside.filter((i) => soft[i] > 1).length, over = next ? score[best] / next : 99;
  return { offset: lag / hz * 10, hit, of: inside.length, over, sure: inside.length >= sync.least && hit / inside.length >= sync.share && over >= sync.over };
}
// 소리가 큰 순간(초). level: 0.1초마다의 크기(dB). skip: 이미 장면이 된 때들
export function louds(level, from = 0, skip = [], over = SET.loud.over) {
  const { gap, most } = SET.loud, n = level.length, out = [], mid = [];
  for (let i = 0; i < n; i += 100) { const l = [...level.subarray(Math.max(0, i - 300), i + 300)].sort((a, b) => a - b); mid.push(l[l.length >> 1]); } // 10초마다 둘레 1분의 가운데 값
  const rise = Float32Array.from({ length: Math.max(0, n - 4) }, (_, i) => (level[i] + level[i + 1] + level[i + 2] + level[i + 3] + level[i + 4]) / 5 - mid[Math.min(mid.length - 1, Math.round(i / 100))]);
  for (const i of [...rise.keys()].filter((k) => rise[k] >= over).sort((a, b) => rise[b] - rise[a])) {
    const s = from + i / 10; if (out.some((x) => Math.abs(x.s - s) < gap) || skip.some(([a, b]) => s >= a && s <= b)) continue;
    out.push({ s, db: Math.round(rise[i]) }); if (out.length >= most) break;
  }
  return out.sort((a, b) => a.s - b.s);
}

// 큰 소리 장면 [{ s, db, a, b }]. 앞뒤를 길게 골라 서로 겹치면 한 장면으로
export function bangs(level, from, dur, skip, { lead, tail, over }) {
  const out = [];
  for (const x of louds(level, from, skip, over)) { const a = Math.max(0, x.s - lead), b = Math.min(dur, x.s + tail), o = out.at(-1); if (o && a <= o.b) { o.b = b; o.db = Math.max(o.db, x.db); } else out.push({ ...x, a, b }); }
  return out;
}

// ── 장면 ── who: 녹화한 사람
// 내 킬. 눕힌 때가 따로 있으면 그때부터 센다. 이어진 킬은 한 장면으로. from, to: 매치 0.1초
export function kills(m, who) {
  const l = m.kills.filter((k) => k[2] === who && m.foe(k[2], k[3])).flatMap((k) => {
    const down = m.knocks.findLast((x) => x[1] === who && x[2] === k[3] && x[0] <= k[0] && !m.revives.some((r) => r[2] === k[3] && r[0] > x[0] && r[0] <= k[0])), one = (t, w, dist) => ({ t, v: k[3], w, dist });
    return down ? [one(down[0], m.cause(down[3], down[4]), down[6]), ...(k[1] === who && k[0] - down[0] > 1 ? [{ ...one(k[0], m.cause(k[4], k[5]), k[7]), end: true }] : [])] : [one(k[0], m.cause(k[4], k[5]), k[7])];
  }).sort((a, b) => a.t - b.t), out = [];
  for (const x of l) { const c = out.at(-1), from = Math.max(0, x.t - SET.lead * 10), to = x.t + SET.tail * 10; if (c && from <= c.to) { c.to = to; c.log.push(x); } else out.push({ k: 'kill', from, to, t: x.t, log: [x] }); }
  for (const c of out) c.n = new Set(c.log.map((x) => x.v)).size;
  return out;
}
// 겹치거나 닿는 구간을 합친다
export function joined(l) { const out = []; for (const [a, b] of [...l].sort((x, y) => x[0] - y[0])) { const o = out.at(-1); if (o && a <= o[1]) o[1] = Math.max(o[1], b); else out.push([a, b]); } return out; }
export const battles = (fights) => joined(fights.filter((f) => !f.small).map((f) => [f.t0 - SET.pad * 10, f.t1 + SET.pad * 10]));
// 매치 구간들을 영상의 초로. 영상 밖은 잘라 낸다
export const inFilm = (l, offset, dur) => l.map(([a, b]) => [Math.max(0, (a - offset) / 10), Math.min(dur, (b - offset) / 10)]).filter(([a, b]) => b - a > 0.2);

// ── 유튜브 챕터 ── 첫 줄은 0:00, 셋 이상, 하나가 10초 이상(유튜브 고객센터 9884579). 가까우면 킬, 교전, 자기장 차례로 남긴다. 셋이 안 되면 null
export const stamp = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (v) => String(v).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
export function chapters(m, fights, who, offset, dur) {
  const s = (t) => Math.floor((t - offset) / 10), l = [
    ...kills(m, who).map((c) => ({ s: s(c.log[0].t) - 5, p: 0, text: c.n > 1 ? `${c.n}킬` : `킬 ${c.log[0].w}${c.log[0].dist ? ` ${c.log[0].dist}m` : ''}` })),
    ...fights.filter((f) => !f.small).map((f, i) => ({ s: s(f.t0) - 5, p: 1, text: `교전 ${i + 1}` })), ...m.circles.map((c) => ({ s: s(c.t), p: 2, text: `자기장 ${c.n}` })),
  ].filter((x) => x.s >= SET.chapter && x.s <= dur - SET.chapter).sort((a, b) => a.p - b.p || a.s - b.s), out = [{ s: 0, text: '시작' }];
  for (const x of l) if (out.every((o) => Math.abs(o.s - x.s) >= SET.chapter)) out.push(x);
  return out.length < 3 ? null : out.sort((a, b) => a.s - b.s).map((x) => `${stamp(x.s)} ${x.text}`).join('\n');
}

// ── 자막 ── 내가 맞힌 것을 사람과 총마다 묶는다. text(t): 매치 그때 띄울 글
function hits(m, who) {
  const l = [];
  for (const d of m.dmg) {
    const [t, a, v, n] = d; if (a !== who || !m.foe(a, v)) continue;
    const w = m.cause(d[4], d[5]), o = l.findLast((x) => x.v === v && x.w === w && t - x.last <= SET.caption * 10), p = m.pos(a, t), q = m.pos(v, t), far = p && q ? Math.round(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)) : 0;
    if (o) { o.sum += n / 10; o.last = t; o.log.push([t, o.sum, far]); } else l.push({ v, w, last: t, sum: n / 10, log: [[t, n / 10, far]] });
  }
  const ends = [...m.knocks.filter((k) => k[1] === who && m.foe(k[1], k[2])).map((k) => [k[0], k[2], '기절']), ...m.kills.filter((k) => k[1] === who && m.foe(k[1], k[3])).map((k) => [k[0], k[3], '킬'])];
  const text = (o, t) => { const [, sum, far] = o.log.findLast((x) => x[0] <= t), end = ends.findLast((e) => e[1] === o.v && e[0] >= o.log[0][0] && e[0] <= t); return [o.w, far && `${far}m`, `딜 ${Math.round(sum)}`, end?.[2]].filter(Boolean).join('  '); };
  return { l, text };
}
export function captions(m, who) { const { l, text } = hits(m, who); return (t) => { const o = l.findLast((x) => x.log[0][0] <= t && t <= x.last + SET.caption * 10); return o ? text(o, t) : null; }; }
// 편집용 자막: 기록마다 하나 [시작, 끝, 글](매치 시각). 다음 것이 시작하면 끝내 겹치지 않게 한다
export function lines(m, who) { const { l, text } = hits(m, who); return l.map((o, i) => { const end = o.last + SET.caption * 10; return [o.log[0][0], Math.min(end, l[i + 1]?.log[0][0] ?? Infinity), text(o, end)]; }).filter(([a, b]) => b > a); }

// ── 품질 ── 유튜브가 권하는 업로드 비트레이트(Mbps, SDR, 고객센터 1722171). [세로, 30장까지, 그보다 많이]
const RATES = [[2160, 45, 68], [1440, 16, 24], [1080, 8, 12], [720, 5, 7.5], [480, 2.5, 4], [0, 1, 1.5]];
export const advised = (w, h, fps) => { const r = RATES.find(([v]) => Math.min(w, h) >= v * 0.98); return r[fps > 35 ? 2 : 1] * 1e6; };

// ── 형식과 코덱 ── 담을 수 있는 조합. saves: 같은 화질에 드는 용량을 H.264에 견준 어림(내보내는 크기를 정할 때만 쓴다)
export const CODECS = { avc: 'H.264', hevc: 'H.265', av1: 'AV1', vp9: 'VP9' }, EXTS = { mp4: ['avc', 'hevc', 'av1', 'vp9'], mkv: ['avc', 'hevc', 'av1', 'vp9'], webm: ['av1', 'vp9'], gif: [], edit: ['avc', 'hevc'] }; // edit: 편집 프로그램이 확실히 여는 것만
const SAVES = { avc: 1, hevc: 0.65, vp9: 0.65, av1: 0.55 };
// 실제로 쓸 코덱. codec: 고른 것('copy'는 원본 그대로), again: 다시 그려야 하는 모양인지, src: 원본의 코덱, can(코덱): 이 PC가 만들 수 있는지. 답이 'copy'면 다시 인코딩하지 않고, null이면 만들 수 없다
export function codecFor({ ext, codec, again, src }, can) {
  const l = EXTS[ext]; if (codec === 'copy' && !again && l.includes(src)) return 'copy';
  return [codec, src, ...Object.keys(CODECS)].find((c) => l.includes(c) && can(c)) ?? null;
}
// 다시 인코딩할 때의 비트레이트. src: 원본 { bits, codec }(없으면 지도만), want: 유튜브 권장(H.264), full: 원본의 화질을 그대로 두려는지
export const bitsFor = (codec, src, want, full) => { const own = src ? src.bits / (SAVES[src.codec] ?? 1) : Infinity; return Math.round((full ? own : Math.min(want, own)) * SAVES[codec]); };
