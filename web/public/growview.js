// 통계의 기록·운영 탭과, 흐름·팀 탭에 더하는 카드. 계산은 growth.js와 squad.js, 화면 조각(h, card, bars 등)은 app.js가 넘겨준다
import { ACTS, BESTS, LEAST, PHASES, PLACES, RINGS, ROLL, SIDES, SPENT, STEP, STEPS, STYLE, TRIP, added, alive, byScore, calendar, contrast, crewed, ends, moving, nextBig, patched, rowsOf, shades, similar, slump, spread, stepsOf, styled, swings } from './growth.js';
import { HELD, SHARED, SLOTS, carried, joined, mixes, people } from './squad.js';
import { roundsOf, TINT } from './review.js';
import { bouts, combos, pairs } from './stats.js';
import { plus, total } from './combat.js';
import TOPS, { GAMES } from './alike.js';
import { known, who } from './veil.js';

const at = { week: 'week', year: 'n', best: 'best', versus: 'slump', patch: '', life: 'curve', gas: 'time', cross: 'me', drive: 'safe', phase: 0, alive: 4, place: 0, crew: 0, bag: 'held', mix: 'same' }; // 카드마다 보고 있는 것
// 순위 눈금의 양 끝. 값이 적거나 비슷해도 네 칸은 되게 넓혀, 작은 차이가 커 보이지 않게 한다
export function span(ranks) { let lo = Math.floor(Math.min(...ranks)), hi = Math.ceil(Math.max(...ranks)); while (hi - lo < 4) { if (lo > 1) lo--; if (hi - lo < 4) hi++; } return [lo, hi]; }
const DAYS = [...'월화수목금토일'], fixed = (v, dot = 1) => (v === null || v === undefined || Number.isNaN(v) ? '-' : v.toFixed(dot)), each = (v, n) => (n ? v / n : null), per = (v) => (v === null ? '-' : `${Math.round(v * 100)}%`);

// ui: app.js의 도우미. n: 고른 큰 숫자(NUMS의 하나), id: 계정, rows: 목록 줄 전부, tiers·board·patches: 서버가 준 것(아직이면 null)
export function grown({ h, svg, seg, card, bars, table, num, day, cols, weeks, show, mapName, tags, FIND, ago, swap, duo, own, faint, odds, name }, { n, id, rows, tiers, board, patches, kind, points }) {
  const dim = (v) => h('span.dim', {}, v), ours = (v) => h('span.ours', {}, v), film = (g, t) => () => { FIND.as({ id, name }); location.hash = t === undefined ? g : `${g}@${Math.max(0, Math.floor(t / 10) - 5)}`; };
  const pick = (label, list, k, el, again) => seg(label, list, at[k], (v) => { at[k] = v; swap(el(), again()); });
  // 단위가 다른 줄마다 두 값 [이름, 가, 나, 보이는 꼴]. 줄마다 큰 쪽이 꽉 찬다. 순위는 다른 화면처럼 좋은(작은) 쪽이 꽉 찬다
  const facing = (list, a, b) => bars(list.map(([k, x, y, text]) => { const top = Math.max(x ?? 0, y ?? 0) || 1, best = Math.min(x ?? Infinity, y ?? Infinity), size = (v) => (v === null ? 0 : k.endsWith('순위') ? best / v : v / top); return [k, [a, size(x), x === null ? '-' : text(x)], [b, size(y), y === null ? '-' : text(y)]]; }), 1);
  // 칸 색: v는 0~1
  const shade = (v) => (v === null ? '' : `background:rgb(255 210 63 / ${(.06 + Math.min(1, Math.max(0, v)) * .6).toFixed(2)})`);
  const scale = (vals, low) => { const l = vals.filter((v) => v !== null), a = Math.min(...l), b = Math.max(...l); return (v) => (v === null ? null : b === a ? .5 : low ? (b - v) / (b - a) : (v - a) / (b - a)); };
  // 꺾은선 [{ css, points: [[x 0~1, y 0~1]] }]
  const lines = (list, label) => svg('svg', { class: 'lined', viewBox: '0 0 100 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': label }, ...[25, 50, 75].map((y) => svg('line', { class: 'rule', x1: 0, x2: 100, y1: y, y2: y })), ...list.map(({ css, points }) => svg('polyline', { class: css, points: points.map(([x, y]) => `${(x * 100).toFixed(2)},${(100 - y * 100).toFixed(2)}`).join(' ') })));
  const keys = (list) => h('.keyed', {}, list.map(([css, text]) => h(`span.${css}`, {}, text)));

  // ── 흐름
  function week(l) {
    let el;
    const m = moving(l, n[1]), each = [...l].sort((a, b) => a.at - b.at).map((g) => [g, n[1]([g])]).filter(([, v]) => v !== null), some = each.length >= LEAST, view = (at.week === 'roll' && m?.length) || (at.week === 'each' && some) ? at.week : 'week', roll = view === 'roll', side = (m?.length || some) && pick('주간 그래프', [['week', '주간'], ...(m?.length ? [['roll', `${ROLL}매치 평균`]] : []), ...(some ? [['each', '매치별']] : [])], 'week', () => el, () => week(l)); let chart;
    if (view === 'each') return el = swing(l, each, side);
    if (roll) { // 점이 적으면 왼쪽부터 짧게 그린다. 한 점뿐이면 끝이 둥근 선이 점으로 보인다
      const v = m.map(([, y]) => y), low = Math.min(...v), high = Math.max(...v), gap = high - low, y = (x) => (gap ? .06 + .88 * (n[3] ? high - x : x - low) / gap : .5), points = v.map((x, i) => [.01 + .98 * i / Math.max(9, v.length - 1), y(x)]);
      chart = [h('.span', {}, h('b', {}, n[2](n[3] ? low : high)), lines([{ css: 'me', points: points.length > 1 ? points : [...points, ...points] }], `${ROLL}매치 평균 ${n[2](v[0])}에서 ${n[2](v.at(-1))}`), gap > 0 && h('b', {}, n[2](n[3] ? high : low))), h('.ends', {}, h('span', {}, day(m[0][0])), h('b', {}, `지금 ${n[2](v.at(-1))}`), m.length > 1 && h('span', {}, day(m.at(-1)[0])))];
    }
    else chart = cols(weeks(l).slice(-12).map(([t, x]) => [day(t), x]), n);
    el = card('week', `${roll ? '최근' : '주간'} ${n[0]}`, null, h('div', {}, chart), null, side); return el;
  }
  // 매치마다 점 하나. 띠는 가운데 절반, 흰 점은 평소 범위 밖
  function swing(l, each, side) {
    const s = spread(each.map((x) => x[1])), last = each.slice(-60), v = last.map((x) => x[1]), low = Math.min(...v, s.low), high = Math.max(...v, s.high), y = (x) => 94 - 88 * (n[3] ? high - x : x - low) / (high - low || 1), dot = (i, x) => `M${(1 + i / Math.max(1, v.length - 1) * 98).toFixed(2)},${y(x).toFixed(2)}h0`, out = (x) => x < s.far[0] || x > s.far[1], [a, b] = [y(s.low), y(s.high)].sort((p, q) => p - q);
    const chart = h('.span', {}, h('b', {}, n[2](n[3] ? low : high)), svg('svg', { class: 'lined swing', viewBox: '0 0 100 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': `가운데 절반 ${n[2](s.low)}~${n[2](s.high)}, 변동 ${per(s.cv)}` }, svg('rect', { x: 0, width: 100, y: a, height: Math.max(1, b - a) }), svg('line', { class: 'rule', x1: 0, x2: 100, y1: y(s.mid), y2: y(s.mid) }), svg('path', { class: 'dots', d: v.map((x, i) => (out(x) ? '' : dot(i, x))).join('') }), svg('path', { class: 'dots out', d: v.map((x, i) => (out(x) ? dot(i, x) : '')).join('') })), h('b', {}, n[2](n[3] ? high : low)));
    return card('week', `매치별 ${n[0].replace('평균 ', '')}`, `변동 ${per(s.cv)}`, h('div', {}, chart, h('.ends', {}, h('span', {}, day(last[0][0].at)), h('b', {}, `가운데 절반 ${n[2](s.low)}~${n[2](s.high)}`), h('span', {}, day(last.at(-1)[0].at)))),
      [table(['지표', '평균', '표준편차', '변동', `최근 ${LEAST}매치`], swings(l).map((x) => [x.name, x.text(x.all.mean), x.text(x.all.sd), ours(per(x.all.cv)), dim(x.now ? per(x.now.cv) : '-')]))], side);
  }
  // 플레이 달력: 새 주부터 넣고 오른쪽에서 왼쪽으로 놓아, 좁으면 오래된 주가 다음 줄로 밀려 가려진다(.year)
  function plays(l) {
    let el; const c = calendar(l), avg = (x) => x.reduce((a, g) => a + g.dmg, 0) / x.length, f = at.year === 'dmg' ? avg : (x) => x.length, tone = shades(c.flatMap(([, d]) => d.filter((x) => x?.length)).map(f)), told = h('span');
    const say = (t, x) => `${new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })} · ${x.length ? `${x.length}매치 · 평균 딜량 ${Math.round(avg(x))}` : '매치 없음'}`, key = (t) => { const d = new Date(t); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-'); };
    const box = (t, x) => { if (!x) return h('i.later'); const text = say(t, x), on = () => { told.textContent = text; }; return x.length ? h(`a.t${tone(f(x))}`, { href: `#day/${encodeURIComponent(name)}/${key(t)}`, tabindex: -1, 'aria-label': text, onmouseenter: on, onfocus: on }) : h('i', { onmouseenter: on }); };
    const weeks = c.map(([t, days], w) => h('div', {}, h('small', {}, w < 52 && w && new Date(t).getMonth() !== new Date(c[w - 1][0]).getMonth() ? `${new Date(t).getMonth() + 1}월` : ''), days.map((x, d) => { const at = new Date(t); at.setDate(at.getDate() + d); return box(at.getTime(), x); }))).reverse();
    const grid = h('.year', { role: 'group', 'aria-label': '최근 1년', onmouseleave: () => { told.textContent = ''; }, onkeydown: (e) => { // 화살표로 매치가 있는 날 사이를 옮긴다
      const step = { ArrowLeft: 7, ArrowRight: -7, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!step) return; e.preventDefault();
      const all = weeks.flatMap((w) => [...w.children].slice(1).reverse()), top = weeks[0].offsetTop; let i = all.indexOf(e.target); const go = (by) => { let k = i + by; while (all[k] && all[k].tagName !== 'A') k += by; return all[k]; };
      const to = go(step) ?? go(Math.sign(step)); if (to && to.parentElement.offsetTop === top) { e.target.tabIndex = -1; to.tabIndex = 0; to.focus({ preventScroll: true }); }
    } }, weeks); const first = grid.querySelector('a'); if (first) first.tabIndex = 0;
    el = card('plays', '플레이 달력', null, h('.yearly', {}, h('.names', { 'aria-hidden': 'true' }, [...DAYS].map((d, i) => h('span', {}, i % 2 || i > 4 ? '' : d))), grid, h('.foot', {}, told, h('span.tones', {}, '적음', [0, 1, 2, 3, 4].map((i) => h(`i.t${i}`)), '많음'))), null, pick('달력 색', [['n', '매치 수'], ['dmg', '평균 딜량']], 'year', () => el, () => plays(l))); return el;
  }

  // ── 기록
  function best(l) {
    let el;
    const got = FIND.bests(id) ?? {}, played = rows.filter((g) => !kind || g.info.type === kind), totals = [['매치', played.length], ['킬', played.reduce((a, g) => a + g.info.kills, 0)], ['치킨', played.filter((g) => g.info.rank === 1).length]];
    const side = pick('최고 기록과 통산', [['best', '최고 기록'], ['all', '통산']], 'best', () => el, () => best(l));
    const chart = at.best === 'all' ? bars(totals.map(([k, v]) => { const to = nextBig(v); return [k, ['', v / to, [num(v), h('small', {}, `${num(to)}까지 ${num(to - v)}`)]]]; }), 1)
      : h('.rows.bests', {}, Object.entries(BESTS).filter(([k]) => got[k]).map(([k, [label, , unit]]) => { const [v, game, t, map] = got[k]; return h('button.caught', { onclick: film(game) }, h('b', {}, label), h('span', {}, `${num(v)}${unit}`), h('small', {}, `${mapName(map)} · ${day(t)}`)); }));
    el = card('best', at.best === 'all' ? '통산' : '최고 기록', at.best === 'all' && '이 PC에 남은 매치', chart, null, side); return el;
  }
  // 지표 비교: 두 무리의 매치에서 가장 다른 것
  function versus(l) {
    const side = pick('지표 비교', [['slump', '최근 하락'], ['patch', '패치 전후'], ['line', '최고 매치'], ['ends', '상위·조기']], 'versus', () => el, () => versus(l));
    const make = (a, b, names, most, extra, pre, of = (x) => x) => {
      const all = a.length && b.length ? of(contrast(a, b, at.versus === 'ends')).sort((x, y) => Math.abs(y.z) - Math.abs(x.z)) : [], top = all.slice(0, most), tone = (x) => (x.dir && Math.abs(x.z) >= 2 ? (x.z * x.dir > 0 ? 'good' : 'foe') : '');
      return [pre, top.length ? facing(top.map((x) => [x.name, x.a, x.b, x.text]), ...names) : h('p.none', {}, a.length && b.length ? '없음' : `${names[0]} ${a.length}매치 · ${names[1]} ${b.length}매치`), [all.length > 0 && table(['', `${names[0]} (${a.length})`, `${names[1]} (${b.length})`], all.map((x) => [x.name, h(`span${tone(x) && `.${tone(x)}`}`, {}, x.text(x.a)), dim(x.text(x.b))])), extra]];
    };
    const view = { slump() { const s = slump(l); return s ? make(s.now, s.best, ['최근', '좋을 때'], 3, null, null, (x) => x.filter((v) => v.dir && v.z * v.dir < 0)) : [null, h('p.none', {}, `${l.length}/20매치`), null]; },
      patch() {
        const list = patched(l, patches ?? {}).slice(0, 4), p = list.find((x) => x.name === at.patch) ?? list.find((x) => x.before.length && x.after.length) ?? list[0], guns = (x) => { const by = {}; for (const g of x) for (const w of g.guns) { const o = (by[w.name] ??= { dmg: 0, sure: 0, shots: 0 }); o.dmg += w.dmg; if (w.shots !== null) { o.shots += w.shots; o.sure += w.hits; } } return by; }, a = guns(p.after), b = guns(p.before), cell = (o, k) => (k ? odds([o?.sure ?? 0, o?.shots ?? 0]) : num(o?.dmg ?? 0)), avg = (o, x) => (x.length ? num((o?.dmg ?? 0) / x.length) : '-');
        const arms = Object.keys({ ...a, ...b }).sort((x, y) => (a[y]?.dmg ?? 0) + (b[y]?.dmg ?? 0) - (a[x]?.dmg ?? 0) - (b[x]?.dmg ?? 0)).slice(0, 10);
        return make(p.after, p.before, ['뒤', '앞'], 5, p.before.length > 0 && p.after.length > 0 && table(['무기', '매치당 딜량 · 뒤', '앞', '명중률 · 뒤', '앞'], arms.map((k) => [k, ours(avg(a[k], p.after)), dim(avg(b[k], p.before)), cell(a[k], 1), cell(b[k], 1)])), h('.picked', {}, seg('패치', list.map((x) => [x.name, `${x.name} · ${day(x.at)}`]), p.name, (v) => { at.patch = v; const next = versus(l); el.replaceWith(next); next.querySelector('.picked [aria-pressed=true]').focus(); })));
      },
      line() {
        const top = byScore(l), kept = FIND.lines(id), picked = (kept ?? top.slice(0, 3).map((g) => g.id)).filter((x) => l.some((g) => g.id === x)), rest = [...l].sort((a, b) => b.at - a.at).filter((g) => !picked.includes(g.id)).slice(0, 20), list = [...top.filter((g) => picked.includes(g.id)), ...top.filter((g) => !picked.includes(g.id))].slice(0, 10);
        const flip = (g) => h('button.btn', { 'data-g': g.id, 'aria-pressed': picked.includes(g.id), disabled: !picked.includes(g.id) && picked.length >= 3, onclick: () => { FIND.keepLines(id, picked.includes(g.id) ? picked.filter((x) => x !== g.id) : [...picked, g.id]); const next = versus(l); el.replaceWith(next); next.querySelector(`[data-g="${g.id}"]`)?.focus(); } }, '기준');
        return make(rest, l.filter((g) => picked.includes(g.id)), ['최근', '기준'], 5, table(['매치', '순위', '킬', '딜량', ''], list.map((g) => [`${mapName(g.map)} · ${day(g.at)}`, `${g.rank}등`, g.kills, num(g.dmg), flip(g)])));
      },
      ends() { const [a, b] = ends(l); return make(a, b, ['상위', '조기'], 5); } }[at.versus]();
    const el = card('versus', '지표 비교', null, h('div', {}, view[0], view[1]), view[2] && view[2].some(Boolean) ? view[2] : null, side); el.classList.add('broad'); return el;
  }
  function style(l) {
    const s = styled(l), R = 78, spot = (i, v, r = R) => { const a = (i / 9 - .25) * 2 * Math.PI + Math.PI / 9; return [100 + Math.cos(a) * r * v, 100 + Math.sin(a) * r * v]; }, ring = (v) => STYLE.map((_, i) => spot(i, v).map((x) => x.toFixed(1)).join()).join(' ');
    const radar = svg('svg', { class: 'radar', viewBox: '-36 0 272 200', role: 'img', 'aria-label': STYLE.map((k, i) => `${k} ${Math.round(s.avg[i])}`).join(', ') }, ...[1, .5].map((v) => svg('polygon', { class: v === .5 ? 'half' : 'edge', points: ring(v) })), svg('polygon', { class: 'me', points: s.avg.map((v, i) => spot(i, v / 100).map((x) => x.toFixed(1)).join()).join(' ') }), ...STYLE.map((k, i) => { const [x, y] = spot(i, 1, R + 12); return svg('text', { x, y: y + 3, 'text-anchor': Math.abs(x - 100) < 12 ? 'middle' : x > 100 ? 'start' : 'end' }, k); }));
    const near = kind === 'official' ? [] : similar(board ?? [], l.filter((g) => g.type === 'competitive'));
    return card('style', '플레이 성향', null, h('.styled', {}, radar, bars(SIDES.map((k, i) => [k, ['', s.sides[i], [Math.round(s.sides[i]), h('small', {}, `${s.days[i]}매치`)]]]), 100)),
      [table(['', '위치(0~100)'], STYLE.map((k, i) => [k, Math.round(s.avg[i])])), near.length > 0 && table(['비슷한 상위 500위', '순위', '평균 딜량', '매치당 킬', '치킨'], near.map((x) => [h('a', { href: `#p/${encodeURIComponent(x.name)}` }, known(x.name)), x.rank, num(x.dmg), fixed(x.kills), per(x.win)]))]);
  }

  // ── 운영
  function life(l) {
    let el;
    const side = pick('한 매치의 시간', [['curve', '생존'], ['crew', '인원'], ['spent', '시간'], ['trip', '이동']], 'life', () => el, () => life(l)); let chart, sheet;
    if (at.life !== 'curve' && at.life !== 'spent') { const [title, note, view, more] = { crew: crews, trip: trips }[at.life](l); el = card('life', title, note, view, more, side); return el; }
    if (at.life === 'curve') {
      const mode = tiers?.mode ?? l.find((g) => g.type === 'competitive')?.mode, same = kind !== 'official' && tiers?.rp !== undefined && tiers.base.find((b) => b.mode === mode && b.floor === Math.min(3400, Math.max(1000, Math.floor((tiers.rp - 1000) / 400) * 400 + 1000)) && b.curve && b.n >= 20), me = alive(stepsOf(l)), them = alive(l.reduce((a, g) => a.map((v, i) => v + g.grow.curve[i]), Array(STEPS).fill(0))), tier = same ? alive(same.curve) : null, line = (v) => v.map((y, i) => [i / (STEPS - 1), y]);
      chart = h('div', {}, keys([['me', '나'], ['them', '같은 매치'], ...(tier ? [['peer', '같은 티어']] : [])]), lines([{ css: 'them', points: line(them) }, ...(tier ? [{ css: 'peer', points: line(tier) }] : []), { css: 'me', points: line(me) }], me.map((v, i) => `${i * 2}분 ${per(v)}`).filter((_, i) => i % 5 === 0).join(', ')), clock());
      sheet = table(['시간', '나', '같은 매치', ...(tier ? ['같은 티어'] : [])], me.map((v, i) => [`${i * STEP / 60}분`, ours(per(v)), dim(per(them[i])), ...(tier ? [per(tier[i])] : [])]).slice(1));
    } else {
      const [a, b] = added(l, 'spent'), of = (x) => x.slice(0, 5).reduce((p, q) => p + q, 0); chart = bars(SPENT.map((k, i) => duo(k, [a[i], of(a)], [b[i], of(b)], '나', '다른 사람').map((x, j) => (j ? [x[0], x[1], x[2] === '-' ? '-' : per(x[1])] : x))));
      sheet = [table(['', '매치당 · 나', '다른 사람'], SPENT.map((k, i) => [k, ours(`${fixed(each(a[i], a[5] * 60))}분`), dim(`${fixed(each(b[i], b[5] * 60))}분`)]))];
    }
    el = card('life', at.life === 'curve' ? '생존 곡선' : '시간 사용', at.life === 'curve' ? '남아 있던 비율' : '추정', chart, sheet, side); return el;
  }
  const along = (v) => v.map((y, i) => [i / (STEPS - 1), y]);
  // 팀원이 처음 줄어든 때까지. 인원이 여럿이면 고른다. 듀오는 두 명 기준, 솔로는 뺀다
  function crews(l) {
    const sizes = [4, 3, 2].filter((k) => l.some((g) => g.grow.crew.ours.length === k)); if (!sizes.length) return ['팀 생존 인원', null, h('p.none', {}, '없음'), null];
    const count = (k) => l.filter((g) => g.grow.crew.ours.length === k).length, size = sizes.includes(at.crew) ? at.crew : sizes.reduce((a, b) => (count(b) > count(a) ? b : a)), { n: games, teams, rows: [[us, them], ...rest] } = crewed(l, size), names = [`${size}명`, ...rest.map((_, i) => `${size - 1 - i}명 이상`)], all = [[us, them], ...rest];
    return ['팀 생존 인원', `${games}매치`, h('div', {}, sizes.length > 1 && h('.picked', {}, h('span', {}, '인원'), seg('팀 인원', sizes.map((k) => [k, `${k}명`]), size, (v) => { at.crew = v; const old = document.querySelector('[aria-label="팀 인원"]').closest('.statbox'), next = life(l); old.replaceWith(next); next.querySelector('.picked [aria-pressed=true]').focus(); })),
      keys([['me', `우리 팀 ${size}명 유지`], ...(them ? [['them', '다른 팀']] : [])]), lines([...(them ? [{ css: 'them', points: along(them.slice(0, STEPS)) }] : []), { css: 'me', points: along(us.slice(0, STEPS)) }], us.map((v, i) => `${i * 2}분 ${per(v)}`).filter((_, i) => i % 5 === 0).join(', ')), clock()),
      [table(['시간', ...names.flatMap((k) => [`${k} · 우리 팀`, '다른 팀'])], us.slice(1).map((_, i) => [i + 1 === STEPS ? '끝까지' : `${(i + 1) * STEP / 60}분`, ...all.flatMap(([a, b]) => [ours(per(a[i + 1])), dim(b ? per(b[i + 1]) : '-')])])), h('p.dim', {}, `다른 팀 ${num(teams)}팀`)]];
  }
  const clock = () => h('.ends', {}, [0, 10, 20, 30].map((t) => h('span', { style: `left:${t * 60 / STEP / (STEPS - 1) * 100}%` }, `${t}분`)));
  // 이동 구간의 비용. 걸은 것과 탄 것을 1km마다로 견준다
  function trips(l) {
    const cells = added(l, 'trip').map((x) => rowsOf(x, TRIP)), way = (s, k) => plus(cells[s].filter((_, i) => i % 2 === k)), at = (s, p) => plus(cells[s].slice(p * 2, p * 2 + 2)), km = (x, i) => each(x[i], x[1] / 1000), two = [0, 1].map((k) => [way(0, k), way(1, k)]), text = (v) => (v === null ? '-' : fixed(v)); if (!two.some(([a]) => a[0])) return ['이동 비용', '추정', h('p.none', {}, '없음'), null];
    const line = (k, a, b) => [k, `${fixed(a[1] / 1000 / l.length)}km`, ours(text(km(a, 2))), dim(text(km(b, 2))), ours(text(km(a, 3))), dim(text(km(b, 3))), ours(fixed(km(a, 4), 2)), dim(fixed(km(b, 4), 2))];
    return ['이동 비용', '1km마다, 추정', facing(['도보', '차량'].flatMap((k, i) => [[`${k} · 잃은 체력`, km(two[i][0], 2), km(two[i][1], 2), fixed], [`${k} · 회복템`, km(two[i][0], 4), km(two[i][1], 4), (v) => `${fixed(v, 2)}개`]]), '나', '다른 사람'),
      [table(['', '매치당 거리', '잃은 체력 · 나', '다른 사람', '그중 자기장 · 나', '다른 사람', '회복템 · 나', '다른 사람'], [...two.map(([a, b], i) => line(['도보', '차량'][i], a, b)), ...Array.from({ length: PHASES }, (_, p) => line(`${p + 1}${p === PHASES - 1 ? '+' : ''}페이즈`, at(0, p), at(1, p)))])]];
  }
  function gas(l) {
    const side = pick('자기장', [['time', '밖'], ['dmg', '피해'], ['ring', '자리'], ['jump', '튕긴 원']], 'gas', () => el, () => gas(l)), [a, b] = added(l, 'out').map((x) => rowsOf(x, 3)); let chart, sheet, note = null;
    if (at.gas === 'time' || at.gas === 'dmg') {
      const k = at.gas === 'time' ? 0 : 1, v = a.map((x, i) => [each(x[k], x[2]), each(b[i][k], b[i][2])]), top = Math.max(...v.flat(), 1e-9), sums = (x, k) => x.reduce((p, q) => p + q[k], 0); note = `매치당 ${fixed(sums(a, k) / l.length, k ? 1 : 0)}${k ? '' : '초'}`;
      chart = h('.weeks.two', {}, v.map(([x, y], i) => h('div', { title: `다른 사람 ${fixed(y, k ? 1 : 0)}` }, h('b', {}, fixed(x, k ? 1 : 0)), h('i', { style: `--v:${(x ?? 0) / top * 100}%;--w:${(y ?? 0) / top * 100}%` }), h('small', {}, i === PHASES - 1 ? `${i + 1}+` : i + 1))));
      sheet = [table(['페이즈', '매치', '밖(초) · 나', '다른 사람', '피해 · 나', '다른 사람'], a.map((x, i) => [i === PHASES - 1 ? `${i + 1}+` : i + 1, x[2], ...[0, 1].flatMap((k) => [ours(fixed(each(x[k], x[2]))), dim(fixed(each(b[i][k], b[i][2])))])]))];
    } else if (at.gas === 'ring') {
      const [p, q] = added(l, 'ring').map((x) => rowsOf(x, 2)), avg = (x) => each(x[0], x[1]), all = [...p, ...q].map(avg).filter((v) => v !== null), low = Math.min(...all); note = '평균 순위';
      chart = bars(RINGS.map((k, i) => [k, ['우리 팀', avg(p[i]) && low / avg(p[i]), [fixed(avg(p[i])), h('small', {}, `${p[i][1]}매치`)]], ['다른 팀', avg(q[i]) && low / avg(q[i]), fixed(avg(q[i]))]]), 1); sheet = [table(['', '우리 팀', '매치', '다른 팀', '팀'], RINGS.map((k, i) => [k, ours(fixed(avg(p[i]))), p[i][1], dim(fixed(avg(q[i]))), num(q[i][1])]))];
    } else {
      const [p, q] = added(l, 'jump').map((x) => rowsOf(x, 5)), rows = [['원 진입', (x) => each(x[1], x[0]), per], ['진입까지', (x) => each(x[2], x[1]), (v) => `${Math.round(v)}초`], ['다음 원까지 생존', (x) => each(x[3], x[0]), per], ['평균 순위', (x) => each(x[4], x[0]), fixed]], text = (v, f) => (v === null ? '-' : f(v)); note = `${p[0][0]}번`;
      chart = p[0][0] ? facing(rows.map(([k, f, t]) => [k, f(p[0]), f(q[0]), t]), '나', '다른 사람') : h('p.none', {}, '없음'); sheet = [table(['', '튕긴 원 · 나', '다른 사람', '다른 원 밖 · 나', '다른 사람'], [['번', p[0][0], num(q[0][0]), p[1][0], num(q[1][0])], ...rows.map(([k, f, t]) => [k, ours(text(f(p[0]), t)), dim(text(f(q[0]), t)), ours(text(f(p[1]), t)), dim(text(f(q[1]), t))])])];
    }
    const el = card('gas', '자기장', note, chart, sheet, side); return el;
  }
  function cross(l) {
    const s = at.cross === 'me' ? 0 : 1, maps = [...Map.groupBy(l, (g) => g.map)].sort((a, b) => b[1].length - a[1].length), line = (k, x) => { const r = rowsOf(added(x, 'fate')[s], 2); return h('tr', {}, h('th', {}, k), r.map(([n, d], i) => { const v = n ? Math.max(0, 1 - d / n) : null; return h(`td${n ? '' : '.none'}`, { style: shade(v), title: n ? `${k} ${i + 1}페이즈 · ${n}번 중 ${n - d}번 생존` : null }, n ? [per(v), h('small', {}, num(n))] : ''); })); };
    const el = card('cross', '맵 × 페이즈 생존', '작은 수는 매치', h('.sheet', {}, h('table.heats.land', {}, h('tr', {}, h('th'), Array.from({ length: PHASES }, (_, i) => h('th', {}, i === PHASES - 1 ? `${i + 1}+` : i + 1))), maps.length > 1 && line('전체', l), maps.map(([m, x]) => line(mapName(m), x)))), null, pick('맵과 페이즈', [['me', '나'], ['them', '다른 사람']], 'cross', () => el, () => cross(l))); el.classList.add('broad'); return el;
  }
  // 새 흰 원이 나온 순간. 같은 상황의 고티어(alike.js)와 1분 안에 한 일
  function alike(l) {
    const mine = l.filter((g) => g.mode === 'squad').flatMap((g) => g.grow.scenes.map((x) => ({ g, t: x[0], n: x[1], alive: x[2], place: x[3], act: x[4], ok: x[5] }))); if (!mine.length) return null;
    if (!at.phase) { const [k] = [...Map.groupBy(mine, (x) => `${x.n},${x.alive},${x.place}`)].sort((a, b) => b[1].length - a[1].length)[0]; [at.phase, at.alive, at.place] = k.split(',').map(Number); }
    const here = mine.filter((x) => x.n === at.phase && x.alive === at.alive && x.place === at.place), tops = rowsOf(TOPS[`${at.phase},${at.alive},${at.place}`] ?? Array(8).fill(0), 2), all = tops.reduce((a, x) => a + x[0], 0), by = ACTS.map((_, k) => here.filter((x) => x.act === k)), lived = (x) => [x.filter((y) => y.ok).length, x.length];
    const choose = (k, label, list) => h('.picked', {}, h('span', {}, label), seg(label, list, at[k], (v) => { at[k] = v; const next = alike(l); el.replaceWith(next); next.querySelector(`[aria-label="${label}"] [aria-pressed=true]`).focus(); }));
    const el = card('alike', '같은 상황의 고티어', `고티어 ${num(GAMES)}매치`, h('div', {}, choose('phase', '페이즈', [2, 3, 4, 5, 6, 7].map((k) => [k, k])), choose('alive', '생존', [4, 3, 2, 1].map((k) => [k, `${k}명`])), choose('place', '자리', PLACES.map((k, i) => [i, k])), all < 20 ? h('p.none', {}, `고티어 ${all}번`) : bars(ACTS.map((k, i) => [k, here.length ? ['나', by[i].length / here.length, odds([by[i].length, here.length])] : ['나', 0, '-'], ['고티어', tops[i][0] / all, per(tops[i][0] / all)]]), 1)),
      [table(['1분 안', '다음 원 생존 · 나', '고티어'], ACTS.map((k, i) => [k, own(lived(by[i])), tops[i][0] >= 20 ? odds([tops[i][1], tops[i][0]]) : dim(`${tops[i][0]}번`)])), here.length > 0 && h('.rows', {}, [...here].sort((a, b) => b.g.at - a.g.at).slice(0, 10).map((x) => h('button.caught', { onclick: film(x.g.id, x.t) }, h('b', {}, ACTS[x.act]), h(x.ok ? 'span.lived' : 'span', {}, x.ok ? '생존' : '탈락'), h('small', {}, `${mapName(x.g.map)} · ${ago(x.g.at)}`))))]); el.classList.add('broad'); return el;
  }

  // ── 팀. 기록에 차의 번호가 없어, 동시에 운전석에 앉은 팀원 수로 차의 수를 안다
  function drive(l) {
    const [a, b] = added(l, 'cars').map((x) => rowsOf(x, 3)), names = ['한 대', '여러 대'], all = (x) => x[0][0] + x[1][0]; if (!all(a)) return null;
    const views = { safe: ['전원 생존', (x) => [x[1], x[0]]], wipe: ['1분 안 전멸', (x) => [x[2], x[0]]], part: ['비율', (x, y) => [x[0], all(y)]] }, f = views[at.drive][1];
    const el = card('drive', '차량 이동', '추정', bars(names.map((k, i) => duo(k, f(a[i], a), f(b[i], b))), 1), [table(['', ...names.flatMap((k) => [`${k} · 우리 팀`, '다른 팀'])], Object.values(views).map(([k, f]) => [k, ...[0, 1].flatMap((i) => [own(f(a[i], a)), faint(f(b[i], b))])]))],
      pick('차량 이동', Object.entries(views).map(([k, [v]]) => [k, v]), 'drive', () => el, () => drive(l))); return el;
  }
  // 고른 두 팀(나와 그 팀원이 똑같은 매치). 고르기 전에는 가장 많이 한 두 팀
  function rival(l) {
    const key = (x) => x.who.map(([a]) => a).sort().join(), every = combos(l, points, 1).sort((a, b) => b.games.length - a.games.length), kept = FIND.squads(id) ?? [], list = every.filter((x) => x.games.length >= 3 || kept.includes(key(x))); if (list.length < 2) return null;
    const a = list.find((x) => key(x) === kept[0]) ?? list.find((x) => key(x) !== kept[1]), b = list.find((x) => key(x) === kept[1] && x !== a) ?? list.find((x) => x !== a), two = [a, b], names = (x) => x.who.map(([a, k]) => who(k, a)).join(', ');
    const choose = (i) => h('label', {}, h('b', {}, 'AB'[i]), h('select', { 'aria-label': `${'AB'[i]} 팀`, onchange: (e) => { const to = two.map(key); to[i] = e.target.value; FIND.keepSquads(id, to); const next = rival(l); el.replaceWith(next); next.querySelectorAll('select')[i].focus(); } }, list.map((x) => h('option', { value: key(x), selected: x === two[i], disabled: x === two[1 - i] }, `${names(x)} (${x.games.length}매치)`))));
    const avg = (f) => (x) => x.games.reduce((v, g) => v + f(g), 0) / x.games.length, part = (f) => (x) => { const [p, q] = f(x.games); return q ? p / q : null; }, first = (g) => { const [lost, won] = bouts(g)[0].ours; return [won[1], won[1] + lost[1]]; };
    const facts = [['평균 순위', (x) => x.rank, fixed, 1], ['치킨 비율', (x) => x.wins / x.games.length, per], ['팀 딜량', avg((g) => g.squad.all[0]), num], ['팀 킬', avg((g) => g.squad.all[1]), fixed], ['교전 승률', part((g) => plus(bouts(g)[0].ours)), per], ['3초 안 집중', part((g) => { const [[x]] = joined(g, 'focus', 6); return [x[2], x[0]]; }), per], ['팀 생존', avg((g) => g.squad.all[2] / 60), (v) => `${fixed(v)}분`]];
    const more = [['선공', part(first), per], ['10초 안 복수', part((g) => total(g, 'trade')[0]), per], ['팀원 부활', part((g) => plus(pairs(g, 'down')[0])), per], ['4팀 남았을 때 승률', part((g) => plus(pairs(g, 'last')[0])), per], ...(two.some((x) => x.rp !== null) ? [['점수 등락', (x) => x.rp, (v) => `${v > 0 ? '+' : ''}${fixed(v)}`]] : [])];
    const text = (v, f) => (v === null ? '-' : f(v)), el = card('rival', '팀 비교', null, h('div', {}, h('.rivals', {}, choose(0), choose(1)), bars(facts.map(([k, f, t, low]) => { const v = two.map(f), top = Math.max(...v) || 1, small = Math.min(...v.filter((x) => x !== null)); return [k, ...v.map((x, i) => ['AB'[i], x === null ? 0 : low ? small / x : x / top, text(x, t)])]; }), 1)),
      table(['', 'A', 'B'], [['매치', ...two.map((x) => x.games.length)], ...[...facts, ...more].map(([k, f, t]) => [k, ours(text(f(a), t)), dim(text(f(b), t))])])); el.classList.add('broad'); return el;
  }
  // 집중 사격: 팀이 같은 적을 함께 맞힌 것
  function focus(l) {
    const [[a, b]] = joined(l, 'focus', 6);
    return a[0] > 0 && card('focus', '집중 사격', '함께 맞힌 적의 비율', bars(['1초 안', '3초 안', '5초 안'].map((k, i) => duo(k, [a[i + 1], a[0]], [b[i + 1], b[0]]))), [table(['눕힌 비율', '우리 팀', '다른 팀'], [['3초 안에 함께 맞힌 적', (x) => [x[4], x[2]]], ['그 밖의 적', (x) => [x[5], x[0] - x[2]]]].map(([k, f]) => [k, own(f(a)), faint(f(b))]))]);
  }
  const whose = (x) => (x.id === id ? ours(who(x.name, x.id)) : h('a', { href: `#p/${encodeURIComponent(x.name)}` }, tags(x.id), who(x.name, x.id)));
  function bag(l) {
    const side = pick('물자 분배', [['held', '보유'], ['tilt', '편중'], ['gave', '공유']], 'bag', () => el, () => bag(l)), list = people(l, id), [[a, b]] = joined(l, 'gave', SHARED.length + 2), had = carried(l), tilt = joined(l, 'tilt', 4), of = (x, i) => each(x[i], x[SHARED.length + (i === SHARED.length - 1 ? 1 : 0)]); if (list.length < 2 || !tilt.some(([x]) => x[1])) return null;
    const [note, chart, sheet] = { held: () => ['페이즈 시작 시 평균 개수', bars(HELD.map((k, i) => [k, ['나', had[i][0], fixed(had[i][0])], ['팀원', had[i][1], fixed(had[i][1])]])), [table(['', '매치', ...HELD, '준 것', '받은 것'], [...list.slice(0, 12).map((x) => [whose(x), x.games, ...x.held.map((v) => fixed(v)), x.gave, x.got]), [dim('다른 팀'), '', ...had.map((x) => dim(fixed(x[2]))), '', '']])]],
      tilt: () => ['0% 고루, 100% 한 명이 모두', bars(HELD.map((k, i) => [k, ...tilt[i].map((x, s) => [s ? '다른 팀' : '우리 팀', each(x[0], x[1] * 1000), per(each(x[0], x[1] * 1000))])]), 1), [table(['하나도 없던 사람', '우리 팀', '다른 팀'], HELD.map((k, i) => [k, own(tilt[i][0].slice(2)), faint(tilt[i][1].slice(2))]))]],
      gave: () => ['매치당, 추정', bars(SHARED.map((k, i) => [k, ['우리 팀', of(a, i), fixed(of(a, i), 2)], ['다른 팀', of(b, i), fixed(of(b, i), 2)]]))] }[at.bag]();
    const el = card('bag', `물자 ${{ held: '보유', tilt: '편중', gave: '공유' }[at.bag]}`, note, chart, sheet, side); return el;
  }
  // 가로축이 평균 순위. 탄종 조합을 자기 순위 자리에 한 줄씩 놓는다
  function ranked(list) {
    const [lo, hi] = span(list.map((x) => x.rank)), x = (v) => `--x:${(v - lo) / (hi - lo)}`, tint = (k) => `--c:${TINT[k] ?? '#b9c4cc'}`, sets = list.map((l) => roundsOf(l.name)), step = Math.ceil((hi - lo) / 7), marks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
    return h('.ranked', {}, h('.key', {}, roundsOf([...new Set(sets.flat().map(([k]) => `${k}×1`))].join(' ')).map(([k]) => h('span', { style: tint(k) }, k))),
      h('.axis', {}, h('.ticks', { 'aria-hidden': true }, marks.map((v) => h('span', { style: x(v) }, `${v}등`))), list.map((l, i) => h('.lane', {}, h(`.combo${(l.rank - lo) / (hi - lo) > .5 ? '.behind' : ''}`, { style: x(l.rank) }, sets[i].flatMap(([k, n]) => Array.from({ length: Number(n ?? 1) }, () => h('i', { role: 'img', 'aria-label': k, style: tint(k) }))), h('span', {}, h('b', {}, fixed(l.rank)), '등', h('small', {}, `${num(l.n)}팀`)))))));
  }
  function mix(l) {
    const side = pick('탄종과 부착물', [['same', '탄종'], ['mix', '조합'], ['part', '부착물']], 'mix', () => el, () => mix(l)), rows = joined(l, 'same', 2), parts = joined(l, 'parts', 2), list = mixes(l), rank = ([n, r]) => each(r, n), low = (v) => Math.min(...v.filter((x) => x !== null)), cell = (x) => (x[0] ? [fixed(rank(x)), h('small', {}, `${num(x[0])}팀`)] : '-'); if (!rows.some(([x]) => x[0]) && !parts.some(([x]) => x[1])) return null;
    const best = low(rows.flatMap((x) => x.map(rank))), line = (who, x) => [who, rank(x) && best / rank(x), cell(x)];
    const [title, note, chart] = { same: () => ['같은 탄을 쓴 인원', '평균 순위', bars(['모두 다름', '2명', '3명', '4명'].map((k, i) => [k, line('우리 팀', rows[i][0]), line('다른 팀', rows[i][1])]).filter((_, i) => rows[i].some((x) => x[0])), 1)],
      mix: () => ['탄종 조합', '평균 순위', list.length ? ranked(list.slice(0, 7)) : h('p.none', {}, '없음')],
      part: () => ['같은 부착물', null, bars(SLOTS.map((k, i) => duo(k, ...parts[i])), 1)] }[at.mix]();
    const el = card('mix', title, note, chart, null, side); return el;
  }
  return { week, plays, best, versus, style, life, gas, cross, alike, drive, rival, focus, bag, mix };
}
