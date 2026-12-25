// 무기 티어: 경쟁전 스쿼드에서 총마다의 바로잡은 우승 확률(learn/guns.py가 잰 guns.js)과 교전 승률(learn/duels.py가 잰 duels.js), 그리고 내 기록. 화면 조각은 meta.js가 넘겨준다
import ITEMS from './items.js';
import { live } from './names.js';
import DATA from './guns.js';
import DUELS from './duels.js';
import { unpack } from './mortar.js';
import { loadout } from './review.js';
import { label } from './pack.js';
import { who as veiled } from './veil.js';

const LEAST = 200, MINE = 20; // 이보다 적은 팀(교전)은 순위를, 이보다 적은 내 매치(교전)는 승률을 매기지 않는다
const OFFICIAL = Object.fromEntries(ITEMS.guns.filter((g) => g.full).map((g) => [`Item_Weapon_${g.id}_C`, g.full])), GONE = new Set(ITEMS.guns.filter((g) => !live(g)).map((g) => `Item_Weapon_${g.id}_C`)); // 앱이 줄여 쓰는 총의 온전한 이름, 게임에서 빠진 총
export const nameOf = (id) => OFFICIAL[id] ?? label(id);
// 티어의 아래 끝(로그 승산 × 1000). 오차만큼 0 쪽으로 당긴 값으로 나눠, 확실하지 않은 총은 B에 남는다. 교전은 두 사람만의 승부라 차이가 크다(120은 53%)
const TIERS = 'SABCD', CUTS = [30, 10, -10, -30], DUEL_CUTS = [120, 40, -40, -120];
export const tierOf = ([, e, sd], cuts = CUTS) => { const v = Math.sign(e) * Math.max(0, Math.abs(e) - sd), i = cuts.findIndex((low) => v >= low); return TIERS[i < 0 ? 4 : i]; };
// 평균 승률 p인 팀에서 한 명이 이 총을 들었을 때
export const fair = (p, e) => { const o = p / (1 - p) * Math.exp(e / 1000); return o / (1 + o); };
// 맵(0 전체)과 단계(0 전체, 교전은 장면)의 총들 { ranked: 순위를 매긴 것, few: 표본이 적은 것 }, 좋은 순
export function table(map, stage, d = DATA) {
  const base = d.win?.[map][stage] ?? .5, all = d.guns.filter((g) => !GONE.has(g.id)).map((g) => { const c = g.cells[map][stage], win = fair(base, c[1]); return { id: g.id, drop: g.drop ?? DROPS.has(g.id), n: c[0], use: c[3] / 1000, tier: tierOf(c, d.win ? CUTS : DUEL_CUTS), win, up: win - base, move: (c[4] ?? 0) / 1000 }; }); // move: 전주보다 오르내린 정도(learn/tiers.py가 붙인다)
  return { ranked: all.filter((g) => g.n >= LEAST).sort((a, b) => b.up - a.up), few: all.filter((g) => g.n > 0 && g.n < LEAST).sort((a, b) => b.n - a.n) };
}
// 한 판에서 내가 자기장이 움직일 때마다 들고 있던 총 { map, won, at: [[단계 번호, [총]]] }. learn/guns.py의 rows와 같은 순간
export function carried(m, i) {
  const move = new Map(); for (const [t, n] of m.phases) move.set(n, t);
  return { map: m.map, won: m.players[i].r === 1, at: [...move].filter(([n, t]) => m.alive(i, t) && stageOf(n)).map(([n, t]) => [stageOf(n), loadout(m, i, t).guns.map((g) => g.id)]) };
}
const DROPS = new Set(DATA.guns.filter((g) => g.drop).map((g) => g.id)), stageOf = (n) => DATA.stages.findIndex(([a, b]) => n >= a && n <= b) + 1;
// 한 판에서 내가 총으로 쓰러뜨리거나 쓰러진 교전 { map, at: [[장면 번호, 이겼나, [총]]] }. learn/duels.py의 rows와 같은 뜻. kinds: 맵마다 20m 칸의 크기(maps/kinds.webp, 0은 이름 없는 곳)
const FIELDS = ['Baltic_Main', 'Desert_Main', 'Neon_Main', 'Tiger_Main'], CELL = 408, MAIN = new Set(DUELS.guns.map((g) => g.id)); // MAIN: 주무기(권총 등은 뺀 것)
export function fought(m, i, kinds) {
  const shown = new Map(), down = new Map(), at = [], held = (j, t) => loadout(m, j, t).guns.map((g) => g.id).filter((id) => MAIN.has(id)), cell = (v) => Math.min(CELL - 1, Math.max(0, Math.floor(v / 20))); for (const [t, n] of m.phases) if (!shown.has(n)) shown.set(n, t);
  const end = shown.size ? Math.max(...shown.values()) : Infinity;
  for (const { t, a, v, type, knock } of [...m.knocks.map((k) => ({ t: k[0], a: k[1], v: k[2], type: k[3], knock: true })), ...m.kills.map((k) => ({ t: k[0], a: k[2], v: k[3], type: k[4] }))].sort((x, y) => x.t - y.t)) {
    const before = down.get(v) ?? -Infinity; if (knock) down.set(v, t); else { down.delete(v); if (before > t - 1800) continue; } // 기절시킨 때 이미 셌다
    if ((a !== i && v !== i) || !m.foe(a, v) || m.strings[type] !== 'Damage_Gun') continue;
    const hit = m.dmg.find((d) => d[0] > t - 200 && d[0] <= t && ((d[1] === a && d[2] === v) || (d[1] === v && d[2] === a))), t0 = (hit?.[0] ?? t) - 1, won = held(a, t0), lost = held(v, t0); if (!won.length || !lost.length) continue;
    const p = m.pos(v, t), town = p && kinds[(FIELDS.indexOf(m.map) * CELL + cell(p.y)) * CELL + cell(p.x)] > 0, phase = Math.max(0, ...[...shown].filter(([, s]) => s <= t).map(([n]) => n));
    at.push([t >= end ? 5 : town && phase <= 1 ? 1 : phase <= 2 ? 2 : phase <= 5 ? 3 : 4, a === i ? 1 : 0, a === i ? won : lost]);
  }
  return { map: m.map, at };
}
// 내 교전들을 총마다 { n: 교전, wins, use: 든 교전의 비율 }
export function duels(list, map, scene) {
  const by = new Map(), l = list.flatMap((g) => (map && g.map !== DUELS.maps[map - 1] ? [] : g.at.filter(([s]) => !scene || s === scene)));
  for (const [, won, ids] of l) for (const id of ids) { const x = by.get(id) ?? { n: 0, wins: 0 }; by.set(id, { n: x.n + 1, wins: x.wins + won }); }
  for (const x of by.values()) x.use = x.n / l.length;
  return by;
}
// 내 판들을 총마다 { n: 매치, wins, use: 든 순간의 비율 }
export function mine(list, map, stage) {
  const by = new Map(); let all = 0;
  for (const g of list) {
    if (map && g.map !== DATA.maps[map - 1]) continue;
    const at = g.at.filter(([s]) => !stage || s === stage), seen = new Set(); all += at.length;
    for (const [, ids] of at) for (const id of ids) { if (!by.has(id)) by.set(id, { n: 0, wins: 0, use: 0 }); const x = by.get(id); x.use++; if (!seen.has(id)) { seen.add(id); x.n++; x.wins += g.won ? 1 : 0; } }
  }
  for (const x of by.values()) x.use /= all;
  return by;
}

const pages = ([a, b]) => `${a}~${b}페이즈`;
// 보기마다: 값, 나눈 칸의 이름, 표본을 세는 말, 내 기록을 줄이고 모으는 법
const VIEWS = {
  win: { d: DATA, parts: DATA.stages.map(pages), by: '자기장', unit: '팀', own: '매치', title: '우승 확률', count: mine },
  duel: { d: DUELS, parts: ['첫 도시 교전', '초반', '중반', '후반', '마지막'], by: '장면', unit: '번', own: '교전', title: '교전 승률', count: duels },
};
let view = 'win', map = 0, stage = 0, gun = '', who = ''; // 화면을 떠났다 와도 고른 것이 남는다
export default async function tier(root, { h, seg, icon, mapName, find, front, signal }) {
  let games = null, note = ''; const picks = h('.pick.tierpick'); // games: 보기에 맞게 줄인 내 경쟁전 스쿼드 판
  const names = [...new Set([find.self(), ...find.stars(), ...find.names()].filter(Boolean))]; if (!names.includes(who)) who = names[0] ?? '';
  const pct = (v, n = 1) => `${(v * 100).toFixed(n)}%`, num = (v) => v.toLocaleString('ko-KR'), signed = (v) => (Math.abs(v) < .0005 ? '0.0' : `${v < 0 ? '-' : '+'}${Math.abs(v * 100).toFixed(1)}`), tone = (v) => (v >= .0005 ? '.good' : v <= -.0005 ? '.foe' : '.dim');
  const thing = (id) => h('span.g', {}, h('span.w', {}, icon({ id, name: nameOf(id) })), nameOf(id)), body = h('div'), badge = (t) => h(`span.tier.${t ? t.toLowerCase() : 'nil'}`, {}, t || '-');
  const card = (title, side, ...kids) => h('section.statbox', {}, h('h2', {}, title, side), kids);
  const bar = (name, v, top, css) => h(`div${css}`, {}, h('em', {}, name), h('i', { 'aria-hidden': 'true', style: `--v:${v / top * 100}%` }), h('b', {}, pct(v, 0)));
  const grid = () => h('.sheet', {}, h('table.spots-table', {}, h('thead', {}, h('tr', {}, h('th', {}, nameOf(gun)), ['전체', ...VIEWS[view].parts].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, ['전체', ...VIEWS[view].d.maps.map(mapName)].map((name, m) => h('tr', {}, h('th', { scope: 'row' }, name), ['', ...VIEWS[view].parts].map((_, s) => {
    const { d, unit } = VIEWS[view], c = d.guns.find((g) => g.id === gun).cells[m][s], base = d.win?.[m][s] ?? .5, up = fair(base, c[1]) - base, few = c[0] < LEAST;
    return h(`td${m === map && s === stage ? '.on' : ''}`, {}, few ? h('span.dim', {}, '표본 적음') : h(`b${tone(up)}`, {}, signed(up)), h('small', {}, `${num(c[0])}${unit}`));
  }))))));
  const own = (list, my) => {
    const { unit, own: per } = VIEWS[view], l0 = games?.filter((g) => (!map || g.map === DATA.maps[map - 1]) && g.at.some(([s]) => !stage || s === stage)) ?? [];
    const l = [...my].filter(([id]) => list.some((g) => g.id === id)).sort((a, b) => b[1].use - a[1].use).slice(0, 5).map(([id, x]) => ({ ...x, g: list.find((g) => g.id === id) })), top = Math.max(...l.flatMap((x) => [x.use, x.g.use]), 1e-9);
    const pick = h('select', { 'aria-label': '누구의 기록', onchange: (e) => { who = names[e.target.value]; read(); } }, names.map((n, i) => h('option', { value: i, selected: n === who }, veiled(n))));
    if (!l.length) return card('내 총 사용률', names.length > 1 && pick, h('p.none', { role: 'status' }, note || (games?.length ? '여기에 맞는 내 기록 없음' : '받아 둔 경쟁전 스쿼드 매치 없음')));
    return card('내 총 사용률', [h('small', {}, `${l0.length}매치`), names.length > 1 && pick], h('.meters.owned', {}, l.map(({ g, use }) => h('.metline', {}, h('span', {}, badge(g.n >= LEAST && g.tier), nameOf(g.id)), h('div', {}, bar('나', use, top, ''), bar('전체', g.use, top, '.base'))))),
      h('.sheet', {}, h('table', {}, h('tr', {}, ['총', `내 ${VIEWS[view].title}`, '전체'].map((x) => h('th', {}, x))), l.map(({ g, n, wins }) => h('tr', {}, h('td', {}, thing(g.id)), h('td', {}, n >= MINE ? h('span.ours', {}, pct(wins / n)) : h('span.dim', {}, '표본 적음'), h('small', {}, `${wins}/${n}${per}`)), h('td', {}, g.n >= LEAST ? pct(g.win) : '-', h('small', {}, `${num(g.n)}${unit}`)))))));
  };
  function draw() {
    const { d, parts, by, unit, title, count } = VIEWS[view], { ranked, few } = table(map, stage, d), my = games ? count(games, map, stage) : new Map(), most = new Set([...my].sort((a, b) => b[1].use - a[1].use).slice(0, 5).map(([id]) => id)), focus = document.activeElement?.dataset?.gun;
    if (![...ranked, ...few].some((g) => g.id === gun)) gun = ranked[0].id;
    const chip = (g, sure) => h(`button.tiergun${most.has(g.id) ? '.my' : ''}`, { 'data-gun': g.id, 'aria-pressed': g.id === gun, onclick: () => { gun = g.id; draw(); } }, h('span.w', {}, icon({ id: g.id, name: nameOf(g.id) })), sure && g.move !== 0 && h(`span.move${tone(g.move)}`, { role: 'img', 'aria-label': `전주보다 ${pct(Math.abs(g.move))}p ${g.move > 0 ? '상승' : '하락'}` }, `${g.move > 0 ? '▲' : '▼'}${Math.abs(g.move * 100).toFixed(1)}`), h('b', {}, nameOf(g.id), !!g.drop && h('em', {}, '보급')), sure && h('span', {}, pct(g.win), h(`small${tone(g.up)}`, {}, signed(g.up))), h('small', {}, `${num(g.n)}${unit}`));
    body.replaceChildren(
      h('.statbox.tiers', {}, h('h2', {}, title, h('small', {}, d.win ? `평균 ${pct(d.win[map][stage])}` : `${num(d.fights[map][stage])}교전`), games?.length > 0 && h('small.key', {}, '선호하는 무기')),
        [...TIERS].map((t) => { const l = ranked.filter((g) => g.tier === t); return l.length > 0 && h('.tierline', {}, badge(t), h('div', {}, l.map((g) => chip(g, true)))); }), few.length > 0 && h('.tierline.few', {}, h('span', {}, '표본 적음'), h('div', {}, few.map((g) => chip(g))))),
      h('.statgrid', {}, card(`맵·${by}별 ${title} 차이(%p)`, null, grid()), own([...ranked, ...few], my)));
    if (focus) body.querySelector(`[data-gun="${focus}"]`)?.focus();
  }
  async function read() {
    const name = who, now = view; games = null; note = name ? '불러오는 중' : '닉네임 검색 뒤 내 기록과 비교'; draw(); if (!name) return;
    const r = await find.starred(name), on = () => !signal.aborted && who === name && view === now; if (!on()) return;
    if (!r.id) { note = r.none ? '없는 닉네임' : r.hidden ? '매치 기록 비공개' : r.wait ? `검색 한도, ${r.wait}초 후 다시` : '검색 실패'; return draw(); }
    const ids = (await find.past(r.id)).filter((g) => g.info.type === 'competitive' && g.info.mode === 'squad' && !g.thin).map((g) => g.id), kinds = now === 'duel' && new Uint8Array(await unpack('maps/kinds.webp')), got = await find.digest(...(kinds ? ['duel', 1, r.id, ids, (m, i) => fought(m, i, kinds)] : ['held', 1, r.id, ids, carried]), { signal, ready: front }); if (!on()) return;
    games = got; note = ''; draw();
  }
  const choose = () => picks.replaceChildren(
    seg('보기', Object.entries(VIEWS).map(([k, v]) => [k, v.title]), view, (v) => { view = v; stage = 0; choose(); read(); }),
    seg('맵', [[0, '전체'], ...DATA.maps.map((m, i) => [i + 1, mapName(m)])], map, (v) => { map = v; draw(); }),
    seg(VIEWS[view].by, [[0, '전체'], ...VIEWS[view].parts.map((x, i) => [i + 1, x])], stage, (v) => { stage = v; draw(); }));
  choose(); root.replaceChildren(picks, body);
  await read();
}
