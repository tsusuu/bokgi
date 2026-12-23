// 판 기록 파일(텔레메트리, 약 25MB)에서 복기에 쓸 것만 추려 작게 묶는다. 계산은 하지 않는다: 분석은 화면(public/review.js)에서 하므로 분석을 고쳐도 다시 받을 필요가 없다. 웹에서는 서버가, PC 앱에서는 앱이(find.js) 돌린다.
// 시간은 판 시작 뒤 0.1초 단위, 자리는 m. 사람·물건은 목록의 번호로 적는다.
import { WEAPONS, USE } from './names.js';

// 묶음 형식이 바뀌면 올린다. 배그에 기록이 남아 있는 판은 웹이 새 형식으로 다시 읽는다(index.js의 Store)
export const PACK = 4;
// 서버가 미리 만들어 두는 값(web/src/publish.js)의 형식 번호. 답의 모양을 바꾸면 올린다. 앱과 서버가 옛 모양을 버리고 새로 받는다
export const PUB = 1;
// 부착물 이름은 배그 한국어판 명칭(패치 노트 기준)
const ATTACH = [[/Upper_DotSight/, '레드 도트 사이트'], [/Upper_Holosight/, '홀로그램 조준기'], [/SideRail_DotSight/, '캔티드 사이트'], [/Upper_Aimpoint/, '2배율 스코프'], [/Upper_Scope3x/, '3배율 스코프'], [/Upper_ACOG/, '4배율 스코프'], [/Upper_DualOptic|Hybrid/, '하이브리드 스코프'], [/Upper_Scope6x/, '6배율 스코프'], [/Upper_CQBSS/, '8배율 스코프'], [/Upper_PM2/, '15배율 스코프'], [/Upper_Thermal/, '열화상 스코프'],
  [/Muzzle_Suppressor/, '소음기'], [/Muzzle_Compensator/, '보정기'], [/Muzzle_FlashHider/, '소염기'], [/Muzzle_Choke/, '초크'], [/MuzzleBrake/, '제동기'], [/Lower_TiltedGrip/, '틸티드 그립'], [/Stock_UZI/, '개머리판'], [/Muzzle_Duckbill/, '덕빌'], [/Lower_Foregrip/, '수직 손잡이'], [/Lower_AngledForeGrip/, '앵글 손잡이'], [/Lower_HalfGrip/, '하프 그립'], [/Lower_ThumbGrip/, '엄지 그립'], [/Lower_LightweightForeGrip/, '라이트 그립'], [/Lower_LaserPointer/, '레이저 사이트'],
  [/Magazine_ExtendedQuickDraw/, '대용량 퀵드로우 탄창'], [/Magazine_Extended/, '대용량 탄창'], [/Magazine_QuickDraw/, '퀵드로우 탄창'], [/CheekPad/, '칙패드'], [/Stock_AR_Composite/, '전술 개머리판'], [/Stock_AR_Heavy|HeavyStock/, '중량형 개머리판'], [/BulletLoops/, '탄띠']];
const CARS = [[/Dacia/, '다시아'], [/UAZ/, 'UAZ'], [/Buggy/, '버기'], [/Mirado/, '미라도'], [/PickupTruck/, '픽업트럭'], [/Porter/, '포터'], [/CoupeRB/, '쿠페 RB'], [/PonyCoupe/, '포니 쿠페'], [/Motorbike|Motorcycle/, '오토바이'], [/Motorglider/, '글라이더'], [/BRDM/, 'BRDM'], [/Boat|PG117/, '보트'], [/AquaRail/, '아쿠아레일'], [/Niva/, '지마'], [/Van|Rony/, '밴'], [/Tukshai/, '툭샤이'], [/Scooter/, '스쿠터'], [/ATV/, 'ATV'], [/Dirtbike/, '더트바이크'], [/Blanc/, '블랑'], [/Pillar/, '필러'], [/Bicycle|MountainBike/, '자전거'], [/Emergency/, '비상 호출']];
// 물건·총·탈것 이름. 모르는 것은 원래 이름에서 앞뒤만 뗀다
export function label(id) {
  if (USE[id]) return USE[id];
  if (AMMO.test(id)) return '탄약';
  if (/BulletproofShield/.test(id)) return '방패';
  if (/CoverStructDrop/.test(id)) return '긴급엄폐 신호탄';
  if (/^Item_Back_BlueBlocker/.test(id)) return '블루존 차단 배낭';
  const lv = id.match(/^Item_(Head|Armor|Back)_.*_Lv(\d)/);
  if (lv) return `${lv[2]}레벨 ${{ Head: '헬멧', Armor: '조끼', Back: '가방' }[lv[1]]}`;
  const w = id.match(/^(?:Item_Weapon_|Weap)(.+?)_C/)?.[1];
  if (w) return WEAPONS[w] ?? w;
  return ATTACH.find(([re]) => re.test(id))?.[1] ?? CARS.find(([re]) => re.test(id))?.[1] ?? id.replace(/^(Item_|BP_|Damage_)/, '').replace(/_C$/, '');
}

const KEEP = /^Item_(Weapon|Heal|Boost|Head|Armor|Back|Attach_Weapon|BulletproofShield)_/; // 탄약·옷은 뺀다. 방패는 2026-12-23부터 남겨서, 그 전에 저장한 판에는 없다
const AMMO = /^Item_Ammo_/; // 탄약은 다른 팀 상자에서 챙긴 것만 적는다
const SKIP = /CollaboDoll|StartParachutePack/;
const PICK = { LogItemPickup: 1, LogItemPickupFromLootBox: 1, LogItemPickupFromCarepackage: 1, LogItemPickupFromVehicleTrunk: 1, LogItemPickupFromCustomPackage: 1, LogItemDrop: -1, LogItemPutToVehicleTrunk: -1 };

// match: /matches 응답. take(기록 글자)를 끝까지 부른 뒤 finish()
export function packer(match) {
  const { attributes: a } = match.data, inc = match.included, people = new Map(inc.filter((x) => x.type === 'participant').map((x) => [x.id, x.attributes.stats]));
  const players = [], no = new Map(), strings = [], sno = new Map(), tracks = [], last = [];
  for (const r of inc.filter((x) => x.type === 'roster')) for (const d of r.relationships.participants.data) {
    const s = people.get(d.id);
    no.set(s.playerId, players.length);
    players.push({ a: s.playerId, n: s.name, t: r.attributes.stats.teamId, r: r.attributes.stats.rank, k: s.kills, as: s.assists, dm: Math.round(s.damageDealt), kn: s.DBNOs, hs: s.headshotKills, rv: s.revives, sv: Math.round(s.timeSurvived), ft: Math.round(s.walkDistance), rd: Math.round(s.rideDistance), lk: Math.round(s.longestKill ?? 0), wp: s.weaponsAcquired ?? 0 });
    tracks.push([]); last.push(null);
  }
  const str = (v) => { v ??= ''; if (!sno.has(v)) { sno.set(v, strings.length); strings.push(v); } return sno.get(v); };
  const who = (c) => no.get(c?.accountId) ?? -1; // -1: 자기장 등 사람이 아님
  const out = { zones: [], phases: [], shots: [], dmg: [], knocks: [], kills: [], revives: [], throws: [], uses: [], items: [], wears: [], rides: [], drops: [], armor: [], cars: [], ammo: [] };
  let start = null;
  // 던진 것이 터진 자리는 기록에 없다. 그걸로 다친 사람·차의 자리(피해가 클수록 가까움)로 어림잡아 throws 줄 끝에 [터진 때, x, y, 끝난 때]를 붙인다
  const fired = new Map(), hurt = new Map(); // 쏜 기록과 맞은 기록은 번호(attackId)가 같다. 어느 쪽이 먼저 적힐지 몰라 둘 다 모아 finish에서 잇는다
  const thrown = new Map(), zoned = new Map(), spots = new Map();
  const burst = (t, e) => {
    const zone = e.damageTypeCategory === 'Damage_BlueZoneGrenade', who = e.attacker?.accountId, last = zone && zoned.get(who), row = zone ? last && t - last[0] <= 200 && last : thrown.get(who + e.attackId), at = (e.victim ?? e.vehicle)?.location;
    if (!row || !at) return;
    if (!spots.has(row)) spots.set(row, { t, end: t, n: 0, x: 0, y: 0 });
    const s = spots.get(row), w = (e.damage ?? 0) + 1;
    if (t - s.t <= 1) { s.n += w; s.x += at.x * w; s.y += at.y * w; }
    if (zone || /FireEffectController/.test(e.damageCauserName)) s.end = t;
  };
  // 사건에 딸린 자리까지 모아 1초 안팎 간격의 이동 기록을 만든다. 0.5초 안에 거의 안 움직였으면 뺀다
  const seen = (t, c, force) => {
    const i = who(c);
    if (i < 0 || !c.location || (c.location.x === 0 && c.location.y === 0)) return i;
    const p = [t, Math.round(c.location.x / 100), Math.round(c.location.y / 100), Math.round(c.location.z / 100), Math.round(c.health), (c.isInVehicle ? 1 : 0) | (c.isInBlueZone ? 2 : 0) | (c.isDBNO ? 4 : 0)], q = last[i];
    if (q && t < q[0]) return i; // 기록 순서가 뒤바뀐 것
    if (q && !force && t - q[0] < 5 && Math.hypot(p[1] - q[1], p[2] - q[2]) < 3 && p[4] === q[4] && p[5] === q[5]) return i;
    if (q && p.every((v, k) => v === q[k])) return i;
    tracks[i].push(p); last[i] = p;
    return i;
  };
  // 상자·트렁크·보급에서 주우면 같은 일이 두 종류로 한 번씩 적힌다. 하나만 센다
  const shelves = new Map(), belts = new Map();
  const item = (type, row, box, to = out.items, picked = shelves) => { // row: [때, 사람, 물건, 개수], 다른 팀 상자에서 꺼냈으면 끝에 1
    const k = row.slice(1).map(Math.abs).join(), p = picked.get(k);
    if (box) row.push(1);
    if (p && row[0] - p[0] <= 3 && p[1] !== type && (p[1] === 'LogItemPickup' || type === 'LogItemPickup')) { picked.delete(k); if (box) p[2][4] = 1; return; }
    if (PICK[type] > 0) picked.set(k, [row[0], type, row]);
    to.push(row);
  };
  const take = (part) => {
    const type = part.slice(0, part.indexOf('"'));
    if (!type || type === 'LogHeal' || type === 'LogPlayerCreate' || type === 'LogObjectDestroy') return;
    const e = JSON.parse(`{"_T":"${part}`), at = Date.parse(e._D);
    if (type === 'LogMatchStart') { start = at; return; }
    if (start === null || (e.common?.isGame ?? 1) < 0.1) return; // 시작 전 대기 섬
    const t = Math.round((at - start) / 100), id = e.item?.itemId ?? '';
    if (type === 'LogGameStatePeriodic') {
      const g = e.gameState, m = (v) => Math.round(v / 100);
      out.zones.push([t, m(g.safetyZonePosition.x), m(g.safetyZonePosition.y), m(g.safetyZoneRadius), m(g.poisonGasWarningPosition.x), m(g.poisonGasWarningPosition.y), m(g.poisonGasWarningRadius), m(g.redZonePosition.x), m(g.redZonePosition.y), m(g.redZoneRadius)]);
      return;
    }
    if (type === 'LogPhaseChange') { out.phases.push([t, e.phase]); return; }
    if (type === 'LogCarePackageLand') { const l = e.itemPackage.location; out.drops.push([t, Math.round(l.x / 100), Math.round(l.y / 100), str(e.itemPackage.itemPackageId), ...e.itemPackage.items.map((i) => str(i.itemId))]); return; }
    const c = seen(t, e.character), v = seen(t, e.victim, true), k = seen(t, e.attacker ?? e.finisher ?? e.killer ?? e.reviver, type !== 'LogPlayerAttack');
    if (type === 'LogPlayerAttack') { if (e.attackType === 'Weapon' && ['Main', 'Handgun'].includes(e.weapon.subCategory)) { const row = [t, k, str(e.weapon.itemId)]; out.shots.push(row); fired.set(`${k}:${e.attackId}`, row); } }
    else if (type === 'LogPlayerUseThrowable') { const w = e.weapon.itemId; if (!SKIP.test(w)) { const row = [t, k, str(w)]; out.throws.push(row); thrown.set(e.attacker.accountId + e.attackId, row); if (/Bluezone/.test(w)) zoned.set(e.attacker.accountId, row); } }
    else if (type === 'LogVehicleDamage') burst(t, e);
    else if (type === 'LogPlayerTakeDamage') { burst(t, e); if (e.damage > 0 && e.damageTypeCategory === 'Damage_Gun') hurt.set(`${k}:${e.attackId}`, v); if (e.damage > 0) out.dmg.push([t, k, v, Math.round(e.damage * 10), str(e.damageTypeCategory), str(e.damageCauserName), str(e.damageReason)]); }
    else if (type === 'LogPlayerMakeGroggy') out.knocks.push([t, k, v, str(e.damageTypeCategory), str(e.damageCauserName), str(e.damageReason), Math.round(e.distance / 100), e.dBNOId]);
    else if (type === 'LogPlayerKillV2') { const d = e.finishDamageInfo ?? e.killerDamageInfo ?? {}; out.kills.push([t, who(e.finisher ?? e.killer), who(e.killer), v, str(d.damageTypeCategory), str(d.damageCauserName), str(d.damageReason), Math.round((d.distance ?? 0) / 100), e.isSuicide ? 1 : 0, ...(e.assists_AccountId ?? []).map((id) => no.get(id)).filter((i) => i !== undefined)]); }
    else if (type === 'LogPlayerRevive') out.revives.push([t, k, v]);
    else if (type === 'LogArmorDestroy') out.armor.push([t, k, v, str(id)]);
    else if (type === 'LogVehicleRide' || type === 'LogVehicleLeave') out.rides.push([t, c, str(e.vehicle.vehicleId), e.seatIndex, type === 'LogVehicleRide' ? 1 : 0]);
    else if (type === 'LogVehicleDestroy' || type === 'LogWheelDestroy') out.cars.push([t, k, str(e.vehicle.vehicleId), Math.round(e.vehicle.location.x / 100), Math.round(e.vehicle.location.y / 100), type === 'LogWheelDestroy' ? 0 : 1]);
    else if (type === 'LogItemUse') { if (KEEP.test(id) && !id.startsWith('Item_Back')) out.uses.push([t, c, str(id)]); }
    else if (PICK[type]) { const box = type === 'LogItemPickupFromLootBox' && e.ownerTeamId !== e.character?.teamId; if ((KEEP.test(id) || (box && AMMO.test(id))) && !SKIP.test(id)) item(type, [t, c, str(id), PICK[type] * e.item.stackCount], box); if (AMMO.test(id)) item(type, [t, c, str(id), PICK[type] * e.item.stackCount], false, out.ammo, belts); }
    else if (type === 'LogItemEquip' || type === 'LogItemUnequip') { if (/^Item_(Weapon|Head|Armor|Back)_/.test(id) && !SKIP.test(id)) out.wears.push([t, c, str(id), type === 'LogItemEquip' ? 1 : 0]); }
    else if (type === 'LogItemAttach' || type === 'LogItemDetach') out.wears.push([t, c, str(e.childItem.itemId), type === 'LogItemAttach' ? 3 : 2, str(e.parentItem.itemId)]);
    else if (type === 'LogParachuteLanding') out.rides.push([t, c, str('parachute'), 0, 0]);
  };
  // 앞 값과의 차이로 적어 크기를 줄인다(review.js의 unpack이 되돌린다)
  const flat = (rows, n) => rows.flatMap((r, i) => r.map((v, k) => (k < n && i ? v - rows[i - 1][k] : v)));
  // ammo: 주운 탄과 버린 탄 [때, 사람, 탄, 개수]. 2026-12-23 전에 받은 묶음에는 없다. 나와 고티어 비교에만 쓰는 값이라 PACK은 올리지 않는다
  // aimed: shots 줄 끝에 그 탄에 맞은 사람이 붙은 묶음. 2026-12-23 전에 받은 것에는 없다. 연사 명중률만 쓰는 값이라 PACK은 올리지 않는다
  const finish = () => { for (const [row, s] of spots) row.splice(3, 4, s.t, Math.round(s.x / s.n / 100), Math.round(s.y / s.n / 100), s.end); for (const [key, row] of fired) if (hurt.has(key)) row.push(hurt.get(key)); return { v: PACK, aimed: 1, id: match.data.id, map: a.mapName, at: start ?? Date.parse(a.createdAt), mode: a.gameMode, type: a.isCustomMatch ? 'custom' : a.matchType, dur: a.duration, players, tracks: tracks.map((x) => flat(x, 4)),
    ...Object.fromEntries(Object.entries(out).map(([k, rows]) => [k, rows.map((r, i) => [i ? r[0] - rows[i - 1][0] : r[0], ...r.slice(1)])])), strings, names: strings.map((x) => (x ? label(x) : '')) }; };
  return { take, finish };
}

// 목록에 보일 요약. out: finish()의 결과, ours: 우리 팀 계정들
export function info(out, ours) {
  const mine = out.players.filter((x) => ours.includes(x.a)), team = mine[0]?.t ?? null, squad = out.players.filter((x) => x.t === team);
  return { v: PACK, at: out.at, map: out.map, mode: out.mode, type: out.type, dur: out.dur, team, rank: mine[0]?.r ?? null, teams: new Set(out.players.map((x) => x.t)).size, kills: squad.reduce((a, x) => a + x.k, 0), dmg: squad.reduce((a, x) => a + x.dm, 0), names: squad.map((x) => x.n) };
}
