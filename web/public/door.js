// 로그인 화면 오른쪽의 리플레이. 실제 판이 아니라 짧은 각본을 다시보기(app.js의 drawMap)와 같은 모양으로 그린다. 자리의 단위는 지도 그림(1500px)의 점
export const END = 26; const MAP = 1500;
const MOVE = 13, STOP = 22; // 자기장이 움직이는 때
const RIDE = [[0, 577, 996], [1, 590, 905], [1.6, 602, 858], [2.4, 632, 812], [3.4, 690, 780], [4.6, 757, 757], [5.4, 797, 745], [6, 800, 722]];
// 사람: 팀, [때, x, y]... 이름은 보이지 않는다(영서 지시)
export const MEN = [
  { team: 7, way: [...RIDE, [8.6, 846, 712], [12, 872, 694], [16.8, 874, 690], [19, 878, 672], [24, 918, 668], [END, 926, 676]] },
  { team: 7, way: [...RIDE, [9, 836, 740], [12.6, 852, 728], [14.4, 862, 690], [17, 862, 690], [19.4, 866, 690], [24, 900, 700], [END, 908, 704]] },
  { team: 7, way: [...RIDE, [9, 852, 748], [11.6, 890, 730], [15.4, 892, 726], [19, 898, 700], [24, 940, 700], [END, 948, 700]] },
  { team: 7, way: [...RIDE, [8.4, 830, 690], [11, 862, 670], [11.6, 866, 668], [14, 858, 678], [17, 858, 680], [19.4, 854, 676], [24, 892, 672], [END, 902, 680]] },
  { team: 12, way: [[0, 1010, 560], [4, 990, 602], [9, 955, 640], [11, 938, 652], [12.4, 936, 654], [14, 942, 648]] },
  { team: 12, way: [[0, 1020, 575], [4, 1000, 612], [9.6, 966, 676], [15, 964, 678]] },
  { team: 12, way: [[0, 1030, 562], [4, 1006, 600], [10, 976, 636], [14.8, 974, 638], [17, 992, 612]] },
  { team: 3, way: [[0, 610, 560], [5, 690, 546], [10, 762, 562], [14, 806, 602], [18, 838, 618], [19.8, 842, 620], [22, 836, 612]] },
  { team: 3, way: [[0, 600, 575], [5, 676, 562], [10, 750, 578], [14, 792, 614], [18, 816, 630], [22, 822, 634]] },
];
// 일어난 일: 때, 종류, 한 사람, 당한 사람, 남은 체력, 수류탄
export const PLOT = [
  [9.8, '맞힘', 0, 4, 74], [10.2, '맞힘', 4, 3, 66], [10.6, '맞힘', 0, 4, 48], [10.9, '맞힘', 6, 3, 38], [11.2, '맞힘', 5, 2, 71], [11.6, '기절', 4, 3, 0],
  [12, '맞힘', 2, 5, 62], [12.4, '기절', 0, 4, 0], [13.2, '맞힘', 5, 0, 58], [13.8, '확킬', 0, 4, 0], [15, '킬', 2, 5, 0, 'Item_Weapon_Grenade_C'],
  [15.7, '맞힘', 0, 6, 55], [16.2, '맞힘', 2, 6, 21], [16.7, '킬', 2, 6, 0], [17, '부활', 1, 3, 30],
  [18.4, '맞힘', 7, 1, 64], [18.8, '맞힘', 0, 7, 52], [19.1, '맞힘', 8, 0, 34], [19.8, '기절', 0, 7, 0], [20.5, '맞힘', 1, 8, 60], [21, '맞힘', 3, 8, 22], [21.6, '킬', 1, 8, 0], [21.6, '확킬', 1, 7, 0],
];
const FIRE = [[9.4, 12.5, 0], [9.9, 11.7, 4], [10.6, 13.4, 5], [10.7, 11.6, 6], [11.5, 12.6, 2], [13.4, 13.9, 0], [15.3, 16.8, 2], [15.4, 16.6, 0], [18, 19.8, 7], [18.2, 21.4, 8], [18.4, 20, 0], [20.1, 21.7, 1], [20.6, 21.5, 3]]; // 쏘는 동안
const NADE = { from: 14, to: 15, who: 2, x: 968, y: 681, id: 'Item_Weapon_Grenade_C' };
const LOOK = [[0, 700, 840, 700], [5, 810, 740, 640], [8, 885, 690, 560], [16.5, 890, 670, 540], [19, 870, 665, 540], [23, 905, 690, 600], [END, 910, 692, 600]]; // 때, 가운데, 보이는 폭

// 줄에서 지금 값. [때, 값...]의 사이를 고르게 잇는다
export function at(way, t) {
  const i = way.findIndex((p) => p[0] >= t); if (i <= 0) return (i ? way.at(-1) : way[0]).slice(1);
  const a = way[i - 1], b = way[i], k = (t - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
}
// 그때의 체력과 상태
export function life(i, t) {
  const l = PLOT.filter((e) => e[0] <= t && e[3] === i), e = l.at(-1); if (!e) return { hp: 100 };
  return e[1] === '기절' ? { hp: 0, down: true } : /킬/.test(e[1]) ? { hp: 0, dead: true, t: e[0] } : { hp: e[4] };
}
const ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const WIDE = [870, 740, 400], NEXT = [925, 690, 205], LAST = [912, 688, 90];

export function door({ h, vehicle, calm, C, TEAMS }) {
  const cv = h('canvas'), box = h('.replay', { 'aria-hidden': 'true' }, cv);
  const load = (src) => Object.assign(new Image(), { src, onload: () => paint() }), map = load('maps/Erangel_login.webp'), nade = load(`icons/${NADE.id}.webp`), color = (i) => (MEN[i].team === 7 ? C.ours : TEAMS[{ 12: 4, 3: 1 }[MEN[i].team]]);
  let t = calm.matches ? 12.2 : 0, last;
  function paint() {
    const w = cv.clientWidth, hh = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(hh * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hh * d); }
    const g = cv.getContext('2d'), look = at(LOOK, t), z = Math.max(Math.min(w, hh) / look[2], Math.max(w, hh) / 1300), half = (v) => v / z / 2, keep = (v, r) => Math.max(r, Math.min(MAP - r, v)), cx = keep(look[0], half(w)), cy = keep(look[1], half(hh));
    const X = (x) => (x - cx) * z + w / 2, Y = (y) => (y - cy) * z + hh / 2, ring = (c) => { g.beginPath(); g.arc(X(c[0]), Y(c[1]), c[2] * z, 0, 7); };
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0f1a1d'; g.fillRect(0, 0, w, hh); if (map.naturalWidth) g.drawImage(map, X(0), Y(0), MAP * z, MAP * z);
    const k = Math.max(0, Math.min(1, (t - MOVE) / (STOP - MOVE))), blue = mix(WIDE, NEXT, k), white = k < 1 ? NEXT : LAST;
    g.beginPath(); g.rect(0, 0, w, hh); g.moveTo(X(blue[0]) + blue[2] * z, Y(blue[1])); g.arc(X(blue[0]), Y(blue[1]), blue[2] * z, 0, -7, true); g.fillStyle = 'rgb(29 73 255 / .4)'; g.fill();
    ring(blue); g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke(); ring(white); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    const now = MEN.map((p, i) => { const l = life(i, t), [x, y] = at(p.way, l.dead ? l.t : t); return { ...l, x: X(x), y: Y(y) }; });
    now.forEach((p, i) => { if (!p.dead) return; g.strokeStyle = color(i); g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - 4, p.y - 4); g.lineTo(p.x + 4, p.y + 4); g.moveTo(p.x + 4, p.y - 4); g.lineTo(p.x - 4, p.y + 4); g.stroke(); });
    // 지나온 길
    now.forEach((p, i) => { if (p.dead) return; g.beginPath(); for (let s = Math.max(0, t - 3); s < t; s += .15) { const [x, y] = at(MEN[i].way, s); g.lineTo(X(x), Y(y)); } g.lineTo(p.x, p.y); g.strokeStyle = color(i); g.globalAlpha = .75; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; });
    // 사격과 맞힌 선
    for (const [a, b, i] of FIRE) if (a <= t && t < b && (t * 5) % 1 < .6) { g.beginPath(); g.arc(now[i].x, now[i].y, 13, 0, 7); g.strokeStyle = 'rgb(255 255 255 / .55)'; g.lineWidth = 1.5; g.stroke(); }
    for (const [s, kind, a, v, , gun] of PLOT) if (s <= t && t < s + .3 && kind !== '부활' && gun !== NADE.id) { g.beginPath(); g.moveTo(now[a].x, now[a].y); g.lineTo(now[v].x, now[v].y); g.strokeStyle = color(a); g.lineWidth = 2.5; g.stroke(); }
    if (NADE.from <= t && t < NADE.to + .7) {
      const [px, py] = at(MEN[NADE.who].way, NADE.from), far = Math.min(1, (t - NADE.from) / (NADE.to - NADE.from)), x = X(px), y = Y(py), u = X(NADE.x), v = Y(NADE.y), q = x + (u - x) * far, r = y + (v - y) * far;
      g.beginPath(); g.moveTo(x, y); g.lineTo(q, r); g.setLineDash([6, 5]); g.strokeStyle = '#ff5340'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
      if (far === 1) { g.beginPath(); g.arc(u, v, 22, 0, 7); g.fillStyle = '#ff534040'; g.fill(); g.stroke(); }
      g.beginPath(); g.arc(q, r, 11, 0, 7); g.fillStyle = '#c3ceca'; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 1.5; g.stroke(); if (nade.naturalWidth) g.drawImage(nade, q - 9, r - 9, 18, 18);
    }
    const riding = t < RIDE.at(-1)[0], order = MEN.map((_, i) => i).reverse();
    for (const i of order) {
      const p = now[i], mine = MEN[i].team === 7, r = mine ? 8 : 7; if (p.dead) continue;
      if (mine && riding) { if (!i) vehicle(g, 'suv', p.x, p.y, C.ours); continue; }
      g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fillStyle = p.down ? 'rgb(15 26 29 / .85)' : color(i); g.fill(); g.strokeStyle = p.down ? color(i) : '#14201f'; g.lineWidth = p.down ? 2.5 : 1.5; g.stroke();
      if (!p.down && p.hp < 100) { g.beginPath(); g.arc(p.x, p.y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.hp / 100); g.strokeStyle = p.hp < 40 ? '#ff5340' : '#fff'; g.lineWidth = 2; g.stroke(); }
      g.font = "700 11px 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; g.textAlign = 'center'; g.fillStyle = p.down ? color(i) : '#1d2420'; g.fillText(MEN[i].team, p.x, p.y + 4);
    }
    const dark = Math.max(0, 1 - t / .6, 1 - (END - t) / .6); if (dark && !calm.matches) { g.fillStyle = `rgb(15 26 29 / ${ease(dark)})`; g.fillRect(0, 0, w, hh); } // 처음으로 돌아갈 때
  }
  const step = (at) => {
    if (!box.isConnected) return; // 로그인 화면을 떠나면 끝난다
    requestAnimationFrame(step); if (last && at - last < 15) return; // 초당 60장까지만
    if (!calm.matches) t = (t + Math.min(100, at - (last ?? at)) / 1000) % END; else if (last && cv.width === Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1))) return; // 움직임을 줄인 설정에서는 한 장면만
    last = at; paint();
  };
  requestAnimationFrame(step);
  return box;
}
