// '아는 적만': 우리 팀이 그때 들을 수 있었던 소리와, 소리 낸 적이 지형이나 건물에 가렸는지. 매치와 팀마다 한 번만 센다(tally.js의 Worker, 없으면 화면에서 나눠)
import { houses } from './houses.js';
import { READY, heights, unpack } from './mortar.js';
import { MAPS, upto } from './review.js';

// 들리는 거리(m) [맨 총, 소음기]. 배그가 밝힌 값이 없어 유저가 게임에서 잰 값 중 짧은 쪽을 쓴다. 출처는 README '아는 적만'. 잰 값이 없는 무기는 넣지 않는다
const AR = [500, 200], SR = [600, 500], SMG = [300, 100], PISTOL = [400, 100];
const GUNS = [[/ACE32|AK47|AUG|Beryl|FAMAS|G36C|Groza|HK416|_K2_|M16A4|Mk47|QBZ|SCAR/, AR], [/Kar98|M24_|AWM|_L6_|Mosin/, SR], [/Bizon|MP5K|MP9|Thompson|UMP|UZI|Vector|JS9/, SMG], [/_M9_|M1911|Nagant|G18|DesertEagle|Rhino|Skorpion/, PISTOL], [/VSS/, [90, 90]], [/Mini14/, [500, 0]]];
const BOOMS = [[/Weapon_Grenade/, 800], [/Molotov/, 30]], CAR = 200, RUN = 56, FAST = 4; // FAST: 이보다 빠르면(m/s) 뛰는 것으로 본다
const HOLD = 30, STEP = 10, QUIET = new Set([null, 'chute', 'air', 'pickup', 'redeploy', 'glider', 'bicycle']);
export const range = (id, hush) => GUNS.find(([re]) => re.test(id))?.[1][hush ? 1 : 0] ?? 0;

// a에서 b가 지형과 건물에 가리지 않는지. field: mortar.js의 높이, top(p): 건물이 땅에서 솟은 높이. 격자가 10m라 양 끝 10m와 SLACK(m)까지는 가린 것으로 보지 않는다
const EYE = .6, SLACK = 2;
export function clear(field, a, b, top) {
  const l = Math.hypot(b.x - a.x, b.y - a.y), h0 = Math.max(a.z, field.height(a)) + EYE, h1 = Math.max(b.z, field.height(b)) + EYE;
  for (let d = STEP; d < l - STEP; d += STEP / 2) { const k = d / l, p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; if (field.height(p) + (top?.(p) ?? 0) > h0 + (h1 - h0) * k + SLACK) return false; }
  return true;
}

// { marks: 소리만 들은 것 [시작, 끝, x, y, 종류, 사람], shown: 사람마다 [시작, 끝](가리지 않아 자리까지 안 것) }. 종류: 0 총성, 1 폭음, 2 차, 3 발소리. field가 없으면 모두 소리로만
export function* sense(m, team, field = null, top = null) {
  const us = m.teams.find((x) => x.id === team).members, marks = [], shown = {}, last = new Map();
  const near = (p, t, far, feet) => us.flatMap((j) => { if (t < m.landed[j] || !m.alive(j, t) || (feet && m.ride(j, t))) return []; const q = m.pos(j, t); return q && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= far ? [q] : []; });
  const hear = (t, i, p, kind, l) => {
    if (kind !== 1 && field && l.some((q) => clear(field, q, p, top))) { const s = shown[i] ??= [], z = s.at(-1); if (z && t <= z[1]) z[1] = t + HOLD; else s.push([t, t + HOLD]); return; }
    const key = `${i}:${kind}`, o = last.get(key); if (o && t <= o[1] && Math.hypot(o[2] - p.x, o[3] - p.y) < 20) { o[1] = t + HOLD; return; } // 같은 자리에서 이어지는 소리는 하나로
    const x = [t, t + HOLD, Math.round(p.x), Math.round(p.y), kind, i]; last.set(key, x); marks.push(x);
  };
  const muzzle = new Map(), parts = m.wears.filter((w) => w[3] > 1 && /Muzzle/.test(m.strings[w[2]])); let w = 0;
  const sounds = [...m.shots.map((s) => [s[0], 0, s]), ...m.throws.filter((x) => x[3] !== undefined).map((x) => [x[3], 1, x])].sort((a, b) => a[0] - b[0]), when = new Map();
  for (const [t, kind, s] of sounds) {
    yield; for (; w < parts.length && parts[w][0] <= t; w++) { const [, i, id, on, gun] = parts[w]; muzzle.set(`${i}:${gun}`, on === 3 && /Suppressor/.test(m.strings[id])); }
    if (s[1] < 0 || m.team[s[1]] === team) continue;
    if (kind) { const far = BOOMS.find(([re]) => re.test(m.strings[s[2]]))?.[1], p = { x: s[4], y: s[5], z: m.pos(s[1], s[0])?.z ?? 0 }; if (far && near(p, t, far).length) hear(t, s[1], p, 1, []); continue; }
    if (t - (when.get(s[1]) ?? -99) < 5) continue; when.set(s[1], t); // 연사는 0.5초에 한 번만 본다
    const far = range(m.strings[s[2]], muzzle.get(`${s[1]}:${s[2]}`)), p = far && m.pos(s[1], t), l = p ? near(p, t, far) : []; if (l.length) hear(t, s[1], p, 0, l);
  }
  // 차와 발소리: 1초마다. 기록 사이가 길어 빠르기를 모르면 넣지 않는다
  for (const i of m.players.keys()) {
    if (m.team[i] === team) continue; const tr = m.tracks[i];
    for (let k = Math.max(0, upto(tr, m.landed[i], (q) => q.t)); k + 1 < tr.length; k++) {
      const a = tr[k], b = tr[k + 1], s = (b.t - a.t) / 10; if (s <= 0 || s > 15 || Math.hypot(b.x - a.x, b.y - a.y) / s < FAST) continue;
      for (let t = a.t; t < b.t; t += 10) {
        yield; const ride = m.ride(i, t), feet = ride === null; if ((!feet && QUIET.has(ride)) || !m.alive(i, t) || m.down(i, t)) continue;
        const p = m.pos(i, t), l = near(p, t, feet ? RUN : CAR, feet); if (l.length) hear(t, i, p, feet ? 3 : 2, l);
      }
    }
  }
  return { marks: marks.sort((a, b) => a[0] - b[0]), shown };
}
// 맵의 땅 높이와 건물 높이. 높이 지도가 없는 맵은 소리만, 건물 파일을 못 받으면 지형만 쓴다
const or = (p) => p.catch((e) => (console.error(e), null));
export const relief = async (map) => (READY.includes(map) ? Promise.all([or(heights(map)), or(unpack(`maps/${MAPS[map][2]}_b.webp`).then((b) => houses(b, MAPS[map][1]).top))]) : [null, null]);
// 지금 자리까지 아는 적
export const spotted = (s, t) => Object.entries(s.shown).flatMap(([i, l]) => (l.some(([a, b]) => a <= t && t < b) ? [Number(i)] : []));
