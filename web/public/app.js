// 화면. 계산은 review.js가 한다.
import { Match, MAPS, PLACE, clock, brawls, crate, boarded, fights, killfeed, person, loadout, tactics, paced, rest as breathe, reading, run, upto, fightDetail, exchange, killers, ammo } from './review.js';
import { Tube, tubeId } from './tube.js';
import { JUMP, RANKS, TOP, bandOf, tierOf, byRank, cut, bands, fit, same, FLOORS, METRICS, floorOf, versus, dayKey, lastDay, trend } from './rp.js';
import { BRIEF, NEARS, NUMS, CREWED, SCENES, armory, bouts, brief, bursts, combos, guns, lately, lengths, maps, matched, mates, pairs, ranges, ranked, streaks, weeks } from './stats.js';
import { toolbox } from './tools.js';
import { ground, mortar, READY, unpack } from './mortar.js';
import { WHYS } from './deaths.js';
import { BETTER, GAMES, bar, fair, good, outlook, rivals, terrain, winAt } from './odds.js';
import { thinker } from './heat.js';
import { contour, hilly } from './contour.js';
import { card, summary } from './card.js';
import { NAME } from './names.js';
import PROS from './pros.js';
import { meta } from './meta.js';
import { SITE, arrive, leave } from './move.js';

// 예전 주소로 들어왔으면 새 주소로 넘어간다. 화면이 기록(localStorage)을 읽기 전에 해야 한다
const away = leave(location, localStorage); if (away) { location.replace(away); await new Promise(() => {}); }
const came = arrive(location.hash, localStorage); if (came !== null) history.replaceState(null, '', came || '/');
for (const w of [400, 500, 600, 700]) document.fonts.load(`${w} 15px 'UI Sans'`).catch(() => {}); // 지도(canvas)는 글꼴이 늦게 와도 다시 그리지 않아 미리 받는다

const app = document.getElementById('app'), MODES = { squad: '스쿼드 TPP', 'squad-fpp': '스쿼드 FPP', duo: '듀오 TPP', 'duo-fpp': '듀오 FPP', solo: '솔로 TPP', 'solo-fpp': '솔로 FPP' }, TYPES = { competitive: '경쟁전', official: '일반전', custom: '커스텀' };
// Pro·Streamer 태그. 둘 다인 사람(both)은 Pro만. 여러 계정(한 팀)을 주면 종류와 방송 플랫폼마다 하나씩, Pro가 맨 앞(접힌 팀 줄은 맨 앞 것만)
const KNOWN = new Map(PROS.map((p) => [p.id, p])), LIVE = { soop: 'SOOP', chzzk: '치지직', twitch: 'Twitch', youtube: 'YouTube' };
// 스스로 등록한 스트리머(/streamer). 지난번에 받은 명단으로 바로 그리고, 화면을 옮길 때 앱은 10분마다 PC에 둔 것(find.js의 share)을, 웹은 한 시간(실패하면 5분)마다 서버를 다시 봐 다음 화면부터 쓴다
const know = (l) => { for (const [id, p] of KNOWN) if (p.self) KNOWN.delete(id); for (const p of l) if (!KNOWN.has(p.id)) KNOWN.set(p.id, { ...p, kind: 'stream', team: '', self: true }); };
try { know(JSON.parse(localStorage.streamers ?? '[]')); } catch { localStorage.removeItem('streamers'); }
let asked = 0;
const enrolled = async () => { const gap = FIND ? 600_000 : 3600_000; if (Date.now() - asked < gap) return; asked = Date.now(); const r = await (FIND ? FIND.streamers() : api('streamers')).catch(() => null); if (!r?.streamers) return void (asked -= gap - 300_000); localStorage.streamers = JSON.stringify(r.streamers); know(r.streamers); };
const tags = (...ids) => {
  const l = ids.map((a) => KNOWN.get(a)).filter(Boolean), tag = (css, text, who, ...more) => who.length > 0 && h(`mark${css}`, { title: who.map((p) => [p.who, p.team, ...more].filter(Boolean).join(' · ')).join(', ') }, text), stream = l.filter((p) => p.kind === 'stream');
  return [tag('.pro', 'Pro', l.filter((p) => p.kind !== 'stream')), ...[...Object.keys(LIVE), ''].map((k) => tag(k && `.${k}`, 'Streamer', stream.filter((p) => (p.live ?? '') === k), LIVE[k]))];
};
// 대회 점수(SUPER 규정): 순위 점수 + 킬 1점
const points = (rank, kills) => (PLACE[rank - 1] ?? 0) + kills;
const C = { ours: '#ffd23f', foe: '#ff8163', blue: '#69b1ff', ink: '#edf2ee', dim: '#a3b7b5', line: '#3d545a', panel: '#223338', raise: '#2c4046' };
// 적 팀 색(등수 순). 팀이 더 많으면 돌려쓰고, 번호로 구분한다. 노랑은 보고 있는 팀, 파랑은 자기장이라 비워 둔다
const TEAMS = ['#ff6b5e', '#4fd9f0', '#7ee35a', '#ff9ff3', '#ff9a3c', '#b79bff', '#2fd6b0', '#ff5fa8', '#e4e8e6', '#d98a5b', '#a6c34c', '#d46bff', '#8fa9c4', '#f2b8a0', '#5fb878'];
const SMOKE = 400; // 연막 지속 40초(배그 관전 화면 기준)
// 아이템 그림. 같은 부착물이 크기별로 나뉜 것(소음기 SMG·AR 등) 중 그림이 없는 것은 같은 종류 그림을 쓰고, 그것도 없는 새 아이템(하이브리드 스코프 등)은 이름 글자로
const LIKE = [[/Upper_ACOG/, 'Item_Attach_Weapon_Upper_ACOG_01_C'], [/Upper_DotSight/, 'Item_Attach_Weapon_Upper_DotSight_01_C'], [/Upper_Holosight/, 'Item_Attach_Weapon_Upper_Holosight_C'], [/Upper_Aimpoint/, 'Item_Attach_Weapon_Upper_Aimpoint_C'], [/Upper_Scope3x/, 'Item_Attach_Weapon_Upper_Scope3x_C'], [/Upper_Scope6x/, 'Item_Attach_Weapon_Upper_Scope6x_C'], [/Upper_CQBSS/, 'Item_Attach_Weapon_Upper_CQBSS_C'], [/Upper_PM2/, 'Item_Attach_Weapon_Upper_PM2_01_C'],
  [/Muzzle_Suppressor/, 'Item_Attach_Weapon_Muzzle_Suppressor_Large_C'], [/Muzzle_Compensator/, 'Item_Attach_Weapon_Muzzle_Compensator_Large_C'], [/Muzzle_FlashHider/, 'Item_Attach_Weapon_Muzzle_FlashHider_Large_C'], [/Lower_AngledForeGrip/, 'Item_Attach_Weapon_Lower_AngledForeGrip_C'], [/Lower_LightweightForeGrip/, 'Item_Attach_Weapon_Lower_LightweightForeGrip_C'], [/Lower_Foregrip/, 'Item_Attach_Weapon_Lower_Foregrip_C'], [/Lower_HalfGrip/, 'Item_Attach_Weapon_Lower_HalfGrip_C'], [/Lower_ThumbGrip/, 'Item_Attach_Weapon_Lower_ThumbGrip_C'], [/Lower_LaserPointer/, 'Item_Attach_Weapon_Lower_LaserPointer_C'],
  [/Magazine_ExtendedQuickDraw/, 'Item_Attach_Weapon_Magazine_ExtendedQuickDraw_Large_C'], [/Magazine_Extended/, 'Item_Attach_Weapon_Magazine_Extended_Large_C'], [/Magazine_QuickDraw/, 'Item_Attach_Weapon_Magazine_QuickDraw_Large_C'], [/Stock_AR_Composite/, 'Item_Attach_Weapon_Stock_AR_Composite_C']];
const pic = (id) => (missing.has(id) ? LIKE.find(([re]) => re.test(id))?.[1] : id);
const icon = (x) => { const id = pic(x.id); return !id || missing.has(id) ? h('i.word', {}, x.name) : h('img', { src: `icons/${id}.webp`, alt: '', 'data-id': x.id, 'data-n': x.name, onerror: ({ target: o }) => { missing.add(o.src.match(/([^/]+)\.webp$/)[1]); o.replaceWith(icon({ id: o.dataset.id, name: o.dataset.n })); } }); }; // 화면을 다시 그리면 img를 재사용하므로 onerror는 그때의 속성으로 판단한다
const missing = new Set();
// 탈것 그림 [팀 색으로 칠할 몸통, 어둡게 칠할 창·바퀴]. 오른쪽을 보고, 모든 조각은 같은 방향으로 돌아야 겹친 곳이 비지 않는다
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const ring = (x, y, r, w) => `${dot(x, y, r)}M${x - r + w} ${y}a${r - w} ${r - w} 0 1 1 ${2 * (r - w)} 0a${r - w} ${r - w} 0 1 1 ${-2 * (r - w)} 0z`;
const rod = (w, x, y, ...to) => { // 굵기 w인 꺾은선
  let d = dot(x, y, w / 2);
  for (let i = 0; i < to.length; i += 2) { const [a, b] = [to[i], to[i + 1]], l = Math.hypot(a - x, b - y), p = -(b - y) / l * w / 2, q = (a - x) / l * w / 2; d += `M${x + p} ${y + q}L${a + p} ${b + q} ${a - p} ${b - q} ${x - p} ${y - q}z${dot(a, b, w / 2)}`; x = a; y = b; }
  return d;
};
const arc = (w, x, y, r, from, to) => rod(w, ...Array.from({ length: 15 }, (_, i) => from + (to - from) * i / 14).flatMap((a) => [x + r * Math.cos(a), y + r * Math.sin(a)]));
const wheels = (x, y, r, x2 = -x, r2 = r) => dot(x, y, r) + dot(x2, y + r - r2, r2);
const ICONS = Object.fromEntries(Object.entries({
  car: ['M-14 4V-1.5q0-1.6 1.6-2L-8.500-4.400l3-5q.6-1 1.800-1H3.500q1.100 0 1.800.9L9.200-4.400l3.300.9q1.500.4 1.500 2V4z', `M-6.300-4.600l2.300-3.900h3.200v3.900zM.8-4.600v-3.900h2.700l3.200 3.900z${wheels(-7.5, 4, 3.2)}`],
  suv: ['M-13.500-9V4H14V-2.500L13-4 6.800-4.800 4.300-10H-12.500z', `M-11.500-8.300H-5V-4.800H-11.500zM-3.300-8.300H3.200L4.900-4.800H-3.300z${wheels(-8, 4, 3.8)}`],
  truck: ['M-15-3V4H15V-1.500L13.500-3.500 8-4.500 5-10H-2.500V-3z', `M-.8-8.300H4L6-4.500H-.8z${wheels(-8.5, 4, 3.6)}`],
  van: ['M-14-8V4H14V-2L11.200-9Q10.700-10.500 9-10.500H-12Q-14-10.500-14-8z', `M-12-8.300H-7V-4.500H-12zM-5.300-8.300H-.3V-4.500H-5.300zM1.400-8.300H9L10.700-4.500H1.400z${wheels(-8, 4, 3.4)}`],
  buggy: [`M-13-2-9 3H6L15.500 1.500 6-2.500H-4z${rod(1.6, -9, -2, -4.5, -9.5, 1, -9.5, 5.5, -2.5)}`, wheels(-8.5, 2.6, 5, 9, 3.9)],
  brdm: [`M-16.500-3-14 3H10.500L17.500-1.500 16-3.800 7-5.200 3.800-8.700H-9.500L-12-5-16-4.500z${rod(0.9, -11.5, -4.5, -13, -11.5)}`, `M.6-7.500H3.200L5.200-5.300H.6zM-3.600-7.500H-1.200V-5.500H-3.600zM-7.800-7.500H-5.400V-5.500H-7.800z${dot(13.6, -2.4, 1)}M-15.600-2.300H10.500V-1.500H-15.300z${wheels(-8.2, 2.8, 5)}`],
  moto: [`${ring(-8.5, 3, 4.8, 1.8)}${ring(8.5, 3, 4.8, 1.8)}${rod(1.7, 8.5, 3, 5, -6.5, 2.4, -8)}${rod(1.7, -8.5, 3, -2, 2.5)}M-11.500-4.200-5-1.500-3.500 4H3L5.300-2 5-5.500 .5-6.200-2-4-10.500-6z`, `M-2.200-.6H2.600L1.600 2.800H-1.600z`],
  scooter: [`M-12 0-11 4.800H4L6 3 5-7.500H2.800L3 1.500H-1L-1.500-3.500H-10.500zM4 4.800H12L11.300 2.300 8 .3 5 1.800z${rod(1.6, 4, -7.5, 1.4, -9)}`, `M-11-5.200H-1V-3.300H-11z${wheels(-7, 4.900, 3, 8)}`],
  bicycle: [`${ring(-8.8, 2.4, 5.4, 1.5)}${ring(8.8, 2.4, 5.4, 1.5)}${rod(1.5, -8.8, 2.4, -1, 2.4, 5.8, -4.8, -3.8, -4.8, -8.8, 2.4)}${rod(1.5, -1, 2.4, -4.6, -8)}${rod(1.5, 8.8, 2.4, 5, -8.2, 8, -8.8)}${rod(2, -7, -8.4, -2.8, -8.4)}`, ''],
  atv: [`M-15-5.500-9-2.500-4 2.500H4L8-2.500 14-1.500 12.500-5 6.500-7-1-4.500-9-5z${rod(1.6, 6, -6, 3.4, -10, 1, -10.2)}`, wheels(-8.3, 3, 4.9)],
  snow: [`M-14.500-2-13.500 2.500H7L12.500 1.500 8.500-3 3-6 0-3.800-5-3.500-6.500-4.800-13-4.500z${rod(1.5, 4, -5, 1.4, -10)}${rod(1.6, 7, 2, 9, 7)}${rod(1.8, 4, 7, 13, 7, 15.3, 5)}`, 'M-13.500 2.500H1L3 4.500 1 7.500H-10.500L-13.500 5z'],
  boat: ['M-15-2-13 6H8L16.500-3zM-5-2H5L1.500-8.500H-3.500z', 'M-2.800-3.200H2.700L.7-7H-2.800zM-13.500 1.200H12.200L10.600 2.900H-13.100z'],
  aqua: ['M-12-2-11 5H6L17-2.500 4.500-4.500 2.500-2zM-9.500-5.500V-1H-3V-3H-7.500V-5.500zM-16.500-7V-2H-15V6.500H-13V-2H-11.500V-7z', 'M-10.500 1H10L7.600 2.700H-10.300z'],
  airboat: [`M-15 1.500-14 6H11L16.500 1zM-.5-5.500V2H7V-.7H2V-5.500z${ring(-9, -4.500, 6.400, 1.4)}${rod(1.4, -14, -4.5, -4, -4.5)}${rod(1.4, -9, -9.5, -9, 2)}`, 'M-13.500 3.200H12.300L10.800 4.600H-13.200z'],
  glider: [`M-17-8.500 0-9 17-8 3-12.800z${rod(1.2, 0, -10, -1, -1)}${rod(1.2, 0, -10, 6, 0)}M-7-1.500-5 4H6L11 1.500 6-1.800z${rod(1.6, -8, -5, -8, 5)}`, wheels(-3.5, 4.8, 2.2, 6)],
  pickup: [`M-11-3.200V7.700Q-11 9.500-9.200 9.500H-1.800Q0 9.500 0 7.700V-3.200Q0-5-1.800-5H-9.200Q-11-5-11-3.200z${rod(2.4, -8.4, -5, -8.4, -13)}${[5, 9.3, 13.6].map((r) => arc(1.9, -1.5, -5.5, r, -1.13, 0.33)).join('')}`, `M-9-2.800V1.200H-2V-2.800z${[-7.8, -3.2].map((x) => dot(x, 3.8, 1) + dot(x, 6.8, 1)).join('')}`],
  redeploy: [`M0 -5.4L-1.2 -3.9L-1.2 -1.9L-6.7 1.1L-6.7 2.5L-1.2 1.1L-1.2 3.85L-2.8 5.15L-2.8 6.15L0 5.5L2.8 6.15L2.8 5.15L1.2 3.85L1.2 1.1L6.7 2.5L6.7 1.1L1.2 -1.9L1.2 -3.9z${arc(1.9, 0, 0, 8.7, -0.3, 4.15)}M4.900-2.200H12L8.200-7.800z`, ''],
  chute: [`M-11-4-7.300-5.800-3.700-4 0-5.800 3.700-4 7.300-5.800 11-4Q10.500-13.500 0-13.500-10.500-13.500-11-4z${rod(1.1, -10, -4.5, 0, 3, 10, -4.5)}${rod(1.1, -3.7, -4.5, 0, 3, 3.7, -4.5)}${dot(0, 2.8, 2.1)}${rod(2, -2.6, 8, 0, 5, 2.6, 8)}`, ''],
  air: ['M0-12c1.700 0 2.400 2 2.400 4.500v2.500l11 6v2.800L2.400 1v5.500l3.200 2.600v2L0 9.800-5.600 11.100v-2l3.200-2.600V1l-11 2.800V1l11-6v-2.500c0-2.500.7-4.500 2.400-4.500z', ''],
}).map(([k, v]) => [k, v.map((d) => new Path2D(d))]));
function vehicle(g, kind, x, y, color) {
  const [body, dark] = ICONS[kind]; g.save(); g.translate(x, y); g.lineJoin = 'round'; g.strokeStyle = '#14201f'; g.lineWidth = 3.5; g.stroke(body); g.stroke(dark); g.fillStyle = color; g.fill(body); g.fillStyle = '#14201f'; g.fill(dark); g.restore();
}
// 플레어건 [빨간 총열·몸통, 검은 손잡이, 밝은 줄]
const FLARE = ['M-9-7.500V-2.500L-5.500 1.500H1L2-2.200H12V-1.300H15V-8.200H12V-7.500z' + ring(2.6, .8, 3.2, 1.3), 'M-9-3.500Q-7.500 2-12 9L-6 11.500Q-2.300 7-1.800 .8L-4-2.500z' + rod(1.8, -8, -6.5, -11, -8.5), 'M-6.500-6.300H11V-4.900H-6.500z'].map((d) => new Path2D(d));
// 보급함 [빨간 상자, 파란 덮개, 끈]. 큰 보급만 낙하산을 단다
const CRATE = { box: 'M-9-1H9V9H-9z', top: 'M-10-5H10V.500L6.500 2.500 3.200.500 0 2.500-3.200.500-6.500 2.500-10 .500z', belt: 'M-5.500 2V9M5.500 2V9', dome: 'M-13-15C-13-27 13-27 13-15 9.500-17.500 6-17.500 4.300-15 2.500-17.500-2.500-17.500-4.300-15-6-17.500-9.500-17.500-13-15z', rope: 'M-13-15-8-5M-4.300-15-3-5M4.300-15 3-5M13-15 8-5' };
for (const k in CRATE) CRATE[k] = new Path2D(CRATE[k]);
function supply(g, x, y, kind) {
  if (kind === 'brdm') { vehicle(g, kind, x, y, '#a5b57c'); return; }
  g.save(); g.translate(x, y); g.lineJoin = 'round'; const fill = (p, c) => { g.fillStyle = c; g.fill(p); }, line = (p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); };
  if (kind === 'flare') { g.rotate(-0.3); const [red, grip, shine] = FLARE; line(red, '#0b1018', 3.2); line(grip, '#0b1018', 3.2); fill(grip, '#39424a'); fill(red, '#e23a2c'); fill(shine, '#ff8d7c'); g.restore(); return; }
  const big = kind === 'big'; if (!big) g.scale(0.62, 0.62);
  if (big) { line(CRATE.rope, '#0b1018', 2.6); line(CRATE.rope, '#e9eef0', 1); line(CRATE.dome, '#0b1018', 3); fill(CRATE.dome, '#f2f4f2'); }
  line(CRATE.box, '#0b1018', 3.5); line(CRATE.top, '#0b1018', 3.5); fill(CRATE.box, big ? '#d8382b' : '#e08a2e'); line(CRATE.belt, 'rgb(0 0 0 / .4)', 1.8); fill(CRATE.top, big ? '#2f6fd0' : '#f0b45a'); g.restore();
}
// 글자는 모두 글자로만 넣는다(닉네임에 태그가 있어도 그대로 보이게)
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) if (k.startsWith('on')) el[k] = v; else if (k.startsWith('aria-') ? v !== undefined : v !== null && v !== undefined && v !== false) el.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
// 재생 중 다시 그릴 때 있던 요소를 그대로 두고 달라진 것만 고친다(새로 만들면 누르는 순간 버튼이 사라져 클릭이 안 먹는다)
function redraw(box, kids) {
  kids.forEach((n, i) => {
    const o = box.childNodes[i];
    if (!o) box.append(n);
    else if (o.nodeName !== n.nodeName) o.replaceWith(n);
    else if (n.nodeType === Node.TEXT_NODE) { if (o.data !== n.data) o.data = n.data; } else match(o, n);
  });
  while (box.childNodes.length > kids.length) box.lastChild.remove();
}
function match(o, n) {
  for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
  for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
  o.onclick = n.onclick; redraw(o, [...n.childNodes]);
}
// 있던 줄을 살려 새 목록으로 바꾼다. 한 줄 고칠 때마다 쉰다(jobs로 나눠 돌린다). 같은 줄은 그대로 두어 다시 배치하지 않는다
function* merge(box, rows, key = (x) => `${x.dataset.t} ${x.title || x.textContent}`) {
  const had = new Map(), want = new Set(rows.map(key)); for (const o of [...box.children]) { const k = key(o); if (want.has(k) && !had.has(k)) had.set(k, o); else o.remove(); }
  let at = box.firstChild;
  for (const n of rows) {
    const k = key(n), o = had.get(k); had.delete(k); yield;
    if (!o) { box.insertBefore(n, at); continue; }
    if (o.classList.contains('now')) n.classList.add('now'); // 지금 줄 표시는 mark가 옮긴다
    if (o === at) at = o.nextSibling; else box.insertBefore(o, at);
    if (o.isEqualNode(n)) o.onclick = n.onclick; else match(o, n);
  }
}
const svg = (tag, props, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) el.setAttribute(k, v); el.append(...kids); return el; };
// 팝업 바깥 빈 곳을 누르면 닫는다. 안에서 끌다가(슬라이더, 글자 선택) 밖에서 놓은 것은 누른 것으로 치지 않는다
const blank = (close) => { let on = false; return { onpointerdown: (e) => { on = e.target === e.currentTarget; }, onclick: (e) => { if (on && e.target === e.currentTarget) close(); } }; };
const toast = (...kids) => { document.querySelector('.toast')?.remove(); const el = h('.toast', { role: 'status' }, kids); document.body.append(el); setTimeout(() => el.remove(), kids.length > 1 ? 9000 : 2600); }; // 문의 링크가 있으면 누를 시간을 준다
// PC 앱(desktop/)에서는 서버 대신 내려받은 판 파일을 쓴다. 앱을 그냥 켰으면 null
const DESK = globalThis.desktop, SAVED = await DESK?.saved(), FIND = DESK?.online && !SAVED ? await import('./find.js') : null; // FIND: 앱에서 닉네임으로 찾은 판
const page = (path, text, cls = 'a') => h(cls, { href: `${DESK ? SITE : ''}/${path}`, target: '_blank', rel: 'noreferrer' }, text);
// 실패 안내: 글, 오류 코드, 문의 링크. r: 서버의 답이나 예외. 서버가 준 코드(B-, W-)가 없으면 앱에서 난 실패라 n으로 A 코드를 만든다(번호는 README)
const trouble = (text, n, r) => { if (r?.hidden) return ['매치 기록 비공개']; const code = /^[BW]-/.test(r?.code) ? r.code : `A-${n}${r?.failed > 1 ? `-${r.failed}` : ''}`; return [`${text} `, h('small', {}, `오류 코드 ${code}`), ' ', page(`contact#${code}`, '문의하기')]; };
async function api(path, opt) {
  if (SAVED && path.startsWith('tier/')) return DESK.tier(path.slice(5));
  if (SAVED) return structuredClone(SAVED.api[path] ?? { failed: 404 });
  if (FIND) return path.startsWith('tier/') ? FIND.tier(path.slice(5)) : path === 'clans' ? FIND.clans(opt.body) : path === 'rp' ? FIND.rp() : path.startsWith('level/') ? FIND.level() : { failed: 404 };
  const r = await fetch(`/api/${path}`, opt && { ...opt, headers: { 'Content-Type': 'application/json' } }), data = await r.json().catch(() => ({}));
  if (r.status === 401) { gate(); throw new Error('login'); }
  return Object.assign(data, r.ok ? {} : { failed: r.status });
}
const km = (v) => `${(v / 1000).toFixed(1)}km`, counts = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => (n > 1 ? `${k} ${n}` : k)).join(', ');
// 탈락 연출의 글자가 켜지는 차례(1/100초)
const BLINK = [8, 26, 14, 20, 30, 10, 32, 18, 24, 12], calm = matchMedia('(prefers-reduced-motion: reduce)'), WIDE = matchMedia('(min-width: 761px)');
// 킬로그 아이콘: 기절(엎드린 사람), 확킬(X), 킬(기절 없이 바로 사망, 해골), 사망(자기장·추락 등, 테두리 해골), 부활(십자)
const SKULL = 'M8 1C4.3 1 1.8 3.6 1.8 7c0 2.1 1 3.7 2.5 4.6V15h1.9v-1.8h1.1V15h1.4v-1.8h1.1V15h1.9v-3.4C13.2 10.7 14.2 9.1 14.2 7 14.2 3.6 11.7 1 8 1zM5.4 5.7a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm5.2 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z';
const FATE = { 기절: ['down', 'M12.2 5.6a1 1 0 1 0 2 0 1 1 0 1 0-2 0M10 6.8 4.6 8M10 7.8 4.7 9M10 7.4l.8 5.2M4.6 8.6l.8 4h-4'], 확킬: ['fin', 'M3.4 1.4 8 6l4.6-4.6 2 2L10 8l4.6 4.6-2 2L8 10l-4.6 4.6-2-2L6 8 1.4 3.4z'], 킬: ['kill', SKULL], 사망: ['gone', SKULL], 부활: ['up', 'M6.2 2h3.6v4.2H14v3.6H9.8V14H6.2V9.8H2V6.2h4.2z'] };
const fate = (tag) => (FATE[tag] ? h(`span.fate.${FATE[tag][0]}`, { role: 'img', 'aria-label': tag === '킬' ? '바로 사망' : tag }, svg('svg', { viewBox: '0 0 16 16' }, svg('path', { d: FATE[tag][1], 'fill-rule': 'evenodd' }))) : tag);
const WON = { 승: 'win', 무: 'even-out', 패: 'lose' };
const m1 = (v) => `${Math.round(v)}m`, sec = (v) => `${Math.round(v)}초`, pct = (a, b) => (b ? `${Math.round(a / b * 100)}%` : '-');
// 동 티어 비교의 값(rp.js의 METRICS)을 보이는 꼴
const metric = (k, v) => (k === '생존' ? clock(Math.round(v) * 10) : k === '최장 킬' ? m1(v) : k === '딜량' ? Math.round(v) : Number.isInteger(v) ? v : v.toFixed(1));
const DAYS = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }), ago = (t) => DAYS.format(t), TIMES = new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }); // 꼴은 한 번만 만든다
// 화면을 떠난 뒤에는 stop을 꼭 이 빈 함수로 되돌린다. 그 자리에서 () => {}를 새로 만들면 떠난 화면(지도·판 기록)을 붙잡아 메모리가 안 비워진다
const rest = () => {};
let me = null, view = null, stop = rest;

// ── 설정: UI 배율(이 브라우저·앱에만 남는다)과 전체화면 안내 ──
const ui = () => Math.min(1.5, Math.max(0.7, Number(localStorage.ui) || 1));
const setUi = (v) => { localStorage.ui = v; document.documentElement.style.setProperty('--ui', ui()); dispatchEvent(new Event('resize')); };
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
const FULL_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌃⌘F' : 'F11'; // 전체화면은 버튼 없이 키로 안내한다(앱 메뉴 보기 > 전체 화면과 같은 키)
// 리플레이를 열 때의 기본값. 설정창에서 바꾸고 이 브라우저·앱에만 남는다
const RATES = [1, 2, 4, 8, 16], LAYERS = [['name', '이름'], ['trail', '동선'], ['route', '전체 경로'], ['line', '팀 라인'], ['shot', '사격'], ['nade', '투척'], ['dead', '사망'], ['win', '승리 확률'], ['hill', '등고선']];
const SHOW = { name: true, trail: true, route: false, shot: true, nade: true, dead: false, win: false, hill: false };
const pref = () => { try { return JSON.parse(localStorage.pref ?? '{}') ?? {}; } catch { return {}; } };
const setPref = (k, v) => { localStorage.pref = JSON.stringify({ ...pref(), [k]: v }); };
const STEPS = [3, 5, 10], stepOf = () => (STEPS.includes(pref().step) ? pref().step : 5); // 다시보기에서 ←→로 옮기는 초
// 팀 라인은 예전에 승리 확률과 함께 나왔다. 승리 확률을 켜 둔 사람은 그대로 보인다
const startRate = () => (RATES.includes(pref().rate) ? pref().rate : 4), startShow = () => ({ ...SHOW, line: !!pref().show?.win, ...pref().show });
// 재생 프레임. 수직동기화는 모니터가 새로 그릴 때마다, 제한은 고른 장수까지만 그린다. wait: 한 장 뒤 다음 장까지 기다릴 시간(ms)
const capOf = () => Math.max(10, Math.min(1000, Number(pref().cap) || 30));
let wait = 0; const setFps = () => { wait = pref().vsync ? 0 : 1000 / capOf(); }; setFps();
// 모니터 주사율. 설정창을 열 때만 잠깐 잰다
async function hertz() {
  const at = []; await new Promise((ok) => { const f = (t) => (at.push(t) > 40 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  const v = 1000 / at.slice(1).map((t, i) => t - at[i]).sort((a, b) => a - b)[20]; return [60, 75, 90, 100, 120, 144, 165, 180, 200, 240, 280, 300, 360, 480, 500, 540].find((x) => Math.abs(x - v) < x * 0.03) ?? Math.round(v);
}
document.documentElement.style.setProperty('--ui', ui());
let updated = () => {}, newer = null, held = null; // updated: 설정창이 열려 있으면 거기에도 그린다. newer: 화면 아래 띠. held: 확인 중에 온 진행 상황
const beat = () => new Promise((ok) => setTimeout(ok, 1000)); // 금방 끝나는 일도 눌린 것이 보이게
const gauge = () => h('progress', { max: 100, 'aria-label': '업데이트 진행' });
// 진행 중인 단계의 이름과 막대. 다 받은 뒤에도 맥은 풀어 두는 시간이 있다
const doing = (s) => (s?.checking ? '확인 중' : s?.restarting ? '다시 시작하는 중' : s?.percent == null ? '' : s.percent < 100 ? `받는 중 ${s.percent}%` : '설치 준비 중');
const fill = (bar, s) => { if (doing(s) && !(s.percent < 100)) bar.removeAttribute('value'); else bar.value = s?.ready ? 100 : s?.percent ?? 0; }; // 쉴 때도 빈 칸은 남겨 창 크기가 바뀌지 않게
const draw = (s) => {
  updated(s);
  const on = newer?.box.isConnected, step = s?.ready ? 'ready' : s?.checking ? on && newer.step === 'failed' && 'bar' : s?.restarting ? on && 'bar' : doing(s) ? 'bar' : (s?.failed && newer) || (!s && newer?.step === 'bar') ? 'failed' : ''; // 실패는 받는 중이던 것을 보고 있을 때만
  if (!step) { if (newer?.step === 'bar' && !doing(s)) { newer.box.remove(); newer = null; } return; }
  if (newer?.step !== step) {
    newer?.box.remove();
    const text = h('span'), bar = step === 'bar' && gauge(), later = h('button.btn', { onclick: () => { if (step === 'ready') sessionStorage.later = s.next; box.remove(); } }, step === 'ready' ? '나중에' : '닫기');
    const box = h('.newer', { role: bar ? null : 'status' }, text, bar, step === 'ready' && h('button.btn', { onclick: () => restart(s.next) }, '다시 시작'), step === 'failed' && [h('button.btn', { onclick: check }, '다시 받기'), page('contact#A-1', '문의하기', 'a.btn')], later);
    newer = { step, box, text, bar }; document.querySelector('.newer.screen')?.remove(); // 띠는 하나만. 앱을 다시 시작하면 화면도 새것을 받는다
    if (step !== 'ready' || sessionStorage.later !== s.next) document.body.append(box); // 나중에를 누른 버전은 화면을 다시 그려도 묻지 않는다
  }
  newer.text.textContent = step === 'failed' ? '업데이트 실패 (A-1)' : ['새 버전', s.next, doing(s)].filter(Boolean).join(' ');
  if (newer.bar) fill(newer.bar, s);
};
const news = (s) => { if (held) held.s = s; else draw(s); };
async function check() {
  draw({ checking: true }); if (held) return;
  held = {};
  const [s] = await Promise.all([DESK.update().catch(() => null), beat()]), last = 's' in held ? held.s : s; // 기다리는 동안 앱이 보낸 것이 더 새것
  held = null; draw(last);
}
async function restart(next) { draw({ next, restarting: true }); await beat(); DESK.install(); }
DESK?.onUpdate?.(news);
if (DESK?.install) DESK.update().then(news); // 화면이 뜨기 전에 시작한 것도 보이게
// 앱을 켜 둔 사이 나온 새 화면. 첫 화면에서는 바로 바꾸고, 하던 일이 있으면 띠로 알린 뒤 첫 화면으로 돌아올 때 바꾼다
let stale = false;
const idle = () => !SAVED && ['', '#', '#p', '#tools'].includes(location.hash) && !document.querySelector('dialog[open]') && !document.querySelector('.seek input')?.value;
DESK?.onScreen?.(() => {
  stale = true; if (idle()) return location.reload();
  document.querySelector('.newer.count')?.remove();
  if (document.querySelector('.newer') || (newer && newer.step !== 'failed')) return; // 앱의 새 버전 띠가 있거나 닫아 둔 것이면 첫 화면으로 돌아올 때 바뀐다
  const box = h('.newer.screen', { role: 'status' }, h('span', {}, '새로운 업데이트'), h('button.btn', { onclick: () => { if (view && !SAVED) history.replaceState(null, '', `#${view.spot()}`); location.reload(); } }, '업데이트'), h('button.btn', { onclick: () => box.remove() }, '나중에')); // 보던 매치는 그 장면으로 다시 연다
  document.body.append(box);
});
// 기능 횟수를 보낼지, 디스코드로 로그인하거나 단독모드를 고른 바로 뒤에 한 번 묻는다(영서 지시: 최초 가입 때). 이미 쓰던 사람에게는 다음에 켤 때. 고르기 전에는 세지도 보내지도 않고, 설정의 일반 탭에서 바꾼다
function askCount() {
  if (!['', '#', '#p', '#tools'].includes(location.hash)) return document.querySelector('.newer.count')?.remove();
  if (!FIND || FIND.counting() || !(FIND.linked() || pref().solo) || document.querySelector('.newer, dialog[open]')) return;
  const pick = (on) => () => { FIND.count(on); box.remove(); };
  const box = h('.newer.screen.count', { role: 'status' }, h('span', {}, '사용성 향상을 위한 정보 제공 동의', h('small', {}, '연 기능의 이름과 횟수만 보냄. 닉네임은 보내지 않음')), page('privacy#usage', '자세히', 'a.btn'), h('button.btn', { onclick: pick(false) }, '동의 안 함'), h('button.btn', { onclick: pick(true) }, '동의'));
  document.body.append(box);
}
// 설정의 표시·재생 속도를 바로 보여 주는 작은 지도. 움직임은 style.css의 .demo
function preview() {
  const way = 'M20 128C60 120 74 84 112 88S170 60 204 66 262 40 300 30', text = (x, y, t) => { const el = svg('text', { x, y, 'data-k': 'name' }); el.textContent = t; return el; };
  return svg('svg', { viewBox: '0 0 320 180', preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': '표시 미리보기' }, svg('path', { d: 'M-5 70C40 40 90 50 120 20S170 -5 180 -10M-5 100C50 66 110 76 150 36S200 10 215 -10M325 120C280 110 250 140 235 190M325 150C300 145 280 160 272 190', 'data-k': 'hill' }), svg('path', { d: way, 'data-k': 'route' }), svg('path', { d: 'M128 80L188 63L158 104Z', 'data-k': 'line' }), svg('path', { d: way, pathLength: 100, 'data-k': 'trail' }), svg('path', { d: 'M236 112L168 62', pathLength: 100, 'data-k': 'shot' }), svg('circle', { cx: 150, cy: 118, r: 13, 'data-k': 'nade' }),
    svg('path', { d: 'M75 45l10 10M85 45l-10 10', 'data-k': 'dead' }), svg('circle', { cx: 236, cy: 112, r: 5, class: 'foe' }), text(236, 130, '3 상대'), svg('g', { class: 'me' }, svg('circle', { r: 5 }), text(0, -10, '1 나')));
}
// 하나만 고르는 버튼 줄. 고른 자리로 바탕이 미끄러진다
function seg(label, list, now, pick) {
  const box = h('.seg', { role: 'group', 'aria-label': label, style: `--n:${list.length}` }, list.map(([v, text]) => h('button', { onclick: () => { mark(v); pick(v); } }, text)));
  const mark = (v) => { const at = list.findIndex(([x]) => x === v); box.style.setProperty('--i', at); [...box.children].forEach((o, i) => o.setAttribute('aria-pressed', i === at)); };
  mark(now); return box;
}
// 앱에 쌓인 기록을 파일 하나로 저장하고 불러온다(find.js의 backup, restore). 끝나면 설정창을 닫고 알린다
function backups(box) {
  const run = (btn, text, fail, work) => async (x) => {
    const both = [save, open]; for (const o of both) o.disabled = true;
    try { const said = await work((n, all) => { btn.textContent = `${n + 1}/${all}`; }, x); box().close(); toast(said); }
    catch (e) { console.error(e); box().close(); toast(...trouble(fail, 15, e)); }
    finally { btn.textContent = text; for (const o of both) o.disabled = false; }
  };
  const hurt = (r) => (r.bad ? `, 손상된 ${r.bad}개 제외` : ''), day = () => new Date().toLocaleDateString('sv');
  const save = h('button.quiet', { onclick: () => run(save, '저장', '백업 실패', async (step) => { const r = await FIND.backup(step); give(r.file, `${NAME} 백업 ${day()}.bokgi-backup`); return `매치 ${r.count}개 백업${hurt(r)}`; })() }, '저장');
  const open = h('button.quiet', { onclick: () => h('input', { type: 'file', accept: '.bokgi-backup', onchange: (e) => e.target.files[0] && load(e.target.files[0]) }).click() }, '불러오기');
  const load = run(open, '불러오기', '불러오기 실패', async (step, file) => { const r = await FIND.restore(file, step); if (r.error) return r.error; if (!view) route(); return r.count || r.bad ? `매치 ${r.count}개 불러옴${hurt(r)}` : '매치는 이미 모두 있음'; });
  return [save, open];
}
// 쌓인 상세 전적의 용량을 보여 주고 오래된 것을 지운다. 배그는 14일이 지난 매치를 다시 주지 않아, 지우기 전에 개수와 용량을 보여 주고 확인받는다
function storage(box) {
  let list = [], old = [];
  const size = (l) => { const mb = l.reduce((a, g) => a + g.size, 0) / 1e6; return `${mb.toFixed(mb < 10 ? 1 : 0)}MB`; }, count = (l) => `매치 ${l.length.toLocaleString()}개, ${size(l)}`;
  const out = h('span.dim', {}, '확인 중'), days = h('select.guild', { 'aria-label': '지울 매치', disabled: true, onchange: () => draw() }, [[30, '30일 지난 매치'], [90, '90일 지난 매치'], [365, '1년 지난 매치']].map(([v, text]) => h('option', { value: v, selected: v === 90 }, text)));
  const btn = h('button.btn', { disabled: true, onclick: () => { sure.hidden = false; no.focus(); } }, '지우기'), no = h('button.btn', { onclick: () => { sure.hidden = true; btn.focus(); } }, '취소'), what = h('span');
  const yes = h('button.btn', { onclick: async () => {
    yes.disabled = no.disabled = true;
    try { await FIND.erase(old); box().close(); toast(`${count(old)} 지움`); if (!view) route(); } catch (e) { console.error(e); box().close(); toast(...trouble('지우지 못함', 18, e)); }
  } }, '지우기'), sure = h('.set.sure', { hidden: true, role: 'group', 'aria-label': '지우기 확인' }, what, no, yes);
  const draw = () => { sure.hidden = true; old = FIND.older(list, Number(days.value)); out.textContent = count(list); btn.disabled = !old.length; btn.textContent = old.length ? '지우기' : '없음'; what.textContent = `${count(old)}를 지움. 백업이 없으면 되돌릴 수 없음`; };
  const load = async () => { list = await FIND.packs(); days.disabled = false; draw(); };
  return { rows: [h('.set', {}, h('span', {}, '저장 공간'), out), h('.set', {}, h('span', {}, '오래된 매치'), days, btn), sure], load: () => load().catch((e) => { console.error(e); out.textContent = '확인 실패'; }) };
}
// 창이 떠 있는 동안 뒤 화면을 누르거나 Tab으로 가지 못하게 막는다. 풀 함수를 준다. 한 번에 하면 요소 1천 개의 모양을 다시 정하느라 끊겨 칸마다 나눠 한다
let freed = Promise.resolve();
const cells = (el) => (el.children.length && !el.matches('svg, select') && el.querySelectorAll('*').length > 60 ? [...el.children].flatMap(cells) : [el]);
function* mute(list, on) { for (const el of list) { el.inert = on; app.offsetHeight; yield; } }
function hold() {
  let on = true, list = [];
  const done = freed.then(async () => { if (!on) return; list = [...document.querySelectorAll('.newer'), ...cells(app)]; await paced(mute(list, true), () => on); if (on) app.inert = true; });
  return () => { on = false; return freed = done.then(() => { app.inert = false; return paced(mute(list, false)); }); };
}
const MARK = "PUBG, PLAYERUNKNOWN'S BATTLEGROUNDS and all related logos are trademarks of PUBG Corporation or its affiliates."; // 배그 API 약관이 정한 문구
function settings() {
  const show = () => { bar.value = Math.round(ui() * 100); out.textContent = `${bar.value}%`; };
  const bar = h('input', { type: 'range', id: 'ui', 'aria-label': 'UI 배율', min: 70, max: 150, step: 5, oninput: () => { setUi(bar.value / 100); show(); } }), out = h('output', { for: 'ui' });
  const ver = h('b', {}, ''), up = h('button.quiet', { onclick: () => (up.dataset.ready ? restart(up.dataset.ready) : check()) }, '업데이트 확인'), load = gauge();
  updated = (s) => { // 앱이 보내는 진행 상황
    const now = doing(s); up.disabled = !!now; fill(load, s); up.dataset.ready = s?.ready ? s.next : '';
    up.textContent = now ? [s.next, now].filter(Boolean).join(' ') : !s ? '확인 실패, 다시' : s.ready ? `${s.next} 업데이트하고 다시 시작` : s.failed ?? (s.next ? `새 버전 ${s.next}` : '최신 버전');
  };
  fill(load);
  const map = preview(), pace = (r) => { for (const a of map.getAnimations({ subtree: true })) if (a.animationName) a.playbackRate = r / 4; }, layer = () => { for (const el of map.querySelectorAll('[data-k]')) el.classList.toggle('off', !startShow()[el.dataset.k]); };
  const toggles = h('.toggles', { role: 'group', 'aria-label': '리플레이를 열 때 켜 둘 표시' }, LAYERS.map(([k, text]) => h('button', { 'aria-pressed': startShow()[k], onclick: (e) => { setPref('show', { ...startShow(), [k]: !startShow()[k] }); e.currentTarget.setAttribute('aria-pressed', startShow()[k]); layer(); } }, text)));
  const line = (text, ...kids) => h('.set', {}, h('span', {}, text), kids);
  // 재생 프레임: 제한은 모니터 주사율까지
  const cap = h('input', { type: 'range', id: 'cap', 'aria-label': '프레임 제한', min: 10, max: 60, oninput: () => limit(cap.value) }), frames = () => { cap.disabled = many.disabled = !!pref().vsync; cap.value = pref().vsync ? cap.max : capOf(); many.value = cap.value; };
  const limit = (v) => { setPref('cap', Math.round(Math.max(cap.min, Math.min(cap.max, v)))); setFps(); frames(); };
  const many = h('input.num', { type: 'number', 'aria-label': '초당 프레임 직접 입력', min: 10, max: 60, onfocus: () => many.select(), onchange: () => (many.value ? limit(many.value) : frames()) }); // 다 쓰고 Enter를 누르거나 칸을 벗어날 때 저장
  hertz().then((v) => { cap.max = many.max = v; frames(); });
  const keys = (text, ...list) => line(text, h('span.keys', {}, list.map((k) => h('kbd', {}, k)))); // 키를 바꾸면 Replay의 key()와 함께 고친다
  // 컴퓨터를 켤 때 앱 실행. 이 기능이 있는 앱에서만 줄이 나오고, 컴퓨터가 막으면 실제 상태로 되돌린다
  const boot = DESK?.boot && h('.set', { hidden: true }), booted = (on, text = '컴퓨터를 켤 때 실행') => { if (typeof on !== 'boolean') return; boot.hidden = false; boot.replaceChildren(h('span', {}, text), seg('컴퓨터를 켤 때 실행', [[false, '끔'], [true, '켬']], on, (v) => DESK.boot(v).catch(() => !v).then((now) => { if (now !== v) booted(!v, '자동 실행 변경 실패'); }))); };
  if (boot) DESK.boot().then(booted, () => {});
  const part = (name, ...rows) => rows.some(Boolean) && h('section', {}, name && h('h3', {}, name), rows);
  // 탭마다 묶음으로 나눈다. 높이는 가장 긴 탭에 맞춰 두어 탭을 바꿔도 창이 움직이지 않는다
  let space = FIND && storage(() => box);
  const tabs = [
    ['재생', h('.demo', {}, map, toggles), part('', line('재생 속도', seg('처음 재생 속도', RATES.map((r) => [r, `${r}배`]), startRate(), (r) => { setPref('rate', r); pace(r); })),
      line('재생 프레임', seg('재생 프레임', [[true, '수직동기화'], [false, '프레임 제한']], !!pref().vsync, (v) => { setPref('vsync', v); setFps(); frames(); })), line('초당 프레임', cap, many),
      line('방향키 이동', seg('방향키 이동 시간', STEPS.map((s) => [s, `${s}초`]), stepOf(), (s) => setPref('step', s))))],
    ['디스코드·기록', part('디스코드', DESK && line('디스코드 봇', addBot('', '봇 추가'), FIND && h('button.btn', { onclick: () => { box.close(); TOOLS.login(true); } }, '봇 연결')),
      FIND?.linked()?.guilds?.length > 1 && line('작동할 서버', h('select.guild', { 'aria-label': '작동할 서버', onchange: (e) => TOOLS.guild(e.target.value) }, FIND.linked().guilds.map((g) => h('option', { value: g.id, selected: g.id === FIND.linked().guild }, g.name))))),
    part('기록', FIND && line('기록 백업', backups(() => box)), space?.rows,
      FIND?.names().length > 0 && line('최근 검색·매치', h('button.quiet', { onclick: (e) => { FIND.forget(); e.currentTarget.parentNode.remove(); if (location.hash.length < 2) finder(); } }, '지우기')))],
    ['일반', part('화면', line('UI 배율', bar, out, h('button.quiet', { onclick: () => { setUi(1); show(); } }, '기본값'))),
      part('앱', boot, DESK && line(['버전 ', ver], DESK.update ? up : h('span', {}, '앱을 다시 켜면 업데이트')), DESK?.update && load),
      FIND && part('개인정보', line(['사용성 향상을 위한 정보 제공 동의', h('small.gives', {}, '연 기능의 이름과 횟수 ', page('privacy#usage', '자세히'))], seg('사용성 향상을 위한 정보 제공 동의', [[false, '동의 안 함'], [true, '동의']], FIND.counting() === '1', (v) => { FIND.count(v); document.querySelector('.newer.count')?.remove(); }))),
      part('도움말', line('스트리머', page('streamer', '본인 등록', 'a.btn')), line('문의·버그 신고', page('contact', '문의하기', 'a.btn')), h('.legal', {}, page('privacy', '개인정보 처리방침'), page('terms', '이용 안내')), h('p.mark', {}, MARK))],
    ['단축키', part('다시보기', keys('재생·정지', 'Space'), keys('뒤로·앞으로', '←', '→'), keys('30초 뒤로·앞으로', 'Shift ←', 'Shift →'), keys('이전·다음 장면', 'P', 'N'), document.fullscreenEnabled && keys('전체화면', 'F'), keys('영상 싱크 0.1초', '[', ']'), keys('영상 싱크 1초', 'Shift [', 'Shift ]')),
      part('어디서나', keys('전체화면', FULL_KEY), DESK && keys('파일 열기', FULL_KEY === 'F11' ? 'Ctrl O' : '⌘O'))],
  ].filter(([, ...kids]) => kids.some(Boolean)).map(([name, ...kids]) => [name, h('div', {}, kids)]);
  const turn = (name) => { for (const [n, el] of tabs) el.inert = n !== name; if (name === '디스코드·기록' && space) { space.load(); space = null; } }; // 용량은 그 탭을 처음 볼 때만 잰다
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); box.close(); } }, was = document.activeElement; let free;
  const gone = async () => { box.remove(); shade.remove(); removeEventListener('keydown', esc, true); await free?.(); if (document.activeElement === document.body && was?.isConnected) was.focus({ preventScroll: true }); };
  const shade = h('.shade', blank(() => box.close())), box = h('dialog.settings', { 'aria-label': '설정', 'aria-modal': true, closedby: 'closerequest', onclose: gone }, h('div', {},
    h('header', {}, seg('설정 탭', tabs.map(([n]) => [n, n]), '재생', turn), h('button.x', { 'aria-label': '닫기', onclick: () => box.close() }, '×')), h('.set-tabs', {}, tabs.map(([, el]) => el))));
  turn('재생');
  layer();
  DESK?.version?.().then((v) => { ver.textContent = v; });
  if (DESK?.install) up.click(); // 1.3.0은 확인할 때마다 창이 떠서 직접 누를 때만
  // 창을 안 보이게 먼저 배치해 두고(style.css) 한 박자 뒤에 연다. showModal은 뒤 화면 전체의 모양을 한 번에 다시 정해 끊겨서, 그냥 열고 뒤는 나눠 막는다(hold)
  show(); frames(); document.body.append(box); box.offsetHeight; setTimeout(() => { box.before(shade); box.show(); addEventListener('keydown', esc, true); free = hold(); pace(startRate()); });
}
// ── 끌어다 놓기: 영상 파일과 유튜브 링크는 보고 있는 매치의 VOD로, .bokgi는 앱(desktop/preload.cjs)이 받아 연다 ──
const isVideo = (f) => f.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(f.name);
addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('x-tool')) return; e.preventDefault(); document.body.classList.add('drop'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
document.addEventListener('drop', (e) => {
  e.preventDefault(); document.body.classList.remove('drop');
  const files = [...e.dataTransfer.files], film = files.find(isVideo), link = files.length ? '' : e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
  if (files.some((f) => /\.bokgi$/i.test(f.name))) return DESK || toast('백업 파일은 PC 앱에서 열기');
  e.stopPropagation(); // 앱이 .bokgi가 아닌 파일을 열려다 오류 창을 띄우지 않게
  if (!film && !link) return files.length ? toast('영상이나 .bokgi 파일만 열 수 있음') : null;
  if (!view) return toast('매치를 먼저 열기');
  view.aside.classList.remove('shut'); view.tab = 'VOD'; view.fight = null;
  film ? view.openFile(film) : view.openTube(link.trim());
});
const gear = () => h('button.btn.wide', { onclick: settings }, '설정');

function gate() {
  stop();
  const old = location.hash === '#expired';
  if (!old && location.hash.length > 1) localStorage.back = location.hash; // 로그인하고 나면 보려던 곳으로
  const pane = h('.stage');
  app.replaceChildren(h('.door', {}, h('section', {}, h('img', { src: 'logo.svg', alt: '', width: 76, height: 76 }), h('h1', {}, NAME), old && h('p', { role: 'alert' }, '만료된 링크'),
    h('a.btn.main', { href: '/join' }, '디스코드로 로그인'), h('.two', {}, h('a.btn', { href: '/download' }, 'Windows 앱'), h('a.btn', { href: '/download/mac' }, 'Mac 앱')),
    h('footer', {}, page('privacy', '개인정보 처리방침'), page('terms', '이용 안내'), page('contact', '문의하기'), h('small', {}, MARK))), pane));
  import('./door.js').then(({ door }) => pane.append(door({ h, vehicle, calm, C, TEAMS }))).catch(console.error); // 그림이 없어도 로그인은 된다
}

const hub = (...kids) => h('.hub', {}, kids);
// 화면을 부드럽게 바꾼다. 이름(view-transition-name)이 같은 것끼리 이어진다. 끝나면 풀리는 약속을 준다
async function swap(fn) {
  if (!document.startViewTransition || calm.matches) return fn();
  const t = document.startViewTransition(fn); t.ready.catch(() => {}); await t.updateCallbackDone; return { finished: t.finished };
}
// 새 화면으로 바꾼다. 한 프레임에 붙이고 배치하면 끊겨, 지금 화면 뒤에서 안 보이게 조금씩 붙여 배치해 두고(ahead) 바꿀 때는 드러내기만 한다. on: 아직 그 화면인지, then: 드러낸 뒤 할 일
let coming = null;
const framed = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 50); }); // 화면에 보이는 줄(content-visibility)은 한 프레임이 지나야 배치된다. 창이 가려지면 프레임이 오지 않는다
// 붙이는 사이에 다른 일이 그 칸을 새로 채웠으면(last가 빠졌거나 k가 이미 붙음) 그쪽을 둔다
function* settle(box, sum = { n: 0 }) {
  const kids = [...box.childNodes]; let last = null; box.replaceChildren();
  for (const k of kids) {
    if (last ? last.parentNode !== box : box.firstChild) return;
    if (k.parentNode) continue;
    const n = k.nodeType === 1 ? k.querySelectorAll('*').length : 0; if (last) last.after(k); else box.append(k); last = k;
    if (n > 60 && !k.closest('svg, select')) yield* settle(k, sum); else sum.n += n + 1;
    if (sum.n > 40) { sum.n = 0; app.offsetHeight; yield; }
  }
}
// 화면 안의 한 칸을 새 내용으로 채운다. 많으면 몇 프레임에 나눠 붙인다. 그동안 높이를 지켜 보던 자리가 밀리지 않게 한다
async function pour(box, kids, on) { box.style.minHeight = `${box.offsetHeight}px`; box.replaceChildren(...kids); await paced(settle(box), on); box.style.minHeight = ''; }
async function flip(page, on, then) {
  const my = coming = {}, live = () => coming === my && on();
  await breathe(); if (!live()) return;
  page.classList.add('ahead'); app.append(page); await paced(settle(page), live); await framed(); if (!live() || !page.isConnected) return void page.remove();
  return swap(() => { if (!live() || !page.isConnected) return page.remove(); page.classList.remove('ahead'); for (const el of [...app.children]) if (el !== page) el.remove(); then?.(); });
}
// 새로 나타나는 것들을 차례로 띄운다
const rise = (list) => { if (!calm.matches) list.slice(0, 24).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 22, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' })); };
const mapPic = (map) => { const pic = MAPS[map]?.[2]; return pic && `background-image:url(maps/${pic}_s.webp)`; }, mapName = (map) => (MAPS[map] ?? [map])[0];
const since = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const profile = (name) => { location.hash = `p/${encodeURIComponent(name)}`; };
const lost = (text, r) => (r.code ? text : `${text}, 인터넷 연결 확인`); // 서버가 오류 코드를 줬으면 연결은 된 것이다
// 닉네임 칸. 그 자리에서 찾고, 못 찾으면 이유도 그 자리에 보인다
function searchBox(typed) {
  const box = h('input', { type: 'search', placeholder: '스팀 배그 닉네임, 클랜', 'aria-label': '스팀 배그 닉네임이나 클랜', spellcheck: 'false', autocomplete: 'off', maxlength: 30, oninput: () => { say.textContent = ''; typed(box.value.trim()); } }), go = h('button', { 'aria-label': '검색' }, '→'), say = h('p', { role: 'alert' });
  let turn = 0;
  const look = async () => {
    const name = box.value.trim(), my = ++turn, here = () => my === turn && form.isConnected; if (!name) return box.focus();
    form.classList.add('busy'); go.disabled = true; say.textContent = '';
    const r = await FIND.search(name);
    if (!here()) return;
    if (r.id) return profile(name);
    if (r.none) { // 닉네임이 아니면 클랜. 이름이나 태그가 똑같은 클랜이 하나면 바로 열고, 아니면 고르게 한다
      const l = await FIND.findClans(name), same = l.filter((c) => [c.name, c.tag].some((x) => x?.toLowerCase() === name.toLowerCase())); if (!here()) return;
      if (same.length === 1) { location.hash = `c/${same[0].id}`; return; }
      if (l.length) { form.classList.remove('busy'); go.disabled = false; return typed(name); }
    }
    for (let n = r.wait ?? 0; n > 0; n--) { say.textContent = `검색 한도, ${n}초 후 자동 검색`; await new Promise((ok) => setTimeout(ok, 1000)); if (!here()) return; }
    if (r.wait) return look();
    form.classList.remove('busy'); go.disabled = false; say.replaceChildren(...(r.none ? ['없는 닉네임이나 클랜 (닉네임은 대소문자 구분, 스팀만)'] : trouble(lost('검색 실패', r), 3, r))); box.select();
    if (!calm.matches) form.animate({ transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-3px)', 'none'] }, 280);
  };
  const form = h('form.seek', { onsubmit: (e) => { e.preventDefault(); look(); } }, box, go, say);
  return form;
}
// 첫 화면의 큰 제목이 곧 탭. 고르지 않은 쪽은 흐리다
const title = (now) => h('nav.heads', { 'aria-label': '화면' }, [['', NAME], ['tools', '편의기능']].map(([to, text]) => h('a', { href: `#${to}`, 'aria-current': to === now ? 'page' : undefined, draggable: 'false' }, text)));
const carrying = (k) => [k.smoke && `연막 ${k.smoke}개`, k.m79 && 'M79', k.shield && '방패', k.cover && '긴급엄폐'].filter(Boolean).join(', ') || '전술 아이템 없음';
const corner = () => h('nav.corner', {}, TOOLS.link(), h('a', { href: '#meta' }, '전체 통계'), h('button', { onclick: () => DESK.open() }, '파일 열기'), h('button', { onclick: settings }, '설정'));
const TOOLS = toolbox({ askCount, h, svg, blank, calm, swap, flip, pour, rise, enter: (el, id) => enter(el, id), hub, app, title, nav: corner, join: (a) => globalThis.open(`${SITE}/join?a=${a}`), again: () => route(), seg, find: FIND, trouble, foes: () => foeBox(true), places: Object.fromEntries(Object.values(MAPS).map(([name, side, pic]) => [name, { side, pic }])) });
// 디스코드 봇 초대 링크. 권한은 README의 '다른 서버에 초대'와 같다
const BOT = 'https://discord.com/oauth2/authorize?client_id=1580873124424060973&scope=bot+applications.commands&permissions=862326371765264';
const addBot = (cls, text) => h(`a.btn${cls}`, { href: BOT, target: '_blank', rel: 'noreferrer' }, text);
// PC 앱 첫 화면
function finder(open) {
  const only = (v) => { for (const el of [...who.children, ...favs.children, ...clubs.children]) el.hidden = !el.dataset.n.toLowerCase().includes(v.toLowerCase()); };
  const seen = FIND.opened(), form = searchBox((v) => { only(v); show(true); hunt(v); }), box = form.querySelector('input');
  const drop = (n, el) => { FIND.forget(n); const end = () => finder(true); if (calm.matches) end(); else el.animate({ opacity: [1, 0], transform: ['none', 'translateX(24px)'] }, 180).onfinish = end; };
  const row = (n) => { const last = FIND.last(n), el = h('.person', { 'data-n': n }, h('button.star', { 'aria-label': `${n} 즐겨찾기`, 'aria-pressed': FIND.stars().includes(n), onclick: (e) => mark(n, e.currentTarget) }), h('button.go', { onclick: () => profile(n) }, h('b', {}, n), last && h('span.spots', { 'aria-label': `최근 순위 ${last.ranks.join(', ')}` }, last.ranks.slice(0, 5).map((r) => h(`i${r === 1 ? '.win' : ''}`, {}, r))), h('span.moved'), h('small', {}, last && since(last.at))), h('button.x', { 'aria-label': `${n} 지우기`, onclick: () => drop(n, el) }, '×')); return el; };
  const who = h('.people', { role: 'group', 'aria-label': '최근 검색' }), hits = h('.people', { role: 'group', 'aria-label': '클랜' }), past = h('.past', { hidden: !open }, who, hits), favs = h('.people'), clubs = h('.people'), seek = h('.seek-box', {}, form, past), show = (on) => { past.hidden = !on; };
  const club = (c) => h('.person', { 'data-n': `${c.name} ${c.tag ?? ''}` }, h('button.star', { 'aria-label': `${c.name} 클랜 즐겨찾기`, 'aria-pressed': FIND.clanStars().some((x) => x.id === c.id), onclick: (e) => { const on = FIND.starClan(c), inFavs = clubs.contains(e.currentTarget); e.currentTarget.setAttribute('aria-pressed', on); fill(); if (inFavs) box.focus(); } }), h('button.go', { onclick: () => { location.hash = `c/${c.id}`; } }, h('b', {}, c.name), h('span.tag', {}, c.tag ?? ''), h('small', {}, '클랜')));
  let later; // 치다가 멈추면 클랜을 찾는다
  const hunt = (v) => { clearTimeout(later); if (v.length < 2) return hits.replaceChildren(); later = setTimeout(async () => { const l = await FIND.findClans(v); if (box.value.trim() === v) hits.replaceChildren(...l.map((c) => club(c))); }, 300); };
  const pair = h('a.quiet', { href: '#vs' }, '비교'), fill = () => { pair.hidden = FIND.stars().length < 2; who.replaceChildren(...FIND.names().map(row)); favs.replaceChildren(...FIND.stars().map(row)); clubs.replaceChildren(...FIND.clanStars().map(club)); only(box.value.trim()); paint(); };
  // 검색 기록은 검색창을 누르거나 글자를 칠 때 펴진다. 첫 화면이 뜰 때 저절로 들어가는 초점으로는 펴지 않는다
  box.addEventListener('click', () => show(true)); form.addEventListener('submit', () => show(false));
  seek.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !past.hidden) { e.preventDefault(); box.focus(); show(false); } else if (e.key === 'ArrowDown' && e.target === box) show(true); });
  seek.addEventListener('focusout', () => setTimeout(() => { if (document.hasFocus() && !seek.contains(document.activeElement)) show(false); }));
  const mark = (n, b) => { const list = b.closest('.people'), on = FIND.star(n); swap(() => { fill(); ([...list.children].find((x) => x.dataset.n === n)?.querySelector('.star') ?? box).focus(); }); if (on) sums(); };
  const paint = () => { for (const el of favs.children) { const s = FIND.sum(el.dataset.n), to = el.querySelector('.moved'); to.replaceChildren(...(s?.n ? [change(s.d)] : [])); to.title = s?.n ? `최근 15일 경쟁전 ${s.n}판 합계` : ''; } };
  const sums = () => { paint(); FIND.freshen().then((r) => { if (r && favs.isConnected) paint(); }); };
  fill();
  const shelfOf = (list) => h('.shelf', {}, list.slice(0, 3).map((g) => h(`button.shot${g.rank === 1 ? '.win' : ''}`, { onclick: (e) => { FIND.as(g.who); enter(e.currentTarget, g.id); } }, h('.pic', { style: mapPic(g.map) }), h('b', {}, g.rank ? `#${g.rank}` : '-'), h('span', {}, mapName(g.map)), h('small', {}, `${g.who?.name ?? ''} · ${g.kills}킬`)))), cards = shelfOf(seen), saved = FIND.saved(), stars = shelfOf(saved), ready = shelfOf(FIND.fresh());
  const mine = FIND.mine() && h('section', {}, h('header.today', {}, h('a', { href: mineHref(), tabindex: -1 }, dayTitle()), h('button.quiet', { onclick: renew }, '새로고침')), h('a.day', { href: mineHref(), 'aria-label': `${FIND.mine()} 매치 목록` }, daySum()));
  const me = FIND.self(), book = me && h('section.book', { 'aria-label': `${me} 통계` }, [['s', '내 통계'], ['deaths', '자주 죽는 상황']].map(([k, text]) => h('a.btn', { href: `#${k}/${encodeURIComponent(me)}` }, text)));
  return flip(hub(corner(),
      h('.home', {}, title(''), seek, h('section.favs', {}, h('header.today', {}, h('h2', {}, '즐겨찾기'), pair), favs, clubs), mine, book, ready.children.length > 0 && h('section', {}, h('h2', {}, '새 매치'), ready), seen.length > 0 && h('section', {}, h('h2', {}, '이어 보기'), cards), saved.length > 0 && h('section', {}, h('header.today', {}, h('h2', {}, '즐겨찾기한 매치', h('small', {}, `${saved.length}개`)), h('button.quiet', { onclick: () => { location.hash = 'saved'; } }, '모두 보기')), stars), foeBox(),
      !FIND.linked() && !pref().solo && [h('aside.with-bot', {}, h('p', {}, h('b', {}, '디스코드 봇을 추가해야 사용할 수 있습니다')), addBot('.main', '봇 추가'), h('small', {}, '또는'), h('button.btn', { onclick: () => TOOLS.login() }, '봇 연결')), h('button.solo', { onclick: (e) => { setPref('solo', true); e.currentTarget.previousSibling.remove(); e.currentTarget.remove(); box.focus(); askCount(); } }, '봇 연결 없이 단독모드로 사용', h('i', { 'aria-hidden': 'true' }, '→'))])),
  () => location.hash.length < 2 || location.hash === '#p', () => {
    box.focus(); scrollTo(0, 0); rise([...favs.children, ...clubs.children, ...ready.children, ...cards.children, ...stars.children]); sums();
  });
}
// 풀린 정지: 며칠이었는지와 기간. 서버가 하루에 한 번 확인하므로 하루쯤 다를 수 있다. 시작을 못 봤으면 '이상'
function served([from, to, sure]) {
  const day = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
  return `${Math.max(1, Math.round((to - from) / 86_400_000))}일 ${sure ? '' : '이상 '}정지 · ${sure ? `${day(from)}~` : ''}${day(to)} 해제`;
}
// 우리 팀을 기절시키거나 죽인 상대 중 정지된 사람. 누르면 그 매치. 첫 화면에는 정지 중인 최근 3명, 편의기능(full)에는 풀린 사람까지 모두
let scanning = null; // 확인하는 동안 첫 화면을 다시 그려도 이어서 보인다
function foeBox(full) {
  const count = h('small'), list = h('div'), go = h('button.quiet.scan', { disabled: !!scanning, onclick: () => scan() }, scanning ?? '최근 매치 확인'), box = h('section', { hidden: !full }, h('header.today', {}, full ? count : h('h2', {}, '제재된 우리팀을 죽인 상대', count), go), list);
  const draw = async () => {
    const { all, wait, banned, freed } = await FIND.foes(), many = FIND.watched().length > 1;
    box.hidden = !full && !FIND.watched().length; count.textContent = all ? `${all}명 중 ${banned.length}명${full && freed.length ? ` · 해제 ${freed.length}명` : ''}${wait ? ` · 확인 대기 ${wait}명` : ''}` : '';
    list.replaceChildren(...(full ? [...banned, ...freed] : banned.slice(0, 3)).map((f) => h(`button.caught${f.ban ? '' : '.freed'}`, { onclick: () => { FIND.as(f.by); location.hash = f.id; } }, h('b', {}, f.name), h('span', {}, !f.ban ? served(f.freed) : f.ban === 'TemporaryBan' ? `기간 정지 · 확인 ${Math.floor((Date.now() - f.since) / 86_400_000) + 1}일째` : '영구 정지'), h('small', {}, `${many ? `${f.by.name} · ` : ''}${mapName(f.map)} · ${since(f.at)}`))),
      ...(!full && banned.length > 3 ? [h('button.more', { onclick: () => { location.hash = 'tools/foes'; } }, `${banned.length}명 모두 보기`)] : full && !banned.length && !freed.length ? [h('p.none', {}, '제재된 상대 없음')] : []));
  };
  const fresh = async () => { await draw(); if (await FIND.askBans() && box.isConnected) await draw(); };
  const scan = async () => {
    const say = (text) => { scanning = text; for (const el of document.querySelectorAll('.scan')) { el.disabled = !!text; el.textContent = text ?? '최근 매치 확인'; } };
    say('찾는 중');
    const r = await FIND.scan((i, n) => say(`${i + 1}/${n}`)).catch((e) => (console.error(e), { failed: 0 })); say(null);
    toast(...(r.done ? [`매치 ${r.done}개 확인`] : r.done === 0 && !r.stopped ? ['새로 확인할 매치 없음'] : r.stopped ? ['확인 멈춤'] : r.wait ? [`검색 한도, ${r.wait}초 후 다시`] : r.none ? ['없는 닉네임'] : trouble(lost('확인 실패', r), 3, r)));
    if (box.isConnected) fresh().catch(console.error); else if (location.hash.length < 2) finder();
  };
  fresh().catch(console.error);
  return box;
}
const mineHref = () => `#p/${encodeURIComponent(FIND.mine())}`;
const dayTitle = () => { const d = lastDay(FIND.recent() ?? { rows: [], points: [] }); return h('h2', {}, !d || dayKey(d.at) === dayKey(Date.now()) ? '오늘' : ago(d.at - 6 * 3600_000), h('small', {}, FIND.mine())); };
// 내 마지막 날 요약. 화살표는 그 전 매치 평균보다 나은지(순위는 낮을수록 나음)
function daySum() {
  const d = lastDay(FIND.recent() ?? { rows: [], points: [] }); if (!d) return h('p.none', {}, '최근 매치 없음');
  const diff = ([name, f, digits]) => {
    if (d.before.length < 5 || !name.startsWith('평균')) return null;
    const v = Number((f(d.day) - f(d.before)).toFixed(digits)), good = name === '평균 순위' ? -v : v;
    return h(`span.delta${good > 0 ? '.up' : good < 0 ? '.down' : ''}`, { title: `이전 ${d.before.length}판 평균 ${f(d.before).toFixed(digits)}`, 'aria-label': `이전 평균보다 ${Math.abs(v)} ${good > 0 ? '나음' : good < 0 ? '못함' : '차이'}` }, v ? h('i', { 'aria-hidden': 'true' }) : null, Math.abs(v).toFixed(digits));
  };
  return h('dl.sum.daily', {}, SUMS.map((s) => h('div', {}, h('dt', {}, s[0]), h('dd', {}, s[1](d.day).toLocaleString('ko-KR', { minimumFractionDigits: s[2], maximumFractionDigits: s[2] })), diff(s))), d.rp !== null && h('div', {}, h('dt', {}, '경쟁전 등락'), h('dd', {}, change(d.rp))));
}
async function renew(e) {
  const b = e.currentTarget; b.disabled = true; b.textContent = '찾는 중';
  const [r] = await Promise.all([FIND.refresh(), beat()]); b.disabled = false; b.textContent = '새로고침';
  if (!r.stopped) toast(...(r.found ? [`새 매치 ${r.found}개`] : r.found === 0 ? [Date.now() - r.at > 60_000 ? `새 매치 없음, ${Math.floor((Date.now() - r.at) / 60_000)}분 전 확인` : '새 매치 없음'] : r.wait ? [`검색 한도, ${r.wait}초 후 다시`] : r.none ? ['없는 닉네임'] : trouble(lost('새로고침 실패', r), 3, r)));
}
// 누른 것의 지도 그림이 커지면서 판으로 들어간다
const enter = (el, id) => { const pic = el.querySelector('.pic'); if (pic) pic.style.viewTransitionName = 'field'; location.hash = id; };
// 목록 상태. 판을 보고 돌아왔을 때 거르던 것과 보던 자리를 그대로 둔다
let shelf = null;
const KINDS = [['', '전체'], ['competitive', '경쟁전'], ['official', '일반전']], mean = (l, f) => l.reduce((a, g) => a + f(g.info), 0) / l.length;
const SUMS = [['매치', (l) => l.length, 0], ['치킨', (l) => l.filter((g) => g.info.rank === 1).length, 0], ['평균 순위', (l) => { const d = l.filter((g) => g.info.rank); return d.length ? mean(d, (i) => i.rank) : null; }, 1], ['평균 팀 킬', (l) => (l.length ? mean(l, (i) => i.kills) : null), 1], ['평균 팀 딜량', (l) => (l.length ? mean(l, (i) => i.dmg) : null), 0]];
// 점수가 단계를 넘었으면 1(승급)·-1(강등)
const moved = (p) => Math.sign(bandOf(p.rp) - bandOf(p.rp - p.delta));
const change = (d) => h(`span.delta${d > 0 ? '.up' : d < 0 ? '.down' : ''}`, { 'aria-label': `${d > 0 ? '+' : ''}${d}점` }, d ? h('i', { 'aria-hidden': 'true' }) : null, String(Math.abs(d)));
// 모드마다 지금 점수와 마지막으로 한 날의 등락 합
function standing(list, skip) {
  const by = new Map(); for (const p of list) { if (!by.has(p.mode)) by.set(p.mode, []); by.get(p.mode).push(p); }
  const day = (t) => new Date(t).toDateString();
  return [...by].flatMap(([mode, l]) => [mode !== skip && h('div.rpnow', {}, h('dt', {}, by.size > 1 ? MODES[mode] ?? mode : '경쟁전 점수'), h('dd', {}, l[0].rp.toLocaleString('ko-KR'), h('small', {}, tierOf(l[0].rp).sub))),
    h('div.rpday', {}, h('dt', {}, `${new Date(l[0].at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} 등락`), h('dd', {}, change(l.filter((p) => day(p.at) === day(l[0].at)).reduce((n, p) => n + p.delta, 0))))]);
}
// 찾은 사람의 이번 시즌 경쟁전: 티어, K/D, 평균 딜량. 저장해 둔 것을 먼저 보이고, 조회가 몰렸으면 자리가 날 때 다시 묻는다
function seasonBox(st) {
  const box = h('dl.sum.rps'), cell = (k, v, small) => h('div', {}, h('dt', {}, k), h('dd', {}, v, small && h('small', {}, small)));
  const draw = (s, note) => {
    const p = s?.rounds && st.points.find((x) => x.mode === s.mode), later = p?.at > s?.at; // 봇이 더 나중에 잰 점수가 있으면 그것
    box.replaceChildren(...(s && !s.rounds ? [cell('시즌 티어', '-', '이번 시즌 경쟁전 기록 없음')] : [
      cell(s ? `${MODES[s.mode] ?? s.mode} 티어` : '시즌 티어', s ? (later ? tierOf(p.rp).sub : s.tier) : '-', s ? `${(later ? p.rp : s.rp).toLocaleString('ko-KR')}점` : note),
      cell('시즌 K/D', s?.kd ?? '-', s && `${s.rounds}판`), cell('시즌 평균 딜량', s ? s.dmg.toLocaleString('ko-KR') : '-')]), ...standing(st.points, s?.mode).filter(Boolean));
  };
  const ask = async (left = 3) => {
    const r = await FIND.season(st.name, st.id, st.ids[0], st.points); if (!box.isConnected) return;
    if (r.at) { st.line(); return draw(r); }
    const old = FIND.seasonOf(st.name); if (old) draw(old); else draw(null, r.busy || r.wait ? (left ? '조회 대기' : '조회 한도, 나중에 새로고침') : trouble('조회 실패', 13, r));
    if (!(r.busy || r.wait) || !left) return;
    await new Promise((ok) => setTimeout(ok, (r.wait ?? 60) * 1000));
    if (!document.hasFocus()) await new Promise((ok) => addEventListener('focus', ok, { once: true })); // 게임 중에는 묻지 않는다
    if (box.isConnected) return ask(left - 1);
  };
  draw(FIND.seasonOf(st.name), '불러오는 중'); setTimeout(() => ask().catch(console.error)); // 화면에 붙은 뒤에
  return box;
}
function matches(st, head, more) {
  const nums = SUMS.map(() => h('dd')), was = [], chart = h('.trend', { role: 'img' }), told = h('p.told', { 'aria-hidden': 'true' }), body = h('.rows'), forms = {}, made = new Map(), sheets = new Map(), maps = h('select', { 'aria-label': '맵', onchange: () => { st.map = maps.value; draw(); } });
  const kinds = seg('매치 종류', KINDS, st.type, (v) => { st.type = v; draw(); });
  // 숫자는 전에 보이던 값에서 새 값으로 굴러간다
  const roll = (el, i, to, digits) => {
    const from = was[i] ?? 0, t0 = performance.now(), put = (v) => { el.textContent = (forms[digits] ??= new Intl.NumberFormat('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits })).format(v); }; was[i] = to; // 글 꼴은 한 번만 만든다. 프레임마다 만들면 끊긴다
    if (to === null) { el.textContent = '-'; return; } if (calm.matches || document.hidden) return put(to);
    const step = (t) => { if (was[i] !== to) return; const k = Math.min(1, (t - t0) / 450); put(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  };
  const point = (g, on) => {
    for (const el of [...body.querySelectorAll('.m'), ...chart.querySelectorAll('i')]) if (el.dataset.id === g.id) el.classList.toggle('on', on);
    told.textContent = on && g.info.rank ? `#${g.info.rank} ${mapName(g.info.map)} · ${g.info.kills}킬 · ${new Date(g.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}` : '';
  };
  // 티어 추이: 기록마다 점 하나. 가로줄은 단계가 바뀌는 점수. 기록이 없는 사람은 칸을 비운다
  const line = () => {
    const s = FIND?.seasonOf(st.name), l = trend(s?.log ?? [], st.points ?? [], s?.mode ?? st.points?.[0]?.mode).slice(-100), rps = l.map((p) => p.rp); chart.hidden = !l.length; if (!l.length) return;
    const lo = Math.floor((Math.min(...rps) - 10) / 100) * 100, hi = Math.max(lo + 200, Math.ceil((Math.max(...rps) + 10) / 100) * 100), y = (rp) => (rp - lo) / (hi - lo) * 100, day = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
    const cuts = (hi - lo > 500 ? FLOORS.map(([t, f]) => [f, t]) : Array.from({ length: (hi - lo) / 100 }, (_, i) => [lo + i * 100, tierOf(lo + i * 100).sub]).filter(([, t], i, all) => t !== all[i - 1]?.[1])).filter(([f], i, all) => f < hi && (all[i + 1]?.[0] ?? Infinity) > lo);
    const tell = (p, on) => { const g = st.rows.find((x) => x.id === p.id); if (g?.info) point(g, on); told.textContent = on ? `${tierOf(p.rp).sub} · ${p.rp.toLocaleString('ko-KR')}점 · ${day(p.at)}` : ''; };
    const go = (p) => { const el = [...body.querySelectorAll('.m')].find((x) => x.dataset.id === p.id); el?.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); el?.querySelector('.go').focus({ preventScroll: true }); };
    chart.setAttribute('aria-label', `티어 추이 ${l.length}개 기록, ${tierOf(l[0].rp).sub} ${l[0].rp}점에서 ${tierOf(l.at(-1).rp).sub} ${l.at(-1).rp}점`);
    chart.replaceChildren(...cuts.map(([f, t]) => h('span', { style: `--v:${Math.max(0, y(f))}%` }, t)),
      h('.plot', {}, svg('svg', { viewBox: `0 0 ${l.length} 100`, preserveAspectRatio: 'none' }, svg('polyline', { points: l.map((p, i) => `${i + 0.5},${100 - y(p.rp)}`).join(' ') })),
        l.map((p) => h('i', { ...(p.id && { 'data-id': p.id }), style: `--v:${y(p.rp)}%`, onmouseenter: () => tell(p, true), onmouseleave: () => tell(p, false), onclick: () => go(p) }))));
  };
  st.line = line;
  const row = (g) => { if (!made.has(g)) made.set(g, game(g, st, point)); return made.get(g); };
  // 뒤에 늘기만 했으면 늘어난 것만 붙인다. 다시 끼우면 이미 있던 줄까지 새로 배치된다
  const fill = (el, kids) => { const n = el.children.length; if (n && [...el.children].every((x, i) => x === kids[i])) el.append(...kids.slice(n)); else el.replaceChildren(...kids); return el; };
  st.make = function* () { for (const g of st.rows) { row(g); yield; } };
  const draw = (fresh) => {
    const ok = st.rows.filter((g) => g.state === 'ok'), of = (map) => ok.filter((g) => (!st.type || g.info.type === st.type) && (!map || g.info.map === map)), l = of(st.map), old = new Map([...body.querySelectorAll('.m')].map((el) => [el.dataset.id, el.offsetTop]));
    if (fresh) { line(); maps.replaceChildren(h('option', { value: '' }, '모든 맵'), ...[...new Set(ok.map((g) => g.info.map))].map((m) => h('option', { value: m, selected: m === st.map }, mapName(m)))); }
    SUMS.forEach(([, f, digits], i) => roll(nums[i], i, f(l), digits));
    const days = new Map(); for (const g of st.type || st.map ? l : st.rows) { const d = ago(g.at); if (!days.has(d)) days.set(d, []); days.get(d).push(g); }
    body.querySelector(':scope > .more')?.remove(); for (const el of body.querySelectorAll('.m.on')) el.classList.remove('on');
    fill(body, [...[...days].map(([d, x]) => { if (!sheets.has(d)) sheets.set(d, h('section', {}, h('h2', {}, d), h('.sheet'))); const el = sheets.get(d); fill(el.lastChild, x.map(row)); return el; }), ...(days.size ? [] : [h('p.none', {}, st.rows.length ? '해당 매치 없음' : st.saved ? '즐겨찾기한 매치 없음' : '최근 14일 매치 없음')]), ...[more?.()].filter(Boolean)]);
    // 남은 줄은 새 자리로 미끄러지고 새 줄은 떠오른다
    if (old.size && !calm.matches) {
      const all = [...body.querySelectorAll('.m')], at = all.map((el) => el.offsetTop), top = all.length ? all[0].getBoundingClientRect().top - at[0] : 0, seen = (y) => y + top > -200 && y + top < innerHeight + 200; // 화면 밖의 줄까지 움직이면 겹이 수십 장 생겨 끊긴다
      all.forEach((el, i) => { const y = old.get(el.dataset.id); if (y !== undefined && y !== at[i] && (seen(y) || seen(at[i]))) el.animate({ transform: [`translateY(${y - at[i]}px)`, 'none'] }, { duration: 320, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }); rise(all.filter((el) => !old.has(el.dataset.id)));
    }
  };
  draw(true); st.draw = draw;
  return hub(h('.feedbox', { onkeydown: (e) => { // ↑↓로 매치 사이를 옮긴다
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], l = [...body.querySelectorAll('.go')], at = l.indexOf(document.activeElement); if (step && at >= 0) { e.preventDefault(); l[at + step]?.focus(); }
  } }, head, st.saved ? null : FIND ? seasonBox(st) : st.points?.length > 0 && h('dl.sum.rps', {}, standing(st.points)), !st.saved && h('dl.sum', {}, SUMS.map(([k], i) => h('div', {}, h('dt', {}, k), nums[i]))), chart, h('.pick', {}, kinds, maps, told), body));
}
// 즐겨찾기한 매치만 모은 화면. 별을 끈 줄은 화면을 떠날 때까지 남아 되돌릴 수 있다
const picked = { saved: true, name: '', points: [], rows: [], type: '', map: '', y: 0 };
async function savedPage() {
  const on = () => location.hash === '#saved', rows = await FIND.savedRows(); if (!on()) return;
  picked.rows = rows; if (!rows.some((g) => g.info.map === picked.map)) picked.map = '';
  await flip(matches(picked, h('header.topbar', {}, h('a.home-link', { href: '#', 'aria-label': '처음 화면' }, '←'), h('h1', {}, '즐겨찾기한 매치'), h('button', { onclick: settings }, '설정'))), on, () => scrollTo(0, picked.y));
  for (const g of rows) if (g.lacks && !g.thin) { await front(); if (!on()) return; await FIND.pack(g.id); } // 즐겨찾기할 때 못 받은 상세 전적을 14일 안에 다시 받는다
}
// 매치 즐겨찾기를 켜고 끈다. 켜면 배그에서 지워진 뒤(14일)에도 열리게 상세 전적을 받아 둔다. i: 목록 한 줄의 info
const isSaved = (id) => FIND.saved().some((g) => g.id === id);
function markMatch(b, id, who, i) {
  const on = FIND.saveMatch(id, who, i); b.setAttribute('aria-pressed', on);
  if (on) FIND.pack(id).then((r) => { if (r.failed !== undefined) toast(...trouble('상세 전적을 받지 못함', 16, r)); });
}
// 찾은 사람의 최근 14일 판
async function player(name, again) {
  const here = location.hash, on = () => location.hash === here;
  const head = () => h('header.topbar', {}, h('a.home-link', { href: '#', 'aria-label': '처음 화면' }, '←'), h('h1', {}, name, tags(shelf?.id), shelf?.clan && h('a.clan', { href: `#c/${shelf.clan.id}`, title: shelf.clan.name }, shelf.clan.tag || shelf.clan.name || '클랜')), h('button', { onclick: () => player(name, true) }, '새로고침'), h('button.auto', { 'aria-pressed': FIND.mine() === name, title: '앱을 보는 동안 새 매치를 자동으로 받기', onclick: (e) => { const on = FIND.mine() !== name; FIND.setMine(on ? name : ''); e.currentTarget.setAttribute('aria-pressed', on); } }, '자동 새로고침'), h('a', { href: `#s/${encodeURIComponent(name)}` }, '통계'), h('a', { href: `#deaths/${encodeURIComponent(name)}` }, '자주 죽는 상황'), h('a', { href: '#rp' }, '점수 기준표'), h('button', { onclick: settings }, '설정'));
  const show = (make) => flip(make(), on, () => scrollTo(0, shelf?.y ?? 0)), plain = (...kids) => show(() => hub(h('.feedbox', {}, head(), kids)));
  if (again || shelf?.name !== name) {
    shelf = null; const wait = plain(h('.rows', { 'aria-busy': 'true', 'aria-label': '불러오는 중' }, h('.sheet', {}, Array.from({ length: 9 }, (_, i) => h('.m.bone', { style: `--d:${i * 90}ms` })))));
    const r = await FIND.search(name, again); await wait; if (!on()) return;
    if (!r.id) return plain(h('p.none', {}, r.none ? '없는 닉네임 (대소문자 구분, 스팀만)' : r.wait ? `검색 한도, ${r.wait}초 후 새로고침` : trouble(lost('검색 실패', r), 3, r)));
    const st = { name, id: r.id, clan: r.clan, ids: r.matches, points: r.points ?? [], asked: 0, past: await FIND.past(r.id, r.matches), rows: [], type: '', map: '', y: 0 };
    await grow(st); if (!on()) return;
    shelf = st; FIND.remember(name, st.rows);
  } else { await FIND.search(name); if (!on()) return; }
  const st = shelf, end = h('button.more', { onclick: () => next() }, '더 보기');
  const next = async () => { if (st.busy) return; st.busy = true; end.textContent = '불러오는 중'; await grow(st); await paced(st.make(), on); st.busy = false; end.textContent = '더 보기'; if (on()) st.draw(true); };
  if (st.ids.length && !st.rows.length && spent(st)) return plain(h('p.none', {}, '매치를 불러오지 못함'));
  const eye = new IntersectionObserver((l) => { if (l.at(-1).isIntersecting && !(st.type || st.map)) next(); }, { rootMargin: '300px' }); // 끝까지 내리면 이어서 불러온다. 거르는 중에는 누를 때만
  await show(() => matches(st, head(), () => { eye.disconnect(); if (spent(st)) return null; eye.observe(end); return end; })); // 다시 그릴 때마다 새로 지켜봐야 이미 보이는 채로 멈추지 않는다
}
// 가로 막대. rows: [[이름, [누구, 값, 글], [견줄 쪽]]], full: 막대가 꽉 차는 값
const bars = (rows, full) => { const top = full ?? Math.max(...rows.flatMap(([, ...l]) => l.map((x) => x?.[1] ?? 0)), 1e-9), line = ([who, v, text], tone) => h(`div${tone}`, {}, who && h('em', {}, who), h('i', { 'aria-hidden': 'true', style: `--v:${(v ?? 0) / top * 100}%` }), h('b', {}, text)); return h('.meters', {}, rows.map(([label, ...l]) => h('.metline', {}, h('span', {}, label), h('div', {}, l.map((x, i) => x && line(x, i === 1 ? '.base' : '')))))); };
// 클랜 화면: 배그는 클랜원 목록을 주지 않아 봇이 확인한 사람만 보인다. 이번 시즌 경쟁전 점수가 높은 사람부터, 기록 없는 사람은 뒤
async function clanPage(id) {
  const here = location.hash, on = () => location.hash === here, back = listHref(), n = (v) => v.toLocaleString('ko-KR');
  const page = (name, tag, star, ...kids) => hub(h('.feedbox.stats', {}, h('header.topbar', {}, h('a.home-link', { href: back, 'aria-label': '매치 목록' }, '←'), h('h1', {}, name, tag && h('small', {}, tag)), star), kids)), show = (name, tag, ...kids) => app.replaceChildren(page(name, tag, null, ...kids));
  show('클랜', '', h('p.none', { role: 'status' }, '불러오는 중')); scrollTo(0, 0);
  const [r, top] = await Promise.all([FIND.clan(id), FIND.clanBoard().catch(() => ({}))]); if (!on()) return; // 랭킹을 못 받아도 화면은 연다
  if (!r.people) return show('클랜', '', h('p.none', {}, r.none ? '없는 클랜' : r.wait ? `조회 한도, ${r.wait}초 후 다시` : trouble(lost('클랜을 불러오지 못함', r), 17, r)));
  FIND.knownClan(r);
  const at = top.rows?.length ? top.rows.findIndex((c) => c[0] === r.id) : null, place = at === null ? null : at < 0 ? -1 : at + 1; // null: 랭킹을 모름, -1: 순위 없음
  // 봇이 더 나중에 잰 점수가 있으면 그것
  const people = r.people.map((p) => { const l = r.log?.[p.id] ?? {}, late = l.rp !== undefined && !(p.s?.rounds && l.read >= l.at); return { ...p, l, rp: late ? l.rp : p.s?.rounds ? p.s.rp : null, tier: late ? tierOf(l.rp).sub : p.s?.rounds ? p.s.tier : null }; }).sort((a, b) => (b.rp ?? -1) - (a.rp ?? -1));
  const cell = (s, f) => h('td', {}, s?.rounds ? f(s) : '-'), names = new Map(people.map((p) => [p.id, p.name])), games = (r.games ?? []).map((g) => ({ ...g, who: g.who.filter(([a]) => names.has(a)) })).filter((g) => g.who.length > 1);
  const mean = (f) => { const l = people.map(f).filter((v) => v !== null && Number.isFinite(v)); return l.length ? l.reduce((a, b) => a + b) / l.length : null; }, of = (p, k) => (p.s?.rounds && p.s[k] != null ? Number(p.s[k]) : null), whole = (v) => (v === null ? '-' : n(Math.round(v)));
  const kd = mean((p) => of(p, 'kd')), fact = (k, v, small) => h('div', {}, h('dt', {}, k), h('dd', {}, v, small && h('small', {}, small)));
  const star = r.name && h('button.star', { 'aria-label': `${r.name} 즐겨찾기`, 'aria-pressed': FIND.clanStars().some((c) => c.id === r.id), onclick: (e) => e.currentTarget.setAttribute('aria-pressed', FIND.starClan(r)) });
  await flip(page(r.name ?? '클랜', r.tag, star, h('dl.sum', {}, place && fact('클랜 순위', h('a', { href: '#tools/clans' }, place > 0 ? `${place}위` : '-'), place > 0 ? `/ ${n(top.rows.length)}개` : '전적 있는 클랜원 4명부터'), fact('레벨', r.level ?? '-'), fact('확인된 클랜원', people.length, `명 / 전체 ${r.members ?? '-'}명`), fact('평균 점수', whole(mean((p) => p.rp))), fact('평균 딜량', whole(mean((p) => of(p, 'dmg')))), fact('평균 K/D', kd === null ? '-' : kd.toFixed(2))),
    people.length ? h('.sheet', {}, h('table.mates', {}, h('thead', {}, h('tr', {}, ['닉네임', '티어', '점수', '최근 7일', '평균 딜량', 'K/D', '승률', '최근 매치', '클랜 확인'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, people.map(({ id: who, name, at, s, l, rp, tier }) => h('tr', {}, h('td', {}, h('a', { href: `#p/${encodeURIComponent(name)}` }, name), tags(who)), h('td', {}, tier ? [emblem(tier), tier] : '-'), h('td', {}, rp === null ? '-' : n(rp)), h('td', { title: l.n ? `경쟁전 ${l.n}판 합계` : null }, l.n ? change(l.d) : '-'), cell(s, () => n(s.dmg)), cell(s, () => s.kd ?? '-'), cell(s, () => pct(s.wins, s.rounds)), h('td', {}, l.last ? since(l.last) : '-'), h('td', {}, h('small', {}, since(at)))))))) : h('p.none', {}, '확인된 클랜원 없음'),
    duos(games, names), together(games, names)), on);
}
// 티어 문장. 방패 색이 티어
const METALS = { 브론즈: '#b87a4b', 실버: '#aeb9c4', 골드: '#e3b341', 플래티넘: '#54c1b4', 크리스탈: '#b48cf2', 다이아몬드: '#5fb0ff', 마스터: '#ff6b5e' };
const emblem = (tier) => { const c = METALS[tier.split(' ')[0]]; return c ? svg('svg', { class: 'emblem', viewBox: '0 0 16 18', 'aria-hidden': 'true' }, svg('path', { d: 'M8 0l8 3v6c0 4.500-3.500 7.500-8 9C3.500 16.500 0 13.500 0 9V3z', fill: c }), svg('path', { d: 'M8 3.500l1.500 3.300 3.500.4-2.600 2.400.7 3.500L8 11.300l-3.100 1.800.7-3.500L3 7.200l3.500-.4z', fill: '#11161f', 'fill-opacity': .55 })) : ''; };
// 클랜의 두 명 조합: 같은 팀으로 세 판 넘게 뛴 둘의 승률과 한 사람 평균 딜량
let duoBy = 'won';
function duos(games, names) {
  const by = new Map();
  for (const g of games) for (const [i, [a, , x]] of g.who.entries()) for (const [b, , y] of g.who.slice(i + 1)) { const k = [a, b].sort().join(), d = by.get(k) ?? { who: k.split(','), n: 0, won: 0, dmg: 0 }; d.n++; d.won += g.rank === 1; d.dmg += (x + y) / 2; by.set(k, d); }
  const list = [...by.values()].filter((d) => d.n >= 3); if (!list.length) return null;
  const chart = h('div'), draw = () => { const f = duoBy === 'won' ? (d) => d.won / d.n : (d) => d.dmg / d.n; chart.replaceChildren(bars([...list].sort((a, b) => f(b) - f(a) || b.n - a.n).slice(0, 6).map((d) => [h('span.crew', {}, d.who.map((a) => h('span', {}, names.get(a)))), ['', f(d), [duoBy === 'won' ? pct(d.won, d.n) : Math.round(f(d)).toLocaleString('ko-KR'), h('small', {}, `${d.n}매치`)]]]))); chart.firstChild.classList.add('crews'); };
  draw(); return h('section.statbox', {}, h('h2', {}, '잘 맞는 조합', h('small', {}, '최근 30일'), seg('조합 기준', [['won', '승률'], ['dmg', '평균 딜량']], duoBy, (v) => { duoBy = v; draw(); })), chart);
}
// 클랜원 둘 이상이 같은 팀으로 뛴 매치. 배그가 매치를 지우는 14일까지만 다시보기가 열린다
function together(games, names) {
  const list = games.filter((g) => Date.now() - g.at < 13.5 * 86_400_000); if (!list.length) return null;
  const row = (g) => { const sum = (i) => g.who.reduce((a, x) => a + x[i], 0), [a] = g.who[0]; return h(`tr${g.rank === 1 ? '.win' : ''}`, {}, h('td', {}, h('a', { href: `#${g.id}`, onclick: () => FIND.as({ id: a, name: names.get(a) }) }, g.map), h('small', {}, `${g.ranked ? '경쟁전' : '일반전'} · ${since(g.at)}`)), h('td', {}, h('b', {}, `#${g.rank}`), h('small', {}, `/ ${g.total}`)), h('td', {}, sum(1)), h('td', {}, Math.round(sum(2)).toLocaleString('ko-KR')), h('td', {}, g.who.map(([x]) => names.get(x)).join(', '))); };
  const body = h('tbody', {}, list.slice(0, 10).map(row)), more = list.length > 10 && h('button.more', { onclick: () => { more.remove(); body.append(...list.slice(10).map(row)); body.children[10].querySelector('a').focus(); } }, `${list.length - 10}개 더 보기`);
  return h('section', {}, h('h2', {}, '최근 함께한 매치'), h('.sheet', {}, h('table.mates.joint', {}, h('thead', {}, h('tr', {}, ['매치', '순위', '킬', '딜량', '클랜원'].map((x) => h('th', { scope: 'col' }, x)))), body)), more);
}
// 앱이 앞에 있을 때까지 기다린다. 게임 중에는 계산하지 않는다
const front = () => (document.hasFocus() ? null : new Promise((ok) => addEventListener('focus', ok, { once: true })));
// 내 통계: PC에 상세 전적이 있는 경쟁전·일반전을 모아 계산한다
const RATED = ['competitive', 'official'];
let statKind = '', statNum = 0, statTier = null, statScene = 'multi', statTeam = false, statMet = 'mine', statBack = { at: 0, mine: 0 }, statLong = 'won', statRank = 'rp'; // statLong: 교전 길이별 그래프, statRank: 팀 조합 순위의 기준 · statMet: 매칭 상대 다이얼이 기간순(at)인지 내 점수순(mine)인지, statBack: 끝에서 몇 매치 앞으로 옮겼는지 · statTier: { name, floor } 비교하려고 고른 티어
const statOpen = new Set(); // 펼쳐 둔 상세보기
async function statsPage(name) {
  const live = new AbortController(), { signal } = live, back = `#p/${encodeURIComponent(name)}`; stop = () => { live.abort(); stop = rest; };
  const body = h('div', { 'aria-busy': 'true' }, h('p.none', { role: 'status' }, '불러오는 중')), more = h('button.more', { hidden: true }), say = (text) => { body.firstChild.textContent = text; };
  const kinds = seg('매치 종류', KINDS, statKind, (v) => { statKind = v; draw(); });
  app.replaceChildren(hub(h('.feedbox.stats', {}, h('header.topbar', {}, h('a.home-link', { href: back, 'aria-label': '매치 목록' }, '←'), h('h1', {}, name, h('small', {}, '통계'))), h('.pick', {}, kinds), body, more))); scrollTo(0, 0);
  const r = await FIND.search(name); if (signal.aborted) return;
  if (!r.id) return say(r.none ? '없는 닉네임 (대소문자 구분, 스팀만)' : r.wait ? `검색 한도, ${r.wait}초 후 다시` : r.hidden ? '매치 기록 비공개' : '검색 실패');
  let all = null, lack = [], blind = [], tiers = null, met = []; // tiers: 티어별 평균과 이 사람의 점수
  const read = async () => {
    const have = await FIND.packed(), rows = await FIND.past(r.id), other = new Set(rows.filter((g) => !RATED.includes(g.info.type)).map((g) => g.id)); lack = r.matches.filter((id) => !have.has(id) && !other.has(id));
    all = (await FIND.digest('brief', BRIEF, r.id, [...new Set([...r.matches, ...rows.map((g) => g.id)])].filter((id) => !other.has(id)), brief, { signal, ready: front, step: (n, of) => { if (!all) say(`${n}/${of} 계산 중`); } })).filter((g) => RATED.includes(g.type));
    blind = all.filter((g) => !g.spray && r.matches.includes(g.id)).map((g) => g.id); // 어느 탄이 맞았는지 없는 예전 묶음. 배그에 남아 있으면 다시 받을 수 있다
    if (!signal.aborted) draw();
  };
  const table = (head, rows) => h('.sheet', {}, h('table', {}, h('tr', {}, head.map((x) => h('th', {}, x))), rows.map((l) => h('tr', {}, l.map((x) => h('td', {}, x))))));
  const show = ([, f, text], l) => { const v = f(l); return v === null ? '-' : text(v); };
  // 그래프는 늘 보이고 표는 펼치면 나온다
  const card = (key, title, note, chart, sheet, side) => h('section.statbox', {}, h('h2', {}, title, note && h('small', {}, note), side), chart, sheet && h('details', { open: statOpen.has(key), ontoggle: (e) => statOpen[e.target.open ? 'add' : 'delete'](key) }, h('summary', {}, '상세보기'), sheet));
  // 가로 막대 [이름, [누구, 값, 보이는 글], 견줄 [누구, 값, 보이는 글]]. 노란 막대가 나(우리 팀), 회색이 견줄 것. 셋째부터는 다시 노란 막대. 누구를 비우면 한 줄. full: 막대가 꽉 차는 값(없으면 가장 큰 값)
  const cols = (l, n) => { const vals = l.map(([, x]) => n[1](x)), top = Math.max(...vals), low = Math.min(...vals.filter((v) => v !== null)); return h('.weeks', {}, l.map(([label, x], i) => h('div', { title: `${x.length}매치` }, h('b', {}, show(n, x)), h('i', { style: `--v:${vals[i] === null ? 0 : n[3] ? low / vals[i] * 100 : vals[i] / (top || 1) * 100}%` }), h('small', {}, label)))); };
  const part = ([a, b]) => (b ? a / b : null), odds = (x) => (x[1] ? [pct(...x), h('small', {}, `${x[0]}/${x[1]}`)] : '-'), own = (x) => h('span.ours', {}, odds(x)), duo = (label, a, b, us = '우리 팀', them = '다른 팀') => [label, [us, part(a), odds(a)], [them, part(b), b[1] ? pct(...b) : '-']], faint = (x) => h('span.dim', {}, x[1] ? pct(...x) : '-'), thing = (w) => h('span.g', {}, h('span.w', {}, w.id && icon(w)), w.name), num = (v) => Math.round(v).toLocaleString('ko-KR');
  const day = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }), totals = (l) => l.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
  // 최근 경쟁전을 티어별 평균(서버가 모은 이번 시즌 상대들)과 견준다. 막대는 평균의 몇 배인지, 낮을수록 좋은 순위는 거꾸로
  function versusTier() {
    if (!tiers || statKind === 'official') return null;
    const mode = tiers.mode ?? all.find((g) => g.type === 'competitive')?.mode, own = lately(all, mode), list = tiers.base.filter((b) => b.mode === mode && b.n >= 5).sort((a, b) => a.floor - b.floor); if (!own.n || !list.length) return null;
    const mine = tiers.rp === undefined ? null : floorOf(tiers.rp)[1], want = statTier?.name === name ? statTier.floor : mine, b = list.find((x) => x.floor === want) ?? list.reduce((a, x) => (x.n > a.n ? x : a)), called = (x) => floorOf(x.floor)[0], tone = (i) => ['foe', '', 'good'][versus(own.avg[i], b.avg[i], METRICS[i][2]) + 1];
    const pick = h('select', { 'aria-label': '비교할 티어', onchange: (e) => { statTier = { name, floor: Number(e.target.value) }; draw('h2 select'); } }, list.map((x) => h('option', { value: x.floor, selected: x === b }, `${called(x)}${x.floor === mine ? ' (내 티어)' : ''}`)));
    return card('tier', '티어 평균 비교', b.n < 20 && '비교할 기록 적음', bars([0, 1, 2, 4, 7].map((i) => [METRICS[i][0], ['나', Math.min(2, METRICS[i][2] ? b.avg[i] / own.avg[i] : own.avg[i] / (b.avg[i] || 1)), h(`span${tone(i) && `.${tone(i)}`}`, {}, metric(METRICS[i][0], own.avg[i]))], [called(b), 1, metric(METRICS[i][0], b.avg[i])]])),
      table([MODES[mode] ?? mode, `나 (최근 ${own.n}판)`, `${called(b)} (${b.n}판)`], METRICS.map(([k], i) => [k, h(`span${tone(i) && `.${tone(i)}`}`, {}, metric(k, own.avg[i])), h('span.dim', {}, metric(k, b.avg[i]))])), pick);
  }
  // 매칭된 상대의 점수 분포. 100점마다 기둥 하나, 노란 금이 내 평균 점수. 다이얼로 기간순이나 내 점수순으로 이어진 SPAN매치씩 옮겨 본다
  function matching() {
    const list = statKind === 'official' ? [] : met.filter((x) => x.all.length).sort((a, b) => a[statMet] - b[statMet]), SPAN = 5, last = Math.max(0, list.length - SPAN); if (!list.length) return null;
    const every = list.flatMap((g) => [...g.all, g.mine]), low = floorOf(Math.min(...every))[1], high = floorOf(Math.max(...every))[1] + 400, fit = (v) => Math.min(high - 1, Math.max(low, v)), used = FLOORS.filter(([, f]) => f >= low && f < high), n = (v) => Math.round(v).toLocaleString('ko-KR');
    const byRp = statMet === 'mine', label = (g, i) => (byRp ? i % 3 === 0 && n(g.mine) : (!i || day(g.at) !== day(list[i - 1].at)) && (!list[i + 1] || day(g.at) === day(list[i + 1].at)) && day(g.at));
    const bins = Array.from({ length: (high - low) / 100 }, () => h('i')), told = h('p'), me = h('em'), line = h('u', {}, me), rows = h('div'), chart = h('.metplot', { role: 'img' }, bins, line);
    const show = (k) => {
      const part = list.slice(k, k + SPAN), g = matched(part), counts = bins.map((_, i) => g.all.filter((s) => Math.floor((fit(s) - low) / 100) === i).length), top = Math.max(...counts), where = byRp ? `내 점수 ${[...new Set([n(part[0].mine), n(part.at(-1).mine)])].join('~')}` : [...new Set([day(g.from), day(g.to)])].join(' ~ '), mid = `80%가 ${n(g.mid[0])}~${n(g.mid[1])}점`;
      bins.forEach((el, i) => el.style.setProperty('--v', `${counts[i] / top * 100}%`)); line.style.left = `${(fit(g.mine) - low) / (high - low) * 100}%`; me.textContent = `나 ${floorOf(g.mine)[0]} ${n(g.mine)}`;
      told.replaceChildren(h('b', {}, where), h('small', {}, `${Math.min(SPAN, list.length)}매치 · 상대 ${g.all.length}명`), h('span', {}, mid)); chart.setAttribute('aria-label', `${where} 상대 ${mid}`);
      rows.replaceChildren(table(['티어', '상대', '비율'], [...used.map(([t, f]) => { const v = g.share[FLOORS.findIndex(([, x]) => x === f)]; return [t, `${v}명`, pct(v, g.all.length)]; }), ['최저~최고', '', `${n(g.all[0])}~${n(g.all.at(-1))}점`], ['점수를 아는 상대', `${g.all.length}/${g.of}명`, pct(g.all.length, g.of)]]));
      return where;
    };
    const k = Math.max(0, last - statBack[statMet]), box = h('.spread', {}, told, chart, h('.metaxis', {}, used.map(([t]) => h('span', {}, t))), last > 0 ? dial(list, SPAN, k, byRp ? '내 점수' : '기간', label, (at) => { statBack[statMet] = last - at; return show(at); }) : void show(k));
    const el = card('met', '매칭 상대 점수', null, box, rows, last > 0 && seg('다이얼 기준', [['mine', '내 점수'], ['at', '기간']], statMet, (v) => { statMet = v; const next = matching(); el.replaceWith(next); next.querySelector('.seg [aria-pressed=true], .seg [aria-checked=true], .seg [aria-selected=true]')?.focus(); }));
    return el;
  }
  // 매치마다 눈금 하나인 다이얼. 가운데 창에 든 span개를 고른다. 마우스 휠, 좌우로 끌기, 화살표 키. label(매치, 번호)은 눈금 글, change(첫 매치 번호)는 읽어 줄 글을 돌려준다
  function dial(list, span, start, name, label, change) {
    const GAP = 22, last = list.length - span; let at = start, spot = start, drag = null, still;
    const ticks = list.map((g, i) => h('i', { style: `left:${i * GAP}px` }, label(g, i) && h('small', {}, label(g, i)))), strip = h('.strip', {}, ticks);
    const go = (v, soft) => {
      spot = Math.min(last, Math.max(0, v)); const to = Math.round(spot), moved = to !== at || !el.hasAttribute('aria-valuetext'); at = to;
      strip.style.transform = `translateX(${-((soft ? spot : at) + (span - 1) / 2) * GAP}px)`;
      if (moved) { el.setAttribute('aria-valuenow', at); el.setAttribute('aria-valuetext', change(at)); ticks.forEach((t, i) => t.classList.toggle('on', i >= at && i < at + span)); }
    };
    const end = () => { if (!drag) return; drag = null; el.classList.remove('grab'); go(at); };
    const el = h('.metdial', { role: 'slider', tabindex: 0, 'aria-label': name, 'aria-valuemin': 0, 'aria-valuemax': last,
      onwheel: (e) => { const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1), to = spot + d / 60; if ((d < 0 && spot <= 0) || (d > 0 && spot >= last)) return; e.preventDefault(); go(to, true); clearTimeout(still); still = setTimeout(() => { if (!drag) go(at); }, 200); }, // 끝에서는 페이지가 넘어간다. 멈추면 눈금에 맞춘다
      onpointerdown: (e) => { if (e.button) return; drag = { x: e.clientX, from: spot }; el.setPointerCapture(e.pointerId); el.classList.add('grab'); },
      onpointermove: (e) => { if (drag) go(drag.from - (e.clientX - drag.x) / (GAP * (el.currentCSSZoom ?? 1)), true); }, onpointerup: end, onpointercancel: end,
      onkeydown: (e) => { const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last }[e.key]; if (to === undefined) return; e.preventDefault(); go(to); } }, h('b', { 'aria-hidden': 'true', style: `width:${span * GAP}px` }), strip);
    go(start); return el;
  }
  // 아래 넷은 우리 팀(연사는 나)과, 같은 매치에 있던 다른 팀들. duo가 둘을 나란히 그린다
  function duels(l) {
    const rows = bouts(l), [lost, first] = rows[0].ours; if (!lost[1] && !first[1]) return null;
    return card('duel', '팀 교전 승률', null, bars([['먼저 맞힘', 1], ['먼저 맞음', 0]].map(([k, i]) => duo(k, rows[0].ours[i], rows[0].others[i])), 1),
      table(['거리', '먼저 맞힘 · 우리 팀', '다른 팀', '먼저 맞음 · 우리 팀', '다른 팀'], rows.map((r) => [r.label, own(r.ours[1]), faint(r.others[1]), own(r.ours[0]), faint(r.others[0])])));
  }
  // 카드 제목 옆 버튼으로 그 카드만 다시 그린다
  const swap = (el, next) => { el.replaceWith(next); next.querySelector('.seg [aria-pressed=true]').focus(); };
  function spans(l) {
    const rows = lengths(l), one = (v) => v.toFixed(1), views = { won: '승률', dmg: '피해', used: '아이템' }; if (!rows.length) return null;
    const chart = { won: () => bars(rows.map((x) => duo(x.label, x.ours, x.others)), 1), dmg: () => bars(rows.map((x) => [x.label, ['준 피해', x.avg[0], num(x.avg[0])], ['받은 피해', x.avg[1], num(x.avg[1])]])),
      used: () => bars(rows.map((x) => [x.label, ['회복', x.avg[3], one(x.avg[3])], null, ['부스트', x.avg[4], one(x.avg[4])], ['투척', x.avg[5], one(x.avg[5])]])) }[statLong]();
    const el = card('long', `교전 길이별 ${views[statLong]}`, null, chart, table(['길이', '교전', '승률 · 우리 팀', '다른 팀', '준 피해', '받은 피해', '쏜 탄', '회복', '부스트', '투척'], rows.map((x) => [x.label, x.n, own(x.ours), faint(x.others), ...x.avg.map((v, i) => (i < 3 ? num(v) : one(v)))])),
      seg('교전 길이별 그래프', Object.entries(views), statLong, (v) => { statLong = v; swap(el, spans(l)); }));
    return el;
  }
  // 같은 팀원끼리 3매치부터. 점수 등락은 점수 기록이 있는 사람만
  function squads(l) {
    const all = combos(l, r.points), views = Object.entries(CREWED).filter(([k]) => k !== 'rp' || all.some((x) => x.rp !== null)).map(([k, [name]]) => [k, name]), key = views.some(([k]) => k === statRank) ? statRank : 'rank', [, f, low] = CREWED[key], list = ranked(all, key).slice(0, 12); if (!list.length) return null;
    const signed = (v, text) => (v === null ? '-' : `${v > 0 ? '+' : ''}${text(v)}`), one = (v) => v.toFixed(1), best = Math.min(...list.map(f)), text = { rp: (v) => signed(v, one), rank: one, win: (v) => `${Math.round(v * 100)}%` }[key], people = (x) => h('span.crew', {}, x.who.map(([id, n]) => h('a', { href: `#p/${encodeURIComponent(n)}` }, tags(id), n)));
    const chart = bars(list.slice(0, 5).map((x) => { const v = f(x), bar = ['', low ? best / v : Math.abs(v), [text(v), h('small', {}, `${x.games.length}매치`)]]; return [people(x), ...(v < 0 ? [null, bar] : [bar])]; })); chart.classList.add('crews');
    const el = card('combo', '팀 조합 순위', null, chart, table(['팀원', '매치', '치킨', '평균 순위', '내 딜량', ...(views.length > 2 ? ['평균 점수', '총 점수'] : [])], list.map((x) => [people(x), x.games.length, x.wins, one(x.rank), show(NUMS[0], x.games), ...(views.length > 2 ? [signed(x.rp, one), signed(x.sum, num)] : [])])),
      seg('팀 조합 순위 기준', views, key, (v) => { statRank = v; swap(el, squads(l)); }));
    return el;
  }
  function saved(l) {
    const [us, them] = pairs(l, 'down'), [[got], [theirs]] = pairs(l, 'fell'), mine = totals(us), foes = totals(them); if (!mine[1] && !got[1]) return null;
    return card('down', '기절 뒤 부활', null, bars([duo('팀원 부활', mine, foes), duo('눕힌 상대 부활', got, theirs)], 1),
      table(['가까운 팀원', '팀원 부활 · 우리 팀', '다른 팀'], NEARS.map((k, i) => [k, own(us[i]), faint(them[i])])));
  }
  function spray(l) {
    const rows = bursts(l), [{ mine, others }] = rows, cut = (x, k) => x.slice(k, k + 2), parts = [['초탄', 0], ['2~5발', 2], ['6발부터', 4]]; if (!mine[1]) return null;
    return card('spray', '연사 명중률', null, bars(parts.map(([k, i]) => duo(k, cut(mine, i), cut(others, i), '나', '다른 사람'))),
      [table(['총', ...parts.flatMap(([k]) => [`${k} · 나`, '다른 사람'])], rows.map((x) => [x.name, ...parts.flatMap(([, i]) => [own(cut(x.mine, i)), faint(cut(x.others, i))])])), h('p.dim', {}, '100m 안, 8발 이상 연사')]);
  }
  function finals(l) {
    const [us, them] = pairs(l, 'last'), mine = totals(us), foes = totals(them); if (!mine[1]) return null;
    return card('last', '4팀 남았을 때 승률', null, bars([['4명 생존', us[3], them[3]], ['3명 이하', totals(us.slice(0, 3)), totals(them.slice(0, 3))]].map(([k, a, b]) => duo(k, a, b)), 1),
      table(['생존', '우리 팀', '다른 팀'], [['전체', own(mine), faint(foes)], ...[3, 2, 1, 0].map((i) => [`${i + 1}명`, own(us[i]), faint(them[i])])]));
  }
  function together(l) {
    const list = mates(l).slice(0, 12), n = NUMS[statNum], best = Math.min(...list.map((x) => n[1](x.games) ?? Infinity)), size = (x) => { const v = n[1](x); return n[3] ? best / v : v; }, row = (who, x) => [who, x.length, x.filter((g) => g.rank === 1).length, ...[2, 0, 1].map((k) => show(NUMS[k], x))], link = (x) => h('a', { href: `#p/${encodeURIComponent(x.name)}` }, tags(x.id), x.name);
    return list.length > 0 && card('mate', `같이 한 사람별 ${n[0]}`, null, bars([['내 전체 평균', null, ['', size(l), [show(n, l), h('small', {}, `${l.length}매치`)]]], ...list.slice(0, 5).map((x) => [link(x), ['', size(x.games), [show(n, x.games), h('small', {}, `${x.games.length}매치`)]]])]), table(['닉네임', '매치', '치킨', '평균 순위', '내 딜량', '내 킬'], [row('전체', l), ...list.map((x) => row(link(x), x.games))]));
  }
  function streak(l, n) {
    const list = streaks(all, (g) => !statKind || g.type === statKind).filter(([, x]) => x.length);
    return list.length > 1 && card('run', `연속 매치별 ${n[0]}`, null, cols(list.map(([k, x]) => [`${+k || 6}번째${+k ? '' : '+'}`, x]), n), [table(['순서', '매치', ...NUMS.map((x) => x[0])], list.map(([k, x]) => [`${+k || 6}번째${+k ? '' : '+'}`, x.length, ...NUMS.map((m) => show(m, x))])), h('p.dim', {}, '90분 안에 이어서 시작한 매치')]);
  }
  function arms(l) {
    const list = guns(l), sure = (w) => (w.shots ? pct(w.hits, w.shots) : '-');
    return list.length > 0 && card('gun', '내 무기', '딜량', bars(list.slice(0, 5).map((w) => [thing(w), ['', w.dmg, num(w.dmg)]])), table(['무기', '매치', '명중률', '헤드샷', '딜량', '기절'], list.slice(0, 12).map((w) => [thing(w), w.games, sure(w), pct(w.head, w.hits), num(w.dmg), w.knocks])));
  }
  // 받아 둔 매치에서 만난 다른 팀 모두가 쓴 총
  function meta(l) {
    const { n, list } = armory(l), own = new Map(guns(l).map((w) => [w.name, w])), fit = (x, w) => (x ? [x[0], h('small', {}, pct(x[1], w.users))] : '-'); if (!n) return null;
    return card('meta', '상대 총 사용률', `${n.toLocaleString('ko-KR')}명`, bars(list.slice(0, 5).map((w) => [thing(w), null, ['', w.users / n, pct(w.users, n)]])),
      table(['총', '사용률', '명중률', '내 명중률', '1인당 딜량', '총구', '손잡이', '조준경'], list.slice(0, 20).map((w) => { const o = own.get(w.name); return [thing(w), pct(w.users, n), pct(w.hits, w.shots), o?.shots ? h('span.ours', {}, pct(o.hits, o.shots)) : '-', num(w.dmg / w.users), ...w.best.map((x) => fit(x, w))]; })));
  }
  function replay(l) {
    const found = [...l].sort((a, b) => b.at - a.at).flatMap((g) => g.scenes.filter((x) => statTeam || x.me).map((x) => ({ ...x, id: g.id, map: g.map, at: g.at }))), list = found.filter((x) => x.k === statScene);
    return h('section.statbox.full', {}, h('h2', {}, '장면 찾기', h('button.btn', { 'aria-pressed': statTeam, onclick: () => { statTeam = !statTeam; draw('h2 .btn'); } }, '팀원 포함')),
      h('.whys', { role: 'group', 'aria-label': '장면' }, Object.entries(SCENES).map(([k, text]) => { const n = found.filter((x) => x.k === k).length; return h('button', { 'aria-pressed': k === statScene, onclick: () => { statScene = k; draw('.whys [aria-pressed=true]'); }, style: `--v:${n / Math.max(1, found.length) * 100}%` }, h('b', {}, text), h('i', { 'aria-hidden': 'true' }), h('span', {}, `${n}번`)); })),
      h('.rows', {}, list.slice(0, 30).map((x) => h('button.caught', { onclick: () => { FIND.as({ id: r.id, name }); location.hash = `${x.id}@${Math.max(0, Math.floor(x.t / 10) - 10)}`; } }, h('b', {}, statTeam ? x.who : x.n > 1 ? `${x.n}명` : x.w), h('span', {}, [(statTeam && x.n > 1) && `${x.n}명`, (statTeam || x.n > 1) && x.w, x.d ? `${x.d}m` : ''].filter(Boolean).join(' · ')), h('small', {}, `${mapName(x.map)} · ${since(x.at)}`)))));
  }
  // 칸을 하나씩 만들어 두었다가 한 번에 바꾼다. at: 바꾼 뒤 초점을 둘 곳
  let making = null;
  async function draw(at) {
    if (!all) return; const turn = making = {};
    const l = all.filter((g) => !statKind || g.type === statKind), n = NUMS[statNum];
    more.hidden = !lack.length && !blind.length; more.textContent = lack.length ? `최근 매치 ${Math.min(20, lack.length)}개 더 받기` : `연사 기록 ${Math.min(20, blind.length)}매치 받기`;
    if (!l.length) { body.removeAttribute('aria-busy'); return body.replaceChildren(h('p.none', {}, '받아 둔 매치 없음')); }
    const parts = [() => card('week', `주간 ${n[0]}`, null, cols(weeks(l).slice(-12).map(([t, x]) => [day(t), x]), n)), () => streak(l, n), versusTier, matching, ...[together, squads, duels, spans, saved, spray, finals, arms, meta].map((f) => () => f(l)),
      () => card('range', '거리별 딜량', null, bars(ranges(l).map((x) => [x.label, ['', x.dmg, num(x.dmg)]]))),
      () => card('map', `맵별 ${n[0]}`, null, cols(maps(l).map(([m, x]) => [mapName(m), x]), n), table(['맵', '매치', ...NUMS.map((x) => x[0])], maps(l).map(([m, x]) => [mapName(m), x.length, ...NUMS.map((k) => show(k, x))]))), () => replay(l)];
    const boxes = await paced((function* () { const out = []; for (const f of parts) { out.push(f()); yield; } return out; })(), () => making === turn && !signal.aborted); if (!boxes) return;
    body.removeAttribute('aria-busy'); await pour(body, [
      h('.sum', {}, h('div', {}, h('span', {}, '매치'), h('b', {}, l.length)), NUMS.map((x, i) => h('button', { 'aria-pressed': i === statNum, onclick: () => { statNum = i; draw(); } }, h('span', {}, x[0]), h('b', {}, show(x, l))))),
      h('.statgrid', {}, boxes)], () => making === turn && !signal.aborted); if (at && making === turn) body.querySelector(at)?.focus();
  }
  more.onclick = async () => {
    more.disabled = true;
    const got = await FIND.gather((lack.length ? lack : blind).slice(0, 20).map((id) => [id, r]), (i, of) => { more.textContent = `${i}/${of} 받는 중`; }, true).catch((e) => (console.error(e), { failed: 0 }));
    if (signal.aborted) return;
    if (got.failed !== undefined) toast(...trouble('받기 실패', 12, got)); await read(); more.disabled = false; if (!signal.aborted) meet().catch(console.error);
  };
  const meet = async () => { met = await FIND.met(all, r.points); if (!signal.aborted) draw(); };
  await read(); if (signal.aborted) return;
  meet().catch(console.error);
  const [avg, me] = await Promise.all([FIND.level(), FIND.myScore(name)]); if (signal.aborted || !avg.base) return; // 못 받으면 이 칸만 빠진다
  tiers = { base: avg.base, rp: me.rp, mode: me.rp === undefined ? undefined : FIND.seasonOf(name)?.mode }; draw();
}
// 즐겨찾기 비교: 두 사람의 시즌 기록과, PC에 상세 전적이 있는 매치의 주무기. 나은 쪽은 노란색
// [이름, 견줄 값, 보이는 값, 작은 글자]
const VERSUS = [['시즌 티어', (s) => s.rp, (s) => s.tier, (s) => `${s.rp.toLocaleString('ko-KR')}점`], ['시즌 K/D', (s) => Number(s.kd ?? 0), (s) => s.kd ?? '-', (s) => `${s.rounds}판`], ['시즌 평균 딜량', (s) => s.dmg, (s) => s.dmg.toLocaleString('ko-KR'), (s) => MODES[s.mode] ?? s.mode]];
let duel = [];
async function versusPage() {
  const live = new AbortController(), { signal } = live; stop = () => { live.abort(); stop = rest; };
  const all = FIND.stars(); if (all.length < 2) return app.replaceChildren(hub(h('.feedbox', {}, h('header.topbar', {}, h('a.home-link', { href: '#', 'aria-label': '처음 화면' }, '←'), h('h1', {}, '즐겨찾기 비교')), h('p.none', {}, `즐겨찾기한 닉네임 ${all.length}명, 2명부터 비교`, h('br'), h('a.btn', { href: '#' }, '닉네임 검색')))));
  duel = [...new Set([...duel.filter((n) => all.includes(n)), ...all])].slice(0, 2);
  const side = duel.map(() => ({})), body = h('div'), more = h('button.more', { onclick: () => fetchMore() }, '최근 매치 받기');
  const picks = side.map((_, i) => h('select', { 'aria-label': `${i + 1}번째 사람`, onchange: (e) => { duel[i] = e.target.value; options(); load(i); } }));
  const options = () => picks.forEach((el, i) => el.replaceChildren(...all.map((n) => h('option', { value: n, selected: n === duel[i], disabled: n === duel[1 - i] }, n))));
  const draw = () => {
    const [a, b] = side.map((x) => (x.s?.rounds ? x.s : null)), fair = a && b && a.mode === b.mode; // 모드가 다르면 견주지 않는다
    const cell = (i, [, f, big, small], first) => { const s = [a, b][i], x = side[i]; return h(`td${fair && f(s) > f([b, a][i]) ? '.best' : ''}`, {}, h('b', {}, s ? big(s) : '-'), h('small', {}, s ? small(s) : first ? x.note ?? (x.s ? '이번 시즌 경쟁전 기록 없음' : '불러오는 중') : '')); };
    const arms = (x) => h('td', {}, x.games?.length ? guns(x.games).slice(0, 3).map((w) => h('.arm', {}, h('span.w', {}, w.id && icon({ id: w.id, name: w.name })), h('b', {}, w.name), h('small', {}, `매치당 딜량 ${Math.round(w.dmg / x.games.length).toLocaleString('ko-KR')} · 명중률 ${w.shots ? pct(w.hits, w.shots) : '-'}`))) : h('small', {}, x.games ? '받아 둔 매치 없음' : x.bad ? '-' : '불러오는 중'), x.games?.length > 0 && h('small', {}, `받아 둔 ${x.games.length}매치`));
    body.replaceChildren(h('table.pair', {}, h('tbody', {}, VERSUS.map((v, n) => h('tr', {}, cell(0, v, !n), h('th', { scope: 'row' }, v[0]), cell(1, v, !n))), h('tr', {}, arms(side[0]), h('th', { scope: 'row' }, '주무기'), arms(side[1])))));
    more.hidden = side.every((x) => x.lack && !x.lack.length);
  };
  // 상세 전적은 받아 둔 것만 쓴다. 창이 뒤에 있으면(게임 중) 기다린다
  const read = async (i) => {
    const x = side[i], y = side[1 - i], { ids, lack } = await FIND.kept(x.who, y.who, x.who.matches), games = await FIND.digest('brief', BRIEF, x.who.id, ids, brief, { signal, ready: front });
    if (signal.aborted || side[i] !== x) return;
    x.games = games.filter((g) => RATED.includes(g.type)); if (x.who.matches) x.lack = lack; draw();
  };
  const ask = async (i, left = 3) => {
    const x = side[i], on = () => !signal.aborted && side[i] === x, old = FIND.seasonOf(x.who.name), r = await FIND.season(x.who.name, x.who.id, old?.first); if (!on()) return;
    const busy = r.busy || r.wait; x.s = r.at ? r : old; x.note = r.at ? null : busy ? (left ? '조회 대기' : '조회 한도, 나중에 다시') : trouble('조회 실패', 13, r); draw();
    if (!busy || !left) return;
    await new Promise((ok) => setTimeout(ok, (r.wait ?? 60) * 1000)); await front(); if (on()) return ask(i, left - 1);
  };
  const load = async (i) => {
    const name = duel[i], x = side[i] = { s: FIND.seasonOf(name) }; draw();
    const r = await FIND.starred(name); if (signal.aborted || side[i] !== x) return;
    if (!r.id) { x.bad = true; x.note = r.none ? '없는 닉네임' : r.wait ? `검색 한도, ${r.wait}초 후 다시` : trouble(lost('검색 실패', r), 3, r); return draw(); }
    x.who = { id: r.id, name }; await Promise.all([ask(i), read(i)]);
    if (!signal.aborted && side[1 - i].who) await read(1 - i); // 짝이 바뀌면 함께한 매치도 바뀐다
  };
  // 두 사람의 최근 매치를 10개씩 받는다. 검색은 둘을 묶어 한 번
  const fetchMore = async () => {
    const now = [...side]; if (now.some((x) => !x.who)) return;
    more.disabled = true; more.textContent = '찾는 중';
    const found = await Promise.all(now.map((x) => FIND.search(x.who.name))), bad = found.find((r) => !r.id); let got = bad;
    if (!bad) {
      const todo = (await Promise.all(now.map(async (x, i) => { x.who.matches = found[i].matches; return (await FIND.kept(x.who, now[1 - i].who, x.who.matches)).lack.slice(0, 10).map((id) => [id, found[i]]); }))).flat();
      got = signal.aborted ? {} : await FIND.gather(todo, (n, of) => { more.textContent = `${n}/${of} 받는 중`; }).catch((e) => (console.error(e), { failed: 0 }));
    }
    if (signal.aborted) return;
    if (got.wait) toast(`검색 한도, ${got.wait}초 후 다시`); else if (got.none) toast('없는 닉네임'); else if (got.failed !== undefined) toast(...trouble('받기 실패', 12, got));
    more.disabled = false; more.textContent = '최근 매치 받기'; await Promise.all(side.map((x, i) => x.who && read(i)));
  };
  options();
  app.replaceChildren(hub(h('.feedbox', {}, h('header.topbar', {}, h('a.home-link', { href: '#', 'aria-label': '처음 화면' }, '←'), h('h1', {}, '즐겨찾기 비교')), h('.pick.two', {}, picks), body, more))); scrollTo(0, 0);
  const fail = (e) => { console.error(e); toast(...trouble('비교를 불러오지 못함', 12, e)); };
  await Promise.all([load(0), load(1)]).catch(fail);
}
// 자주 죽는 상황: 최근 20판의 죽음을 상황으로 나눈 것. 한 죽음에 상황이 겹치면 모두 센다. 누르면 그 10초 전부터 복기
async function deathPage(name) {
  const here = location.hash, on = () => location.hash === here, told = h('small', { role: 'status' }, '불러오는 중'), whys = h('.whys', { role: 'group', 'aria-label': '상황' }), list = h('.rows'); let pick = '';
  const draw = (s) => {
    const n = new Map(); for (const d of s.list) for (const w of d.why) n.set(w, (n.get(w) ?? 0) + 1);
    told.textContent = s.done + s.failed < s.all ? `${s.done + s.failed}/${s.all}판 확인 중` : `최근 ${s.done}판 · 사망 ${s.list.length}번${s.failed ? ` · 기록 없음 ${s.failed}판` : ''}`;
    redraw(whys, [...n].sort((a, b) => b[1] - a[1]).map(([w, c]) => h('button', { 'aria-pressed': pick === w, onclick: () => { pick = pick === w ? '' : w; draw(s); }, style: `--v:${c / s.list.length * 100}%` }, h('b', {}, WHYS[w]), h('i', { 'aria-hidden': 'true' }), h('span', {}, `${c}번`))));
    redraw(list, s.list.filter((d) => !pick || d.why.includes(pick)).map((d) => h('button.caught', { onclick: () => { FIND.as({ id: s.id, name }); location.hash = `${d.id}@${Math.max(0, Math.floor(d.t / 10) - 10)}`; } }, h('b', {}, d.why.map((w) => WHYS[w]).join(', ')), h('span', {}, `${d.by ? `${d.by} · ` : ''}${d.w}${d.d ? ` ${d.d}m` : ''}`), h('small', {}, `${mapName(d.map)} · ${since(d.at)}`))));
  };
  app.replaceChildren(hub(h('.feedbox', {}, h('header.topbar', {}, h('a.home-link', { href: `#p/${encodeURIComponent(name)}`, 'aria-label': '매치 목록' }, '←'), h('h1', {}, name, h('small', {}, '자주 죽는 상황'))), told, whys, list))); scrollTo(0, 0);
  const s = await FIND.lastDeaths(name, on, draw).catch((e) => (console.error(e), { failed: 0 })); if (!on()) return;
  if (!s.list) { told.textContent = ''; list.replaceChildren(h('p.none', {}, s.none ? '없는 닉네임 (대소문자 구분, 스팀만)' : s.wait ? `검색 한도, ${s.wait}초 후 다시` : trouble(lost('불러오기 실패', s), 11, s))); }
  else if (s.failed && !s.done) list.replaceChildren(h('p.none', {}, trouble('매치를 불러오지 못함', 11)));
  else if (!s.list.length) list.replaceChildren(h('p.none', {}, s.done ? '사망 기록 없음' : '최근 14일 매치 없음'));
}
// 자동 새로고침이 끝나면 보고 있는 화면에 바로 넣는다
function arrived(name, rows, points, changed) {
  const st = shelf?.name === name ? shelf : null, more = st && rows.filter((g) => !st.ids.includes(g.id)), page = location.hash === `#p/${encodeURIComponent(name)}`;
  if (st && (more.length || points.length > st.points.length)) {
    st.ids = [...more.map((g) => g.id), ...st.ids]; st.asked += more.length; st.rows.unshift(...more); st.points = points; FIND.remember(name, st.rows);
    if (page) { st.y = scrollY; return void player(name); }
  }
  const home = location.hash.length < 2 && !document.querySelector('.seek input')?.value;
  if (home && (rows.length || changed)) finder(!!document.querySelector('.past:not([hidden])')); else if (rows.length) toast('새 매치 준비됨');
}
// 배그가 주는 14일치를 다 보이면 PC에 남은 지난 매치를 잇는다
const spent = (st) => st.asked >= st.ids.length && !st.past.length;
async function grow(st) {
  if (st.asked >= st.ids.length) { st.rows.push(...st.past.splice(0, 40)); return; }
  const ids = st.ids.slice(st.asked, st.asked + 20), got = await Promise.all(ids.map((id) => FIND.row(id, st.id)));
  st.asked += ids.length; st.rows.push(...got.filter((g) => g.at));
  if (!st.rows.length && !spent(st)) await grow(st);
}

async function list() {
  const [all, points] = await Promise.all([api('matches'), api('points').catch((e) => { if (e.message === 'login') throw e; return []; })]);
  if (all.failed) throw all;
  if (location.hash.length > 1) return;
  if (shelf?.name !== '') shelf = { name: '', type: '', map: '', y: 0 };
  shelf.rows = all; shelf.points = Array.isArray(points) ? points : [];
  await flip(matches(shelf, h('header.topbar', {}, h('h1', {}, NAME, h('small', {}, me.name)), h('a', { href: '#rp' }, '점수 기준표'), h('a', { href: '#mortar' }, '박격포'), h('a', { href: 'https://github.com/tsusuu/bokgi/releases/latest', target: '_blank', rel: 'noreferrer' }, 'PC 앱'), h('button.wide', { onclick: settings }, '설정'), h('button', { onclick: async () => { await api('logout', { method: 'POST' }); gate(); } }, '로그아웃'))), () => location.hash.length < 2, () => scrollTo(0, shelf.y));
}
function game(g, st, point) {
  if (g.state !== 'ok') return h('.m.off', { 'data-id': g.id }, h('span', {}, g.state === 'wait' ? '수집 중' : '기록 없음'));
  const i = g.info, menu = (e) => rowMenu(e, g), p = st.points?.find((x) => x.id === g.id), to = p ? moved(p) : 0;
  const el = h(`.m${i.rank === 1 ? '.win' : ''}${g.thin ? '.thin' : ''}`, { 'data-id': g.id, onmouseenter: () => point(g, true), onmouseleave: () => point(g, false) },
    h('button.go', { disabled: !!g.thin, title: g.thin ? '상세 전적 없음 (14일 지남)' : null, onclick: (e) => { st.y = scrollY; enter(e.currentTarget, g.id); }, oncontextmenu: menu }, h('.pic', { style: mapPic(i.map) }), h('b.rank', {}, i.rank ? `#${i.rank}` : '-'),
      h('span.what', {}, h('b', {}, mapName(i.map)), h('span.turn', {}, h('small', {}, `${TYPES[i.type] ?? ''} ${MODES[i.mode] ?? i.mode}`), h('small', {}, `${i.rank ? `${points(i.rank, i.kills)}점 · ` : ''}${i.names.join(', ')}`))),
      h('span.n', {}, h('b', {}, i.kills), h('small', {}, '킬')), h('span.n', {}, h('b', {}, i.dmg.toLocaleString()), h('small', {}, '딜량')),
      st.points?.length > 0 && h(`span.pt${to > 0 ? '.promo' : to < 0 ? '.relegate' : ''}`, {}, p ? change(p.delta) : i.type === 'competitive' && h('span.dim', { title: '점수 기록 없음' }, '-'), to !== 0 && h('small', {}, `${tierOf(p.rp).sub} ${to > 0 ? '승급' : '강등'}`)),
      h('time', {}, TIMES.format(g.at))),
    FIND && h('button.star', { 'aria-label': '매치 즐겨찾기', 'aria-pressed': isSaved(g.id), onclick: (e) => markMatch(e.currentTarget, g.id, g.who ?? { id: st.id, name: st.name }, i) }),
    h('button.dots', { 'aria-label': '매치 메뉴', 'aria-haspopup': 'menu', title: '요약 이미지 복사, 매치 파일 받기 (매치를 우클릭해도 열림)', onclick: menu }, '⋮'));
  if (FIND && !g.thin) unfold(el, g, st); return el;
}
// 줄의 높이가 바뀌는 일(fn)을 하고, 아래 줄들을 옛 자리에서 미끄러뜨린다. 배치는 한 번뿐이고 움직임은 transform이라 고주사율에서도 끊기지 않는다
function shift(el, fn) {
  const was = el.offsetHeight; fn(); const d = el.offsetHeight - was; if (!d || calm.matches) return;
  const after = (x) => { const l = []; while ((x = x?.nextElementSibling)) l.push(x); return l; }, sheet = el.parentElement;
  for (const l of [after(el), after(sheet?.parentElement)]) for (const x of l) {
    const y = x.getBoundingClientRect().top; if (Math.min(y, y - d) > innerHeight) break;
    sheet.classList.add('slide'); x.animate({ transform: [`translateY(${-d}px)`, 'none'] }, { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' }).onfinish = () => sheet.classList.remove('slide');
  }
}
// 매치 줄의 펼치기 버튼과 펼친 칸. 누르기 전에는 버튼만 있다. 펼친 것(g.open)과 받은 값(g.peek)은 매치에 남겨 다시보기를 보고 돌아와도 그대로다
const PEEKS = [['me', '상세 지표'], ['team', '우리 팀'], ['all', '전체 순위']];
const MATES = [['킬', (p) => p.k], ['어시', (p) => p.as], ['기절', (p) => p.kn], ['딜량', (p) => p.dm.toLocaleString('ko-KR')], ['최장 킬', (p) => (p.lk ? `${p.lk}m` : '-')], ['이동', (p) => `${((p.ft + p.rd) / 1000).toFixed(1)}km`], ['생존', (p) => clock(p.sv * 10)]];
// 펼친 사람의 지표 [이름, 값(매치 요약의 줄 p, 상세 전적에서 낸 것 x)]. x를 쓰는 것은 상세 전적을 받은 뒤에 채운다
const share = (a, b) => (b ? `${Math.round(a / b * 100)}%` : '-');
const FACTS = [['딜량', (p) => p.dm.toLocaleString('ko-KR')], ['킬', (p) => p.k], ['어시', (p) => p.as], ['기절', (p) => p.kn], ['헤드샷 킬', (p) => p.hs], ['최장 킬', (p) => (p.lk ? `${p.lk}m` : '-')],
  ['명중률', (_, x) => share(x.hits, x.shots)], ['헤드샷 비율', (_, x) => share(x.head, x.hits)], ['투척 딜량', (_, x) => x.utilDmg], ['받은 피해', (_, x) => x.taken], ['기절당함', (_, x) => x.downs], ['팀원 부활', (p) => p.rv],
  ['생존', (p) => clock(p.sv * 10)], ['걸은 거리', (p) => km(p.ft)], ['탑승 거리', (p) => km(p.rd)], ['회복', (_, x) => x.heals], ['부스트', (_, x) => x.boosts], ['자기장 밖', (_, x) => clock(x.blue * 10)]];
let peekTab = 'me';
function unfold(el, g, st) {
  const account = g.who?.id ?? st.id, body = h('.peek-body'), box = h('.peek', { id: `peek-${g.id}` }); let live = null;
  const table = (head, rows) => h('table', {}, h('thead', {}, h('tr', {}, head.map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows));
  const views = {
    me: ({ mates, me }) => {
      const p = mates.find((x) => x.a === account), guns = me?.guns.filter((x) => x.shots || x.hits) ?? [];
      return [h('dl.facts', {}, FACTS.map(([k, f]) => h('div', {}, h('dt', {}, k), h('dd', {}, f.length > 1 && !me ? (live ? '…' : '-') : f(p, me) ?? '-')))),
        guns.length > 0 && table(['무기', '딜량', '기절', '명중률', '헤드샷 비율', '발사'], guns.map((x) => h('tr', {}, h('td.g', {}, icon(x), x.name), [Math.round(x.dmg).toLocaleString('ko-KR'), x.knocks, share(x.hits, x.shots), share(x.head, x.hits), x.shots].map((v) => h('td', {}, v)))))].filter(Boolean);
    },
    team: ({ mates }) => table(['닉네임', '무기', ...MATES.map(([k]) => k)], mates.map((p) => h(`tr${p.a === account ? '.me' : ''}`, {}, h('td', {}, h('a', { href: `#p/${encodeURIComponent(p.n)}` }, tags(p.a), p.n)), h('td.g', {}, p.gun ? [icon(p.gun), p.gun.name] : '-'), MATES.map(([, f]) => h('td', {}, f(p) ?? '-'))))),
    all: ({ teams, team }) => table(['순위', '팀원', '킬', '딜량'], teams.map((x) => h(`tr${x.t === team ? '.me' : ''}`, {}, h('td', {}, `#${x.rank}`), h('td', {}, tags(...x.who.map(([a]) => a)), x.who.map(([, n]) => n).join(', ')), h('td', {}, x.k), h('td', {}, x.dm.toLocaleString('ko-KR'))))),
  };
  const draw = () => body.replaceChildren(...[views[peekTab](g.peek)].flat());
  const show = () => { box.replaceChildren(seg('상세정보', PEEKS, peekTab, (v) => { peekTab = v; shift(el, draw); }), body); draw(); el.classList.add('open'); el.append(box); b.setAttribute('aria-expanded', 'true'); };
  const read = async () => {
    const my = live = new AbortController(), { signal } = my; addEventListener('hashchange', () => my.abort(), { signal }); // 화면을 떠나면 받던 것을 멈춘다
    b.setAttribute('aria-busy', 'true');
    try {
      const first = g.peek ?? await FIND.peeked(g.id, account); if (signal.aborted) return;
      g.peek = first; b.removeAttribute('aria-busy');
      if (!box.isConnected && !el.classList.contains('open')) { shift(el, show); if (!calm.matches) box.animate({ opacity: [0, 1] }, 240); }
      if (first.me) return;
      const r = await FIND.pack(g.id, signal); if (signal.aborted) return; // 다시보기에 쓰는 것과 같은 기록이라 이어서 열면 다시 받지 않는다
      if (r.failed === undefined) g.peek = await FIND.peeked(g.id, account); if (signal.aborted) return;
      live = null; shift(el, draw);
    } catch (e) { if (!signal.aborted) { console.error(e); live = null; if (g.peek) draw(); else g.open = false; toast(...trouble('상세정보를 불러오지 못함', 19, e)); } } finally { if (live === my) { live = null; b.removeAttribute('aria-busy'); } my.abort(); }
  };
  const b = h('button.fold', { 'aria-label': '상세정보', 'aria-expanded': 'false', 'aria-controls': box.id, onclick: () => {
    g.open = !g.open; if (g.open) return void read();
    live?.abort(); shift(el, () => { box.remove(); el.classList.remove('open'); }); b.setAttribute('aria-expanded', 'false');
  } });
  el.append(b); if (!g.open) return;
  if (g.peek) show(); if (!g.peek?.me) read();
}

const give = (file, name) => { const a = h('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); };
// 파일로 내려받기. m: 상세 전적(파일 이름에 쓴다)
function download(file, m, ext) {
  const n = (v) => String(v).padStart(2, '0'), d = new Date(m.at);
  give(file, `배그 ${mapName(m.map)} ${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}${n(d.getMinutes())}.${ext}`);
}
const kindOf = (m) => `${MODES[m.mode] ?? m.mode} ${TYPES[m.type] ?? ''}`, whenOf = (m) => new Date(m.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
// 매치 요약 그림을 클립보드에. m: 상세 전적이나 그 약속(받는 동안 누른 효력이 끝나지 않게 약속째 넘긴다). 1.3.5까지의 앱은 그림 복사를 막아 두어 파일로 받는다
async function copyCard(m, team) {
  const file = Promise.resolve(m).then((p) => { if (p.failed) throw p; return card(summary(p, team), mapName(p.map), kindOf(p), whenOf(p)); }); file.catch(() => {});
  try {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); toast('이미지 복사함'); }
    catch { download(await file, await m, 'png'); toast('복사가 막혀 파일로 저장'); }
  } catch (e) { if (e.message !== 'login') { console.error(e); toast(...trouble('이미지 만들기 실패', 14, e)); } }
}
// 판 파일(.bokgi) 내려받기. 읽는 쪽은 desktop/file.cjs. row: 목록 한 줄(앱 검색에서는 서버 목록이 없어 이것을 담는다), seen: 판 화면에서 이미 받은 것
async function saveFile(id, row, seen = {}) {
  try {
    const [pack, all] = await Promise.all(FIND ? [FIND.pack(id), [row ?? await FIND.row(id, FIND.who()?.id)]] : [api(`match/${id}`), api('matches')]); if (pack.failed) throw pack;
    const who = JSON.stringify(pack.players.map((p) => p.a).filter((a) => a.startsWith('account.')));
    const [habits, level, tickets, clans] = await Promise.all([seen.habits?.length ? seen.habits : FIND ? FIND.habits(pack, FIND.who()?.id).catch((e) => (console.error(e), [])) : api(`habits/${id}`), seen.level ?? api(`level/${id}`), FIND ? {} : api('tickets', { method: 'POST', body: who }),
      seen.clans ?? api('clans', { method: 'POST', body: who }).then((r) => r.names ?? {}, () => ({}))]);
    const text = JSON.stringify({ v: 1, id, api: { me: {}, [`match/${id}`]: pack, matches: all.filter((x) => x.id === id), [`habits/${id}`]: habits.failed ? [] : habits, [`level/${id}`]: level, clans: { names: clans } }, tiers: seen.tiers ?? [], tickets: tickets.failed ? {} : tickets });
    const file = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
    download(file, pack, 'bokgi');
  } catch (e) { if (e.message !== 'login') { console.error(e); toast(...trouble('다운로드 실패', 5, e)); } }
}
// 목록에서 판을 우클릭(또는 메뉴 키)하면 뜨는 메뉴
function rowMenu(e, g) {
  e.preventDefault(); document.querySelector('.menu')?.remove(); const row = e.currentTarget;
  const close = () => { box.remove(); removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); removeEventListener('blur', close); };
  const away = (x) => { if (!box.contains(x.target)) close(); }, esc = (x) => { if (x.key === 'Escape') { close(); row.focus(); } };
  const pick = h('button', { role: 'menuitem', onclick: async () => { pick.disabled = true; pick.textContent = '만드는 중'; await saveFile(g.id, g); close(); } }, '매치 파일 받기 (.bokgi)');
  const image = h('button', { role: 'menuitem', onclick: async () => { image.disabled = true; image.textContent = '만드는 중'; await copyCard(FIND ? FIND.pack(g.id) : api(`match/${g.id}`), g.info.team); close(); } }, '요약 이미지 복사');
  const box = h('.menu', { role: 'menu', 'aria-label': '매치' }, image, pick);
  document.body.append(box);
  const r = row.getBoundingClientRect(), x = e.clientX || r.left + 24, y = e.clientY || r.bottom - 8; // 키보드로 열면 마우스 자리가 0
  box.style.left = `${Math.min(x, innerWidth - box.offsetWidth - 8)}px`; box.style.top = `${Math.min(y, innerHeight - box.offsetHeight - 8)}px`;
  addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true); addEventListener('blur', close);
  image.focus();
}

let from = ''; // 자주 죽는 상황, 통계의 장면, 클랜, 즐겨찾기한 매치에서 연 판은 그 화면으로 돌아간다
const listHref = () => from || (FIND?.who() ? `#p/${FIND.who().name}` : '#');
async function open(id, at, whose, share) {
  if (from === '#saved') FIND.as(FIND.saved().find((g) => g.id === id)?.who);
  const map = (shelf?.rows?.find((g) => g.id === id)?.info ?? [...FIND?.opened() ?? [], ...FIND?.saved() ?? []].find((g) => g.id === id))?.map, here = location.hash, load = () => app.replaceChildren(map ? h('.hub.enter', {}, h('.sky', { style: `background-image:url(maps/${MAPS[map]?.[2] ?? 'Erangel_8160'}_s.webp)` }), h('p.wait', {}, '불러오는 중')) : h('p.wait', {}, '불러오는 중'));
  const moved = app.querySelector('.hub') ? swap(load).then((t) => t?.finished) : load();
  const [pack, all, habits] = await Promise.all(FIND ? [FIND.pack(id), FIND.row(id, FIND.who()?.id).then((r) => [r]), []] : [api(`match/${id}`), api('matches'), api(`habits/${id}`)]);
  await moved; if (location.hash !== here) return;
  if (pack.failed) return app.replaceChildren(h('.gate', {}, h('h1', {}, pack.state === 'wait' ? '수집 중' : '기록 없음'), h('p', {}, pack.state === 'wait' ? '1~2분 후 새로고침' : '보관 기간(14일) 만료 또는 수집 실패'), pack.state !== 'wait' && h('p.dim', {}, trouble('', 4, pack)), h('p', {}, h('br'), h('a.btn', { href: listHref() }, '매치 목록'), FIND && [' ', h('a.btn', { href: `${SITE}/${location.hash}`, target: '_blank' }, '웹으로 열기')])));
  const row = all.find((x) => x.id === id), team = pack.players.find((p) => p.a === whose)?.t; // whose: 링크를 올린 쪽 팀으로 연다
  const m = new Match(); await paced(m.read(pack)); const ours = team ?? row?.info?.team ?? m.teams[0].id, got = await paced(reading(m, ours)); await new Promise((ok) => { setTimeout(ok); }); if (location.hash !== here) return; // 읽는 동안 화면이 멈추지 않게 나눠 하고, 그리기 전에 한 번 쉰다
  const v = new View(m, row, ours, at, habits.failed ? [] : habits); const on = () => location.hash === here && v.root.isConnected; await paced(v.lay(), on); await new Promise((ok) => { setTimeout(ok); }); if (!on()) return; v.ready(got); await breathe(); if (!on()) return; v.start(at === undefined, got);
  if (FIND && row?.info) { FIND.opening(id, row.info); FIND.note(pack, FIND.who(), m).catch(console.error); }
  if (share) view.share();
}

// 점수 기준표: 내 점수에서 등수×킬×어시스트마다 예상 등락(그래프)과, 단계별 실제 평균(단계별 비교)
const signed = (v) => (v == null ? '-' : v > 0 ? `+${v}` : `${v}`), tone = (v) => (v == null ? 'dim' : v > 0 ? 'good' : 'foe');
const upTo = (n, top, unit) => `${n}${unit}${n === top ? '+' : ''}`;
// 3D 그래프: 세 축은 등수·킬·어시스트, 색과 글자는 예상 등락. 어시스트 한 층씩 펼쳐 본다
function cube({ value, picked, pick, show }) {
  const K = TOP.kills, A = TOP.assists, el = h('canvas.cube', { role: 'img' }), ctx = el.getContext('2d');
  const sheet = h('canvas'), pen = sheet.getContext('2d'), base = h('canvas'), under = base.getContext('2d'), ink = '#edf2ee', dim = '#a3b7b5', bg = '#1b292d', gold = '#ffd23f';
  const c = Math.cos(.3), s = Math.sin(.3), sp = Math.sin(.62), cp = Math.cos(.62), left = [.5, -.5]; // 고정한 각도와 어시스트 눈금 자리
  let W, H, D, small, hover = null, project, plane;
  const stops = [[-30, 214, 62, 60], [-14, 240, 112, 88], [0, 250, 196, 170], [0, 200, 236, 206], [16, 104, 205, 148], [40, 42, 160, 112]];
  const tint = (v) => { const z = v - Math.sign(v) * JUMP; let j = v < 0 ? 1 : 4; while (j < stops.length - 1 && z > stops[j][0] && !(v < 0 && j === 2)) j++; const a = stops[j - 1], b = stops[j], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)); };
  const X = (r) => 4.8 * ((r - .5) / 16 - .5), Z = (k) => 3 * ((k + .5) / (K + 1) - .5), text = (q) => signed(Math.round(value(...q))), assist = (a) => upTo(a, A, '어시');
  const font = (size, weight = 550) => { ctx.font = `${weight} ${size}px "Pretendard Variable", Pretendard, system-ui, sans-serif`; };
  const path = (c, points, close) => { c.beginPath(); for (const p of points) c.lineTo(...p); if (close) c.closePath(); };
  const line = (points, color, width = 1) => { path(ctx, points); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
  function view() {
    const side = (c * 4.8 + s * 3) / 2, deep = (s * 4.8 + c * 3) / 2, tall = 1.9;
    const l = small ? 48 : 74, r = small ? 36 : 54, u = small ? 18 : 22, d = small ? 34 : 42, scale = Math.min((W - l - r) / (2 * side), (H - u - d) / (2 * sp * deep + cp * tall)), mx = (W + l - r) / 2, my = (H + u - d) / 2;
    project = (a, k, n) => [mx + (c * X(a) + s * Z(k)) * scale, my - (sp * (c * Z(k) - s * X(a)) + cp * tall * (n / A - .5)) * scale];
    plane = (x, y, n) => { const p = (x - mx) / scale, q = ((my - y) / scale - cp * tall * (n / A - .5)) / sp; return [Math.round(((c * p - s * q) / 4.8 + .5) * 16 + .5), Math.round(((s * p + c * q) / 3 + .5) * (K + 1) - .5)]; };
  }
  function layer(n, alpha) {
    pen.setTransform(D, 0, 0, D, 0, 0); pen.clearRect(0, 0, W, H); pen.lineWidth = .7;
    for (let i = 0; i < 16 * (K + 1); i++) { const r = 1 + i % 16, k = Math.floor(i / 16); path(pen, [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([a, b]) => project(r + a, k + b, n)), true); pen.fillStyle = pen.strokeStyle = `rgb(${tint(value(r, k, n))})`; pen.fill(); pen.stroke(); }
    under.globalAlpha = alpha; under.drawImage(sheet, 0, 0, W, H); under.globalAlpha = 1;
    path(under, [[.5, -.5], [16.5, -.5], [16.5, K + .5], [.5, K + .5]].map((p) => project(...p, n)), true); under.strokeStyle = `rgba(237,242,238,${alpha === 1 ? .8 : .35})`; under.lineWidth = 1; under.stroke();
  }
  function paint(same) { // same: 가리킨 칸만 바뀌었다. 층(under)은 그대로 쓴다
    // 화면 픽셀에 맞춰 그린다. 배율이 낮은 화면은 두 배로 그려 줄인다
    const width = Math.min(860, el.clientWidth || 860), dense = devicePixelRatio * (devicePixelRatio < 2 ? 2 : 1);
    if (width !== W || dense !== D) { W = width; D = dense; small = W < 560; H = Math.round(145 + W * 375 / 860); el.width = sheet.width = base.width = Math.round(W * D); el.height = sheet.height = base.height = Math.round(H * D); view(); same = false; }
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const sel = picked(), q = hover ?? sel, n = sel[2], used = [], size = small ? 12 : 15;
    const free = (x, y, w, t) => !used.some((u) => Math.abs(x - u[0]) < w + u[2] && Math.abs(y - u[1]) < t + u[3]);
    const label = (str, x, y, color, bold) => { font(size, bold ? 750 : 550); const w = ctx.measureText(str).width / 2 + 3, t = size * .6; x = Math.max(w, Math.min(W - w, x)); if (!free(x, y, w, t)) return; used.push([x, y, w, t]); ctx.fillStyle = color; ctx.fillText(str, x, y); };
    if (same !== true) { under.setTransform(D, 0, 0, D, 0, 0); under.clearRect(0, 0, W, H); under.lineJoin = 'round'; for (let i = 0; i <= A; i++) if (i !== n) layer(i, i < n ? .4 : .1); layer(n, 1); }
    ctx.drawImage(base, 0, 0, W, H);
    for (let r = 1.5; r < 16; r++) line([project(r, -.5, n), project(r, K + .5, n)], 'rgba(27,41,45,.16)');
    for (let k = .5; k < K; k++) line([project(.5, k, n), project(16.5, k, n)], 'rgba(27,41,45,.16)');
    // 고른 등수 줄과 킬 줄
    for (const box of [[[.5, q[1] - .5], [16.5, q[1] - .5], [16.5, q[1] + .5], [.5, q[1] + .5]], [[q[0] - .5, -.5], [q[0] + .5, -.5], [q[0] + .5, K + .5], [q[0] - .5, K + .5]]]) { path(ctx, box.map((p) => project(...p, n)), true); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(27,41,45,.6)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    // 눈금
    line([project(...left, 0), project(...left, A)], 'rgba(163,183,181,.5)');
    for (const a of [n, ...Array(A + 1).keys()]) { const [x, y] = project(...left, a); label(assist(a), x - (small ? 24 : 34), y, a === n ? gold : dim, a === n); }
    // 모서리에서 바깥쪽으로 글자 크기만큼 민다
    const mid = project(8.5, K / 2, 0), beside = (at, a, b, list, on, name) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), way = (b[1] - a[1]) * (a[0] - mid[0]) - (b[0] - a[0]) * (a[1] - mid[1]) < 0 ? -1 : 1, nx = (b[1] - a[1]) / d * way, ny = -(b[0] - a[0]) / d * way; font(size, 750);
      for (const v of [on, ...list]) { const [x, y] = at(v), w = ctx.measureText(name(v)).width / 2 + 7, t = size * .6 + 6; label(name(v), x + nx * w * Math.min(1, Math.abs(nx) + .35), y + ny * t + Math.abs(nx) * 3, v === on ? gold : dim, v === on); }
    };
    beside((r) => project(r, -.5, 0), project(.5, -.5, 0), project(16.5, -.5, 0), [1, 16, 4, 8, 12], q[0], (r) => `${r}등`);
    beside((k) => project(16.5, k, 0), project(16.5, -.5, 0), project(16.5, K + .5, 0), [...Array(K + 1).keys()], q[1], (k) => upTo(k, K, '킬'));
    // 고른 층의 칸마다 예상 등락
    const [bx, by] = project(q[0], q[1], n), num = text(q); font(small ? 14 : 19, 780); const bw = ctx.measureText(num).width / 2 + 9, bh = small ? 11 : 15;
    used.push([bx, by, bw, bh]);
    const cells = [...Array(80).keys()].map((i) => [1 + i % 16, Math.floor(i / 16), n]).sort((a, b) => (b[0] === q[0] || b[1] === q[1]) - (a[0] === q[0] || a[1] === q[1]) || Math.abs(a[0] - q[0]) % 2 - Math.abs(b[0] - q[0]) % 2);
    for (const cell of cells) { const near = cell[0] === q[0] || cell[1] === q[1], [x, y] = project(...cell), t = small ? 11 : 13; font(t, near ? 780 : 600); const str = text(cell), w = ctx.measureText(str).width / 2 + 2; if (!free(x, y, w, t * .55)) continue; used.push([x, y, w, t * .55]); ctx.lineWidth = 3; ctx.strokeStyle = `rgb(${tint(value(...cell))})`; ctx.strokeText(str, x, y); ctx.fillStyle = near ? '#0d1719' : 'rgba(13,23,25,.78)'; ctx.fillText(str, x, y); }
    ctx.beginPath(); ctx.roundRect(bx - bw, by - bh, bw * 2, bh * 2, 7); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ctx.stroke(); font(small ? 14 : 19, 780); ctx.fillStyle = hover ? ink : gold; ctx.fillText(num, bx, by + .5);
    show(...q); el.setAttribute('aria-label', `3D 그래프, ${sel[0]}등 ${upTo(sel[1], K, '킬')} ${upTo(n, A, '어시스트')} ${text(sel)}점`);
  }
  // 고른 층의 칸, 아니면 왼쪽 어시스트 눈금
  const hit = (e) => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, sel = picked(), [r, k] = plane(x, y, sel[2]); if (r >= 1 && r <= 16 && k >= 0 && k <= K) return [r, k, sel[2]];
    const a = [...Array(A + 1).keys()].find((i) => { const p = project(...left, i); return Math.abs(p[1] - y) < 12 && x < p[0] && x > p[0] - 70; }); return a === undefined ? null : [sel[0], sel[1], a]; };
  el.onpointermove = (e) => { if (e.pointerType === 'touch') return; const q = hit(e), next = q && q[2] === picked()[2] ? q : null; el.style.cursor = q ? 'pointer' : ''; if (String(next) !== String(hover)) { hover = next; paint(true); } };
  el.onclick = (e) => { const q = hit(e); if (q) { hover = null; pick(q); paint(); } };
  el.onpointerleave = () => { if (hover) { hover = null; paint(true); } };
  new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== W) paint(); }).observe(el);
  document.fonts.load('600 15px "Pretendard Variable"', '+-0123456789등킬어시').then(() => { if (W) paint(); }, () => {}); // 굵기를 잘게 쓰는 글꼴은 여기서만 써서 따로 받는다
  return { el, paint };
}

// 편의기능에서 열었으면 그리로 돌아간다
let fromTools = '';
const rpBack = () => h('a.btn', { href: fromTools || listHref() }, fromTools ? '← 편의기능' : '← 매치 목록');
async function rpPage() {
  const all = await api('rp');
  if (all.failed) throw all;
  const modes = [...new Set(all.map((r) => r.mode))], mine = all.find((r) => r.mine);
  let mode = mine?.mode ?? modes[0], model = fit(all.filter((r) => r.mode === mode)), tab = 'cube', sel = [6, 1, 0];
  let score = (mine ? mine.s + mine.delta : Number(localStorage.rp)) || 2500;
  const button = (label, on, go) => h('button.btn', { 'aria-pressed': on ? 'true' : 'false', onclick: () => { go(); draw(); } }, label);
  const pickScore = (v) => { score = v; localStorage.rp = v; };
  function graph() {
    if (!model) return [h('p.dim', {}, '기록이 더 쌓이면 표시')];
    const { at, exact, rows, lo, hi } = model; score = Math.min(hi, Math.max(lo, score));
    const out = h('output', { for: 'rp' }), table = h('table.heat'), line = h('.rpline'), chips = h('.chips'), helps = h('.chips.helps', { role: 'group', 'aria-label': '어시스트' }), read = h('.read', { 'aria-live': 'polite' });
    const cuts = [['등수', 1, 16], ['킬', 0, TOP.kills]].map(([name, min, max], i) => { const el = h('input', { type: 'range', min, max, 'aria-label': name, oninput: () => { sel = sel.with(i, Number(el.value)); solid.paint(); } }); return { name, el, out: h('output') }; });
    const solid = tab === 'cube' && cube({ value: (...q) => exact(score, ...q), picked: () => sel, pick: (q) => { sel = q; },
      show: (r, k, a) => { cuts.forEach(({ el, out }, i) => { el.value = sel[i]; out.textContent = i ? upTo(sel[i], TOP.kills, '킬') : `${sel[i]}등`; }); redraw(helps, [...Array(TOP.assists + 1).keys()].map((n) => { const d = at(score, sel[0], sel[1], n); return h('button.btn', { 'aria-pressed': n === sel[2] ? 'true' : 'false', onclick: () => { sel = sel.with(2, n); solid.paint(); } }, `${upTo(n, TOP.assists, '어시스트')} `, h(`b.${tone(d)}`, {}, signed(d))); })); const v = at(score, r, k, a); read.replaceChildren(h('span', {}, `${r}등 · ${upTo(k, TOP.kills, '킬')} · ${upTo(a, TOP.assists, '어시스트')}`), h(`b.${tone(v)}`, {}, signed(v)), h('span.dim', {}, `${score} → ${score + v}점${same(rows, r, k, a, 1).length ? '' : ' · 비슷한 기록 없음'}`)); } });
    const paint = () => { // 점수를 끄는 동안에는 그래프만 다시 그린다
      out.textContent = `${score}점 · ${tierOf(score).sub}`;
      redraw(chips, FLOORS.map(([t, f], i) => [t, Math.max(lo, f), Math.min(hi, FLOORS[i + 1]?.[1] ?? hi)]).filter(([, a, b]) => a < b).map(([t, a, b]) => h('button.btn', { 'aria-pressed': tierOf(score).tier === t ? 'true' : 'false', onclick: () => { pickScore(Math.round((a + b) / 20) * 10); bar.value = score; paint(); } }, t)));
      if (solid) return solid.paint();
      const as = [...Array(TOP.assists + 1).keys()], ks = [...Array(TOP.kills + 1).keys()];
      redraw(table, [h('thead', {}, h('tr', {}, h('td'), as.map((a) => h('th', { scope: 'colgroup', colspan: ks.length }, upTo(a, TOP.assists, '어시')))), h('tr', {}, h('th', { scope: 'col' }, '등수'), as.map(() => ks.map((k) => h('th', { scope: 'col' }, upTo(k, TOP.kills, '킬')))))),
        h('tbody', {}, [...Array(16).keys()].map((i) => h('tr', {}, h('th', { scope: 'row' }, `${i + 1}등`), as.map((a) => ks.map((k) => {
          const v = at(score, i + 1, k, a), on = sel[0] === i + 1 && sel[1] === k && sel[2] === a;
          return h('td', {}, h(`button${same(rows, i + 1, k, a, 1).length ? '' : '.guess'}`, { style: `--v:${Math.min(100, Math.abs(v) * 1.5)}%;--c:var(--${v > 0 ? 'good' : 'foe'})`, 'aria-pressed': on ? 'true' : 'false', 'aria-label': `${i + 1}등 ${upTo(k, TOP.kills, '킬')} ${upTo(a, TOP.assists, '어시스트')} ${signed(v)}점`, onclick: () => { sel = [i + 1, k, a]; paint(); } }, signed(v)));
        })))))]);
      line.replaceChildren(h('h2', {}, `점수별 등락: ${sel[0]}등 · ${upTo(sel[1], TOP.kills, '킬')} · ${upTo(sel[2], TOP.assists, '어시스트')}`), curve());
    };
    // 고른 칸 하나를 시작 점수에 따라. 점은 실제 기록
    const curve = () => {
      const W = 860, H = 250, L = 36, T = 22, B = 26, x = (s) => L + (s - lo) / (hi - lo) * (W - L - 8), y = (v) => T + (50 - Math.max(-50, Math.min(50, v))) / 100 * (H - T - B), runs = [];
      for (let s = lo; s <= hi; s += 10) { const v = exact(s, ...sel), run = runs.at(-1); if (run && v > 0 === run.up) run.p.push([s, v]); else runs.push({ up: v > 0, p: [[s, v]] }); }
      const real = same(rows, ...sel), text = (p, t) => svg('text', p, t);
      return svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `시작 점수 ${lo}점 ${signed(at(lo, ...sel))}, ${hi}점 ${signed(at(hi, ...sel))}, 실제 기록 ${real.length}판` },
        ...FLOORS.filter(([, f], i) => f < hi && (FLOORS[i + 1]?.[1] ?? Infinity) > lo).flatMap(([t, f]) => [...(f > lo ? [svg('line', { x1: x(f), x2: x(f), y1: T, y2: H - B, class: 'tier' })] : []), text({ x: Math.min(x(Math.max(f, lo)) + 5, W - 54), y: 13 }, t)]),
        ...[-40, -20, 0, 20, 40].flatMap((v) => [svg('line', { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: v ? 'rule' : 'rule zero' }), text({ x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, signed(v))]),
        ...[...Array(20).keys()].map((i) => 1000 + i * 200).filter((s) => s >= lo && s <= hi).map((s) => text({ x: x(s), y: H - 8, 'text-anchor': 'middle' }, s)),
        ...real.map((r) => svg('circle', { cx: x(r.s), cy: y(r.delta), r: 4, class: r.delta > 0 ? 'up' : 'down' }, svg('title', {}, `${r.s}점에서 ${signed(r.delta)} (${r.kills}킬 ${r.assists}어시스트)`))),
        ...runs.map((run) => svg('polyline', { points: run.p.map(([s, v]) => `${x(s)},${y(v)}`).join(' '), class: run.up ? 'up' : 'down' })),
        svg('line', { x1: x(score), x2: x(score), y1: T, y2: H - B, class: 'now' }));
    };
    const bar = h('input', { type: 'range', id: 'rp', min: lo, max: hi, step: 10, oninput: () => { pickScore(Number(bar.value)); paint(); } }); bar.value = score;
    paint();
    return [h('.set', {}, h('label', { for: 'rp' }, '시작 점수'), bar, out),
      chips, solid ? [read, solid.el, h('.cuts', {}, cuts.map(({ name, el, out }) => h('label', {}, name, el, out))), helps] : [h('.heatbox', {}, table), line],
      h('p.dim.note', {}, `${rows.length}판으로 추정 · 오차 중간값 ${model.off}점 · 오르내림 ${Math.round(model.hit * 100)}% 일치 · 시작 점수 100점마다 ${signed(Math.round(model.per * 10) / 10)}점${solid ? '' : ' · 흐린 칸은 비슷한 기록 없음 · 점은 실제 기록'}`)];
  }
  const steps = () => [h('table.rpgrid.cmp', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '단계'), h('th', { scope: 'col' }, '판'), RANKS.map((rk) => h('th', { scope: 'col' }, rk[0])), h('th', { scope: 'col' }, '오르는 등수'))),
    h('tbody', {}, bands(all.filter((r) => r.mode === mode)).map((b) => {
      const c = cut(b.rows), whole = c.all === 'up' ? `${c.rank}등도 오름` : c.all === 'down' ? '모두 떨어짐' : `${c.rank}등까지`;
      return h('tr', {}, h('th', { scope: 'row' }, b.sub), h('td', {}, b.rows.length), byRank(b.rows).map((v) => h('td', { class: tone(v) }, signed(v))), h('td', {}, whole));
    }))), h('p.dim.note', {}, '판을 시작할 때 점수 기준 · 실제 등락 평균')];
  const draw = () => app.replaceChildren(h('.list.rp', {},
    h('header', {}, rpBack(), h('h1', {}, '점수 기준표'),
      modes.length > 1 && h('select', { 'aria-label': '모드', onchange: (e) => { mode = e.target.value; model = fit(all.filter((r) => r.mode === mode)); draw(); } }, modes.map((m) => h('option', { value: m, selected: m === mode }, MODES[m] ?? m))),
      button('3D 그래프', tab === 'cube', () => { tab = 'cube'; }), button('등락 그래프', tab === 'graph', () => { tab = 'graph'; }), button('단계별 비교', tab === 'steps', () => { tab = 'steps'; })),
    !all.length ? h('p.dim', {}, '이번 시즌 기록 없음') : tab === 'steps' ? steps() : graph()));
  draw();
}

class View {
  constructor(m, row, ours, at, habits) {
    stop();
    Object.assign(this, { drops: ['small', 'brdm', 'big', 'flare'].map((k) => [k, m.drops.filter((d) => crate(m, d) === k).map((d) => [...d.slice(0, 3), k === 'brdm' ? boarded(m, d) : Infinity])]), m, habits, clans: {}, rows: new Map(), outs: new Set(), fell: new Map(), open: null, pics: {}, tiers: new Map(), rps: new Map(), t: at ?? 0, due: 0, rate: startRate(), playing: false, tab: '타임라인', part: '전투', show: startShow(), tool: null, draw: [], jobs: new Map(), marks: [], pick: null, follow: false, fight: null, film: null, live: new AbortController() });
    const who = FIND?.who(); this.star = FIND && row?.info?.map && h('button.save', { 'aria-pressed': isSaved(m.id), onclick: (e) => markMatch(e.currentTarget, m.id, who, row.info) }, '즐겨찾기');
    this.ours = ours; if (SAVED) this.tiers = new Map(SAVED.tiers);
    this.build();
  }
  // 화면을 연다. 한꺼번에 배치하면 그 프레임이 끊겨, 불러오는 화면 밑에서 창을 하나씩 붙여 배치하고(lay) 지도까지 그린 뒤에 보인다(start). got: 우리 팀의 reading
  * lay() {
    const cover = this.cover = [...app.children]; for (const el of cover) el.classList.add('cover');
    app.append(this.root); for (const el of this.panels) { yield this.root.offsetHeight; this.foot.before(el); }
    yield this.root.offsetHeight;
  }
  // 재생 막대의 바탕은 오래 걸려 여는 일(start)과 따로 먼저 그려 둔다
  ready(got) { Object.assign(this, { team: this.ours, mates: this.m.teams.find((x) => x.id === this.ours).members, ...got }); this.fit(); this.drawTime(); }
  start(jump, got) {
    const { m } = this;
    this.setTeam(this.ours, jump, got); this.drawTime(); this.loadClans();
    const on = { signal: this.live.signal };
    this.watch = new ResizeObserver(() => { this.fit(); this.paint(); }); this.watch.observe(this.box); this.watch.observe(this.tl); addEventListener('resize', () => { this.base = null; this.fit(); this.paint(); }, on);
    document.addEventListener('keydown', (e) => this.key(e), on);
    // 선수 장비 카드: 넓은 화면은 왼쪽 팀 목록 아래 빈 칸, 폰은 지도 위
    const place = () => (WIDE.matches ? this.left.append(this.card) : this.filmBox.before(this.card)); place(); WIDE.addEventListener('change', place, on);
    document.addEventListener('visibilitychange', () => this.away(), on);
    // 화면 전환 그림을 뜬 뒤에 비운다
    view = this; stop = () => { view = null; this.live.abort(); this.mind?.end(); this.watch.disconnect(); cancelAnimationFrame(this.raf); this.film?.close(); setTimeout(() => this.drop(), 1000); stop = rest; };
    const tube = localStorage.getItem(`tube:${m.id}`); if (tube) this.openTube(tube);
    if (fair(m) && READY.some((k) => MAPS[k][0] === m.mapName)) unpack(`maps/${m.mapFile}_z.webp`).then((b) => { if (this.live.signal.aborted) return; this.land = terrain(b); this.ahead = null; if (this.tab === '운영') this.ease(); this.paint(true); }, console.error); // 자리 점수. 못 받으면 지형 몫만 빼고 계산한다
    if (m.mapFile) this.img = ground(m.mapFile, () => this.paint());
  }
  // 앱에서 다른 창(게임)으로 넘어가면 재생을 멈춘다. 유튜브 창에 초점이 있으면 blur가 오지 않아, 재생하는 동안 1초마다 본다
  away() { if (!DESK || this.live.signal.aborted || document.hasFocus()) return; if (this.playing) this.play(false); if (this.film && !this.film.v.paused) this.film.v.pause(); }
  // 지도 그림과 캔버스는 메모리를 많이 써서 판에서 나가면 비운다
  drop() { this.hush(); this.flat(); this.land = null; this.img?.end(); this.img = null; this.cv.width = this.cv.height = this.tl.width = this.tl.height = 0; this.base = null; }
  build() {
    const { m } = this, toggle = (k, text, on) => h('button.btn', { 'aria-pressed': this.show[k], onclick: (e) => { this.show[k] = !this.show[k]; e.currentTarget.setAttribute('aria-pressed', this.show[k]); if (this.show[k]) on?.(); this.paint(); } }, text);
    const tool = (k, text) => h('button.btn', { 'data-tool': k, 'aria-pressed': false, onclick: () => this.setTool(k) }, text);
    this.cv = h('canvas', { 'aria-label': '매치 지도' }); this.tl = h('canvas', { role: 'slider', tabindex: 0, 'aria-label': '매치 시간' });
    this.box = h('.map', {}, this.cv);
    this.winKey = h('.win-key', { hidden: true }); this.tools = h('.tools', {}, this.winKey, ...LAYERS.filter(([k]) => (k !== 'win' || fair(m)) && (k !== 'hill' || hilly(m.mapName))).map(([k, text]) => toggle(k, text, k === 'route' ? () => this.wide() : undefined)), (this.followBtn = h('button.btn', { 'aria-pressed': false, onclick: () => this.setFollow(!this.follow) }, '팀 고정')), tool('pen', '그리기'), (this.wipe = h('button.btn', { hidden: true, onclick: () => { this.draw = []; this.wipe.hidden = true; this.paint(); } }, '그림 지우기')), tool('rule', '거리'), gear());
    this.card = h('.card', { hidden: true }); this.filmBox = h('.film', { hidden: true }); this.filmBar = this.filmGrip(); this.vs = h('.vs');
    this.teamsEl = h('.teams'); this.squad = h('.squad'); this.pane = h('.pane'); this.tabs = h('.tabs', { role: 'tablist' });
    const more = h('button.more-teams', { 'aria-expanded': false, onclick: () => { const on = this.left.classList.toggle('all'); more.setAttribute('aria-expanded', on); more.textContent = on ? '접기' : `${m.teams.length}팀 모두 보기`; } }, `${m.teams.length}팀 모두 보기`);
    this.left = h('.left', {}, h('header.event', {}, SAVED && !DESK.home ? h('button.back', { onclick: () => DESK.open() }, '열기') : h('a.back', SAVED ? { href: '#', onclick: (e) => { e.preventDefault(); DESK.home(); } } : { href: listHref() }, h('b', { 'aria-hidden': 'true' }, '‹'), '목록'), h('div', {}, h('small', {}, `${kindOf(m)} · ${whenOf(m)}`), h('h1', {}, m.mapName), h('span.acts', {}, this.star, h('button.save', { title: '보고 있는 팀의 요약 이미지 복사', onclick: () => copyCard(m, this.team) }, '이미지'), h('button.save', { title: '지금 장면을 디스코드 #배그전적에', onclick: () => this.share() }, '공유'), !DESK && h('button.save', { onclick: (e) => this.save(e.currentTarget) }, '다운로드')))),
      h('.thead', {}, ['#', '팀', '생존', '점수', '킬', '어시', '기절'].map((x) => h('span', {}, x))), this.teamsEl, m.teams.length > 8 && more);
    this.clock = h('b'); this.phase = h('span.phase'); this.liveTeams = h('b'); this.livePlayers = h('b'); this.winning = h('span', { hidden: true, title: `지금 보고 있는 팀의 치킨 확률. 사람들의 자리, 인원, 체력, 킬, 지형을 견줌, 실제 스쿼드 ${GAMES}판으로 추정` }); this.playBtn = h('button.btn.main', { title: 'Space 재생, ←→ 5초(Shift 30초), N/P 다음·이전 장면', onclick: () => this.play(!this.playing), 'aria-label': '재생' }, '재생');
    this.rateBtn = h('button.btn', { 'aria-label': '재생 속도', onclick: () => { this.setRate(this.rate * 2 > (this.film?.v.max ?? 16) ? 1 : this.rate * 2); this.syncFilm(); } }, `${this.rate}배`);
    this.foot = h('footer.time', {}, h('.play', {}, (this.now = h('output')), h('.hops', {}, h('button.btn', { 'aria-label': '이전 장면', title: '이전 장면 (P)', onclick: () => this.hop(-1) }, '‹'), this.playBtn, h('button.btn', { 'aria-label': '다음 장면', title: '다음 장면 (N)', onclick: () => this.hop(1) }, '›')), this.rateBtn), this.tl, (this.tip = h('.tip', { hidden: true, 'aria-hidden': 'true' })));
    this.panels = [this.left, this.vs, h('.clk', {}, this.phase, h('span', {}, '시간 ', this.clock), h('span', {}, '남은 팀 ', this.liveTeams), h('span', {}, '남은 인원 ', this.livePlayers), this.winning), (this.aside = h('aside.side', {}, this.tabs, this.scope = h('.scope'), this.pane)), this.card, this.filmBox, this.tools, this.squad]; this.root = h('.game-view', {}, this.box, this.foot);
    this.pointer();
  }
  scene() { return { at: Math.max(0, Math.round(this.t / 10)), whose: this.m.players.find((p) => p.t === this.team && p.a.startsWith('account.'))?.a }; }
  spot() { const { at, whose } = this.scene(); return `${this.m.id}@${at}~${whose ?? ''}`; }
  // 보고 있는 팀과 장면을 디스코드 전적 채널에. 앱에는 로그인이 없어 브라우저에서 이어서 한다
  async share() {
    const { m } = this, { at, whose } = this.scene();
    if (DESK) return globalThis.open(`${SITE}/#${this.spot()}~share`);
    if (!confirm('디스코드 #배그전적에 지금 장면 공유')) return;
    const r = await api(`share/${m.id}`, { method: 'POST', body: JSON.stringify({ at, whose }) }).catch(() => ({ failed: 0 }));
    toast(...(r.failed === undefined ? ['공유함'] : r.failed === 429 ? ['잠시 후 다시'] : trouble('공유 실패', 7, r)));
  }
  // PC 앱으로 여는 판 파일. 이 화면에서 본 것(습관·티어·클랜)도 담는다
  async save(btn) {
    btn.disabled = true;
    await saveFile(this.m.id, null, { habits: this.habits, level: this.level, clans: this.clans, tiers: [...this.tiers] });
    btn.disabled = false;
  }
  // 클랜 이름은 봇이 천천히 모은다. 아직이면 1분마다 다시 묻는다
  async loadClans(tries = 20) {
    const r = await api('clans', { method: 'POST', body: JSON.stringify(this.m.players.map((p) => p.a).filter((a) => a.startsWith('account.'))) }).catch(() => ({}));
    if (this.live.signal.aborted) return;
    this.clans = r.names ?? this.clans; this.paint(true);
    if (r.wait && tries) setTimeout(() => this.live.signal.aborted || this.loadClans(tries - 1), 60_000);
  }
  async choice(id) { const turn = this.turn = {}, got = await paced(reading(this.m, id)); await breathe(); if (this.turn === turn && !this.live.signal.aborted) this.setTeam(id, false, got); } // 그사이 다른 팀을 고르면 버린다
  setTeam(id, jump, got) {
    const { m } = this;
    Object.assign(this, { team: id, mates: m.teams.find((x) => x.id === id).members, ...got, fight: null, stats: null, gunner: null, every: null, ahead: null });
    if (jump) this.t = Math.max(0, (this.fights.find((f) => !f.small)?.t0 ?? 900) - 100);
    this.fit(); this.home();
    this.ease(); this.paint(true);
  }
  color(i) { return this.mates.includes(i) ? C.ours : TEAMS[(this.m.players[i].r - 1) % TEAMS.length]; }
  // ── 시간 ──
  seek(t, keep) { this.hold = 0; this.t = Math.max(0, Math.min(this.m.end, t)); if (!keep) this.syncFilm(true); this.paint(); }
  setRate(r) { this.rate = r; this.rateBtn.textContent = `${r}배`; }
  play(on) {
    this.playing = on; this.playBtn.textContent = on ? '정지' : '재생'; this.playBtn.setAttribute('aria-label', on ? '정지' : '재생'); this.last = performance.now(); this.syncFilm();
    if (on && this.t >= this.m.end) this.t = 0;
    this.paint();
  }
  key(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const step = e.shiftKey ? 300 : stepOf() * 10;
    if (e.key === 'f' && document.fullscreenEnabled) return full();
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.play(!this.playing); }
    else if (e.key === 'ArrowLeft') this.seek(this.t - step); else if (e.key === 'ArrowRight') this.seek(this.t + step);
    else if ((e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') && this.film) this.nudge((e.key === '[' || e.key === '{' ? -1 : 1) * (e.shiftKey ? 10 : 1));
    else if (e.key === 'n' || e.key === 'p') this.hop(e.key === 'n' ? 1 : -1);
  }
  // 다음·이전 장면으로
  hop(d) { const l = this.mom.flatMap((x) => [x, ...(x.log ?? [])]).sort((a, b) => a.t - b.t).filter((x) => (d > 0 ? x.t > this.t + 31 : x.t < this.t - 1)), x = d > 0 ? l[0] : l.at(-1); if (x) this.seek(x.t - 30); }
  paint(all) {
    if (all) this.full = true;
    this.eager = true; this.tick();
  }
  // 재생만 할 때는 설정한 프레임까지만 그린다. 끌기·확대처럼 paint를 부른 것은 바로 그린다. 지도를 그리지 않는 프레임에는 밀린 창(jobs)을 하나씩 고친다
  tick() {
    this.raf ??= requestAnimationFrame((now) => {
      this.raf = null; const gap = now - this.rang; this.rang = now; this.slice = gap < 20 ? Math.max(0.7, Math.min(2.5, gap * 0.17)) : 0.7;
      if (this.playing ? !this.eager && now < this.due - 1 : !this.eager) { this.job(); return this.playing || this.jobs.size ? this.tick() : undefined; }
      this.due = Math.max((this.eager ? now : this.due) + wait, now); this.eager = false;
      if (this.playing) {
        // 영상을 맞춰 두었으면 영상 시간을 따른다
        if (this.film?.offset !== undefined && this.film.offset !== null && !this.film.v.paused) this.t = this.film.v.currentTime * 10 + this.film.offset;
        else this.t += (now - this.last) / 100 * this.rate;
        this.last = now;
        if (this.t >= this.m.end) { this.t = this.m.end; this.play(false); }
        this.tick();
      }
      const { full } = this; this.frame(); if (wait < 20 && !full) this.job(); if (this.jobs.size) this.tick(); // 매 프레임 그리는 설정에서는 쉬는 프레임이 없다
    });
  }
  // 1초마다 고치는 창들. 한꺼번에 고치면 높은 주사율에서 그 프레임을 놓쳐, 먼저 밀린 것부터 프레임마다 조금씩(slice: 프레임 간격의 1/6쯤, 240Hz에서 0.7ms) 한다
  job() { this.until = performance.now() + this.slice; for (const [k, fn] of this.jobs) { this.jobs.delete(k); fn(); this.root.offsetHeight; if (performance.now() > this.until) break; } } // 배치까지 해 두어야 그 시간도 센다
  frame() {
    const s = Math.floor(this.t / 10);
    this.drawMap(); this.drawTime(); this.clock.textContent = this.now.textContent = clock(this.t);
    this.tl.setAttribute('aria-valuenow', s); this.tl.setAttribute('aria-valuemax', Math.floor(this.m.end / 10)); this.tl.setAttribute('aria-valuetext', clock(this.t));
    // 막대를 끄는 동안은 매 프레임 초가 바뀐다. 창들은 0.1초에 한 번이면 충분하다
    if (this.tl.drag && !this.full && this.sec !== s && performance.now() - this.fresh < 100) { this.late ||= setTimeout(() => { this.late = 0; if (!this.live.signal.aborted) this.paint(); }, 100); return; }
    if (this.sec !== s || this.full) { this.sec = s; this.fresh = performance.now(); this.full = false; if (this.playing) this.away(); for (const k of ['drawTeams', 'drawVs', 'drawSquad', 'drawCard', 'mark']) if (!this.jobs.has(k)) this.jobs.set(k, () => this[k]()); }
    if (this.cover) { const { cover } = this, lift = () => ([...this.jobs.keys()].some((k) => k !== 'side') ? this.jobs.set('cover', lift) : cover.forEach((el) => el.remove())); this.cover = null; this.jobs.set('cover', lift); } // 창들을 채운 다음에 걷는다. 타임라인(side)은 기다리지 않는다
  }
  // ── 지도 ──
  fit() {
    // 1920×1080에서 보던 배치를 창 크기에 맞춰 통째로 줄이고 설정의 배율을 곱한다. 패널이 서로 겹칠 만큼은 키우지 않는다. 앱에서는 보기 > 확대가 먹도록 창의 바깥 크기로 잰다
    const [W, H] = DESK ? [outerWidth, outerHeight] : [innerWidth, innerHeight]; this.scale = innerWidth > 760 ? Math.min(innerWidth / 1000, innerHeight / 620, Math.max(0.68, Math.min(1, W / 1920, H / 1080)) * ui()) : 1;
    this.cv.closest('.game-view').style.setProperty('--z', this.scale); if (this.film) this.placeFilm(); // 배율이 바뀐 뒤에 영상 창 자리를 다시 잡는다
    const d = this.dpr = (devicePixelRatio || 1) * this.scale;
    for (const c of [this.cv, this.tl]) { const w = Math.round(c.clientWidth * d), hh = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; } }
    this.cam ??= { x: this.m.size / 2, y: this.m.size / 2, z: 0.05 };
  }
  // 그 자리가 패널에 가리지 않는 곳의 가운데에 오게 본다
  look(x, y, z) {
    const w = this.cv.clientWidth, hh = this.cv.clientHeight, a = this.left.offsetLeft + this.left.offsetWidth, b = innerWidth > 760 ? this.aside.offsetLeft : w;
    this.cam = { x: x - ((a + b) / 2 - w / 2) / z, y: y - (this.tools.offsetTop / 2 - hh / 2) / z, z };
  }
  // 지금 팀과 다음 원이 같이 보이게
  home() {
    const l = this.mates.filter((i) => this.m.alive(i, this.t)), c = this.m.center(l.length ? l : this.mates, this.t), w = this.cv.clientWidth || 600, hh = this.cv.clientHeight || 400;
    if (c) this.look(c.x, c.y, Math.min(w, hh) / 900);
  }
  // 우리 팀이 착지한 뒤 다닌 길
  path(i) { const { m } = this; return m.lives[i].map(([a, b], n) => m.tracks[i].filter((q) => q.t >= (n ? a : m.landed[i]) && q.t <= b)); }
  // 전체 경로가 다 보이게
  wide() {
    const l = this.mates.flatMap((i) => this.path(i).flat()), xs = l.map((q) => q.x), ys = l.map((q) => q.y); if (!l.length) return;
    const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], side = innerWidth > 760 ? this.aside.offsetLeft - this.left.offsetWidth : this.cv.clientWidth;
    this.setFollow(false); this.look((a + b) / 2, (c + d) / 2, Math.min(side / (b - a + 500), this.cv.clientHeight * 0.7 / (d - c + 500), 1));
  }
  setFollow(on) { this.follow = on; this.followBtn.setAttribute('aria-pressed', on); this.paint(); }
  setTool(k) {
    this.tool = this.tool === k ? null : k; this.rule = null;
    for (const b of this.tools.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === this.tool);
    this.cv.classList.toggle('tool', !!this.tool);
    if (this.tool === 'pen') this.play(false);
    this.paint();
  }
  at(e) { const { clientWidth: w, clientHeight: hh } = this.cv, r = this.cv.getBoundingClientRect(), px = (e.clientX - r.left) * w / r.width, py = (e.clientY - r.top) * hh / r.height; return { px, py, x: (px - w / 2) / this.cam.z + this.cam.x, y: (py - hh / 2) / this.cam.z + this.cam.y }; }
  zoom(f, e) { const a = this.at(e), lo = Math.min(this.cv.clientWidth, this.cv.clientHeight) / this.m.size * 0.8; this.cam.z = Math.max(lo, Math.min(6, this.cam.z * f)); const b = this.at(e); this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.paint(); }
  pointer() {
    const { cv, tl } = this, down = new Map(); let moved = 0, pinch = 0;
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e); }, { passive: false });
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); down.set(e.pointerId, e); moved = 0; pinch = 0; const p = this.at(e); if (this.tool === 'pen' && down.size === 1) this.draw.push([Math.round(p.x), Math.round(p.y)]); if (this.tool === 'rule') this.rule = [p, p]; });
    cv.addEventListener('pointermove', (e) => {
      const was = down.get(e.pointerId);
      if (!was) { if (e.pointerType === 'mouse' && this.show.win) { this.stand = this.tool ? null : this.at(e); this.paint(); } return; } // 승리 확률을 켜면 마우스를 올린 자리의 확률을 보인다
      down.set(e.pointerId, e); moved += Math.abs(e.clientX - was.clientX) + Math.abs(e.clientY - was.clientY);
      if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) this.zoom(d / pinch, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); pinch = d; return; }
      const p = this.at(e);
      if (this.tool === 'pen') { const l = this.draw.at(-1), n = l.length; if (Math.hypot(l[n - 2] - p.x, l[n - 1] - p.y) * this.cam.z > 4) l.push(Math.round(p.x), Math.round(p.y)); }
      else if (this.tool === 'rule') this.rule[1] = p;
      else { if (this.follow && moved > 6) this.setFollow(false); this.cam.x -= (e.clientX - was.clientX) / this.cam.z / this.scale; this.cam.y -= (e.clientY - was.clientY) / this.cam.z / this.scale; }
      this.paint();
    });
    const up = (e) => { if (!down.delete(e.pointerId)) return; if (this.tool === 'pen') { if (this.draw.at(-1)?.length < 4) this.draw.pop(); this.wipe.hidden = !this.draw.length; } else if (!this.tool && moved < 6) this.choose(this.at(e), e.pointerType !== 'mouse'); this.paint(); };
    cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && this.stand) { this.stand = null; this.paint(); } });
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const to = (e) => { const r = tl.getBoundingClientRect(); this.seek((e.clientX - r.left) / r.width * this.m.end); };
    tl.addEventListener('pointerdown', (e) => { tl.setPointerCapture(e.pointerId); tl.drag = true; to(e); }); tl.addEventListener('pointermove', (e) => { if (tl.drag) to(e); if (e.pointerType === 'mouse') this.peek(e); }); tl.addEventListener('pointerleave', () => { this.over = null; this.point(); this.tip.hidden = true; this.paint(); });
    // 목록에서 가리킨 줄은 재생 막대에 자리를 보인다
    for (const k of ['wheel', 'touchmove', 'pointerdown']) this.pane.addEventListener(k, () => { this.hold = performance.now() + 8000; }, { passive: true });
    this.pane.addEventListener('pointerover', (e) => { const x = e.pointerType === 'mouse' ? e.target.closest('[data-t]') : null, t = x ? Number(x.dataset.t) : null; if (t !== this.over) { this.over = t; this.paint(); } }); this.pane.addEventListener('pointerleave', () => { this.over = null; this.paint(); });
    for (const k of ['pointerup', 'pointercancel']) tl.addEventListener(k, () => { tl.drag = false; });
  }
  // 타임라인과 교전 목록은 지금 줄을 맨 위에 둔다. 다른 목록은 지금 줄이 안 보일 때만 옮긴다. 직접 스크롤한 뒤 8초 동안은 따라가지 않고, 시간을 옮기면(seek) 바로 다시 따라간다
  reveal(at) {
    const p = this.pane, now = this.nowRow; if (!now || performance.now() < this.hold || getComputedStyle(p).overflowY !== 'auto') return; // 좁은 화면은 페이지가 스크롤된다
    const top = this.tab === '타임라인' || (this.tab === '교전' && !this.fight), list = p.querySelector('.scenes'), pad = `${Math.max(0, p.clientHeight - now.offsetHeight - 16)}px`; if (list && list.style.paddingBottom !== pad) list.style.paddingBottom = pad; // 마지막 줄도 맨 위까지 올라오게
    const a = p.getBoundingClientRect(), y = now.getBoundingClientRect().top - a.top; if (top || y < 0 || y > a.height * 0.8) p.scrollBy({ top: y / this.scale - (top ? 0 : p.clientHeight * 0.3), behavior: at || Math.abs(y) > a.height || calm.matches || this.tl.drag ? 'auto' : 'smooth' });
  }
  // 재생 막대에서 가리킨 교전을 목록에서도 밝힌다
  point(f) { for (const x of this.pane.querySelectorAll('.mine')) x.classList.toggle('at', !!f && Number(x.dataset.t) >= f.t0 && Number(x.dataset.t) <= (x.matches('.duel') ? f.t0 : f.t1)); }
  // 재생 막대에 마우스를 올린 곳의 시간과 교전
  peek(e) {
    const { tl, tip } = this, r = tl.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), t = this.over = k * this.m.end, pad = this.m.end * 0.003, f = this.fights.find((x) => !x.small && t >= x.t0 - pad && t <= x.t1 + pad); this.point(f);
    tip.replaceChildren(h('b', {}, clock(t)), f ? h('span', { class: WON[f.result] }, `교전 ${f.result} ${f.down}:${f.dead}`) : ''); tip.hidden = false;
    tip.style.left = `${tl.offsetLeft + Math.max(tip.offsetWidth / 2, Math.min(tl.offsetWidth - tip.offsetWidth / 2, k * tl.offsetWidth))}px`; this.paint();
  }
  choose(p, touch) {
    let best = null, d = 18 / this.cam.z;
    this.m.players.forEach((_, i) => { if (!this.m.alive(i, this.t)) return; const q = this.m.pos(i, this.t), r = q && Math.hypot(q.x - p.x, q.y - p.y); if (r < d) { d = r; best = i; } });
    if (touch) this.stand = best !== null || (this.stand && Math.hypot(this.stand.x - p.x, this.stand.y - p.y) * this.cam.z < 18) ? null : { x: p.x, y: p.y }; // 마우스가 없는 화면은 빈 자리를 누르면 확률이 나오고, 다시 누르면 지운다
    this.pick = best; this.drawSquad(); this.drawCard();
  }
  // 승리 확률 켜기: 모든 팀의 확률과, 우리 팀이 그 자리에 있었다면 이길 확률의 히트맵(보통 자리와 다르지 않은 곳은 투명). 팀의 확률(0.1ms쯤)만 여기서 내고 나머지는 heat.js가 따로 계산한다. 답이 올 때까지는 앞의 그림을 둔다. 재생 중에는 실제 1초에 한 번만 다시 낸다
  chances() {
    const { m } = this; if (!this.mind) { this.high = false; this.mind = thinker(() => { this.high = true; this.paint(); }); const map = READY.find((k) => MAPS[k][0] === m.mapName); if (map) this.mind.tell({ high: map }); } // 높이 지도(0.4MB쯤)는 승리 확률을 켤 때만 받는다. 못 받으면 드러난 정도만 뺀다
    if (this.land && this.told !== this.mind) { this.told = this.mind; this.mind.tell({ land: this.land.score.buffer }); }
    const key = `${Math.floor(this.t / 10 / (this.playing ? this.rate : 1))}:${this.team}:${!!this.land}:${this.high}:${this.playing}`; if (this.heat?.key === key) return this.heat;
    const { team, land, t, playing } = this, o = rivals(m, t, land), me = o?.teams.find((x) => x.id === team), v = (x) => (x < .001 ? '0.1% 미만' : `${(x * 100).toFixed(x < .1 ? 1 : 0)}%`), size = (x) => `${Math.round(x * 100)}%`, on = me && o.teams.length > 1, old = this.heat;
    if (!on) this.blank(); const { parts, turf, here } = (on && old?.team === team && old) || { parts: [], turf: null, here: null }, heat = this.heat = { key, team, teams: o?.teams ?? [], moves: [], parts, turf, here }; clearTimeout(this.muse); if (!on) return heat;
    this.mind.ask({ o, team, size: m.size, fine: playing ? 60 : 102 }, (f) => {
      const now = this.heat, wipe = [...f.parts, f.turf]; if (now.team !== team || !now.teams.some((x) => x.id === team)) return wipe.forEach((p) => p.img.close?.());
      if (f.soft && land) (land.soft ??= [])[f.soft.late] ??= f.soft; this.blank(); let at = null;
      const here = (p) => { const x = (at ??= winAt(o, team, land).at)(p.x, p.y); return Number.isNaN(x) ? '' : `승리 확률 ${f.best && x >= f.best.v - (f.best.v - f.mid) * .1 ? '가장 높은 지역 ' : ''}${v(x)}`; };
      Object.assign(now, { parts: f.parts, turf: f.turf, here });
      // 포지션: 차지한 땅과 유리한 자리. 더 나은 자리(b)는 멈춘 뒤 잠깐 있다가 따로 찾는다: 시야까지 보느라 오래 걸려, 시간을 끄는 동안 하면 히트맵이 밀린다
      const tell = (b) => {
        const hid = b?.seen && (b.seen[1].safe > b.seen[0].safe || b.seen[0].part - b.seen[1].part > .1), moves = b && (b.now.win > b.was.win * 1.05 || (hid && b.now.win >= b.was.win)) ? b.now.l.map((p, i) => [b.was.l[i], p]).filter(([p, q]) => Math.hypot(p.x - q.x, p.y - q.y) > 15) : [];
        const pose = h('div.pose', {}, h('b', {}, `차지한 땅 ${size(me.hold)}`), h('small', {}, `지도의 밝은 곳, 팀 평균 ${size(1 / o.teams.length)}`), land && h('small', {}, `덜 쓰러지는 지형에 선 팀원 ${me.l.filter((p) => good(land, o.n, p)).length}/${me.l.length}명`),
          ...(moves.length ? [h('b', {}, `추천 위치 승리 확률 ${v(b.now.win)}(지금 ${v(b.was.win)})`), h('small', {}, b.why.map((k) => (k === 'hold' ? `땅 ${size(b.was.hold)}에서 ${size(b.now.hold)}` : BETTER[k])).join(' · ')), b.seen && h('small', {}, `적 시야에 드러남 ${size(b.seen[0].part)}에서 ${size(b.seen[1].part)}`), b.seen && h('small', {}, `15m 안에 엄폐 지형 ${b.seen[0].safe}명에서 ${b.seen[1].safe}명(건물·나무 제외)`), b.hot?.risk > .2 && h('small', {}, `가장 위험한 위치: ${m.name(b.hot.i)}(${carrying(tactics(m, b.hot.i, t))})`), b.guard.length > 0 && h('b', {}, '추천 위치 250m 안의 적'), ...b.guard.slice(0, 4).map((x) => h('small', {}, `${x.id}팀 ${x.men}명 ${m1(x.d)} · ${m.name(x.i)}${x.help ? ` 외 ${x.help}명` : ' 혼자'}`, x.few && h('b', {}, ' · 수 부족')))] : [h('small', {}, playing ? '일시정지하면 추천 위치 표시' : !b ? '추천 위치 계산 중' : '추천 위치 없음(200m 안)')]));
        this.winKey.replaceChildren(pose, h('div', {}, h('b', {}, '자리별 우승 확률'), h('i', { style: `background: ${bar(f.lo, f.hi, f.mid)}` }), h('span', {}, `파랑 낮음, ${v(f.lo)} 이하`), h('span', {}, `투명 보통, ${v(f.mid)}`), h('span', {}, `빨강 높음, ${v(f.hi)} 이상`)));
        heat.moves = moves; if (!this.playing) this.paint();
      }; tell(null);
      if (!playing && now === heat) this.muse = setTimeout(() => { if (this.heat !== heat || this.live.signal.aborted) return; this.mind.ask({ team, bag: Object.fromEntries(me.l.map((p) => [p.i, tactics(m, p.i, t)])) }, (r) => { if (this.heat === heat) tell(r.b); }); }, 150);
    });
    return heat;
  }
  flat() { this.hills?.end(); this.hills = null; } // 등고선을 끄거나 매치에서 나갈 때
  // 히트맵 그림을 비운다(그림은 그래픽 메모리라 바로 돌려준다). hush: 승리 확률을 끄거나 매치에서 나갈 때
  blank() { for (const p of [...(this.heat?.parts ?? []), this.heat?.turf]) p?.img.close?.(); if (this.heat) Object.assign(this.heat, { parts: [], turf: null }); }
  hush() { clearTimeout(this.muse); this.mind?.end(); this.blank(); this.mind = this.heat = null; }
  drawMap() {
    const { m, t, cv } = this, g = cv.getContext('2d'), d = this.dpr, w = cv.width / d, hh = cv.height / d;
    if (this.follow) { const l = this.mates.filter((i) => m.alive(i, t)), c = l.length && m.center(l, t); if (c) this.look(c.x, c.y, this.cam.z); }
    const { cam } = this, z = cam.z, X = (x) => (x - cam.x) * z + w / 2, Y = (y) => (y - cam.y) * z + hh / 2, ring = (c, r) => { g.beginPath(); g.arc(X(c.x), Y(c.y), Math.max(0, r) * z, 0, 7); };
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0f1a1d'; g.fillRect(0, 0, w, hh);
    this.img?.draw(g, X(0), Y(0), m.size * z, w, hh, d);
    if (this.show.hill && hilly(m.mapName)) (this.hills ??= contour(hilly(m.mapName), () => this.paint())).draw(g, X(0), Y(0), m.size * z, w, hh, d); else if (this.hills) this.flat();
    const heat = this.show.win && fair(m) ? this.chances() : null; if (!heat && this.mind) this.hush(); const my = heat?.teams.find((x) => x.id === this.team), pct = (v) => (v < .01 ? '<1%' : `${Math.round(v * 100)}%`); this.winning.hidden = !heat; this.winKey.hidden = !heat?.here; const odds = heat && (my ? pct(my.win) : heat.teams.length ? '탈락' : '-'); if (heat && odds !== this.winText) { this.winText = odds; this.winning.replaceChildren('승리 ', h('b', {}, odds)); }
    if (heat) { const [a, b] = heat.parts, put = (p) => g.drawImage(p.img, X(p.x), Y(p.y), p.side * z, p.side * z); if (a) { g.save(); if (b) { g.beginPath(); g.rect(0, 0, w, hh); g.rect(X(b.x), Y(b.y), b.side * z, b.side * z); g.clip('evenodd'); } put(a); g.restore(); if (b) put(b); } if (heat.turf) { g.globalAlpha = .28; put(heat.turf); g.globalAlpha = 1; } }
    const zone = m.zone(t);
    if (zone) {
      g.beginPath(); g.rect(0, 0, w, hh); g.moveTo(X(zone.b.x) + Math.max(0, zone.b.r) * z, Y(zone.b.y)); g.arc(X(zone.b.x), Y(zone.b.y), Math.max(0, zone.b.r) * z, 0, -7, true); g.fillStyle = 'rgb(29 73 255 / .4)'; g.fill();
      ring(zone.b, zone.b.r); g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke();
      if (zone.w) { ring(zone.w, zone.w.r); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      if (zone.red) { ring(zone.red, zone.red.r); g.fillStyle = 'rgb(230 60 40 / .25)'; g.fill(); }
    }
    const text = (s, x, y, color, size = 13, align = 'center') => { g.font = `600 ${size}px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif`; g.textAlign = align; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgb(15 26 29 / .9)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); };
    // 이름표: 팀 색 바탕에 번호·이름·체력. 겹치면 우리 팀은 위로 올리고, 적은 생략한다(크게 보면 나온다)
    const boxes = [], free = (b) => !boxes.some((o) => b[0] < o[1] && b[1] > o[0] && b[2] < o[3] && b[3] > o[2]);
    const plate = (i, x, y, color, hp, down, must) => {
      g.font = "600 13.5px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; const s = `${m.team[i]} ${m.name(i)}`, W = Math.max(58, g.measureText(s).width + 12), H = 22, tip = y; y -= H + 6;
      const b = () => [x - W / 2 - 1, x + W / 2 + 1, y - 1, y + H + 1];
      if (!free(b()) && !must) return;
      for (let k = 0; k < 8 && !free(b()); k++) y -= H + 3;
      boxes.push(b());
      g.save(); g.shadowColor = 'rgb(0 0 0 / .75)'; g.shadowBlur = 5; g.shadowOffsetY = 1; g.fillStyle = color; g.fillRect(x - W / 2, y, W, H); g.restore(); g.strokeStyle = 'rgb(9 13 20 / .9)'; g.lineWidth = 1.5; g.strokeRect(x - W / 2, y, W, H); g.globalAlpha = 0.94; g.fillStyle = color; g.fillRect(x - W / 2, y, W, H); g.beginPath(); g.moveTo(x - 4, y + H); g.lineTo(x + 4, y + H); g.lineTo(x, Math.max(y + H + 5, tip)); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#111820'; g.textAlign = 'left'; g.fillText(s, x - W / 2 + 6, y + 13.5);
      g.fillStyle = 'rgb(9 13 20 / .55)'; g.fillRect(x - W / 2 + 3, y + H - 5, W - 6, 3); g.fillStyle = down ? '#d3170a' : '#fff'; g.fillRect(x - W / 2 + 3, y + H - 5, (W - 6) * (down ? 1 : Math.max(0, hp) / 100), 3);
    };
    for (const [k, l] of this.drops) for (const [at, x, y, end] of l) if (at <= t && t < end) supply(g, X(x), Y(y), k);
    if (this.show.dead) for (const k of m.kills) if (k[0] <= t) { const p = m.pos(k[3], k[0] - 1); if (!p) continue; const x = X(p.x), y = Y(p.y); g.strokeStyle = this.color(k[3]); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
    const after = [];
    // 전체 경로: 고른 사람이 우리 팀이면 그 사람만. 동그라미는 교전, P는 그 페이즈 서클이 나온 때
    if (this.show.route) {
      g.lineJoin = 'round';
      for (const i of this.mates.includes(this.pick) ? [this.pick] : this.mates) for (const l of this.path(i)) { g.beginPath(); l.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(q.x), Y(q.y))); g.strokeStyle = this.color(i); g.globalAlpha = 0.85; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
      const tag = (p, s, color) => { const x = X(p.x), y = Y(p.y), b = [x - 20, x + 20, y - 22, y - 6]; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = color; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 1.5; g.stroke(); after.push(() => { if (free(b)) { boxes.push(b); text(s, x, y - 9, color); } }); };
      for (const f of this.fights) if (!f.small) tag(f.at, clock(f.t0), C.foe);
      for (const c of m.circles) { const l = this.mates.filter((i) => m.alive(i, c.t) && m.landed[i] <= c.t), p = l.length && m.center(l, c.t); if (p) tag(p, `P${c.n}`, '#ffffff'); }
    }
    if (this.show.trail) for (const i of [...this.mates, ...(this.pick !== null && !this.mates.includes(this.pick) ? [this.pick] : [])]) {
      const tr = m.tracks[i], from = Math.max(upto(tr, t - 900, (q) => q.t), 0), to = upto(tr, t, (q) => q.t);
      if (to < 1) continue;
      g.beginPath(); for (let k = from; k <= to; k++) g[k === from ? 'moveTo' : 'lineTo'](X(tr[k].x), Y(tr[k].y));
      const now = m.pos(i, t); g.lineTo(X(now.x), Y(now.y)); g.strokeStyle = this.color(i); g.globalAlpha = 0.75; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    }
    if (this.show.shot) {
      const span = Math.max(8, this.playing ? this.rate * 3 : 10);
      for (let k = upto(m.shots, t, (s) => s[0]); k >= 0 && m.shots[k][0] > t - span; k--) { const p = m.pos(m.shots[k][1], m.shots[k][0]); if (!p) continue; g.beginPath(); g.arc(X(p.x), Y(p.y), 13, 0, 7); g.strokeStyle = 'rgb(255 255 255 / .55)'; g.lineWidth = 1.5; g.stroke(); }
      for (let k = upto(m.dmg, t, (s) => s[0]); k >= 0 && m.dmg[k][0] > t - span; k--) { const [at, a, v] = m.dmg[k]; if (!m.foe(a, v)) continue; const p = m.pos(a, at), q = m.pos(v, at); g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(q.x), Y(q.y)); g.strokeStyle = this.color(a); g.lineWidth = this.mates.includes(a) || this.mates.includes(v) ? 2.5 : 1.5; g.stroke(); }
    }
    if (this.show.nade) for (let k = upto(m.throws, t, (s) => s[0]); k >= 0 && m.throws[k][0] > t - SMOKE; k--) {
      const [at, who, item, bt, bx, by, end] = m.throws[k], id = m.strings[item], p = m.pos(who, at), span = Math.max(20, this.playing ? this.rate * 5 : 20), smoke = /Smoke/.test(id);
      if (!p || (z <= 0.25 && !this.mates.includes(who)) || t > (bt ? end + span : at + (smoke ? SMOKE : 40))) continue;
      const x = X(p.x), y = Y(p.y), u = X(bx), v = Y(by), color = /Molotov/.test(id) ? '#ff9a3c' : /Bluezone/.test(id) ? C.blue : '#ff5340';
      if (bt) { // 던진 곳 → 터진 곳(다친 사람 자리로 어림)
        const far = Math.min(1, (t - at) / Math.max(1, bt - at)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (u - x) * far, y + (v - y) * far); g.setLineDash([6, 5]); g.strokeStyle = color; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        if (t >= bt) { g.beginPath(); g.arc(u, v, Math.max(12, /Molotov/.test(id) ? 0 : 10 * z), 0, 7); g.fillStyle = `${color}40`; g.fill(); g.stroke(); }
        after.push(() => this.badge(g, id, x + (u - x) * far, y + (v - y) * far));
      } else after.push(() => this.badge(g, id, x + 16, y + 18, smoke ? 1 - (t - at) / SMOKE : null));
    }
    // 팀 대형: 축구 중계의 라인처럼 살아 있는 팀원을 가까운 사람끼리 모두 이어지게 잇고 둘레 안을 옅게 칠한다. 매 프레임 지금 자리로 그려 함께 움직인다. 100m가 넘게 벌어진 선은 빨간 점선과 거리로 보인다
    if (this.show.line) {
      const l = this.mates.flatMap((i) => (m.alive(i, t) && m.pos(i, t)) || []), cx = l.reduce((v, p) => v + p.x, 0) / l.length, cy = l.reduce((v, p) => v + p.y, 0) / l.length, ring = l.map((p) => ({ x: X(p.x), y: Y(p.y), p, a: Math.atan2(p.y - cy, p.x - cx) })).sort((a, b) => a.a - b.a);
      if (ring.length > 2) { g.beginPath(); ring.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](q.x, q.y)); g.closePath(); g.fillStyle = `${C.ours}2e`; g.fill(); }
      for (const on = ring.slice(0, 1), rest = ring.slice(1); rest.length;) { // 이어진 사람과 가장 가까운 사람부터 하나씩 잇는다
        const { a, b, gap } = on.flatMap((a) => rest.map((b) => ({ a, b, gap: Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) }))).reduce((v, q) => (q.gap < v.gap ? q : v)); on.push(b); rest.splice(rest.indexOf(b), 1);
        const far = gap > 100; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = '#14201f'; g.lineWidth = 6; g.stroke(); g.setLineDash(far ? [9, 6] : []); g.strokeStyle = far ? '#ff5340' : C.ours; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
        if (far) after.push(() => text(m1(gap), (a.x + b.x) / 2, (a.y + b.y) / 2 + 4, '#fff', 13));
      }
    }
    const order = m.players.map((_, i) => i).sort((a, b) => this.mates.includes(a) - this.mates.includes(b));
    for (const i of order) {
      const pl = m.players[i];
      if (!m.alive(i, t)) continue;
      const p = m.pos(i, t); if (!p) continue;
      const x = X(p.x), y = Y(p.y); if (x < -40 || y < -40 || x > w + 40 || y > hh + 40) continue;
      const mine = this.mates.includes(i), down = m.down(i, t), ride = down ? null : m.ride(i, t), r = ride ? 14 : mine ? 8 : 7, color = this.color(i);
      if (ride) vehicle(g, ride, x, y, color);
      else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = down ? 'rgb(15 26 29 / .85)' : color; g.fill(); g.strokeStyle = down ? color : '#14201f'; g.lineWidth = down ? 2.5 : 1.5; g.stroke(); }
      if (ride && p.hp < 100) { g.fillStyle = '#14201f'; g.fillRect(x - 13, y + 9, 26, 5); g.fillStyle = p.hp < 40 ? '#ff5340' : '#fff'; g.fillRect(x - 12, y + 10, 24 * p.hp / 100, 3); }
      else if (!down && p.hp < 100) { g.beginPath(); g.arc(x, y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.hp / 100); g.strokeStyle = p.hp < 40 ? '#ff5340' : '#fff'; g.lineWidth = 2; g.stroke(); }
      if (i === this.pick) { g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      if (ride) text(m.team[i], x + 17, y + 4, color, 12, 'left');
      else if (!mine || z < 0.25) { g.font = "700 11px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; g.textAlign = 'center'; g.fillStyle = down ? color : '#1d2420'; g.fillText(m.team[i], x, y + 4); }
      if (this.show.name && (mine || z > 0.55 || i === this.pick)) after[mine || i === this.pick ? 'unshift' : 'push'](() => plate(i, x, y - (ride ? 13 : 10), color, p.hp, down, mine || i === this.pick));
    }
    for (const f of after) f();
    // 팀마다 승리 확률. 겹치면 우리 팀부터, 확률이 높은 팀부터 남긴다
    if (this.stand && heat?.here) { // 마우스는 화면의 자리(px)라 지도가 움직여도 커서를 따라가고, 손가락으로 누른 곳은 지도에 붙는다
      const p = this.stand, on = p.px === undefined, u = on ? X(p.x) : p.px, v = on ? Y(p.y) : p.py, s = heat.here({ x: (u - w / 2) / z + cam.x, y: (v - hh / 2) / z + cam.y });
      if (on) { g.beginPath(); g.arc(u, v, 6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 2; g.stroke(); }
      if (s) { g.font = "600 16px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; const W = g.measureText(s).width / 2 + 6, c = Math.max(W, Math.min(w - W, u)); text(s, c, v - 14, '#fff', 16); boxes.push([c - W, c + W, v - 30, v - 8]); }
    }
    const tags = []; for (const [, q] of heat?.moves ?? []) boxes.push([X(q.x) - 9, X(q.x) + 9, Y(q.y) - 9, Y(q.y) + 9]);
    for (const [p, q] of heat?.moves ?? []) { // 이렇게 섰다면: 지금 자리에서 더 나은 자리로
      const a = X(p.x), b = Y(p.y), c = X(q.x), e = Y(q.y), turn = Math.atan2(e - b, c - a), tip = (d, w) => [c - d * Math.cos(turn) - w * Math.sin(turn), e - d * Math.sin(turn) + w * Math.cos(turn)];
      for (const [color, wide] of [['#14201f', 5], ['#fff', 2.5]]) { g.strokeStyle = g.fillStyle = color; g.lineWidth = wide; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(a, b); g.lineTo(...tip(18, 0)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(c, e, 8, 0, 7); g.stroke(); g.beginPath(); g.moveTo(...tip(9, 0)); g.lineTo(...tip(20, 6)); g.lineTo(...tip(20, -6)); g.closePath(); if (wide > 3) g.stroke(); g.fill(); }
      g.font = "600 13px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; const s = `${m.name(q.i)} 추천`, W = g.measureText(s).width / 2 + 4, spots = [[c, e + 26], [c + W + 12, e + 5], [c - W - 12, e + 5], [c, e - 16], [c, e + 43]], box = ([u, v]) => [u - W, u + W, v - 13, v + 4], at = spots.find((q) => free(box(q))) ?? spots[0]; boxes.push(box(at)); tags.push(() => text(s, ...at, '#fff', 13));
    }
    for (const f of tags) f();
    if (heat) for (const x of [...heat.teams].sort((a, b) => (b === my) - (a === my) || b.win - a.win)) { const s = `${x === my ? '승리 ' : ''}${pct(x.win)}`, u = X(x.x), v = Y(x.y) + 27, b = [u - 20, u + 20, v - 13, v + 4]; if (x !== my && !free(b)) continue; boxes.push(b); text(s, u, v, x === my ? C.ours : '#fff', x === my ? 16 : 13); }
    for (const p of this.draw) { g.beginPath(); for (let k = 0; k < p.length; k += 2) g[k ? 'lineTo' : 'moveTo'](X(p[k]), Y(p[k + 1])); g.strokeStyle = C.ours; g.lineWidth = 3.5; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
    if (this.rule) { const [a, b] = this.rule; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); text(m1(Math.hypot(a.x - b.x, a.y - b.y)), X(b.x), Y(b.y) - 12, '#fff', 15); }
    const unit = [50, 100, 200, 500, 1000, 2000].find((u) => u * z > 60) ?? 2000; const bx = Math.min(w, this.tools.offsetLeft + this.tools.offsetWidth) - 4, by = this.tools.offsetTop - (innerWidth > 760 ? 14 : 10); g.fillStyle = '#fff'; g.fillRect(bx - unit * z, by, unit * z, 3); text(unit >= 1000 ? `${unit / 1000}km` : `${unit}m`, bx, by - 6, '#fff', 12, 'right');
  }
  // ── 시간 막대: 위는 준 피해, 아래는 받은 피해 ──
  drawTime() {
    const { m, tl } = this, g = tl.getContext('2d'), d = this.dpr, w = tl.width / d, hh = tl.height / d, X = (t) => t / m.end * w, mid = 20 + (hh - 34) / 2, half = (hh - 34) / 2;
    if (this.wave?.team !== this.team) {
      const n = 240, up = new Float32Array(n), dn = new Float32Array(n);
      for (const f of this.fights) for (const e of f.ev) if (e.k === 'hit') (this.mates.includes(e.a) ? up : dn)[Math.min(n - 1, Math.floor(e.t / m.end * n))] += e.n;
      const ends = m.teams.map((x) => Math.max(...x.members.map((i) => m.lives[i].at(-1)[1]))).sort((a, b) => a - b);
      this.wave = { team: this.team, n, up, dn, top: Math.max(100, ...up, ...dn), ends };
    }
    // 재생하는 동안 바뀌지 않는 것은 따로 한 번만 그려 둔다
    const key = [this.team, this.fight && this.fights.indexOf(this.fight), tl.width, tl.height, d].join();
    if (this.base?.key !== key) { const cv = this.base ??= document.createElement('canvas'); cv.key = key; cv.width = tl.width; cv.height = tl.height; if (cv.width && cv.height) this.drawBase(cv.getContext('2d'), { d, w, hh, X, mid, half }); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tl.width, tl.height); if (tl.width && tl.height) g.drawImage(this.base, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
    if (this.over != null) { const x = X(this.over); g.fillStyle = 'rgb(255 255 255 / .6)'; g.fillRect(x, 0, 1, hh); g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 6); g.fill(); }
    g.fillStyle = '#fff'; g.fillRect(X(this.t) - 1, 0, 2, hh);
  }
  drawBase(g, { d, w, hh, X, mid, half }) {
    const { m } = this, { n, up, dn, top, ends } = this.wave; g.setTransform(d, 0, 0, d, 0, 0);
    // 남은 팀 수(뒤 배경 계단)
    g.beginPath(); g.moveTo(0, hh); let left = ends.length; g.lineTo(0, 20); for (const e of ends) { const y = (k) => hh - (hh - 20) * k / ends.length; g.lineTo(X(e), y(left)); left--; g.lineTo(X(e), y(left)); } g.lineTo(w, hh); g.fillStyle = 'rgb(255 255 255 / .08)'; g.fill();
    g.font = "500 12.5px 'UI Sans', 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; g.textAlign = 'left';
    for (const c of m.circles) { const a = X(c.from ?? c.t), b = X(c.to ?? m.end); g.fillStyle = '#1d49ff'; if (c.from !== null) g.fillRect(a, 2, b - a, 14); g.fillStyle = '#fff'; g.fillRect(X(c.t), 2, 1.5, 14); g.fillText(c.n, X(c.t) + 5, 13); }
    for (const f of this.fights) if (!f.small) { g.fillStyle = `rgb(${f.result === '승' ? '127 220 156' : f.result === '패' ? '255 129 99' : '255 255 255'} / ${f === this.fight ? 0.34 : 0.14})`; g.fillRect(X(f.t0) - 2, 20, Math.max(4, X(f.t1) - X(f.t0) + 4), hh - 34); }
    g.fillStyle = 'rgb(255 255 255 / .3)'; g.fillRect(0, mid, w, 1);
    for (let i = 0; i < n; i++) { const x = i / n * w, bw = Math.max(1, w / n - 1); if (up[i]) { g.fillStyle = C.ours; const v = Math.max(2, Math.sqrt(up[i] / top) * half); g.fillRect(x, mid - v, bw, v); } if (dn[i]) { g.fillStyle = C.foe; const v = Math.max(2, Math.sqrt(dn[i] / top) * half); g.fillRect(x, mid + 1, bw, v); } }
    for (const k of m.kills) if (this.mates.includes(k[3])) { const x = X(k[0]), y = hh - 7; g.strokeStyle = C.foe; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 3.5, y - 3.5); g.lineTo(x + 3.5, y + 3.5); g.moveTo(x + 3.5, y - 3.5); g.lineTo(x - 3.5, y + 3.5); g.stroke(); }
  }
  // now: 누른 것에 바로 답할 때. 아니면 줄마다 일(jobs)로 나눈다
  drawTeams(now) {
    const { m, t } = this, ph = m.phase(t), state = (i) => (!m.alive(i, t) ? '.dead' : m.down(i, t) ? '.down' : '');
    this.phase.hidden = !ph; if (ph) { this.phase.classList.toggle('move', ph.move); this.phase.replaceChildren(`페이즈 ${ph.n} `, h('b', {}, ph.left === null ? '' : clock(ph.left))); this.phase.title = ph.move ? '자기장이 멈출 때까지' : '자기장이 움직일 때까지'; }
    const hp = (i) => (!m.alive(i, t) ? 0 : m.down(i, t) ? 100 : Math.max(0, m.pos(i, t)?.hp ?? 0)), live = (l) => l.filter((i) => m.alive(i, t)).length, all = m.tally(t), kad = (l) => ['k', 'a', 'd'].map((c) => h('span', {}, all[l[0]][c] === null ? '-' : l.reduce((n, i) => n + all[i][c], 0)));
    this.liveTeams.textContent = m.teams.filter((x) => live(x.members)).length; this.livePlayers.textContent = live(m.players.map((_, i) => i));
    const rows = m.standings(t), order = rows.map((x) => x.id).join(), moved = this.order && this.order !== order && !calm.matches, was = moved && rows.map((x) => this.rows.get(x.id).getBoundingClientRect().top);
    // 재생하다가 막 탈락한 팀에만 ELIMINATED를 띄운다(시간을 건너뛴 것은 빼고)
    const near = this.playing && t >= this.seenAt && t - this.seenAt < 50 && !calm.matches, clockNow = performance.now(); this.seenAt = t;
    for (const x of rows) {
      const out = x.out && !live(x.members);
      if (out && near && !this.outs.has(x.id)) this.fell.set(x.id, clockNow);
      if (!out || clockNow - this.fell.get(x.id) > 2000) this.fell.delete(x.id);
      this.outs[out ? 'add' : 'delete'](x.id);
    }
    // 팀마다 줄을 그대로 두고 차례(order)만 바꾼다. 팀을 누르면 그 팀으로 바꾸고 선수를 펼친다. 펼친 팀을 다시 누르면 접는다
    rows.forEach((x, n) => {
      const on = live(x.members), css = `${on ? '' : '.out'}${x.id === this.team ? '.me' : ''}`, style = `--c:${this.color(x.members[0])}`, open = this.open === x.id, name = m.teamName(x.id, this.clans);
      let row = this.rows.get(x.id); if (!row) { this.rows.set(x.id, row = h('.tw')); this.teamsEl.append(row); }
      const key = [n, css, open, name, x.out, x.pts, this.fell.has(x.id), ...x.members.flatMap((i) => [state(i), hp(i), this.pick === i, ...Object.values(all[i])])].join(); row.style.order = n; if (row.key === key) return void this.jobs.delete(row); // 달라진 줄만 고친다
      const fill = () => { row.key = key; row.classList.toggle('over', n > 7);
      redraw(row, [h(`button.tm${css}`, { style, title: `${name}${x.out ? ` ${x.rank}위` : ''}: ${x.members.map((i) => m.name(i)).join(', ')}`, 'aria-expanded': open, onclick: () => { this.open = open ? null : x.id; if (open || x.id === this.team) this.drawTeams(true); else this.choice(x.id); } },
        h('span', {}, n + 1), h('span.who', {}, h('i', {}, x.id), x.id === this.ours && '★ ', tags(...x.members.map((i) => m.players[i].a)).find(Boolean), name), h('span.pips', { role: 'img', 'aria-label': on ? x.members.map((i) => (!m.alive(i, t) ? '사망' : m.down(i, t) ? '기절' : `체력 ${hp(i)}`)).join(', ') : '탈락' }, on > 0 && x.members.map((i) => h(`i${state(i)}`, { style: `--h:${hp(i)}%` }))), h('span', {}, x.pts), kad(x.members),
        this.fell.has(x.id) && h('span.elim', { 'aria-hidden': 'true' }, h('b'), [...'ELIMINATED'].map((c, i) => h('i', { style: `--d:${BLINK[i]}` }, c)), h('b'))),
      ...(open ? x.members : []).map((i) => h(`button.pl${css}${state(i)}`, { style, disabled: !m.alive(i, t), 'aria-pressed': this.pick === i, onclick: () => { const p = m.pos(i, this.t); this.pick = i; this.setFollow(false); this.look(p.x, p.y, Math.max(this.cam.z, 0.4)); this.drawTeams(true); this.drawSquad(); this.drawCard(); } },
        h('span', {}, tags(m.players[i].a), m.name(i)), h('.life', {}, h('.hp', {}, h('i', { style: `width:${hp(i)}%` })), h('b', {}, !m.alive(i, t) ? '사망' : m.down(i, t) ? '기절' : hp(i))), h('span'), kad([i])))]); };
      if (now) { this.jobs.delete(row); fill(); } else this.jobs.set(row, fill);
    });
    this.order = order;
    // 자리가 바뀐 팀은 있던 곳에서 미끄러져 온다
    if (moved) {
      const els = rows.map((x) => this.rows.get(x.id)); for (const el of els) for (const a of el.getAnimations()) a.cancel();
      const at = els.map((el) => el.getBoundingClientRect().top); // 재는 것과 고치는 것을 섞으면 줄마다 화면을 다시 배치한다
      els.forEach((el, n) => { const d = was[n] - at[n]; if (d) el.animate([{ transform: `translateY(${d / this.scale}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2, .7, .2, 1)' }); });
    }
  }
  // 교전 중이면 보고 있는 팀과 상대 팀(많이 싸운 두 팀까지)의 체력과 그때까지 준 딜
  drawVs() {
    const { m, t } = this, f = this.fights.find((x) => !x.small && t >= x.t0 && t <= x.t1 + 50), hit = f ? f.ev.filter((e) => e.k === 'hit' && e.t <= t) : [];
    const card = (id, dealt) => { const l = m.teams.find((x) => x.id === id).members; return h('.vt', { style: `--c:${this.color(l[0])}` }, h('b', {}, h('i', {}, id), m.teamName(id, this.clans)), h('span', {}, l.map((i) => { const on = m.alive(i, t), down = on && m.down(i, t), hp = on ? m.pos(i, t)?.hp ?? 0 : 0; return h(`i${!on ? '.dead' : down ? '.down' : ''}`, { style: `--h:${hp}%`, role: 'img', 'aria-label': `${m.name(i)} ${!on ? '사망' : down ? '기절' : `체력 ${hp}`}` }); })), h('em', { title: '교전 딜량' }, h('small', {}, '딜'), Math.round(dealt))); }, sum = (ok) => hit.filter(ok).reduce((a, e) => a + e.n, 0);
    redraw(this.vs, f ? [card(this.team, sum((e) => this.mates.includes(e.a))), ...f.foes.filter((o) => o.first <= t).slice(0, 2).map((o) => card(o.team, sum((e) => m.team[e.a] === o.team)))] : []);
  }
  // 보고 있는 팀의 체력 막대. 누르면 그 선수를 고른다
  drawSquad() {
    const { m, t } = this;
    redraw(this.squad, this.mates.map((i) => {
      const alive = m.alive(i, t), down = alive && m.down(i, t), hp = alive ? Math.max(0, m.pos(i, t)?.hp ?? 0) : 0, state = !alive ? '사망' : down ? '기절' : hp, boost = Math.round(m.boost(i, t));
      return h(`button${alive ? '' : '.dead'}${down ? '.down' : ''}${hp < 40 ? '.low' : ''}`, { 'aria-label': `${m.name(i)} ${alive && !down ? `체력 ${hp}, 도핑 ${boost}` : state}`, 'aria-pressed': this.pick === i, disabled: !alive, onclick: () => { this.pick = this.pick === i ? null : i; this.drawSquad(); this.drawCard(); this.paint(); } }, h('span', {}, m.name(i)), h('.boost', {}, h('i', { style: `width:${boost}%` })), h('.hp', {}, h('i', { style: `width:${down ? 100 : hp}%` })), h('b', {}, state));
    }));
  }
  // 지도 위 투척물 그림. left: 남은 시간(0~1)
  badge(g, id, x, y, left = null) {
    const pic = this.pics[id] ??= Object.assign(new Image(), { onload: () => this.paint(), src: `icons/${id}.webp` });
    g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#c3ceca'; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 1.5; g.stroke();
    if (pic.naturalWidth) g.drawImage(pic, x - 9, y - 9, 18, 18);
    if (left !== null) { g.beginPath(); g.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
  }
  drawCard() {
    const { m, t, pick: i } = this;
    this.card.hidden = i === null || !m.alive(i, t);
    if (this.card.hidden) return;
    const p = m.pos(i, t), l = loadout(m, i, t), near = m.mate(i, t);
    redraw(this.card, [h('h3', {}, h('span', { style: `color:${this.color(i)}` }, tags(m.players[i].a), m.name(i)), h('span', {}, m.down(i, t) ? '기절' : `HP ${p.hp}`)), l.guns.map((g) => h('.gun', {}, h('b', {}, g.name), icon(g), g.parts.length > 0 && h('.parts.more', {}, g.parts.map((x) => h('span', { title: x.name, 'aria-label': x.name }, icon(x)))))), !l.guns.length && h('p.dim', {}, '무기 없음'),
      [['방어구', l.gear, (x) => x.id.match(/_Lv(\d)/)?.[1]], ['의료', l.heal, (x) => x.n], ['투척', l.nade, (x) => x.n]].map(([k, list, n]) => list.length > 0 && h('.kit.more', {}, h('b', {}, k), list.map((x) => h('span', { title: x.name, 'aria-label': `${x.name} ${n(x) ?? ''}` }, icon(x), n(x))))), h('p', {}, near === null ? '솔로' : `팀원 ${m1(near)}`), this.pick !== null && !this.mates.includes(i) && h('p', {}, h('button.btn', { onclick: () => this.choice(m.team[i]) }, '팀 전환'))].flat().filter(Boolean));
  }
  // ── 오른쪽 ──
  // 타임라인과 교전 탭은 한 번 더 누르면 선택한 팀만·전체를 오가고(탭 색으로 보인다), 다른 탭은 창을 접는다
  side() { this.heads(); this.put(run(this.fill())); }
  // 무거운 계산과 줄은 조금씩 만들어 두었다가, 지도를 그리지 않는 프레임(jobs)에 한 번에 붙인다. 그동안은 있던 내용이 보인다. up: 새 내용을 띄운다
  async ease(up) {
    this.heads(); const turn = this.easing = {}; await breathe(); const kids = await paced(this.fill(), () => this.easing === turn && !this.live.signal.aborted);
    // 팀만 바꾸면 타임라인은 거의 같은 줄이다. 새로 붙이지 않고 달라진 줄만 프레임마다 조금씩 고친다
    // 처음 열 때는 빈 목록에 안 보이게 채웠다가 한 번에 보인다
    const made = kids?.[0].matches?.('.scenes'); if (made && !this.pane.firstChild) this.put([h('.scenes', { style: 'opacity: 0' })]);
    const list = this.pane.querySelector('.scenes'), rows = made && list && this.pane.classList.contains('only') === !!this.only && merge(list, [...kids[0].children]);
    // 처음 채울 때는 지금 줄이 들어오는 대로 그 자리로 옮겨 둔다. 다 채우고 옮기면 새로 보이는 줄을 한꺼번에 배치한다
    const first = rows && !list.firstChild ? [...kids[0].children].findLastIndex((x) => Number(x.dataset.t) <= this.t + 31) + 1 : 0;
    if (rows) { const step = () => this.jobs.set('side', () => { if (!rows.next().done) { const n = first ? list.childElementCount - first : -1; if (!n) this.track(); if (n >= 0 && n < 40 && n % Math.round(this.slice * 7) === 0) this.until = 0; return step(); } // 보이는 줄은 붙인 뒤의 배치가 더 오래 걸려, 프레임마다 몇 줄씩만
      this.track(); this.reveal(true); if (list.style.opacity) this.jobs.set('side', () => { list.style.opacity = ''; }); }); step(); this.tick(); return; }
    if (kids) { this.jobs.set('side', () => { this.put(kids); if (up) rise([...this.pane.children]); }); this.tick(); }
  }
  // 앱은 최근 매치의 버릇을 PC에 쌓인 상세 전적에서 뽑는다. 교전이나 선수 탭을 처음 열 때 시작하고, 끝나면 그 칸만 채운다
  learn() {
    if (!FIND || this.learning) return; this.learning = true;
    FIND.habits(this.m, FIND.who()?.id, this.live.signal).then((l) => { if (!this.live.signal.aborted) { this.habits = l; this.told?.(); } }).catch(console.error);
  }
  * fill() {
    const { m, tab, team } = this; this.told = null; if (tab === '교전' || tab === '선수') this.learn();
    if (tab === '타임라인') return yield* this.scenes();
    if (tab === '교전') { this.every ??= yield* brawls(m, team, this.fights); return this.fight ? this.oneFight(this.fight) : yield* this.allFights(); }
    if (tab === '운영') { this.ahead ??= yield* outlook(m, team, this.land); yield; return this.zones(); }
    if (tab === '선수') { const l = []; if (!this.stats) for (const i of this.mates) { l.push(person(m, i)); yield; } this.stats ??= l; return this.people(); }
    return this.video();
  }
  heads() {
    this.jobs.delete('side'); this.easing = null;
    const pair = (k) => k === '타임라인' || k === '교전';
    this.tabs.replaceChildren(...['타임라인', '교전', '운영', '선수', 'VOD'].map((k) => h(`button${this.only && pair(k) ? '.only' : ''}`, { role: 'tab', 'aria-label': pair(k) ? `${k}, ${this.only ? '선택한 팀만' : '모든 팀'}` : null, title: pair(k) && this.tab === k && !this.fight ? (this.only ? '전체 보기' : '선택한 팀만 보기') : null, 'aria-selected': this.tab === k, 'aria-expanded': this.tab === k ? !this.aside.classList.contains('shut') : null, onclick: () => { const again = this.tab === k && !this.fight, from = this.tab; if (again && pair(k)) this.only = !this.only; this.aside.classList.toggle('shut', again && !pair(k) && !this.aside.classList.contains('shut')); this.tab = k; this.fight = null; this.ease(from !== k || again); this.paint(); } }, k)));
    this.scope.hidden = !pair(this.tab) || !!this.fight; const own = this.team === this.ours ? '우리 팀만' : `${this.team}팀만`;
    if (this.scope.firstChild?.dataset.k !== `${own}${this.only}`) { const box = seg('보이는 팀', [[false, '모든 팀'], [true, own]], !!this.only, (v) => { if (v === !!this.only) return; this.only = v; box.dataset.k = `${own}${v}`; this.ease(true); this.paint(); }); box.dataset.k = `${own}${this.only}`; this.scope.replaceChildren(box); }
  }
  put(kids) {
    this.pane.classList.toggle('only', !!this.only); this.pane.replaceChildren(...kids.flat(9).filter(Boolean)); this.aside.classList.toggle('tall', !!this.pane.querySelector('.scenes'));
    this.pane.scrollTop = 0; this.nowRow = null; this.track();
  }
  track() { this.hold = 0; this.marks = [...this.pane.querySelectorAll('[data-t]')].map((el) => [Number(el.dataset.t), el]); this.mark(true); }
  mark(at) {
    const now = this.marks.findLast(([t]) => t <= this.t + 31)?.[1] ?? null, moved = now && now !== this.nowRow;
    if (now !== this.nowRow) { this.nowRow?.classList.remove('now'); now?.classList.add('now'); this.nowRow = now; }
    if (moved) this.reveal(at);
    const x = this.cursor?.el.isConnected ? this.cursor.x(this.t) : null; if (this.cursor) { this.cursor.el.setAttribute('visibility', x === null ? 'hidden' : 'visible'); if (x !== null) this.cursor.el.setAttribute('transform', `translate(${x})`); }
  }
  row(t, good, title, sub, go) { return h('button.row', { 'data-t': t, onclick: go ?? (() => this.seek(t - 30)) }, h('time', {}, clock(t)), h('span', {}, h(`b${good > 0 ? '.up' : good < 0 ? '.dn' : '.eq'}`, {}, title), h('small', {}, sub))); }
  // 지도를 그 교전에 맞춘다
  focus(f) { this.seek(f.t0 - 50); const c = { x: (f.at.x + f.foeAt.x) / 2, y: (f.at.y + f.foeAt.y) / 2 }; this.setFollow(false); this.look(c.x, c.y, Math.max(0.12, Math.min(2.5, Math.min(this.cv.clientWidth, this.cv.clientHeight) / (Math.max(f.dist, f.spread, 80) * 2.2)))); }
  goFight(f) { this.aside.classList.remove('shut'); this.tab = '교전'; this.fight = f; this.focus(f); this.ease(true); this.paint(); }
  // 무기 그림. 총 이름으로 아이템을 찾고, 없으면(화염·차량 등) 글자로
  gun(w) { const { m } = this; this.guns ??= new Map(m.strings.flatMap((s, i) => (/^Item_Weapon_/.test(s) ? [[m.names[i], s]] : []))); return h('span.w', {}, w && (this.guns.has(w) ? icon({ id: this.guns.get(w), name: w }) : h('i.word', {}, w))); }
  // 인게임 킬로그처럼 한 줄: 한 사람, 무기, 당한 사람. all: 모든 팀 목록이라 누르면 지도도 그 자리로 간다
  feed(x, all) {
    if (x.v === undefined) return this.row(x.t, x.good, x.text, x.sub);
    const who = (i) => h('span.n', { style: i === null ? null : `color:${this.color(i)}` }, i !== null && [h('b', {}, this.m.team[i]), tags(this.m.players[i]?.a), this.m.name(i)]);
    const go = () => { const v = this.m.pos(x.v, x.t), a = (x.a !== null && this.m.pos(x.a, x.t)) || v; if (all && v) this.focus({ t0: x.t + 20, at: a, foeAt: v, dist: Math.hypot(a.x - v.x, a.y - v.y), spread: 0 }); else this.seek(x.t - 30); };
    return h(`button.kf${x.good > 0 ? '.win' : x.good < 0 ? '.lose' : ''}${all && x.mine ? '.mine' : ''}${x.note ? '.noted' : ''}`, { 'data-t': x.t, title: [x.tag === '킬' ? x.text.replace(/킬$/, '바로 사망') : x.text, x.sub].filter(Boolean).join(', '), onclick: go }, h('time', {}, clock(x.t)), who(x.a), this.gun(x.w), who(x.v), h('em', {}, fate(x.tag), x.dist > 0 && h('small', {}, `${x.dist}m`)), x.note && h('small.note', {}, x.note));
  }
  // 교전 한 줄: 결과와 주고받은 딜
  duel(f, top, props, sub) {
    const mine = f.team === this.team, side = (k, v) => h(`span.${k}`, { style: `--w:${v / top}` }, h('b', {}, v));
    return h(`button.duel${mine ? `.mine.${WON[f.result]}` : ''}`, { 'data-t': f.t0, title: `딜 ${f.dealt} / 피격 ${f.taken}`, ...props }, h('time', {}, clock(f.t0)), h('strong', {}, mine && f.result), h('span.sc', {}, `${f.down}:${f.dead}`), side('gave', f.dealt), side('took', f.taken), sub && h('small', {}, sub));
  }
  // 모든 팀의 킬로그. 우리 팀이 낀 줄은 밝게, 우리 팀 자기장 딜도 함께
  * scenes() {
    const l = [...killfeed(this.m, this.team).filter((x) => !this.only || x.mine), ...this.mom.filter((x) => x.k === 'zone')].sort((a, b) => a.t - b.t), made = [];
    for (const x of l) { yield; made.push(this.feed(x, true)); }
    return [l.length ? h('.scenes', {}, made) : h('p', {}, '기록 없음')];
  }
  listed() { return this.only ? this.every.filter((f) => f.team === this.team) : this.every; }
  * allFights() {
    const list = this.listed(), most = Math.max(100, ...this.every.flatMap((x) => [x.dealt, x.taken])), duels = [], l = this.fights.filter((f) => !f.small), lost = l.flatMap((f) => f.lost), n = (r) => l.filter((f) => f.result === r).length, foes = exchange(this.fights), top = Math.max(1, ...foes.flatMap((x) => [x.dealt, x.taken]));
    const swap = h('.swap', {}, foes.map((x, i) => h(`.sw${i > 4 ? '.rest' : ''}`, { title: `기절 ${x.down}, 손실 ${x.lost}` }, this.teamName(x.team), h('span.gave', { style: `--w:${x.dealt / top}` }, h('b', {}, Math.round(x.dealt))), h('span.took', { style: `--w:${x.taken / top}` }, h('b', {}, Math.round(x.taken))))));
    for (const f of list) { yield; duels.push(this.duel(f, most, { onclick: () => this.goFight(f) }, [[f.team !== this.team && this.teamName(f.team), f.team !== this.team && ' vs ', this.teamName(f.foes[0].team), f.foes.length > 1 && ` 외 ${f.foes.length - 1}팀`], f.team === this.team && m1(f.dist), f.team === this.team && f.third.length > 0 && '어나더'].filter(Boolean).flatMap((x, i) => (i ? [', ', x] : x)))); }
    const around = h('.around'); (this.told = () => around.replaceChildren(...[this.flank()].flat(9).filter(Boolean)))();
    return [h('dl.facts', {}, [['승 / 무 / 패', `${n('승')} / ${n('무')} / ${n('패')}`], ['선타', pct(l.filter((f) => f.opened).length, l.length)], ['트레이드', pct(lost.filter((x) => x.trade !== null).length, lost.length), '10초 안에 되갚은 비율']].map(([k, v, title]) => h('div', { title }, h('dt', {}, k), h('dd', {}, v)))),
      duels, !list.length && h('p', {}, '교전 없음'),
      around, foes.length > 0 && [h('h3', {}, '팀별 딜 교환'), swap, foes.length > 5 && h('button.btn', { 'aria-expanded': false, onclick: (e) => { const on = swap.classList.toggle('all'); e.currentTarget.setAttribute('aria-expanded', on); e.currentTarget.textContent = on ? '접기' : `${foes.length}팀 모두 보기`; if (on) rise([...swap.querySelectorAll('.rest')]); } }, `${foes.length}팀 모두 보기`)]];
  }
  table(head, rows) { return h('.scroll', {}, h('table', {}, h('tr', {}, head.map((x) => h('th', {}, x))), rows.map((r) => h('tr', {}, r.map((v) => h('td', {}, v)))))); }
  teamName(id) { const { m } = this, l = m.teams.find((x) => x.id === id).members; return h('span', { title: l.map((i) => m.name(i)).join(', '), style: `color:${this.color(l[0])}` }, `${id}팀 ${m.name(l[0])}`); }
  // 우리 팀의 최근 판 버릇(봇이 모은 기록). 다른 팀을 보고 있으면 없음
  habit() { return this.habits.find((x) => x.accounts.some((a) => this.mates.some((i) => this.m.players[i].a === a))); }
  flank() {
    const f = this.habit()?.flank; if (!f?.n) return null;
    return [h('h3', {}, `양각 (최근 ${f.games}판)`), h('dl.facts', {}, [['양각 비율', `${pct(f.fights, f.n)} (${f.fights}/${f.n})`], ...(f.third + f.same ? [['교전 시작 후', sec(f.after)], ['거리', m1(f.dist)], ['어나더 / 같은 팀', `${f.third} / ${f.same}`]] : [])].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      f.by.length > 0 && h('p.dim', {}, f.by.map(([a, n]) => [this.m.players.find((p) => p.a === a)?.n, n]).filter(([x]) => x).map(([x, n]) => `${x} ${n}번`).join(', '))];
  }
  canAsk(i) { return !SAVED || !!(DESK.tier && SAVED.tickets?.[this.m.players[i].a]); }
  // 동 티어 비교(경쟁전만). 등록한 친구는 그 판을 시작할 때 점수로, 다른 사람은 티어를 조회한 뒤에
  versus() {
    const { m } = this; if (m.type !== 'competitive') return null;
    if (!this.level) { this.level = {}; api(`level/${m.id}`).then((r) => { this.level = r; if (!this.live.signal.aborted && this.tab === '선수') this.side(); }).catch(() => {}); }
    if (!this.level.base?.length) return null;
    const mine = (i) => this.level.mine?.[m.players[i].a], i = this.mates.includes(this.vsWho) ? this.vsWho : this.mates.find((x) => m.players[x].a === FIND?.who()?.id) ?? this.mates.find(mine) ?? this.mates[0], p = m.players[i], own = mine(i), rp = own?.s ?? this.rps.get(i);
    const head = [h('h3', {}, '동 티어 비교'), h('.chips', {}, this.mates.map((x) => h('button.btn', { 'aria-pressed': x === i ? 'true' : 'false', onclick: () => { this.vsWho = x; this.side(); } }, m.name(x))))];
    if (rp === undefined) return this.canAsk(i) ? [head, h('button.btn', { onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = '조회 중';
      const r = await api(`tier/${p.a}`).catch(() => ({ failed: true }));
      if (r.rounds) this.rps.set(i, r.rp); else toast(...(r.busy ? ['조회 한도, 1분 후 다시'] : r.failed !== undefined ? trouble('조회 실패', 6, r) : ['이번 시즌 경쟁전 기록 없음']));
      if (this.tab === '선수') this.side();
    } }, '티어 조회')] : null;
    const [tier, floor] = floorOf(rp), base = this.level.base.find((x) => x.mode === m.mode && x.floor === floor);
    if (!base) return [head, h('p.dim', {}, `${tier} 기록 없음`)];
    return [head, h('table.versus', {}, h('tr', {}, ['', '이번 판', ...(own ? [`최근 ${own.n}판`] : []), `${tier} ${base.n}판`].map((x) => h('th', {}, x))), METRICS.map(([k, f, low], n) => h('tr', {}, h('td', {}, k), [f(p), ...(own ? [own.avg[n]] : [])].map((v, c, l) => h('td', { class: c === l.length - 1 && ['foe', null, 'good'][versus(v, base.avg[n], low) + 1] }, metric(k, v))), h('td', {}, metric(k, base.avg[n]))))),
      base.n < 20 && h('p.dim', {}, '비교할 기록 적음')];
  }
  // 우리를 잡은 사람. 티어는 누를 때 봇이 배그에 물어본다(1분에 몇 번까지만 된다)
  foes() {
    const { m } = this, l = killers(m, this.team); if (!l.length) return null;
    const tier = (i) => { const s = this.tiers.get(i); return s ?? (!this.canAsk(i) ? '' : h('button.btn', { 'aria-label': `${m.name(i)} 시즌 티어 조회`, onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = '조회 중';
      const r = await api(`tier/${m.players[i].a}`).catch(() => ({ failed: true }));
      if (r.failed !== undefined || r.busy) { b.disabled = false; b.textContent = '티어 조회'; return toast(...(r.busy ? ['조회 한도, 1분 후 다시'] : trouble('조회 실패', 6, r))); }
      this.tiers.set(i, r.rounds ? `${r.tier} ${r.rp}점, ${r.rounds}판 ${r.wins}승, 평균 딜량 ${r.dmg}, KDA ${r.kda ?? '-'} (${MODES[r.mode] ?? r.mode})` : '이번 시즌 경쟁전 기록 없음'); b.replaceWith(this.tiers.get(i));
    } }, '티어 조회')); };
    return [h('h3', {}, '킬러 정보'), l.map((x) => h('.killer', {}, h('div', {}, h('a', { href: `https://op.gg/pubg/user/${encodeURIComponent(m.name(x.i))}`, target: '_blank', rel: 'noreferrer', style: `color:${this.color(x.i)}` }, m.tag(x.i)), tags(m.players[x.i].a), h('small', {}, `기절 ${x.knock}, 킬 ${x.kill}: ${[...x.how].join(', ')}`)), h('small.tier', {}, tier(x.i))))];
  }
  oneFight(f) {
    const { m } = this, mine = f.team === this.team, d = fightDetail(m, f.team, mine ? this.fights : fights(m, f.team, this.team), f), fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
    const all = this.listed(), at = all.indexOf(f), go = (d, text, label) => h('button.btn', { disabled: !all[at + d], 'aria-label': label, title: label, onclick: () => this.goFight(all[at + d]) }, text);
    return [h('.nav', {}, h('button.btn', { onclick: () => { this.fight = null; this.ease(); this.paint(); } }, '교전 목록'), h('span', {}, `${at + 1} / ${all.length}`), go(-1, '‹', '이전 교전'), go(1, '›', '다음 교전')), h('h2', {}, `${clock(f.t0)} `, h('span', { class: WON[f.result] }, `${mine ? `${f.result} ` : ''}${f.down}:${f.dead}`)), h('p.dim', {}, `${sec((f.t1 - f.t0) / 10)}, ${mine ? '' : `${m.tag(m.teams.find((x) => x.id === f.team).members[0])} `}vs ${f.foes.map((o) => m.tag(m.teams.find((x) => x.id === o.team).members[0])).join(', ')}`),
      h('dl.facts', {}, fact('기절 / 손실', `${f.down} / ${f.dead}`), fact('딜량', f.dealt), fact('피격', f.taken), fact('교전 거리', m1(f.dist)), fact('스플릿', m1(f.spread)), fact('고저차', `${f.high > 0 ? '+' : ''}${m1(f.high)}`)),
      f.notes.length > 0 && h('ul.says', {}, f.notes.map(([g, s]) => h(`li${g > 0 ? '.up' : '.dn'}`, {}, s))), h('h3', {}, '교전 흐름'), this.lanes(f),
      d.hits.length > 0 && [h('h3', {}, `피격 팀 ${d.hits.length}`), this.table(['팀', '시점', '방향', '거리', '피격'], d.hits.map((x) => [this.teamName(x.team), x.late ? `+${sec(x.late)}` : '먼저', x.dist < 5 ? '바로 옆' : x.dir, m1(x.dist), Math.round(x.taken)]))],
      h('h3', {}, '교전 로그'), f.log.map((x) => this.feed(x)),
      h('h3', {}, '소모'), h('p', {}, counts(d.used) || '없음'), h('h3', {}, '획득 (다른 팀 상자)'), h('p', {}, d.got ? counts(d.got) || '없음' : '기록 없음')];
  }
  // 교전 시간표: 팀마다 묶어 사람마다 한 줄. 막대 높이는 체력, 숫자는 그때 준 피해
  lanes(f) {
    const { m } = this, a = f.t0 - 50, b = f.t1 + 50, W = 360, L = 92, R = W - 4, X = (t) => L + (t - a) / (b - a) * (R - L), B = 14, kids = [], put = (tag, props, text) => { const el = svg(tag, props); if (text !== undefined) el.textContent = text; kids.push(el); };
    const groups = [[f.team, m.teams.find((x) => x.id === f.team).members.filter((i) => m.alive(i, f.t0))], ...f.foes.slice(0, 3).map((o) => [o.team, [...o.who]])];
    let y = 0;
    for (const [id, who] of groups) {
      put('text', { x: 0, y: y + 13, class: 'g' }, id === this.team ? `${id}팀 (우리)` : `${id}팀`); y += 18;
      for (const i of who) {
        const color = this.color(i), top = y + 12, name = m.name(i), step = (b - a) / 130, words = [];
        put('text', { x: 0, y: top + 11, style: `fill:${color}` }, name.length > 12 ? `${name.slice(0, 11)}…` : name);
        put('rect', { x: L, y: top, width: R - L, height: B, class: 'bg' });
        // 서 있는 동안: 칸 전체를 연한 팀 색으로 깔고 그 위에 체력만큼 진하게(기절 칸과 높이가 같아 보이게)
        for (const [s0, e0] of m.lives[i]) {
          const cuts = [[s0, s0], ...m.downs[i].filter(([s, e]) => e > s0 && s < e0), [e0, e0]];
          for (let n = 1; n < cuts.length; n++) {
            const s = Math.max(a, cuts[n - 1][1]), e = Math.min(b, cuts[n][0]); if (e <= s) continue;
            put('rect', { x: X(s), y: top, width: X(e) - X(s), height: B, fill: color, opacity: 0.25 });
            let d = `M${X(s)} ${top + B}`; for (let t = s; t < e; t += step) d += `V${top + B - Math.max(0, m.pos(i, t)?.hp ?? 0) / 100 * B}H${X(Math.min(e, t + step))}`;
            put('path', { d: `${d}V${top + B}z`, fill: color, opacity: 0.75 });
          }
        }
        for (const [s, e, , end] of m.downs[i]) if (e > a && s < b) {
          const x = X(Math.max(a, s)), to = X(Math.min(b, e));
          put('rect', { x, y: top, width: Math.max(2, to - x), height: B, class: 'dn' });
          if (to - x > 24) words.push([(x + to) / 2, '기절']);
          if (end === '부활' && e < b && R - to > 24) words.push([to + 13, '부활']);
        }
        for (const [, e] of m.lives[i]) if (e > a && e < b) words.push([Math.min(R - 11, X(e) + 12), '사망']);
        for (const [x, w] of words) put('text', { x, y: top + 11, class: 'w' }, w);
        // 준 피해: 글자가 겹칠 만큼 붙어 있으면 더해서 하나로
        const hits = [];
        for (const e of f.ev) if (e.k === 'hit' && e.a === i) { const x = X(e.t), h0 = hits.at(-1); if (h0 && x - h0.x < 24) h0.n += e.n; else hits.push({ x, n: e.n }); }
        for (const q of hits) { put('path', { d: `M${q.x - 3} ${top - 3}h6l-3 4z`, class: 'hit' }); put('text', { x: Math.max(L + 8, Math.min(R - 8, q.x)), y: top - 4, class: 'n' }, Math.round(q.n)); }
        y += 30;
      }
      y += 6;
    }
    const long = (b - a) / 10, unit = [5, 10, 20, 30, 60, 120].find((u) => long / u <= 6) ?? 300;
    for (let s = 0; s * 10 <= f.t1 - f.t0; s += unit) { const x = X(f.t0 + s * 10); put('path', { d: `M${x} 18V${y}`, class: 'ax' }); put('text', { x, y: y + 12, class: 'x' }, `${s}초`); }
    this.cursor = { el: svg('path', { d: `M0 14V${y}`, class: 'now' }), x: (t) => (t >= a && t <= b ? X(t) : null) };
    const out = svg('svg', { class: 'lanes', viewBox: `0 0 ${W} ${y + 16}`, role: 'img', 'aria-label': '교전 참가자별 시간표' }, svg('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 6, height: 6, fill: '#b3261a' }), svg('rect', { width: 2, height: 6, fill: '#e8604f' })), ...kids, this.cursor.el);
    // 누르거나 끌면 그 시점으로
    const go = (e) => { const r = out.getBoundingClientRect(); this.seek(a + Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width * W - L) / (R - L))) * (b - a)); };
    out.addEventListener('pointerdown', (e) => { if (e.button) return; if (e.pointerType === 'mouse') out.setPointerCapture(e.pointerId); go(e); });
    out.addEventListener('pointermove', (e) => { if (e.buttons & 1) go(e); });
    return out;
  }
  // 페이즈마다 서클 안 우리 자리와 진입 시각
  zones() {
    const p100 = (v) => `${Math.round(v * 100)}%`, basis = `공개 스쿼드 매치 ${GAMES}판 기준`;
    return [...this.rots.map((r) => {
      const o = this.ahead.find((x) => x.n === r.n);
      const c = this.m.circles[r.n - 1], late = r.last === null, dots = r.spots.filter((s) => s.team !== this.team && Math.hypot(s.x, s.y) < 1.35), me = r.spots.find((s) => s.team === this.team), k = me && Math.min(1, 1.35 / Math.hypot(me.x, me.y)), fact = (name, v, title, bad) => h('span', { title }, h('small', {}, name), h(`b${bad ? '.foe' : ''}`, {}, v));
      return h('button.zone', { 'data-t': r.t, onclick: () => { this.seek(r.t + 10); this.setFollow(false); this.look(c.x, c.y, Math.min(this.cv.clientWidth, this.cv.clientHeight) / (c.r * 3.2)); } },
        svg('svg', { viewBox: '-1.45 -1.45 2.9 2.9', role: 'img', 'aria-label': `서클 안 위치 ${r.place ?? '없음'}` }, svg('circle', { r: 1, class: 'c' }), ...dots.map((s) => svg('circle', { cx: s.x, cy: s.y, r: 0.07, class: 'o' })), ...(me ? [svg('circle', { cx: me.x * k, cy: me.y * k, r: 0.16, class: 'm' })] : [])),
        h('strong', {}, r.n), h('.fx', {}, fact('인서클', late ? '실패' : clock(r.last), '팀 전원 진입 시각', late), fact('여유', r.spare === null ? '-' : sec(r.spare), '전원 인서클부터 자기장 도착까지', r.spare !== null && r.spare < 15), fact('위치', r.place ?? '-', '자기장 도착 시점, 서클 중심 기준', r.place === '서클 밖'),
          fact('서클까지', r.gap > 0 ? m1(r.gap) : '안'), fact('출발', r.move ? `+${sec((r.move - r.t) / 10)}` : '-', '서클 공개 후 80m 이상 이동까지'), r.blue ? fact('자기장 딜', r.blue, '팀 합계', r.blue >= 20) : fact('주변 팀', r.near, '자기장 도착 시점, 300m 이내'),
          o && [fact('다음 원', p100(o.into / o.all), `다음 원이 나올 수 있는 ${o.all}가지 중 우리 자리가 드는 경우 ${o.into}가지`), fact('생존', p100(o.live), `다음 자기장까지 팀이 살아남을 확률. 페이즈, 자리, 남은 인원 기준, ${basis}`), fact('승리', p100(o.win), `치킨 확률. 남은 ${o.teams}팀의 자리, 인원, 체력, 킬, 지형을 견줌, ${basis}`)]));
    }), this.ahead.length > 0 && h('p.dim.basis', {}, `생존·승리 확률은 ${basis}. 생존은 지형과 적 위치를 반영 안 함`)];
  }
  people() {
    const { m } = this, s = this.stats, ps = (x) => m.players[x.i], same = (v) => v, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), shot = ammo(m, this.mates), body = h('.part');
    // [이름, 값, 적는 법, 1이면 큰 쪽·-1이면 작은 쪽을 밝게]
    const grid = (rows) => h('table.even', {}, h('tr', {}, h('th'), s.map((x) => h('th', { title: m.name(x.i), style: `color:${this.color(x.i)}` }, m.name(x.i)))), rows.map(([k, f, show = same, good]) => {
      const v = s.map(f), n = v.filter((x) => typeof x === 'number'), best = good && n.length > 1 && Math.min(...n) !== Math.max(...n) ? Math[good > 0 ? 'max' : 'min'](...n) : null;
      return h('tr', {}, h('td', {}, k), v.map((x) => h(`td${best !== null && x === best ? '.best' : ''}`, {}, typeof x === 'number' ? show(x) : '-')));
    })), rate = (a, b) => (b ? a / b : null), per = (v) => pct(v, 1);
    const parts = {
      전투: () => [this.versus(), grid([['딜량', (x) => x.dealt, same, 1], ['피격', (x) => x.taken, same, -1], ['킬', (x) => ps(x).k, same, 1], ['헤드샷 킬', (x) => ps(x).hs, same, 1], ['최장 킬', (x) => ps(x).lk, m1, 1], ['기절시킴', (x) => ps(x).kn, same, 1], ['기절당함', (x) => x.downs, same, -1], ['명중률', (x) => rate(x.hits, x.shots), per, 1], ['헤드샷', (x) => rate(x.head, x.hits), per, 1], ['투척 딜', (x) => x.utilDmg, same, 1]]), this.foes()],
      이동: () => [grid([['팀 간격', (x) => x.mate, m1], ['100m+ 이탈', (x) => x.apart, per], ['자기장 밖', (x) => x.blue, sec, -1], ['도보', (x) => ps(x).ft, km], ['차량', (x) => ps(x).rd, km]])],
      무기: () => {
        const x = s.find((y) => y.i === this.gunner) ?? s[0], top = Math.max(1, ...x.ranges.map((r) => r.dmg)), guns = x.guns.filter((g) => g.shots || g.hits);
        return [h('.chips', {}, s.map((y) => h('button.btn', { 'aria-pressed': y === x, onclick: () => { this.gunner = y.i; draw(); } }, m.name(y.i)))),
          guns.length > 0 && h('table.guns', {}, h('tr', {}, ['무기', '발사', '명중', '딜량', '기절'].map((k) => h('th', {}, k))), guns.map((g) => h('tr', {}, h('td', {}, h('span.g', {}, this.gun(g.name), g.name)), [g.shots, pct(g.hits, g.shots), Math.round(g.dmg), g.knocks].map((v, i) => h('td', { title: i === 1 ? `${g.hits}발` : null }, v))))), !guns.length && h('p', {}, '기록 없음'),
          x.hits > 0 && [h('h3', {}, '거리별 딜량'), x.ranges.map((r) => h('.rng', {}, h('span', {}, r.label), h('.bar', {}, h('i', { style: `width:${r.dmg / top * 100}%` })), h('b', {}, r.dmg)))],
          shot.length > 0 && [h('h3', {}, '탄종'), grid(shot.map((c) => [c.name, (y) => c.who[y.i]]))]];
      },
      소모품: () => [grid([['힐', (x) => x.heals], ['부스트', (x) => x.boosts], ['투척', (x) => sum(x.thrown)], ['주운 무기', (x) => ps(x).wp]]),
        this.habit()?.left.length > 0 && [h('h3', {}, `미사용 소모품 (최근 ${this.habit().games}판, 판당 평균)`), this.table(['물건', '남김', '씀', '남긴 판'], this.habit().left.map((x) => [h(`span${x.bad ? '.foe' : ''}`, {}, x.name), x.left, x.used, `${x.n}/${this.habit().games}`]))]],
    };
    const draw = () => body.replaceChildren(...parts[this.part]().flat(9).filter(Boolean)); draw(); this.told = () => { if (this.part === '소모품') draw(); };
    return [seg('선수 기록', Object.keys(parts).map((k) => [k, k]), this.part, (k) => { this.part = k; draw(); rise([...body.children]); }), body];
  }
  // ── 영상: 유튜브 링크나 내 컴퓨터의 파일(열기만 하고 올리지 않는다) ──
  // 싱크는 세 가지: 킬로그가 뜬 순간에 영상을 멈추고 그 사건 고르기 / 지금 장면끼리 맞추기 / 맞추기 모드에서 지도만 따로 옮기기
  video() {
    const f = this.film, url = h('input', { type: 'url', name: 'tube', placeholder: '유튜브 링크', 'aria-label': '유튜브 링크', autocomplete: 'off' });
    const open = [h('form.link', { onsubmit: (e) => { e.preventDefault(); this.openTube(url.value); } }, url, h('button.btn', {}, '열기')),
      h('input', { type: 'file', accept: 'video/*', 'aria-label': '영상 파일', onchange: (e) => this.openFile(e.target.files[0]) })];
    if (!f) return open;
    const { m } = this, mine = new Set(this.mates), who = (i) => m.name(i);
    const feed = [...m.knocks.filter((k) => mine.has(k[1]) || mine.has(k[2])).map((k) => ({ t: k[0], good: mine.has(k[1]) && !mine.has(k[2]) ? 1 : -1, text: `${k[1] >= 0 ? who(k[1]) : '?'} → ${who(k[2])}`, sub: '기절' })),
      ...m.kills.filter((k) => mine.has(k[1]) || mine.has(k[3])).map((k) => ({ t: k[0], good: mine.has(k[1]) && !mine.has(k[3]) ? 1 : -1, text: `${k[1] >= 0 ? who(k[1]) : '?'} → ${who(k[3])}`, sub: '킬' }))].sort((a, b) => a.t - b.t);
    if (f.adjust) return [h('p', {}, h('b', {}, '맞추기 모드'), ' · 영상과 지도가 따로 움직임'), h('p.dim', {}, '영상은 그대로 두고 지도 시간 막대나 ←→(Shift는 크게)로 같은 장면을 찾은 뒤 고정하세요.'), h('br'),
      h('button.btn.main', { onclick: () => this.endAdjust(true) }, '이 장면으로 고정'), ' ', h('button.btn', { onclick: () => this.endAdjust(false) }, '취소')];
    return [open, h('br'), h('br'), h('button.btn', { onclick: () => this.closeFilm() }, '영상 닫기'),
      h('h3', {}, f.offset === null ? '싱크 안 됨' : '싱크됨'),
      h('p.dim', {}, '영상을 킬로그가 뜬 순간에 멈추고, 아래에서 그 사건을 누르면 맞춰집니다.'),
      h('.feed', {}, feed.map((x) => this.row(x.t, x.good, x.text, x.sub, () => this.setOffset(x.t - f.v.currentTime * 10, x.t))), !feed.length && h('p', {}, '우리 팀 킬·기절 없음')),
      h('br'), h('button.btn', { onclick: () => this.setOffset(this.t - f.v.currentTime * 10, this.t) }, '지금 화면끼리 맞추기'), ' ', h('button.btn', { onclick: () => this.startAdjust() }, '맞추기 모드'),
      f.offset !== null && [h('p.dim', { style: 'margin-top:12px' }, '미세 조정 ( [ ] 키 0.1초, Shift는 1초 )'), h('div', {}, [-10, -1, 1, 10].map((x) => [h('button.btn', { onclick: () => this.nudge(x) }, `${x > 0 ? '+' : ''}${x / 10}초`), ' ']))]];
  }
  setOffset(o, at) {
    const f = this.film; f.offset = Math.round(o); localStorage.setItem(f.key, f.offset);
    if (f.v.max < this.rate) this.setRate(f.v.max);
    if (at !== undefined) this.seek(at, true);
    this.side(); toast('싱크 완료');
  }
  nudge(x) { const f = this.film; if (!f || f.offset === null) return; f.offset += x; localStorage.setItem(f.key, f.offset); this.syncFilm(true); this.side(); toast(`지도 ${x > 0 ? '+' : ''}${x / 10}초`); }
  // 맞추는 동안에는 싱크를 풀어 둔다(영상과 지도가 서로를 옮기지 않게)
  startAdjust() { const f = this.film; this.play(false); f.v.pause(); f.adjust = { was: f.offset }; f.offset = null; this.side(); }
  endAdjust(keep) {
    const f = this.film; if (!f?.adjust) return; const { was } = f.adjust; f.adjust = null;
    if (keep) return this.setOffset(this.t - f.v.currentTime * 10);
    f.offset = was; this.syncFilm(true); this.side();
  }
  openTube(link) {
    const at = tubeId(link);
    if (!at) return toast('유튜브 링크가 아님');
    const v = new Tube(at);
    this.openFilm(v, v.el, `film:${this.m.id}:yt:${at.id}`, () => v.close(), '재생할 수 없는 영상 (비공개 또는 퍼가기 금지)');
    localStorage.setItem(`tube:${this.m.id}`, link); // 이 판을 다시 열면 같은 영상을 연다
  }
  openFile(file) {
    if (!file) return;
    const src = URL.createObjectURL(file), v = h('video', { src, controls: true, playsinline: true });
    this.openFilm(v, v, `film:${this.m.id}:${file.name}:${file.size}`, () => URL.revokeObjectURL(src), '지원하지 않는 형식 (MP4 사용)');
  }
  // v: <video>나 그것처럼 움직이는 유튜브 창
  openFilm(v, el, key, close, bad) {
    this.closeFilm(); const eye = setInterval(() => this.away(), 1000), end = close; close = () => { clearInterval(eye); end(); };
    const saved = localStorage.getItem(key), f = this.film = { v, key, close, offset: saved === null ? null : Number(saved) }, on = (k, fn) => v.addEventListener(k, () => { if (this.film === f) fn(); });
    this.filmBox.replaceChildren(this.filmBar, el, ...this.filmSize); this.filmBox.hidden = false; this.placeFilm(); if (f.offset !== null && v.max < this.rate) this.setRate(v.max);
    on('error', () => toast(bad));
    // 영상 쪽 조작도 지도에 반영한다
    on('seeked', () => { if (f.offset !== null && !this.playing) this.seek(v.currentTime * 10 + f.offset, true); });
    on('play', () => { if (f.offset !== null && !this.playing) { this.setRate(1); this.play(true); } }); on('pause', () => { if (f.offset !== null && this.playing && !v.ended) this.play(false); });
    on('loadedmetadata', () => { this.syncFilm(true); this.placeFilm(); }); this.side();
  }
  // 영상 창: 위 막대를 끌면 옮기고, 가장자리나 모서리를 끌면 크기를 바꾼다(영상 비율 그대로, 반대쪽은 제자리). 자리는 판이 바뀌어도 그대로 둔다
  filmGrip() {
    const box = this.filmBox, drag = (el, move) => el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button') || matchMedia('(max-width: 760px)').matches) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      box.classList.add('moving');
      el.onpointermove = (ev) => { move(r, ev.clientX - x0, ev.clientY - y0); };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; box.classList.remove('moving'); localStorage.setItem('filmPos', JSON.stringify(this.filmPos)); };
    });
    const bar = h('.film-bar', { title: '끌어서 옮기기, 두 번 눌러 처음 자리로', ondblclick: () => { localStorage.removeItem('filmPos'); this.placeFilm(); } }, h('span', {}, '⠿ 영상'), h('button', { 'aria-label': '영상 닫기', title: '영상 닫기', onclick: () => this.closeFilm() }, '✕'));
    drag(bar, (r, dx, dy) => this.placeFilm({ x: r.left + dx, y: r.top + dy, w: r.width }));
    this.filmSize = ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].map((at) => {
      const el = h(`.film-size.${at}`), sx = at.includes('e') - at.includes('w'), sy = at.includes('s') - at.includes('n');
      drag(el, (r, dx, dy) => {
        const top = bar.offsetHeight * (this.scale || 1), k = r.width / (r.height - top), byX = sx * dx, byY = sy * dy * k; // k: 영상의 가로세로 비
        const w = Math.max(240, Math.min(r.width + (sx && sy ? Math.max(byX, byY) : byX + byY), sx < 0 ? r.right : innerWidth - r.left, ((sy < 0 ? r.bottom : innerHeight - r.top) - top) * k));
        this.placeFilm({ x: sx < 0 ? r.right - w : r.left, y: sy < 0 ? r.bottom - w / k - top : r.top, w });
      });
      return el;
    });
    return bar;
  }
  // 저장한 자리가 없으면 원래처럼 지도 오른쪽 아래. 화면 밖으로는 못 나가게 한다
  placeFilm(p) {
    const box = this.filmBox, s = box.style;
    if (!p) { try { p = JSON.parse(localStorage.getItem('filmPos')); } catch { p = null; } }
    if (!p || matchMedia('(max-width: 760px)').matches) { this.filmPos = null; s.position = s.left = s.top = s.width = ''; return; }
    // 자리는 화면 픽셀로 저장하고, 화면 배율(--z)이 걸린 안쪽 단위로 바꿔 넣는다
    const z = this.scale || 1; let w = Math.round(Math.max(240, Math.min(p.w, innerWidth - 16)));
    Object.assign(s, { position: 'fixed', width: `${w / z}px` });
    // 넓이를 먼저 넣고, 바뀐 높이가 창보다 크면 영상 비율대로 넓이를 줄인 뒤 자리를 맞춘다
    const top = this.filmBar.offsetHeight * z, tall = box.offsetHeight * z;
    if (tall > innerHeight) { w = Math.floor(w * (innerHeight - top) / (tall - top)); s.width = `${w / z}px`; }
    const hh = Math.min(box.offsetHeight * z, innerHeight), x = Math.round(Math.max(0, Math.min(p.x, innerWidth - w))), y = Math.round(Math.max(0, Math.min(p.y, innerHeight - hh)));
    this.filmPos = { x, y, w };
    Object.assign(s, { left: `${x / z}px`, top: `${y / z}px` });
  }
  closeFilm() { if (!this.film) return; this.film.close(); this.film = null; this.filmBox.replaceChildren(); this.filmBox.hidden = true; localStorage.removeItem(`tube:${this.m.id}`); this.side(); }
  syncFilm(jump) {
    const f = this.film; if (!f || f.offset === null) return;
    const at = (this.t - f.offset) / 10, ok = at >= 0 && at <= (f.v.duration || 0);
    if (jump && ok && Math.abs(f.v.currentTime - at) > 0.15) f.v.currentTime = at;
    f.v.playbackRate = this.rate; if (this.playing && ok) f.v.play().catch(() => {}); else f.v.pause();
  }
}

// 박격포: 내 위치와 목표를 차례로 누르면 조준 거리
function mortarPage(map) {
  if (!READY.includes(map)) return FIND ? location.replace('#tools/mortar') : app.replaceChildren(h('.hub', {}, h('header.topbar', {}, h('a.home-link', { href: listHref(), 'aria-label': '매치 목록' }, '←'), h('h1', {}, '박격포')), TOOLS.guns()));
  const root = h('div'), end = (app.replaceChildren(h('.hub.mortar-page', {}, h('header.topbar', {}, h('a.home-link', { href: FIND ? fromTools || '#tools/mortar' : '#mortar', 'aria-label': '뒤로' }, '←'), h('h1', {}, `박격포 ${MAPS[map][0]}`)), root)), mortar(root, map, (e) => toast(...trouble('높이 지도를 불러오지 못함', 10, e))));
  scrollTo(0, 0); stop = () => { end(); stop = rest; };
}

const upper = () => FIND.above(location.hash || '#', fromTools, listHref()); // 지금 화면의 상위 화면
async function route() {
  const who = FIND && /^#p-([\w-]+)$/.exec(location.hash)?.[1]; if (who) return location.replace(`#p/${who}`); // 디스코드에서 누른 닉네임(/open#p-…). 앱이 받는 주소에는 /를 넣을 수 없다(desktop/file.cjs)
  stop(); if (FIND) { FIND.entered(location.hash, upper()); enrolled(); }
  const [spot, whose, share] = location.hash.slice(1).split('~'), [id, at] = SAVED ? [SAVED.id] : spot.split('@'); // 판@초~계정~share
  if (FIND && id === 'rp') return rpPage().catch((e) => { console.error(e); app.replaceChildren(h('.gate', {}, h('h1', {}, '불러오기 실패'), h('p.dim', {}, trouble('', 8, e)), h('br'), h('a.btn', { href: listHref() }, '매치 목록'))); });
  if (FIND && /^link-[0-9a-f]{32}$/.test(id)) return void TOOLS.finish(id.slice(5));
  if (FIND && id === 'tools') return void TOOLS.home();
  if (FIND && id.startsWith('tools/')) { const map = decodeURIComponent(id.slice(6)); if (!TOOLS.has(map)) return location.replace('#tools'); stop = TOOLS.start(map); return; }
  if (FIND && /^mortar(\/|$)/.test(id)) return mortarPage(id.slice(7));
  if (FIND && id === 'saved') return void savedPage().catch((e) => { console.error(e); toast(...trouble('즐겨찾기한 매치를 불러오지 못함', 16, e)); });
  if (FIND && id.startsWith('s/')) return void statsPage(decodeURIComponent(id.slice(2))).catch((e) => { console.error(e); toast(...trouble('통계를 불러오지 못함', 12, e)); });
  if (FIND && id.startsWith('c/')) return void clanPage(id.slice(2)).catch((e) => { console.error(e); toast(...trouble('클랜을 불러오지 못함', 17, e)); });
  if (FIND && /^meta(\/|$)/.test(id)) { const end = meta(id.slice(5), { app, hub, h, seg, icon, mapName, find: FIND, front }); stop = () => { end(); stop = rest; }; return; }
  if (FIND && id === 'vs') return void versusPage();
  if (FIND && id.startsWith('deaths/')) return void deathPage(decodeURIComponent(id.slice(7)));
  if (FIND) return id === 'p' || !id ? finder() : id.startsWith('p/') ? player(decodeURIComponent(id.slice(2))) : open(id, at === undefined ? undefined : Number(at) * 10, whose);
  if (DESK && !SAVED) return app.replaceChildren(h('.gate', {}, h('h1', {}, NAME), h('button.btn.main', { onclick: () => DESK.open() }, '파일 열기')));
  if (id === 'expired') return gate();
  try {
    me ??= await api('me'); enrolled();
    const back = localStorage.back; localStorage.removeItem('back');
    if (!id && back) return location.replace(back);
    if (share) history.replaceState(null, '', `#${spot}${whose && `~${whose}`}`); // 새로고침하면 다시 묻지 않게
    if (id === 'rp') await rpPage(); else if (/^mortar(\/|$)/.test(id)) mortarPage(id.slice(7)); else if (id) await open(id, at === undefined ? undefined : Number(at) * 10, whose, share); else await list();
  }
  catch (e) { if (e.message !== 'login') { console.error(e); app.replaceChildren(h('.gate', {}, h('h1', {}, '불러오기 실패'), h('p', {}, trouble('새로고침 후에도 같으면 문의.', 2, e)))); } }
}
// 글꼴이 늦게 받아지면 캔버스(지도·시간 막대)를 다시 그린다
document.fonts?.addEventListener('loadingdone', () => dispatchEvent(new Event('resize')));
// 빠르게 옮겨 이미 지나간 화면은 건너뛴다. 그리면 어디서 왔는지가 섞인다
addEventListener('hashchange', (e) => { if (e.newURL && new URL(e.newURL).hash !== location.hash) return; if (stale && idle()) return location.reload(); const old = new URL(e.oldURL || location.href).hash; from = /^#(deaths\/|s\/|c\/|saved$)/.test(old) && /^#[0-9a-f-]{36}/.test(location.hash) ? old : ''; if (/^#(rp$|mortar)/.test(location.hash)) { const was = new URL(e.oldURL || location.href).hash; fromTools = was.startsWith('#tools') ? was : ''; } FIND?.used(location.hash, old); route(); askCount(); });
// 앱에서 마우스 사이드 버튼은 방문 기록 대신 뒤로는 상위 화면, 앞으로는 그 아래에서 마지막에 연 하위 화면. 열린 창이 있으면 뒤로가 그 창을 닫는다
if (DESK) addEventListener('mouseup', (e) => {
  if (e.button !== 3 && e.button !== 4) return;
  e.preventDefault(); const box = document.querySelector('dialog[open]'), back = e.button === 3;
  if (box) { if (back) box.close(); } else if (SAVED) { if (back) DESK.home?.(); } else if (FIND) location.hash = back ? upper() : FIND.below(location.hash || '#') ?? location.hash;
}, true);
route();
askCount();
FIND?.watch(arrived);
// 창이 뒤에 있으면(게임 중) 도는 표시를 세운다
const rested = () => document.documentElement.classList.toggle('away', !document.hasFocus());
if (FIND) { rested(); addEventListener('focus', rested); addEventListener('blur', rested); }
