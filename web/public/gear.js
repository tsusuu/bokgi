// 무기·장비: 총 두 자루 비교와 거리별 처치 시간, 회복 시뮬레이터, 투척물, 탈것, 가방. 제원은 매치 기록에서 잰 값(learn/specs.py의 specs.js)과 공식 패치노트 값(patches.js)만 쓰고, 못 구한 값은 '-'로 둔다
import ITEMS from './items.js';
import { live } from './names.js';
import SPECS from './specs.js';
import USE from './gears.js';
import DUELS from './duels.js';
import PLAYS from './plays.js';
import { merge, sums } from './play.js';
import { nameOf, table } from './tier.js';
import { label } from './pack.js';
import { heat } from './combat.js';
import { TINT, rounds } from './review.js';
import { ATTACH, BAG, HEALTH, RELOAD, TRUNK, WEIGHT } from './official.js';

export const PARTS = { HeadShot: '머리', TorsoShot: '몸통', PelvisShot: '골반', ArmShot: '팔', LegShot: '다리' };
export const CUT = [1, .7, .6, .45, .8]; // 방어구가 남기는 피해: 없음, 1~3레벨, 부서진 조끼(learn/specs.py의 CUT)
const KINDS = [...new Set(ITEMS.guns.map((g) => g.kind))];
const PELLETS = new Set(['Saiga12', 'Winchester', 'Berreta686', 'DP12', 'Sawnoff']), STEP = 25; // 한 발에 여러 알이 나가 표의 피해가 한 알 몫인 총
const spec = (k) => SPECS.guns[`Item_Weapon_${k}_C`];
export const GUNS = KINDS.map((kind) => [kind, ITEMS.guns.filter((g) => g.kind === kind && live(g)).flatMap((g) => [g.id, g.weap].find((k) => spec(k)?.dmg.TorsoShot) ?? [])]).filter(([, l]) => l.length);

// 거리 d의 피해 비율. 칸(25m)의 가운데 값을 잇고, 잰 곳보다 멀면 null
export function fall(g, d) {
  const l = g.fall.map((v, i) => [i * STEP + STEP / 2, v]).filter(([, v]) => v), i = l.findIndex(([at]) => at >= d);
  if (!l.length || d > l.at(-1)[0] + STEP / 2) return null;
  if (i <= 0) return (i ? l.at(-1)[1] : l[0][1]) / 100;
  const [[a, x], [b, y]] = [l[i - 1], l[i]]; return (x + (y - x) * (d - a) / (b - a)) / 100;
}
// 한 발의 피해. head, vest: CUT의 번호. 팔다리는 조끼가 막지 않는다
export function damage(g, part, d, head, vest) {
  const base = g.dmg[part]?.[0], f = fall(g, d); if (!base || !f || g.dmg[part].length < 2) return null;
  return base * f * (part === 'HeadShot' ? CUT[head] : part === 'ArmShot' || part === 'LegShot' ? 1 : CUT[vest]);
}
const gap = (g) => (g.rpm ? 60 / g.rpm : g.gap || null); // 연사 총은 이어 쏜 속도, 나머지는 가장 빠르게 쏜 간격(초)
// { shots: 체력 hp를 0으로 만드는 발 수, time: 첫 발부터 마지막 발까지 초 }
export function kill(g, dmg, hp = 100) { if (!dmg) return null; const shots = Math.ceil(hp / dmg - 1e-6); return { shots, time: shots === 1 ? 0 : gap(g) && (shots - 1) * gap(g) }; }
// 탄이 d까지 가는 시간(초). 잰 거리를 넘으면 null
export function flight(g, d) { if (!g.fly || d > g.fly[3]) return null; const [v, k] = g.fly; return k ? Math.expm1(k * d) / (k * v) : d / v; }

// ── 회복 ── cast: 시전 초(잇달아 쓴 가장 짧은 간격), boost: 부스트가 이어지는 초
const B = 'Item_Boost_', H = 'Item_Heal_';
export const HEALS = Object.fromEntries(ITEMS.heals.filter((x) => x.cast && live(x)).map((x) => [x.id, x])); // 주사기의 6초는 공식 값(learn/official/specs.json)
const FULL = 300; // 부스트의 끝(초). 남은 초에 따라 4초마다 차는 양과 총을 들고 달리는 속도(m/s)가 바뀐다
export const stage = (left) => (left > 270 ? 3 : left > 180 ? 2 : left > 60 ? 1 : left > 0 ? 0 : -1);
const TICK = [.5, 1, 1.5, 2], RUN = [SPECS.run[0], ...SPECS.run], WALK = SPECS.run[0]; // 첫 두 단계의 속도는 부스트가 없을 때와 같다
// 체력 hp에서 items를 차례로 쓸 때. [{ t: 초, hp, left: 부스트 남은 초 }] 0.1초마다. 다 쓰고 부스트가 끝나거나 체력이 차면 멈춘다
export function heal(hp, items) {
  const out = [{ t: 0, hp, left: 0 }], due = [], queue = [...items]; let left = 0, next = 0, now = queue.shift(), done = now ? HEALS[now].cast * 10 : 0;
  for (let t = 1; t <= 6000 && (now || due.length || (left > 0 && hp < 100)); t++) {
    if (left > 0) { left--; if (t >= next) { hp = Math.min(100, hp + (TICK[stage(left / 10)] ?? 0)); next = t + 40; } }
    if (now && t === done) {
      const { boost, due: gives, cap } = HEALS[now];
      if (boost) { if (!left) next = t + 40; left = Math.min(FULL * 10, left + boost * 10); }
      for (const [s, v] of gives ?? []) due.push([t + Math.round(s * 10), v, cap]);
      now = queue.shift(); if (now) done = t + HEALS[now].cast * 10;
    }
    for (let i = 0; i < due.length;) if (due[i][0] <= t) { hp = Math.max(hp, Math.min(due[i][2], hp + due[i][1])); due.splice(i, 1); } else i++;
    out.push({ t: t / 10, hp, left: left / 10 });
  }
  return out;
}

// ── 탈것 ── 같은 이름끼리 모은다. 속도는 가장 빠른 종류, 이동 기록은 더한 값
const NAMES = ITEMS.cars.filter((x) => x.full !== undefined).map((x) => [new RegExp(x.re, x.i ? 'i' : ''), x.full]); // 패치노트의 이름. 콜라보 차는 뺀다
export const carName = (id) => { const n = NAMES.find(([re]) => re.test(id))?.[1] ?? label(id); return /[가-힣]|^UAZ$|^BRDM/.test(n) ? n : ''; };
export function cars() {
  const by = new Map(), at = (id) => { const n = carName(id); if (n && !by.has(n)) by.set(n, { name: n, id, top: 0, n: 0, rides: 0, t: 0, m: 0, hit: 0, down: 0, hp: null, wheel: null, trunk: TRUNK[n] }); return by.get(n); };
  for (const [id, [v, n]] of Object.entries(SPECS.cars)) { const c = at(id); if (!c) continue; if (v > c.top) { c.top = v; c.id = id; } c.n += n; }
  for (const [id, l] of Object.entries(SPECS.hurt)) { const c = at(id); if (c && l[1] > (c.hp?.[1] ?? 0)) c.hp = l; }
  for (const [id, l] of Object.entries(SPECS.wheel)) { const c = at(id); if (c) c.wheel = [l[0] + (c.wheel?.[0] ?? 0), l[1] + (c.wheel?.[1] ?? 0)]; } // [터진 바퀴, 총에 맞은 수]
  for (const [id, [n, t, m, hit, down]] of Object.entries(USE.rides)) { const c = at(id); if (c) { c.rides += n; c.t += t / 10; c.m += m / 10; c.hit += hit; c.down += down; } } // m: km
  for (const c of by.values()) c.hp ??= HEALTH[c.name] ?? null;
  return [...by.values()].filter((c) => c.top || c.rides >= 200);
}

const BLASTS = { Item_Weapon_PanzerFaust100M_C: '판처파우스트', Item_Weapon_Mortar_C: '박격포' };
const TABS = { '': '총', heal: '회복', blast: '폭발물', car: '탈것', bag: '가방' };
export const AMMO = Object.fromEntries(ITEMS.ammo.map((x) => [x.id, x.name]));
const AIM = ['HeadShot', 'TorsoShot', 'LegShot'].map((p) => [p, PARTS[p]]); // 그래프에서 고르는 부위
const pick = { tab: '', guns: ['AUG', 'M24'], d: 50, head: 2, vest: 2, part: 'TorsoShot', chart: 'time', hp: 30, items: [`${H}FirstAid_C`, `${B}EnergyDrink_C`], sort: 'top' }; // 화면을 떠났다 와도 고른 것이 남는다
export function screen(at, { h, svg, seg, icon }) {
  const body = h('div'), num = (v, n = 0) => v.toLocaleString('ko-KR', { minimumFractionDigits: n, maximumFractionDigits: n }), or = (v, f) => (v === null || v === undefined ? '-' : f(v)), sec = (v) => `${num(v, 2)}초`, idOf = (k) => `Item_Weapon_${k}_C`, pct = (v) => `${(v * 100).toFixed(1)}%`;
  const slide = (name, max, step, v, text, on) => { const say = h('output', {}, text(v)), el = h('input', { type: 'range', min: 0, max, step, value: v, 'aria-label': name, style: `--v:${v / max * 100}%`, oninput: () => { const x = Number(el.value); el.style.setProperty('--v', `${x / max * 100}%`); say.textContent = text(x); on(x); } }); return h('label.gearline', {}, h('span', {}, name), el, say); };
  const row = (name, el) => h('.gearline', {}, h('span', {}, name), el);
  // 선 그림. lines: [[x, y] 또는 null]의 목록. 가로 눈금은 ticks
  function chart(lines, { max, top, name, ticks, y, mark, css = '' }) {
    const W = 700, HH = 190, L = 44, X = (v) => L + v / max * (W - L - 8), Y = (v) => HH - 24 - v / top * (HH - 38);
    return svg('svg', { viewBox: `0 0 ${W} ${HH}`, role: 'img', 'aria-label': name, class: `gearplot ${css}` }, ...[
      ...[0, .5, 1].flatMap((f) => [svg('path', { class: 'grid', d: `M${L} ${Y(top * f)}H${W - 8}` }), svg('text', { x: L - 8, y: Y(top * f) + 4, 'text-anchor': 'end' }, y(top * f))]),
      ...ticks.map(([v, t]) => svg('text', { x: X(v), y: HH - 5, 'text-anchor': v === max ? 'end' : 'middle' }, t)), mark != null && mark <= max && svg('path', { class: 'at', d: `M${X(mark)} 10V${HH - 24}` }),
      ...lines.map((l, i) => { let on = false; return svg('path', { class: `line l${i}`, d: l.map((p) => { if (!p) { on = false; return ''; } const s = `${on ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`; on = true; return s; }).join('') }); })].filter(Boolean));
  }
  // 두 값의 줄. 좋은 쪽을 밝게
  const versus = (name, [a, b], text, low = false) => { const win = a == null || b == null || a === b ? -1 : (a < b) === low ? 0 : 1, cell = (v, i) => h(`b${win === i ? '.win' : ''}`, {}, text(v, i)); return h('.versus', {}, cell(a, 0), h('span', {}, name), cell(b, 1)); };

  function guns() {
    const real = { duel: new Map(table(0, 0, DUELS).ranked.map((g) => [g.id, g])), win: new Map(table(0, 0).ranked.map((g) => [g.id, g])) }, out = h('div'), two = (f) => pick.guns.map((k) => f(spec(k), k));
    const choose = (i) => { const el = h('select', { 'aria-label': `${i + 1}번 총`, onchange: () => { pick.guns[i] = el.value; draw(); } }, GUNS.map(([kind, l]) => h('optgroup', { label: kind }, l.map((k) => h('option', { value: k, selected: k === pick.guns[i] }, nameOf(idOf(k))))))), art = h('span.w'); return { box: h(`.gearpick.l${i}`, {}, art, el), show: () => art.replaceChildren(icon({ id: idOf(pick.guns[i]), name: nameOf(idOf(pick.guns[i])) })) }; };
    const tops = [choose(0), choose(1)], hitOf = (g, k, part, d) => { const x = damage(g, part, d, pick.head, pick.vest); return x && x * (PELLETS.has(k) ? 9 : 1); };
    const SHOW = { time: ['처치 시간', (g, k, d) => kill(g, hitOf(g, k, pick.part, d))?.time, (v) => `${num(v, 1)}초`], dmg: ['피해', (g, k, d) => hitOf(g, k, pick.part, d), num], fly: ['탄 도달', (g, k, d) => flight(g, d), (v) => `${num(v, 1)}초`] };
    const HOW = { up: '수직 반동 제어', side: '수평 반동 제어', first: '첫 발 반동 제어', back: '반동 회복', shake: '흔들림 제어', ads: '조준 속도' }, parts = h('div', {}, h('.gearhead', {}, h('h2', {}, '부착물')), h('.sheet.gearparts', {}, h('table', {}, h('tr', {}, ['', ...Object.values(HOW)].map((x) => h('th', { scope: 'col' }, x))), Object.entries(ATTACH).map(([name, x]) => h('tr', {}, h('th', { scope: 'row' }, name), Object.keys(HOW).map((k) => h('td', {}, x[k] ? `${x[k][0] > 0 ? '+' : ''}${num(x[k][0])}%` : '-')))))));
    function draw() {
      for (const t of tops) t.show();
      const [, f, y] = SHOW[pick.chart], xs = Array.from({ length: 101 }, (_, i) => i * 5), lines = two((g, k) => xs.map((d) => { const v = f(g, k, d); return v == null ? null : [d, v]; })), high = Math.max(...lines.flat().filter(Boolean).map((p) => p[1]), .1), top = pick.chart === 'dmg' ? Math.ceil(high / 50) * 50 : Math.ceil(high * 5) / 5;
      const now = document.activeElement, focus = out.contains(now) && now.closest('.seg') && [now.closest('.seg').getAttribute('aria-label'), now.textContent], spread = (name, i, text) => { const r = two((_, k) => RELOAD[k]?.[i] ?? null); return versus(name, r, (v) => or(v, sec), true); };
      out.replaceChildren(
        h('.versuses', {}, Object.entries(PARTS).map(([p, name]) => { const k = two((g, key) => { const d = hitOf(g, key, p, pick.d); return d ? { d, ...kill(g, d) } : null; }); return versus(name, k.map((x) => x?.time ?? null), (_, i) => (k[i] ? [`${k[i].shots}발`, h('small', {}, or(k[i].time, sec)), h('small', {}, num(k[i].d, 1))] : '-'), true); })),
        h('.gearhead', {}, h('h2', {}, '거리별'), pick.chart !== 'fly' && seg('부위', AIM, pick.part, (v) => { pick.part = v; draw(); }), seg('그래프', Object.entries(SHOW).map(([k, [n]]) => [k, n]), pick.chart, (v) => { pick.chart = v; draw(); })),
        chart(lines, { max: 500, top, y, name: `거리별 ${SHOW[pick.chart][0]}${pick.chart === 'fly' ? '' : ` · ${PARTS[pick.part]}`}`, ticks: [0, 100, 200, 300, 400, 500].map((v) => [v, `${v}m`]), mark: pick.d }),
        h('.gearhead', {}, h('h2', {}, '제원')),
        h('.versuses', {}, spread('전술 재장전', 0), spread('완전 재장전', 1), versus('바꿔 들고 첫 발', two((g) => g.swap), (v) => or(v, (x) => `${num(x, 1)}초`), true),
          versus('분당 발사', two((g) => (g.rpm ?? (g.gap ? Math.round(60 / g.gap) : null))), (v) => or(v, (x) => num(x))), versus('총구 속도', two((g) => g.fly?.[0] ?? null), (v, i) => or(v, (x) => [`${num(x)}m/s`, !spec(pick.guns[i]).fly[5] && h('small', {}, '±2%')])),
          versus('교전 승률', two((g, k) => real.duel.get(idOf(k))?.win ?? null), (v, i) => (v == null ? '-' : [pct(v), h('small', {}, `${num(real.duel.get(idOf(pick.guns[i])).n)}번`)])), versus('우승 확률', two((g, k) => real.win.get(idOf(k))?.win ?? null), (v, i) => (v == null ? '-' : [pct(v), h('small', {}, `${num(real.win.get(idOf(pick.guns[i])).n)}팀`)])),
          versus('사용률', two((g, k) => real.win.get(idOf(k))?.use ?? null), (v) => or(v, pct)), versus('피해 표본', two((g) => g.hits), (v) => `${num(v)}번`)), parts);
      if (focus) [...out.querySelectorAll(`.seg[aria-label="${focus[0]}"] button`)].find((b) => b.textContent === focus[1])?.focus();
    }
    draw();
    return [h('.gearpicks', {}, tops.map((t) => t.box)), slide('거리', 500, 5, pick.d, (v) => `${v}m`, (v) => { pick.d = v; draw(); }), h('.gearsets', {}, row('헬멧', seg('헬멧', [[0, '없음'], [1, '1'], [2, '2'], [3, '3']], pick.head, (v) => { pick.head = v; draw(); })), row('조끼', seg('조끼', [[0, '없음'], [1, '1'], [2, '2'], [3, '3'], [4, '파손']], pick.vest, (v) => { pick.vest = v; draw(); }))), out];
  }

  function heals() {
    const out = h('div');
    function draw() {
      const l = heal(pick.hp, pick.items), end = l.at(-1).t, max = Math.max(30, Math.ceil(end / 30) * 30), t = (v) => or(v, (x) => `${num(x, 1)}초`), when = (hp) => (pick.hp >= hp ? 0 : l.find((x) => x.hp >= hp)?.t), fast = l.filter((x) => stage(x.left) >= 2).length / 10, step = max / 5;
      out.replaceChildren(h('.gearitems', {}, pick.items.map((id, i) => h('button', { 'aria-label': `${label(id)} 빼기`, onclick: () => { pick.items.splice(i, 1); draw(); } }, h('span.w', {}, icon({ id, name: label(id) }))))),
        chart([l.filter((x, i) => i % 5 === 0 || i === l.length - 1).map((x) => [x.t, x.hp]), l.filter((x, i) => i % 5 === 0 || i === l.length - 1).map((x) => [x.t, x.left / 3])], { max, top: 100, y: num, name: '체력과 부스트', css: 'heal', ticks: [0, 1, 2, 3, 4, 5].map((i) => [i * step, `${num(i * step)}초`]) }),
        h('.gearkeys', {}, h('span.l0', {}, '체력'), h('span.l1', {}, '부스트')),
        h('.gearfacts', {}, [['시전', t(pick.items.reduce((s, id) => s + HEALS[id].cast, 0))], ['체력 75', t(when(75))], ['체력 100', t(when(100))], ['마지막 체력', num(l.at(-1).hp)], ['이동 속도 증가', t(fast)]].map(([k, v]) => h('div', {}, h('span', {}, k), h('b', {}, v)))));
    }
    draw();
    return [slide('체력', 100, 1, pick.hp, num, (v) => { pick.hp = Math.max(1, v); draw(); }), h('.gearadd', {}, Object.entries(HEALS).map(([id, { cast }]) => h('button', { onclick: () => { if (pick.items.length < 12) { pick.items.push(id); draw(); } } }, h('span.w', {}, icon({ id, name: label(id) })), h('b', {}, label(id)), h('small', {}, `${cast}초`)))), out,
      h('.sheet', {}, h('table', {}, h('tr', {}, ['부스트 남은 시간', '4초마다 회복', '이동 속도'].map((x) => h('th', {}, x))), [['270초 초과', 3], ['180~270초', 2], ['60~180초', 1], ['60초 이하', 0]].map(([k, i]) => h('tr', {}, h('td', {}, k), h('td', {}, num(TICK[i], 1)), h('td', {}, `${num(RUN[i], 2)}m/s`, RUN[i] > WALK && h('small', {}, `+${num((RUN[i] / WALK - 1) * 100, 1)}%`))))))];
  }

  // 맞은 사람이 받은 피해의 분포. 터진 곳이 기록에 없어 거리별로는 못 나눈다
  function blasts() {
    return Object.entries(SPECS.blast).map(([id, l]) => { const all = l.reduce((a, b) => a + b, 0), top = Math.max(...l.slice(0, 10)), name = BLASTS[id] ?? label(id), pct = (v) => `${num(v / all * 100, 0)}%`; return h('section.blast', {}, h('.gearhead', {}, h('h2', {}, `${name} 피해`), h('small.dead', {}, '사망 ', h('b', {}, pct(l[10])))), h('.blastbars', { role: 'img', 'aria-label': `${name} 피해 분포. ${l.slice(0, 10).map((v, i) => `${i * 10}~${i * 10 + 10} ${pct(v)}`).join(', ')}` }, l.slice(0, 10).map((v, i) => h('div', {}, h('b', {}, pct(v)), h('i', { style: `--v:${v / top * 100}%;--c:${heat(i, 0, 9)}` }), h('small', {}, h('span', {}, `${i * 10}`), i === 9 && h('span', {}, '100')))))); });
  }

  function rides() {
    const l = cars(), COLS = { top: ['최고 속도', (c) => c.top || null, (v) => `${v}km/h`], hp: ['내구도', (c) => c.hp?.[0] ?? null, (v) => num(v)], wheel: ['100발당 터진 바퀴', (c) => (c.wheel && c.name !== '보트' ? c.wheel[0] / c.wheel[1] * 100 : null), (v) => num(v, 1)], trunk: ['트렁크', (c) => c.trunk?.[0] ?? null, (v) => num(v)], hit: ['10km당 피격', (c) => (c.m ? c.hit / c.m * 10 : null), (v) => num(v, 1)], down: ['100km당 기절', (c) => (c.m ? c.down / c.m * 100 : null), (v) => num(v, 1)] };
    const out = h('.sheet'), draw = () => { const [, f] = COLS[pick.sort], up = ['hit', 'down', 'wheel'].includes(pick.sort); l.sort((a, b) => ((f(a) ?? (up ? 1e9 : -1)) - (f(b) ?? (up ? 1e9 : -1))) * (up ? 1 : -1));
      out.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, '탈것'), Object.entries(COLS).map(([k, [n]]) => h('th', { scope: 'col', 'aria-sort': k === pick.sort ? (up ? 'ascending' : 'descending') : 'none' }, h('button', { onclick: () => { pick.sort = k; draw(); } }, n))))), h('tbody', {}, l.map((c) => h('tr', {}, h('th', { scope: 'row' }, c.name), Object.values(COLS).map(([, g, text]) => h('td', {}, or(g(c), (v) => text(v, c))))))))); };
    draw(); return [out];
  }

  function bag() {
    const l = Object.entries(USE.ammo).sort((a, b) => b[1].n - a[1].n), bar = (name, q, [, took], css) => h(`div${css}`, {}, h('em', {}, name), h('.lane', { style: `--a:${q[0] / took * 100}%;--m:${q[1] / took * 100}%;--b:${q[2] / took * 100}%` }, h('i', { 'aria-hidden': 'true' }), h('small', {}, num(q[0])), h('small', {}, num(q[2]))), h('span', {}, num(took)), h('b', {}, num(q[1])));
    const [top, rest] = ['top', 'rest'].map((k) => sums(merge(PLAYS.c[k]))), KEEP = [['bandage', 'Item_Heal_Bandage_C'], ['firstaid', 'Item_Heal_FirstAid_C'], ['medkit', 'Item_Heal_MedKit_C'], ['drink', 'Item_Boost_EnergyDrink_C'], ['pill', 'Item_Boost_PainKiller_C'], ['syringe', 'Item_Boost_AdrenalineSyringe_C'], ['smoke', 'Item_Weapon_SmokeBomb_C'], ['frag', 'Item_Weapon_Grenade_C'], ['molotov', 'Item_Weapon_Molotov_C'], ['flash', 'Item_Weapon_FlashBang_C'], ['bluezone', 'Item_Weapon_BluezoneGrenade_C']];
    const carry = h('.sheet', {}, h('table', {}, h('tr', {}, ['', '무게', '고티어', '그 밖'].map((x) => h('th', {}, x))), h('tr', {}, h('td', {}, '탄약'), h('td', {}, '-'), [top, rest].map((x) => h('td', {}, num(x.meet.rounds)))), KEEP.map(([k, id]) => h('tr', {}, h('td', {}, h('span.g', {}, h('span.w', {}, icon({ id, name: label(id) })), label(id))), h('td', {}, or(WEIGHT[id]?.[0], num)), [top, rest].map((x) => h('td', {}, or(x.items[k].meet, (v) => num(v, 1))))))));
    return [h('.gearhead', {}, h('h2', {}, '배낭 용량')), h('.gearfacts', {}, BAG.map(([v], i) => h('div', {}, h('span', {}, `Lv.${i + 1}`), h('b', {}, num(v))))), h('.gearhead', {}, h('h2', {}, '집결 때 1인당 보유'), h('small', {}, `${num(top.meet.n)}명 / ${num(rest.meet.n)}명`)), carry,
      h('.gearhead', {}, h('h2', {}, '탄약 파밍 효율'), h('small', {}, `1인 평균 · ${num(USE.games)}판`)), h('.sheet.gearflow', {}, h('table', {}, h('tr', {}, ['탄종', '습득', '발사', '버림', '초과발사율'].map((x) => h('th', { scope: 'col' }, x))), l.map(([k, { n, flow, early: [over, all] }]) => h('tr', {}, h('th', { scope: 'row' }, rounds(h, AMMO[k] ?? k), h('small', {}, `${num(n)}명`)), flow.map((v) => h('td', {}, num(v / n))), h('td', {}, all ? `${num(over / all * 100)}%` : '-', h('small', {}, `${num(all)}명 중`)))))),
      h('.gearhead', {}, h('h2', {}, '판당 탄 소모량')), h('.meters.gearammo', {}, h('.metline.head', {}, h('span'), h('div', {}, h('div', {}, h('em'), h('span'), ['파밍 중앙값', '소모 중앙값'].map((x) => h('small', {}, x))))), l.map(([k, x]) => h('.metline', { style: `--c:${TINT[AMMO[k]] ?? '#b9c4cc'}` }, h('span', {}, rounds(h, AMMO[k] ?? k)), h('div', {}, bar('우승', x.win, x.took[1], ''), bar('전체', x.all, x.took[0], '.base')))))];
  }

  const VIEW = { '': guns, heal: heals, blast: blasts, car: rides, bag }, show = () => body.replaceChildren(...VIEW[pick.tab]());
  at.classList.add('gear'); at.append(seg('종류', Object.entries(TABS), pick.tab, (v) => { pick.tab = v; show(); }), body); show();
}
