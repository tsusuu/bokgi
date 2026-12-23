// 내 경쟁전 매치를 통계와 견준다. 계산은 모두 이 PC에서, 한 판에 한 번만 한다(kept.js의 digest)
import { MAPS } from './review.js';

// 이 사람의 스쿼드(TPP) 경쟁전을 판마다 make(Match, 번호)로 줄인 값. kind와 v는 digest와 같다. 반환: { list } 또는 { failed: 까닭 }
export async function mine(find, name, kind, v, make, { signal, step, front }) {
  const r = await find.starred(name); if (!r.id) return { failed: r.none ? '없는 닉네임' : r.hidden ? '매치 기록 비공개' : r.wait ? `검색 한도, ${r.wait}초 후 다시` : '검색 실패' };
  const ids = (await find.past(r.id)).filter((g) => g.info.type === 'competitive' && g.info.mode === 'squad' && !g.thin).map((g) => g.id); // tier.js와 같은 매치
  return { list: await find.digest(kind, v, r.id, ids, make, { signal, step, ready: front }) };
}

// 고티어 플레이와 같은 뜻으로 한 판을 센다. 세는 법은 learn/play.py의 one과 같아야 한다(확인: web/test/mine.test.js)
export const COUNT = 2; // 세는 법을 바꾸면 올린다
const BAG = { Item_Heal_Bandage_C: 'bandage', Item_Heal_FirstAid_C: 'firstaid', Item_Heal_MedKit_C: 'medkit', Item_Boost_EnergyDrink_C: 'drink', Item_Boost_PainKiller_C: 'pill', Item_Boost_AdrenalineSyringe_C: 'syringe', Item_Weapon_SmokeBomb_C: 'smoke', Item_Weapon_Grenade_C: 'frag', Item_Weapon_Molotov_C: 'molotov', Item_Weapon_FlashBang_C: 'flash', Item_Weapon_BluezoneGrenade_C: 'bluezone' };
const LOAD = Object.fromEntries(Object.entries({ '556mm': 'AUG FAMASG2 G36C HK416 K2 M16A4 M249 Mini14 Mk12 QBU88 QBZ95 SCAR-L', '762mm': 'ACE32 AK47 BerylM762 DP28 Dragunov FNFal Groza Kar98k M24 MG3 Mk14 Mk47Mutant Mosin RPD SKS', '9mm': 'BizonPP19 G18 JS9 M9 MP5K MP9 Thompson UMP UZI VSS Vector vz61Skorpion', '12Guage': 'Berreta686 DP12 OriginS12 Saiga12 Sawnoff Winchester', '300Magnum': 'AWM', '57mm': 'P90' }).flatMap(([k, l]) => l.split(' ').map((g) => [`Item_Weapon_${g}_C`, k]))); // 탄마다 쏘는 총
const CELL = 408, cell = (p) => { const k = (v) => Math.min(CELL - 1, Math.max(0, Math.floor(v / 20))); return k(p.y) * CELL + k(p.x); }, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const FIELDS = ['Baltic_Main', 'Desert_Main', 'Neon_Main', 'Tiger_Main'];

// 비행기 경로: 사람마다 뛰어내린 때와 자리를 시각에 대한 직선으로. 뛰어내린 사람이 적거나 직선에서 30m 넘게 벗어나면 null
function plane(m) {
  const l = m.rides.filter((r) => !r[4] && m.strings[r[2]] === 'DummyTransportAircraft_C').map((r) => ({ t: r[0], p: m.pos(r[1], r[0]) })).filter((x) => x.p); if (l.length < 20) return null;
  const mean = (f) => l.reduce((a, x) => a + f(x), 0) / l.length, t = mean((x) => x.t), xs = mean((x) => x.p.x), ys = mean((x) => x.p.y), v = mean((x) => (x.t - t) ** 2); if (!v) return null;
  const vx = mean((x) => (x.t - t) * (x.p.x - xs)) / v, vy = mean((x) => (x.t - t) * (x.p.y - ys)) / v, on = (at) => ({ x: xs + vx * (at - t), y: ys + vy * (at - t) });
  if (l.some((x) => far(on(x.t), x.p) > 30)) return null;
  const ts = l.map((x) => x.t); return [on(Math.min(...ts)), on(Math.max(...ts))];
}

// land: { kinds: 칸마다 2 대도시·1 작은 지역·0 짤파밍, why: 칸마다의 까닭(maps/<맵>_z.webp 셋째 장) }. 반환: { map, c: { 이름: { 칸: 수 } } }, 셀 수 없는 판은 c가 null
export function count(m, i, land) {
  const map = m.map, line = land && plane(m); if (!line) return { map, c: null };
  const { kinds, why } = land;
  const c = {}, add = (name, bin = 0, n = 1) => { (c[name] ??= {})[bin] = (c[name][bin] ?? 0) + n; }, team = m.team[i], squad = m.team.flatMap((t, j) => (t === team ? [j] : [])), dead = m.team.map((_, j) => m.kills.find((k) => k[3] === j)?.[0] ?? Infinity);
  const at = (j, t) => { if (!m.alive(j, t)) return null; let best = null; for (const q of m.tracks[j]) if (!best || Math.abs(q.t - t) < Math.abs(best.t - t)) best = q; return best && Math.abs(best.t - t) <= 300 ? best : null; };
  add('games'); add('men');
  // 첫 낙하와 이동
  const [p, q] = line, size = far(p, q) || 1, d = { x: (q.x - p.x) / size, y: (q.y - p.y) / size }, fell = m.rides.find((r) => r[1] === i && m.strings[r[2]] === 'parachute')?.[0]; let left = null;
  if (fell !== undefined) {
    const v = m.pos(i, fell), on = Math.min(size, Math.max(0, (v.x - p.x) * d.x + (v.y - p.y) * d.y)), gap = Math.hypot(v.x - p.x - d.x * on, v.y - p.y - d.y * on), kind = kinds[cell(v)], l = m.tracks[i].filter((x) => x.t >= fell && x.t < dead[i]);
    add('drop'); add('kind', kind); add('gap', Math.min(30, Math.floor(gap / 100))); add('grid', Math.min(39, Math.floor(v.y / 204)) * 40 + Math.min(39, Math.floor(v.x / 204)));
    const go = l.find((x) => far(x, v) > 400 && l.every((y) => y.t <= x.t || y.t > x.t + 600 || far(y, v) > 400));
    if (go) { left = go.t; add(`leave${kind}`, Math.min(40, Math.floor((left - fell) / 300))); add('ride', go.st & 1); } else add('stay', kind);
  }
  // 자기장: 흰 원이 바뀐 때(t)와 그 뒤 파란 원이 줄기 시작한 때(go)
  const rings = []; let r = 0; m.zones.forEach((z, k) => { if (k && z[6] > 0 && Math.abs(z[6] - r) > 2) { r = z[6]; rings.push({ t: z[0], blue: z[3], x: z[4], y: z[5], r, go: null }); } const o = rings.at(-1); if (o && o.go === null && z[3] < o.blue - 2) o.go = z[0]; });
  // 가진 물건: 주운 것 - 버린 것 - 쓴 것
  const id = (k) => BAG[m.strings[k]] ?? m.strings[k].match(/^Item_Ammo_(.+)_C$/)?.[1], hold = [...m.items.filter((x) => x[1] === i && BAG[m.strings[x[2]]]).map((x) => [x[0], id(x[2]), x[3]]), ...(m.rounds ?? []).filter((x) => x[1] === i).map((x) => [x[0], id(x[2]), x[3]]), ...[...m.uses, ...m.throws].filter((x) => x[1] === i && BAG[m.strings[x[2]]]).map((x) => { add('used', id(x[2])); return [x[0], id(x[2]), -1]; })].sort((a, b) => a[0] - b[0]);
  // 집결: 살아 있는 팀원이 모두 첫 파밍을 끝낸 뒤 처음으로 100m 안에 30초 모인 때. 그 뒤 1분 동안 나눈 것(버린 것을 팀원이 1분 안에 10m 안에서 주움)이 없을 때 가진 것을 센다
  const fire = m.shots.filter((x) => x[1] === i && LOAD[m.strings[x[2]]]).map((x) => [x[0], LOAD[m.strings[x[2]]], -1]), downs = squad.map((j) => [j, m.rides.find((r) => r[1] === j && m.strings[r[2]] === 'parachute')?.[0]]).filter(([, t]) => t !== undefined); let meet = null;
  if (downs.length > 1) {
    add('squad');
    const done = (j, t) => { if (j === i && left !== null) return left; const v = m.pos(j, t), l = m.tracks[j].filter((x) => x.t >= t && x.t < dead[j]); return l.find((x) => far(x, v) > 400 && l.every((y) => y.t <= x.t || y.t > x.t + 600 || far(y, v) > 400))?.t ?? Math.min(dead[j], m.end); };
    let run = 0; for (let now = Math.max(...downs.map(([j, t]) => done(j, t))); now < m.end; now += 100) {
      const on = downs.filter(([j]) => m.alive(j, now)).map(([j]) => at(j, now)); run = on.length > 1 && on.every(Boolean) && on.every((a) => on.every((b) => far(a, b) <= 100)) ? run + 1 : 0; if (run * 100 <= 300) continue;
      const bag = [...m.items, ...(m.rounds ?? [])].filter((x) => squad.includes(x[1]) && (BAG[m.strings[x[2]]] || /^Item_Ammo_/.test(m.strings[x[2]]))), took = bag.filter((x) => x[3] > 0), gave = bag.filter((x) => x[3] < 0 && took.some((y) => y[2] === x[2] && y[1] !== x[1] && y[0] >= x[0] && y[0] - x[0] <= 600 && far(m.pos(x[1], x[0]), m.pos(y[1], y[0])) <= 10)).map((x) => x[0]).sort((a, b) => a - b);
      meet = now + 300; for (const g of gave) if (g > meet - 600 && g <= meet) meet = g + 600;
      add('meet', Math.min(60, Math.floor((meet - Math.max(...downs.map(([, t]) => t))) / 300))); add('share', gave.some((g) => g <= meet) ? 1 : 0); break;
    }
  }
  for (const [name, t] of [['move', left], ['meet', meet], ['3', rings[2]?.t], ['5', rings[4]?.t]]) if (t != null && m.alive(i, t)) {
    const born = Math.max(...m.lives[i].map(([a]) => a).filter((a) => a <= t)); // 죽으면 가진 것을 잃는다
    const have = {}; for (const [when, k, n] of name === 'meet' ? [...hold, ...fire].sort((a, b) => a[0] - b[0]) : hold) if (when >= born && when <= t) have[k] = Math.max(0, (have[k] ?? 0) + n);
    add(`bag_${name}`); add(`belt_${name}`, 0, m.rounds ? 1 : 0); for (const [k, n] of Object.entries(have)) add(`bag_${name}`, k, n);
  }
  // 자기장이 줄기 시작할 때 팀의 자리
  rings.slice(0, 8).forEach((o, k) => { for (const [name, t] of [['new', o.t], ['set', o.go]]) {
    const on = t === null ? [] : squad.map((j) => at(j, t)).filter(Boolean), n = k + 1; if (!on.length) continue;
    const mid = { x: on.reduce((a, x) => a + x.x, 0) / on.length, y: on.reduce((a, x) => a + x.y, 0) / on.length }; add(`${name}${n}`, Math.floor(Math.min(2.99, far(mid, o) / o.r) * 4)); if (name === 'new') continue;
    add(`men${n}`, on.length); add(`spot${n}`, 'n', on.length); for (const x of on) { const y = why[cell(x)]; add(`spot${n}`, 'house', y & 1); add(`spot${n}`, 'high', y >> 4 & 1); add(`spot${n}`, 'car', x.st & 1); }
    if (on.length > 1) { add(`wide${n}`, Math.min(39, Math.floor(Math.max(...on.flatMap((a) => on.map((b) => far(a, b)))) / 25))); add(`alone${n}`, on.some((a) => on.every((b) => a === b || far(a, b) > 100)) ? 1 : 0); }
  } });
  // 양각
  const falls = (j) => [...m.knocks.filter((x) => x[2] === j), ...m.kills.filter((x) => x[3] === j)].map((x) => x[0]), lying = (j, t) => { const g = Math.max(-1, ...falls(j).filter((f) => f < t)); return g >= 0 && !m.revives.some((x) => x[2] === j && x[0] > g && x[0] <= t) && !m.lives[j].some(([a]) => a > g && a <= t); };
  const hits = m.dmg.filter((x) => m.foe(x[1], x[2]) && (m.team[x[1]] === team || m.team[x[2]] === team)); let last = -Infinity, front = {}, done = new Set(), hurt = false;
  hits.forEach((x, n) => {
    const t = x[0], ours = m.team[x[1]] === team, me = ours ? x[1] : x[2], foe = ours ? x[2] : x[1], a = m.pos(me, t), b = m.pos(foe, t);
    if (t - last > 600) { front = {}; done = new Set(); hurt = false; } last = t; if (!ours && !hurt) { hurt = true; add('fights'); }
    const v = { x: b.x - a.x, y: b.y - a.y }, old = front[me], on = old && t - old.t <= 300;
    if (!ours && on && old.foe !== foe && v.x * old.v.x + v.y * old.v.y < 0 && !done.has(me) && !lying(me, t)) {
      done.add(me); add('flank'); add('flank_third', m.team[foe] === m.team[old.foe] ? 0 : 1); const down = Math.min(Infinity, ...falls(me).filter((f) => f >= t));
      if (down <= t + 30) add('flank_now');
      else {
        const did = new Set(), until = Math.min(t + 150, down), later = hits.slice(n + 1).filter((y) => y[0] <= until && m.team[y[1]] === team), p0 = at(me, t), p1 = at(me, Math.min(t + 100, until)), fall = down <= t + 300 ? 1 : 0;
        if (m.throws.some((y) => y[0] >= t && y[0] <= until && m.team[y[1]] === team && /Smoke/.test(m.strings[y[2]]))) did.add('smoke');
        if (later.some((y) => y[1] === me && y[2] === foe)) did.add('new');
        if (later.some((y) => y[1] === me && y[2] === old.foe)) did.add('old');
        if (later.some((y) => y[1] !== me && m.team[y[2]] === m.team[foe])) did.add('mate');
        if (m.uses.some((y) => y[0] >= t && y[0] <= until && y[1] === me && /^Item_Heal/.test(m.strings[y[2]]))) did.add('heal');
        if (p0 && p1) did.add(p1.st & 1 ? 'car' : far(p0, p1) > 15 ? 'move' : 'hold');
        add('react'); add('react_fell', 0, fall); for (const k of did) { add('react_did', k); add('react_down', k, fall); }
      }
    }
    if (ours || !on || old.foe === foe) front[me] = { t, foe, v };
  });
  return { map, c };
}

// 판을 세는 데 드는 맵 자료. 맵마다 한 번만 받는다
const lands = new Map(); let kinds;
export async function terrain(map, unpack) {
  if (!lands.has(map)) { kinds ??= unpack('maps/kinds.webp'); const [k, z] = await Promise.all([kinds, unpack(`maps/${MAPS[map][2]}_z.webp`)]), n = CELL * CELL, f = FIELDS.indexOf(map); lands.set(map, { kinds: new Uint8Array(k, f * n, n), why: new Uint8Array(z, 2 * n, n) }); }
  return lands.get(map);
}
// 줄인 판들을 화면의 수 모양 { 맵: { 이름: { 칸: 수 } } }으로 더한다
export function pool(list) { const out = {}; for (const { map, c } of list) if (c) for (const [k, bins] of Object.entries(c)) for (const [b, n] of Object.entries(bins)) { const o = (out[map] ??= {})[k] ??= {}; o[b] = (o[b] ?? 0) + n; } return out; }
