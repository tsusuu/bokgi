// 목표 BP: 지금 BP에서 목표까지 걸리는 날과 판 수. 배그 API는 보유 BP를, 크래프톤은 배점을 알려 주지 않는다(킬·딜량·순위·플레이 시간으로 정한다고만 함).
// 그래서 판마다 그 네 가지로 어림하고(guess), 지금 BP를 다시 적을 때마다 실제로 번 양에 맞춰 배율을 고친다(learn)
import { who } from './veil.js';
export const WEEKLY = 23_000; // 주간 보급으로 받는 최대 BP(pubg.com 36.1 업데이트, 2025-06-10). 그 뒤 바뀌었다는 공지는 2026-12-23까지 못 찾음
const DAY = 86_400_000, SAME = 10 * 60_000, KEEP = 30, LAST = 5, MAX = 99_999_999;
export const SPAN = 14; // 배그가 매치 목록을 주는 날
// 한 판의 BP 어림. 근거는 공개된 결과 화면 하나뿐이다: 2022-02 치킨 16킬이 순위 601, 킬 217, 명중 258(bbs.ruliweb.com 300143/55981572).
// shortcut: 시간과 순위를 반씩 나눈 것과 딜량 6에 1은 짐작이고, 그 뒤의 BP 상향(24.2)도 모른다. 실제 결과 화면이 모이면 여기를 고친다
export const guess = (g) => 14 * g.kills + g.dmg / 6 + 10 * g.sv / 60 + 300 * (g.teams > 1 && g.rank ? Math.max(0, (g.teams - g.rank) / (g.teams - 1)) ** 2 : 0);
const total = (l) => l.reduce((s, g) => s + guess(g), 0);

// log: [{ at: 적은 때, bp, weekly: 주간 보급을 받는지, n: 앞에 적은 뒤로 한 판 수, sum: 그 판들의 어림 합(모르면 null) }], 오래된 것부터. 10분 안에 다시 적으면 고쳐 쓴 것으로 본다
export function jot(log, bp, weekly, now) {
  const old = log.at(-1);
  return [...(old && now - old.at < SAME ? log.slice(0, -1) : log), { at: now, bp, weekly, n: null, sum: null }].slice(-KEEP);
}
// 받은 매치로 판 수와 어림 합을 채운다. 목록보다 오래된 칸은 전에 세어 둔 값을 그대로 둔다
export const count = (log, played, now) => log.map((x, i) => { if (!i || log[i - 1].at <= now - SPAN * DAY) return x; const l = played.filter((g) => g.at > log[i - 1].at && g.at <= x.at); return { ...x, n: l.length, sum: Math.round(total(l)) }; });
// 실제로 번 양 ÷ 어림 { k: 배율, n: 잰 판 수 }. BP가 줄어든 칸은 쓴 것이라 빼고, 주간 보급 몫은 날수만큼 덜어 낸다
export function learn(log) {
  const l = log.map((x, i) => ({ ...x, was: log[i - 1] })).filter((x) => x.was && x.sum > 0 && x.bp > x.was.bp).slice(-LAST), add = (f) => l.reduce((s, x) => s + f(x), 0);
  const k = add((x) => x.bp - x.was.bp - (x.weekly ? WEEKLY / 7 * (x.at - x.was.at) / DAY : 0)) / add((x) => x.sum);
  return k > 0 ? { k, n: add((x) => x.n) } : null;
}
// { days, games }. 버는 것이 없으면 null
export function reach({ now, aim, per, daily, weekly }) {
  const rate = per * daily + (weekly ? WEEKLY / 7 : 0);
  return rate > 0 ? { days: Math.ceil((aim - now) / rate), games: Math.ceil((aim - now) / rate * daily) } : null;
}
// PC에 남긴 것이나 백업에서 온 것 중 모양이 맞는 것만
export function tidy(o) {
  const int = (v) => Number.isInteger(v) && v >= 0 && v <= MAX, or = (v) => (int(v) ? v : null);
  const log = (Array.isArray(o?.log) ? o.log : []).filter((x) => int(x?.bp) && Number.isFinite(x.at)).map((x) => ({ at: x.at, bp: x.bp, weekly: !!x.weekly, n: or(x.n), sum: or(x.sum) })).sort((a, b) => a.at - b.at).slice(-KEEP);
  return { log, weekly: !!o?.weekly, ...(int(o?.aim) ? { aim: o.aim } : {}) };
}

let got = null; // 마지막으로 받은 매치 목록. 화면을 열 때마다 서버에 묻지 않게 10분 동안 쓴다
export function screen(at, { h, svg, seg, find, trouble }) {
  let o, gone = false, all = null, hand = null; try { o = tidy(JSON.parse(localStorage.bp)); } catch { o = tidy(null); } // all: 최근 매치, hand: 직접 고친 하루 판 수
  const keep = (x) => { Object.assign(o, x); localStorage.bp = JSON.stringify(o); draw(); }, num = (v) => v.toLocaleString('ko-KR'), name = find.self();
  const line = (label, ...kids) => h('.odds', {}, h('span', {}, label), h('.set', {}, ...kids));
  // 숫자 칸. done: 다 적었을 때(엔터, 칸을 떠날 때)
  const field = (label, hint, max, ok, done) => {
    const el = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': label, placeholder: hint, maxlength: 10 }), read = () => { const t = el.value.replace(/[\s,]/g, ''), v = Number(t); return t && ok(v) && v >= 0 && v <= max ? v : null; };
    el.oninput = () => el.setAttribute('aria-invalid', !!el.value.trim() && read() === null);
    el.onchange = () => { const v = read(); if (v !== null) done(v); };
    return { el, put(v) { if (document.activeElement !== el || read() !== null) { el.value = v == null ? '' : num(v); el.setAttribute('aria-invalid', false); } } };
  };
  const now = field('지금 BP', '보유 BP', MAX, Number.isInteger, (bp) => { const l = jot(o.log, bp, o.weekly, Date.now()); keep({ log: all ? count(l, all, Date.now()) : l }); });
  const aim = field('목표 BP', '목표 BP', MAX, Number.isInteger, (v) => keep({ aim: v })), day = field('하루 판 수', '판 수', 200, Number.isFinite, (v) => { if (v !== daily()) { hand = v; draw(); } });
  const daily = () => hand ?? (all && Math.round(all.length / SPAN * 10) / 10);
  const per = h('b'), how = h('small'), days = h('small'), bars = h('.bars'), out = h('.answer', { 'aria-live': 'polite' }), from = h('p.dim.from', { 'aria-live': 'polite' }, name ? '' : '내 전적에서 자동 새로고침을 켜면 계산');
  // 판마다 추정한 BP, 오래된 판부터 30판
  function chart(k) {
    const l = all.slice(0, 30).reverse(), v = l.map((g) => Math.round(guess(g) * k)), top = Math.max(...v), W = 564, H = 96, w = W / 30;
    bars.replaceChildren(svg('svg', { viewBox: `0 0 ${W} ${H + 18}`, role: 'img', 'aria-label': `최근 ${l.length}판의 추정 BP, ${num(Math.min(...v))}에서 ${num(top)}` },
      ...l.map((g, i) => { const y = Math.max(2, v[i] / top * H), t = svg('title', {}, `약 ${num(v[i])} BP · ${g.rank}등 ${g.kills}킬 · 딜량 ${num(g.dmg)} · ${Math.round(g.sv / 60)}분`); return svg('rect', { x: (30 - l.length + i) * w + 2, y: H - y, width: w - 4, height: y, rx: 2 }, t); }),
      svg('text', { x: 2, y: H + 15 }, `최근 ${l.length}판`), svg('text', { x: W - 2, y: H + 15, 'text-anchor': 'end' }, `최고 약 ${num(top)}`)));
  }
  function draw() {
    const bp = o.log.at(-1)?.bp, r = learn(o.log), k = r?.k ?? 1, p = all?.length ? Math.round(total(all) / all.length * k) : null, d = daily(), say = (big, ...small) => out.replaceChildren(...(big ? [h('b', {}, big)] : []), ...small.map((t) => h('small', {}, t)));
    now.put(bp); aim.put(o.aim); day.put(d); per.textContent = p ? `약 ${num(p)}` : '-'; how.textContent = !p ? '' : r ? `실제 ${r.n}판으로 맞춤` : '추정'; days.textContent = hand !== null ? '직접 입력' : all ? `최근 ${SPAN}일 ${all.length}판` : '';
    if (p) chart(k); else bars.replaceChildren();
    if (bp == null || o.aim == null) return say('', '지금 BP와 목표 BP 입력');
    if (bp >= o.aim) return say('목표 도달');
    if (!p) return say(`${num(o.aim - bp)} BP`, all ? `최근 ${SPAN}일 0판` : '');
    const x = reach({ now: bp, aim: o.aim, per: p, daily: d, weekly: o.weekly }); if (!x) return say(`약 ${num(Math.ceil((o.aim - bp) / p))}판`);
    const end = new Date(Date.now() + x.days * DAY); say(`약 ${num(x.days)}일`, `${num(x.games)}판`, x.days < 3650 ? `${end.getFullYear() === new Date().getFullYear() ? '' : `${end.getFullYear()}/`}${end.getMonth() + 1}/${end.getDate()}` : '');
  }
  async function load() {
    from.textContent = `${who(name)} 매치 불러오는 중`;
    const r = got?.name === name && Date.now() - got.at < SAME ? got.r : await find.myGames(name, () => !gone).catch((e) => (console.error(e), { failed: 0 })); if (gone || r.stopped) return;
    if (!r.played) return from.replaceChildren(...(r.wait || r.busy ? ['조회 대기, 1분 뒤 다시 열기'] : r.none ? [`${who(name)} 닉네임을 못 찾음`] : trouble('불러오기 실패', 13, r)));
    if (got?.r !== r) got = { name, at: Date.now(), r };
    from.textContent = who(name); all = r.played.toSorted((a, b) => b.at - a.at); keep({ log: count(o.log, all, Date.now()) });
  }
  at.append(h('.bp', {}, line('지금', now.el), line('목표', aim.el), line('하루', day.el, days), line('판당', per, how), bars, from, h('.odds', {}, h('span', {}, '보급'), seg('주간 보급', [[0, '안 받음'], [1, `주 ${num(WEEKLY)}`]], Number(o.weekly), (v) => keep({ weekly: !!v }))), out));
  draw(); if (name) load();
  return () => { gone = true; };
}
