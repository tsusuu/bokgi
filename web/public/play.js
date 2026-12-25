import { COUNT, FIELDS, count, mine, pool, terrain } from './mine.js';
import { unpack } from './mortar.js';
import data from './plays.js';
import { who as veiled } from './veil.js';

// 고티어 플레이: 낙하, 파밍, 자리, 양각을 티어 상위 사람과 그 밖의 경쟁전 사람으로 견준다. 수는 learn/play.py가 세어 둔 것(plays.js)이고, 이 화면은 나누기만 한다. 나와 견줄 때는 내 매치를 이 PC에서 같은 방법으로 센다(mine.js)
const PICS = { Baltic_Main: 'Erangel_8160', Desert_Main: 'Miramar_Main', Neon_Main: 'Rondo_Main', Tiger_Main: 'Taego_Main' };
const AMMO = [['556mm', '5.56mm'], ['762mm', '7.62mm'], ['9mm', '9mm'], ['12Guage', '12게이지'], ['45ACP', '.45'], ['300Magnum', '.300'], ['57mm', '5.7mm'], ['40mm', '40mm']];
const ITEMS = [['bandage', '붕대'], ['firstaid', '구급상자'], ['medkit', '의료용 키트'], ['drink', '에너지 드링크'], ['pill', '진통제'], ['syringe', '아드레날린'], ['smoke', '연막탄'], ['frag', '수류탄'], ['molotov', '화염병'], ['flash', '섬광탄'], ['bluezone', '블루존 수류탄']];
const KINDS = [[2, '대도시'], [1, '작은 지역'], [0, '짤파밍']];
const DID = [['hold', '제자리'], ['move', '걸어서 이동'], ['car', '차로 이동'], ['smoke', '연막'], ['new', '새 적에게 반격'], ['old', '앞의 적 계속 사격'], ['mate', '팀원이 새 적 사격'], ['heal', '회복']];

// 한 무리의 맵 하나(없으면 네 맵)를 이름마다 { 칸: 수 }로 더한다
export function merge(c, map) {
  const out = {}; for (const [m, l] of Object.entries(c ?? {})) if (!map || m === map) for (const [k, bins] of Object.entries(l)) for (const [b, n] of Object.entries(bins)) (out[k] ??= {})[b] = (out[k][b] ?? 0) + n;
  return out;
}
const total = (b = {}) => Object.values(b).reduce((a, n) => a + n, 0);
// 칸 [k*step, (k+1)*step)에 센 수의 가운데 값. 칸 안에서는 고르게 퍼진 것으로 본다
export function median(bins, step) { const half = total(bins) / 2; let sum = 0; for (const [k, n] of Object.entries(bins ?? {}).map(([k, n]) => [Number(k), n]).sort((a, b) => a[0] - b[0])) { if (sum + n >= half) return (k + (half - sum) / n) * step; sum += n; } return null; }
const div = (a, b) => (b ? a / b : null);
// 화면에 쓰는 값. 몫은 0~1, 거리는 m, 시간은 분. least: 이보다 적게 센 가운데 값은 보이지 않는다
export function sums(x, least = 20) {
  const at = (k, b = 0) => x[k]?.[b] ?? 0, below = (k, n) => Object.entries(x[k] ?? {}).reduce((a, [b, c]) => a + (Number(b) < n ? c : 0), 0), all = total(x.kind), kill = at('react');
  const full = x.belt_meet ? at('belt_meet') : at('bag_meet'), ammo = (k) => AMMO.reduce((a, [id]) => a + at(k, id), 0), belt = x.belt_move ? at('belt_move') : at('bag_move'), carry = (k, id) => div(at(k, id), at(k));
  return {
    men: at('men'), games: at('games'), grid: x.grid ?? {}, gap: median(x.gap, 100), gaps: [[0, 5], [5, 10], [10, 15], [15, 31]].map(([a, b]) => div(below('gap', b) - below('gap', a), total(x.gap))),
    kinds: Object.fromEntries(KINDS.map(([k]) => [k, { part: div(at('kind', k), all), leave: total(x[`leave${k}`]) >= least ? median(x[`leave${k}`], .5) : null, stay: div(at('stay', k), at('kind', k)) }])),
    ride: div(at('ride', 1), total(x.ride)), rounds: div(ammo('bag_move'), belt), meet: { n: at('bag_meet'), teams: div(total(x.meet), at('squad')), when: total(x.meet) >= Math.min(least, 5) ? median(x.meet, .5) : null, share: div(at('share', 1), total(x.share)), rounds: div(ammo('bag_meet'), full), ammo: Object.fromEntries(AMMO.map(([id]) => [id, div(at('bag_meet', id), full)])) },
    ammo: Object.fromEntries(AMMO.map(([id]) => [id, div(at('bag_move', id), ammo('bag_move'))])),
    items: Object.fromEntries(ITEMS.map(([id]) => [id, { move: carry('bag_move', id), three: carry('bag_3', id), five: carry('bag_5', id), meet: carry('bag_meet', id), used: div(at('used', id), at('men')) }])),
    rings: Array.from({ length: 8 }, (_, i) => i + 1).map((n) => { const s = x[`spot${n}`] ?? {}, set = total(x[`set${n}`]); return { n, teams: set, first: div(below(`new${n}`, 4), total(x[`new${n}`])), inside: div(below(`set${n}`, 4), set), off: median(x[`set${n}`], .25), house: div(s.house ?? 0, s.n), high: div(s.high ?? 0, s.n), car: div(s.car ?? 0, s.n), wide: total(x[`wide${n}`]) ? median(x[`wide${n}`], 25) : null, alone: div(at(`alone${n}`, 1), total(x[`alone${n}`])) }; }),
    flank: { n: at('flank'), rate: div(at('flank'), at('fights')), now: div(at('flank_now'), at('flank')), third: div(at('flank_third', 1), at('flank')), react: kill, fell: div(at('react_fell'), kill), did: Object.fromEntries(DID.map(([k]) => [k, { part: div(at('react_did', k), kill), n: at('react_did', k), fell: div(at('react_down', k), at('react_did', k)) }])) },
  };
}

let map = '', versus = false, name = ''; // versus: 나와 고티어를 견주는 중, name: 누구의 기록과 견줄지
export default async function play(root, { h, seg, mapName, signal, find, front }) {
  const pct = (v) => (v === null ? '-' : `${Math.round(v * 100)}%`), fix = (v, n = 1, unit = '') => (v === null ? '-' : `${v.toLocaleString('ko-KR', { minimumFractionDigits: n, maximumFractionDigits: n })}${unit}`);
  const people = [...new Set([find.self(), ...find.stars(), ...find.names()].filter(Boolean))]; if (!people.includes(name)) name = people[0] ?? '';
  let own = null, said = ''; // own: 내 경쟁전을 센 수, said: 세는 동안 보일 글
  const read = async () => {
    const who = name, off = () => signal.aborted || who !== name, say = (text) => { if (off()) return; said = text; const el = root.querySelector('.told'); if (el) el.textContent = text; }; say('내 매치 불러오는 중');
    try {
      const land = Object.fromEntries(await Promise.all(FIELDS.map(async (m) => [m, await terrain(m, unpack)]))), r = await mine(find, who, 'play', COUNT, (m, i) => count(m, i, land[m.map]), { signal, front, step: (n, of) => say(`${n}/${of} 계산 중`) });
      if (off()) return; if (r.failed) return say(r.failed); own = pool(r.list); said = '';
    } catch (e) { console.error(e); return say('내 매치를 불러오지 못함'); }
    draw();
  };
  const draw = () => {
    const top = sums(merge(data.c.top, map)), rest = sums(merge(data.c.rest, map)), both = top.men > 0, me = versus && own ? sums(merge(own, map), 3) : null, [a, b] = me ? [me, both ? top : rest] : both ? [top, rest] : [rest, null], names = me ? ['나', both ? '고티어' : '경쟁전'] : both ? ['고티어', '그 외'] : ['경쟁전'];
    // 가로 막대. 노란 막대가 나(또는 고티어), 회색이 견주는 쪽
    const bars = (rows, text, full) => { const vals = rows.map(([label, f]) => [label, f(a), b && f(b)]), most = full ?? Math.max(...vals.flatMap(([, x, y]) => [x ?? 0, y ?? 0]), 1e-9), line = (who, v, tone) => h(`div${tone}`, {}, who && h('em', {}, who), h('i', { 'aria-hidden': 'true', style: `--v:${(v ?? 0) / most * 100}%` }), h('b', {}, text(v))); return h('.meters', {}, vals.map(([label, x, y]) => h('.metline', {}, h('span', {}, label), h('div', {}, line(b && names[0], x, ''), b && line(names[1], y, '.base'))))); };
    const table = (head, rows) => h('.sheet', {}, h('table', {}, h('tr', {}, head.map((x) => h('th', { scope: 'col' }, x))), rows.map((l) => h('tr', {}, l.map((x) => h('td', {}, x))))));
    const duo = (f) => (b ? [f(a), h('span.dim', {}, f(b))] : [f(a)]), pair = (label) => (b ? [label, h('span.dim', {}, names[1])] : [label]);
    const card = (title, note, chart, sheet) => h('section.statbox', {}, h('h2', {}, title, note && h('small', {}, note)), chart, sheet && h('details', {}, h('summary', {}, '상세보기'), sheet));
    // 낙하 지점: 204m 칸마다의 몫. 진할수록 많이 내린 곳
    const heat = (m) => {
      const s = sums(merge(me ? own : both ? data.c.top : data.c.rest, m)), most = Math.max(...Object.values(s.grid), 1), cv = h('canvas', { width: 40, height: 40, role: 'img', 'aria-label': `${mapName(m)} 낙하 지점 분포` }), g = cv.getContext('2d');
      for (const [k, n] of Object.entries(s.grid)) { g.fillStyle = `rgb(255 205 40 / ${Math.min(1, Math.sqrt(n / most)) * .9})`; g.fillRect(k % 40, Math.floor(k / 40), 1, 1); }
      return h('figure', {}, h('div', { style: `background-image:url(maps/${PICS[m]}_s.webp)` }, cv), h('figcaption', {}, mapName(m)));
    };
    const rings = a.rings.filter((r) => r.teams >= (me ? 3 : 20)), foe = (r) => b?.rings[r.n - 1];
    const line = (title, f, text, full = 1) => h('div', {}, h('h3', {}, title), h('.phases', {}, rings.map((r) => h('div', {}, h('b', {}, text(f(r))), h('span', {}, h('i', { 'aria-hidden': 'true', style: `--v:${Math.min(1, (f(r) ?? 0) / full) * 100}%` }), b && h('i.base', { 'aria-hidden': 'true', style: `--v:${Math.min(1, (f(foe(r)) ?? 0) / full) * 100}%` })), h('small', {}, r.n), b && h('small.dim', {}, text(f(foe(r))))))));
    const wide = Math.max(...rings.flatMap((r) => [r.wide ?? 0, foe(r)?.wide ?? 0]), 1);
    root.replaceChildren(h('.playpage', {}, h('.pick', {}, seg('맵', [['', '전체'], ...Object.keys(PICS).map((m) => [m, mapName(m)])], map, (v) => { map = v; draw(); }), name && seg('비교', [[false, both ? '고티어' : '경쟁전'], [true, both ? '나와 고티어' : '나와 경쟁전']], versus, (v) => { versus = v; if (v && !own) { draw(); read(); } else { said = ''; draw(); } }), versus && people.length > 1 && h('select', { 'aria-label': '누구의 기록', onchange: (e) => { name = people[e.target.value]; own = null; draw(); read(); } }, people.map((n, i) => h('option', { value: i, selected: n === name }, veiled(n)))), h('.told', { role: 'status' }, said || (me ? `내 스쿼드 경쟁전 ${me.games}매치` : both ? `고티어 ${top.men.toLocaleString('ko-KR')}건 · 그 외 경쟁전 ${rest.men.toLocaleString('ko-KR')}건 · ${data.at}` : `스쿼드 경쟁전 ${data.games.toLocaleString('ko-KR')}판 · ${data.at}`))),
      h('.statgrid', {},
        h('section.statbox.wide', {}, h('h2', {}, '첫 낙하 지점', h('small', {}, names[0])), h(`.drops${map ? '.one' : ''}`, {}, (map ? [map] : Object.keys(PICS)).map(heat))),
        card('낙하 지역', null, bars(KINDS.map(([k, label]) => [label, (s) => s.kinds[k].part]), pct, 1)),
        card('비행기 경로와의 거리', `중앙값 ${fix(a.gap, 0, 'm')}${b ? ` · ${names[1]} ${fix(b.gap, 0, 'm')}` : ''}`, bars(['500m 안', '500~1000m', '1000~1500m', '1500m 넘게'].map((label, i) => [label, (s) => s.gaps[i]]), pct, 1)),
        card('이동까지 걸린 시간', null, bars(KINDS.map(([k, label]) => [label, (s) => s.kinds[k].leave]), (v) => fix(v, 1, '분')), table(['', ...pair('차로 이동'), ...pair('이동 전 사망')], KINDS.map(([k, label]) => [label, ...(k === 2 ? duo((s) => pct(s.ride)) : b ? ['', ''] : ['']), ...duo((s) => pct(s.kinds[k].stay))]))),
        card('이동할 때까지 주운 탄', `1인 ${fix(a.rounds, 0, '발')}${b ? ` · ${names[1]} ${fix(b.rounds, 0, '발')}` : ''}`, bars(AMMO.filter(([id]) => (a.ammo[id] ?? 0) > .005 || (b?.ammo[id] ?? 0) > .005).map(([id, label]) => [label, (s) => s.ammo[id]]), pct, 1)),
        h('.stack', {}, card('집결 뒤 가진 소모품', '1인 평균', bars(ITEMS.map(([id, label]) => [label, (s) => s.items[id].meet]), (v) => fix(v, 1, '개')), table(['', ...pair('이동할 때'), ...pair('3페이즈'), ...pair('5페이즈'), ...pair('한 판 사용')], ITEMS.map(([id, label]) => [label, ...['move', 'three', 'five', 'used'].flatMap((k) => duo((s) => fix(s.items[id][k])))]))),
          card('양각에 걸림', `${a.flank.n.toLocaleString('ko-KR')}번`, bars([['맞은 교전 중', (s) => s.flank.rate], ['3초 안 쓰러짐', (s) => s.flank.now], ['다른 팀에게', (s) => s.flank.third]], pct, 1))),
        h('.stack', {}, card('집결 뒤 가진 탄', `1인 ${fix(a.meet.rounds, 0, '발')}${b ? ` · ${names[1]} ${fix(b.meet.rounds, 0, '발')}` : ''}`, bars(AMMO.filter(([id]) => (a.meet.ammo[id] ?? 0) >= 1 || (b?.meet.ammo[id] ?? 0) >= 1).map(([id, label]) => [label, (s) => s.meet.ammo[id]]), (v) => fix(v, 0, '발')), table(['', names[0], ...(b ? [names[1]] : [])], [['착지에서 집결까지', ...duo((s) => fix(s.meet.when, 1, '분'))], ['집결한 팀', ...duo((s) => pct(s.meet.teams))], ['물건을 나눈 팀', ...duo((s) => pct(s.meet.share))]])),
          card('양각 대처', `${a.flank.react.toLocaleString('ko-KR')}번`, bars(DID.map(([k, label]) => [label, (s) => s.flank.did[k].part]), pct, 1), table(['', ...pair('30초 안 쓰러짐')], [['전체', ...duo((s) => pct(s.flank.fell))], ...DID.map(([k, label]) => [label, ...duo((s) => (s.flank.did[k].n >= (s === me ? 5 : 20) ? pct(s.flank.did[k].fell) : '-'))])]))),
        h('section.statbox.wide', {}, h('h2', {}, '페이즈별 자리'), h('.lines', {}, line('흰 원 안에 있는 팀', (r) => r.inside, pct), line('건물 안팎', (r) => r.house, pct), line('높은 곳', (r) => r.high, pct), line('차에 탄 사람', (r) => r.car, pct), line('가장 먼 팀원과의 거리', (r) => r.wide, (v) => fix(v, 0, 'm'), wide), line('팀원과 100m 이상 떨어짐', (r) => r.alone, pct))))));
  };
  draw(); if (versus && name) read();
}
