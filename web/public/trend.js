// 전체 통계의 장비, 주간, 패치 탭. 수는 learn/gear.py가 경쟁전 스쿼드에서 세어 둔 것(gears.js)이고, 패치 수치는 공식 패치노트에서 옮긴 것(patches.js)이다
import ITEMS from './items.js';
import DATA from './gears.js';
import PATCHES from './patches.js';
import { nameOf } from './tier.js';
import { label } from './pack.js';
import { AMMO, carName } from './gear.js';
import { rounds } from './review.js';

const KITS = { EmergencyPickup: '비상 호출', Shield: '접이식 방패', Repair: '올인원 수리 키트', Panzer: '판처파우스트', Mortar: '박격포', M79: 'M79', Cover: '긴급 엄폐 신호탄', Package: '긴급 지원 신호탄', Flare: '플레어 건', Blue: '블루존 수류탄', C4: 'C4', TacPack: '전술 가방', Trauma: '응급 처치 장비', Stun: '스턴 건', Zipline: '집라인 건', Bike: '산악 자전거' };
const UNSEEN = new Set(['Repair', 'Mortar', 'TacPack', 'Trauma']); // 쓴 기록이 배그 자료에 없는 것
export const points = (v) => { const s = Math.abs(v * 100).toFixed(1); return s === '0.0' ? s : `${v < 0 ? '-' : '+'}${s}`; }; // 비율 차이(%p). 반올림해 0이면 부호 없이
export const change = (a, b) => (typeof a === 'number' && typeof b === 'number' && a ? (b - a) / Math.abs(a) : null);
// 두 기간의 몫 [{ id, now, was, n }]. of: 셀 칸, all: 나눌 수
export function moved(was, now, of, all) {
  return Object.entries(now[of]).map(([id, n]) => ({ id, n, now: n / now[all], was: was && (was[of][id] ?? 0) / was[all] }));
}
// 패치노트가 쓰는 여러 이름(PP-19 비존, PP-19 Bizon)을 앱의 이름 하나로. 물건 { kind, name, group: 총의 종류, log }
const THINGS = [['gun', ITEMS.guns], ['part', ITEMS.parts], ['throw', ITEMS.throws], ['heal', ITEMS.heals], ['car', ITEMS.cars.filter((x) => x.full)]].flatMap(([kind, l]) => l.map((x) => ({ kind, name: x.full ?? x.name, group: x.kind, log: (x.log ?? '').split(' ').filter(Boolean).map((v) => [v[0], v.slice(1)]), all: [x.id, x.weap, x.name, x.full, ...(x.as ?? [])] })));
const BY = new Map(THINGS.flatMap((x) => x.all.filter(Boolean).map((n) => [`${x.kind}:${n}`, x]))), thing = (kind, name) => BY.get(`${kind}:${name}`), TYPES = new Set(ITEMS.guns.map((g) => g.kind)), KINDS = ['gun', 'part', 'throw', 'heal', 'armor', 'car', 'zone', 'etc'];
const older = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); return x[0] - y[0] || x[1] - y[1]; };
// 패치 v의 앞뒤로 게임에 있었나. log에 적힌 첫 일이 +이면 그 전에는 없었다
const lived = (x, v) => { if (x.log.some(([, at]) => at === v)) return false; const before = x.log.findLast(([, at]) => older(at, v) < 0); return before ? before[0] === '+' : x.log[0]?.[0] !== '+'; };
// 패치마다 이름을 맞추고, items.js의 log로 신규·삭제·재등장 줄을 붙인 것
const named = (p, things = THINGS) => {
  const rows = p.rows.map((r) => ({ ...r, item: thing(r.kind, r.item)?.name ?? r.item }));
  for (const x of things) x.log.forEach(([op, v], i) => { if (v !== p.v || (op === '+' && !i && rows.some((r) => r.mark === 'new' && r.kind === x.kind && r.item === x.name))) return; rows.push({ kind: x.kind, item: x.name, stat: '등장', mark: op === '-' ? 'gone' : i ? 'back' : 'new' }); });
  return { ...p, rows: rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || i - j).map(([r]) => r) };
};
export const LOG = PATCHES.map((p) => named(p)), bare = (s) => s.replace(/ \([^)]*제외\)$/, '');
// 총 하나의 바뀐 기록, 새 패치부터. 종류 전체(LMG)를 고친 것은 그때 게임에 있었고, 제외되지 않았고, 같은 수치를 따로 고치지 않은 총에만 넣는다
export const historyOf = (name, log = LOG) => { const x = thing('gun', name); return log.flatMap((p) => {
  const own = p.rows.filter((r) => r.kind === 'gun' && r.item === name), but = (r) => r.stat.match(/\(([^)]*) 제외\)$/)?.[1].split('·').some((n) => (thing('gun', n)?.name ?? n) === name);
  const l = p.rows.filter((r) => own.includes(r) || (r.kind === 'gun' && r.item === x?.group && lived(x, p.v) && !but(r) && !own.some((o) => bare(o.stat) === bare(r.stat)))); return l.length ? [{ ...p, rows: l }] : [];
}); };

export function kit(root, { h, icon }) {
  const num = (v) => v.toLocaleString('ko-KR'), pct = (v, n = 1) => `${(v * 100).toFixed(n)}%`;
  const card = (title, side, head, rows) => h('section.statbox', {}, h('h2', {}, title, h('small', {}, side)), h('.sheet', {}, h('table.spots-table', {}, h('thead', {}, h('tr', {}, head.map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows))));
  const top = DATA.teams.top, own = (x) => { const [n] = x.all; return [pct(n / DATA.teams.all), h('small', {}, `${num(n)}팀`)]; };
  root.replaceChildren(h('.statgrid.kitpage', {},
    card('주무기 조합', `${num(DATA.games)}판 · 평균 생존 ${pct(DATA.late[0] / DATA.late[1])}`, ['조합', '사용률', '평균 발사 수', '5→7페이즈 생존'], DATA.pairs.slice(0, 16).map(({ ids, cells: [c], late: [a, b], shot: [men, used] }) => h('tr', {}, h('th', { scope: 'row' }, h('.pair', {}, ids.map((id) => h('span.g', {}, h('span.w', {}, icon({ id, name: nameOf(id) })), nameOf(id))))), h('td', {}, pct(c[3] / 1000), h('small', {}, `${num(c[0])}팀`)), h('td', {}, Object.entries(used).map(([k, v]) => h('div', {}, rounds(h, AMMO[k] ?? k), ' ', h('b', {}, num(Math.round(v / men))))), h('small', {}, `${num(men)}명`)), h('td', {}, pct(a / b), h('small', {}, `${num(b)}번`))))),
    card('특수 아이템', `${num(DATA.teams.all)}팀`, ['아이템', '보유', ...(top ? ['고티어'] : []), '사용', ...(top ? ['고티어'] : [])], Object.entries(DATA.items).sort((a, b) => b[1].all[0] - a[1].all[0]).map(([k, x]) => h('tr', {}, h('th', { scope: 'row' }, KITS[k]), h('td', {}, own(x)), top && h('td', {}, pct(x.top[0] / top), h('small', {}, `${num(x.top[0])}팀`)), h('td', {}, UNSEEN.has(k) ? '-' : pct(x.all[2] / x.all[0], 0)), top && h('td', {}, UNSEEN.has(k) || !x.top[0] ? '-' : pct(x.top[2] / x.top[0], 0)))))));
}

// 두 기간을 견준 표. sides: [앞, 뒤]
function versus({ h, icon }, [was, now]) {
  const num = (v) => v.toLocaleString('ko-KR'), pct = (v) => `${(v * 100).toFixed(1)}%`, step = (v) => (v === null ? '-' : h('b', {}, points(v)));
  const weapon = (id) => nameOf(id.replace(/^Weap/, 'Item_Weapon_')), sheet = (title, side, head, rows) => h('section.statbox', {}, h('h2', {}, title, h('small', {}, side)), h('.sheet', {}, h('table.spots-table', {}, h('thead', {}, h('tr', {}, head.map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows))));
  const line = (name, x, ...more) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, pct(x.now)), h('td', {}, step(x.was === null ? null : x.now - x.was)), more), HEAD = ['', '이번', '차이(%p)'];
  const guns = moved(was, now, 'gun', 'held').sort((a, b) => b.now - a.now).slice(0, 15), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), win = (s, id) => (s?.gun[id] ? (s.gunwon[id] ?? 0) / s.gun[id] : null);
  const by = moved(was && { by: was.by, all: sum(was.by) }, { by: now.by, all: sum(now.by) }, 'by', 'all').sort((a, b) => b.now - a.now).slice(0, 12);
  const ride = (s) => { const c = {}; for (const [id, n] of Object.entries(s.car)) { const k = carName(id); if (k) c[k] = (c[k] ?? 0) + n; } return { car: c, men: s.men }; }, car = moved(was && ride(was), ride(now), 'car', 'men').sort((a, b) => b.now - a.now).slice(0, 10);
  const far = (s) => { const all = sum(s.fight); return ['0~25m', '25~50m', '50~100m', '100~200m', '200m 이상'].map((n, i) => [n, [[0, 1], [1, 2], [2, 4], [4, 8], [8, 13]][i]]).map(([n, [a, b]]) => [n, Array.from({ length: b - a }, (_, k) => s.fight[a + k] ?? 0).reduce((x, y) => x + y, 0) / all]); }, f0 = was && far(was);
  return h('.statgrid.kitpage', {},
    h('.stack', {}, sheet('총 사용률', `${num(now.games)}판 / ${was ? num(was.games) : 0}판`, [...HEAD, '우승률', '차이(%p)'], guns.map((x) => line(h('span.g', {}, h('span.w', {}, icon({ id: x.id, name: nameOf(x.id) })), nameOf(x.id)), x, h('td', {}, pct(win(now, x.id))), h('td', {}, step(win(was, x.id) === null ? null : win(now, x.id) - win(was, x.id)))))),
      sheet('기절시킨 거리', `${num(sum(now.fight))}번`, HEAD, far(now).map(([n, v], i) => line(n, { now: v, was: f0 ? f0[i][1] : null })))),
    h('.stack', {}, sheet('기절시킨 수단', `${num(sum(now.by))}번`, HEAD, by.map((x) => line(weapon(x.id.startsWith('Weap') ? x.id : PROJ[x.id] ?? x.id), x))), sheet('탄 탈것', `${num(now.men)}명`, HEAD, car.map((x) => line(x.id, x)))));
}
const PROJ = { ProjGrenade_C: 'Item_Weapon_Grenade_C', PanzerFaust100M_Projectile_C: '판처파우스트', ProjC4_C: 'Item_Weapon_C4_C', Mortar_Projectile_C: '박격포', ProjMolotov_C: 'Item_Weapon_Molotov_C' };
const span = (last, from, to) => { const at = (n) => { const d = new Date(`${last}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`; }; return `${at(from)}~${at(to)}`; };

export function week(root, ui) {
  const { h } = ui, end = DATA.days[1], [was, now] = DATA.weeks;
  root.replaceChildren(h('p.kitspan', {}, h('b', {}, span(end, 6, 0)), h('small', {}, `전주 ${was ? span(end, 13, 7) : '기록 없음'}`)), versus(ui, [was, now]));
}

const MARKS = { new: '신규', gone: '삭제', back: '재등장' };
let which = 0, item = '', mode = 'patch'; // 화면을 떠났다 와도 고른 것이 남는다
export function patch(root, ui) {
  const { h, seg } = ui, out = h('div'), names = [...new Set([...ITEMS.guns.map((g) => g.full ?? g.name), ...LOG.flatMap((p) => p.rows.filter((r) => r.kind === 'gun' && !TYPES.has(r.item) && !r.item.includes('탄약')).map((r) => r.item))])].filter((n) => historyOf(n).length).sort((a, b) => a.localeCompare(b, 'ko')); if (!names.includes(item)) item = names.reduce((a, b) => (historyOf(b).length > historyOf(a).length ? b : a), names[0] ?? '');
  const show = (v, unit) => (v === null || v === undefined ? '-' : `${typeof v === 'number' ? v.toLocaleString('ko-KR') : v}${typeof v === 'number' ? unit ?? '' : ''}`), rate = (r) => { if (r.mark) return MARKS[r.mark]; const c = r.rate ?? change(r.from, r.to); return c === null ? '-' : `${c < 0 ? '-' : '+'}${Math.abs(c * 100).toFixed(1).replace(/\.0$/, '')}%`; };
  const rows = (l, first) => h('.sheet', {}, h('table.spots-table', {}, h('thead', {}, h('tr', {}, [...(first ? ['무기·장비'] : []), '수치', '전', '후', '증감'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, l.map((r, i) => h('tr', {}, first && h('th', { scope: 'row' }, l[i - 1]?.item === r.item ? '' : r.item), first ? h('td', {}, r.stat) : h('th', { scope: 'row' }, r.stat), h('td', {}, show(r.from, r.unit)), h('td', {}, r.to == null ? '-' : h('b', {}, show(r.to, r.unit))), h('td', {}, r.to == null || r.mark ? h('b', {}, rate(r)) : rate(r)))))));
  const top = (el) => h('.pick', {}, seg('보기', [['patch', '패치별'], ['gun', '무기별']], mode, (v) => { mode = v; draw(); }), el), link = (p) => p.url && h('a', { href: p.url, target: '_blank', rel: 'noopener' }, '패치노트');
  function draw() {
    if (mode === 'gun') {
      const pick = h('select', { 'aria-label': '무기', onchange: () => { item = pick.value; draw(); } }, names.map((n) => h('option', { value: n, selected: n === item }, n)));
      return out.replaceChildren(top(pick), h('ol.patchline', {}, historyOf(item).map((p) => h('li', {}, h('section.statbox', {}, h('h2', {}, p.v, h('small', {}, p.live), link(p)), rows(p.rows, false))))));
    }
    const p = LOG[which], [was, now] = p.v === DATA.patch.name ? DATA.patch.sides : [], pick = h('select', { 'aria-label': '패치', onchange: () => { which = Number(pick.value); draw(); } }, LOG.map((x, i) => h('option', { value: i, selected: i === which }, `${x.v} · ${x.live}`)));
    out.replaceChildren(top(pick), h('section.statbox', {}, h('h2', {}, p.v, h('small', {}, p.live), link(p)), p.rows.length ? rows(p.rows, true) : h('p.none', {}, '수치 변경 없음')),
      ...(was && now ? [h('section.patchreal', {}, h('h2', {}, '패치 전후 실측'), versus(ui, [was, now]))] : []));
  }
  out.className = 'patchpage'; root.replaceChildren(out); draw();
}
