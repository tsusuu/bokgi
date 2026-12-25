// 매치 하나를 그림 한 장으로: 순위, 팀 킬·딜량, 팀원별 기록. 버튼을 눌렀을 때만 그린다. 배그 로고와 지도 그림은 넣지 않는다
import { info } from './pack.js';
import { NAME } from './names.js';
import { faces, on } from './veil.js';

const W = 1000, PAD = 48, ROW = 58, TOP = 356, C = { field: '#1b292d', line: '#3d545a', ink: '#edf2ee', dim: '#a3b7b5', ours: '#ffd23f' };
const text = (px, w = 500) => `${w} ${px}px "UI Sans", "Pretendard Variable", "IBM Plex Sans KR", system-ui, sans-serif`, num = (px) => `700 ${px}px "Barlow Condensed", "UI Sans", "Pretendard Variable", sans-serif`;

// m: 상세 전적(pack이나 Match), team: 그릴 팀
export function summary(m, team) {
  const l = m.players.filter((p) => p.t === team), { rank, teams, kills, dmg } = info(m, l.map((p) => p.a)); let names;
  return { rank, teams, kills, dmg, members: l.map((p) => ({ name: on() ? (names ??= faces(m.players))[m.players.indexOf(p)] : p.n, kills: p.k, assists: p.as, dmg: p.dm })).sort((a, b) => b.kills - a.kills || b.dmg - a.dmg) };
}

// title: 맵, kind: 매치 종류, when: 날짜. 돌려주는 것은 PNG
export async function card(s, title, kind, when) {
  const all = [title, kind, when, '팀 킬어시딜량', NAME, ...s.members.map((x) => x.name)].join('');
  await Promise.all([text(30), text(34, 700), num(60)].map((f) => document.fonts.load(f, all))).catch(() => {}); // 글꼴을 못 받아도 기본 글꼴로 그린다
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = TOP + s.members.length * ROW + 72;
  const put = (v, x, y, font, color = C.ink, align = 'left', max) => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(v, x, y, max); return g.measureText(v).width; };
  const right = W - PAD, dmg = s.dmg.toLocaleString('ko-KR'), whole = s.members.length > 1 ? '팀 ' : '';
  g.fillStyle = C.field; g.fillRect(0, 0, W, cv.height);
  put(kind, PAD + put(title, PAD, 78, text(38, 700)) + 18, 78, text(26), C.dim); put(when, right, 78, text(26), C.dim, 'right');
  const wide = put(`#${s.rank}`, PAD - 4, 252, num(180), s.rank === 1 ? C.ours : C.ink); put(`/ ${s.teams}팀`, PAD + wide + 12, 252, text(32), C.dim);
  const big = put(dmg, right, 252, num(104), C.ink, 'right'), x = right - Math.max(big, 110) - 56;
  put(`${whole}딜량`, right, 158, text(26), C.dim, 'right'); put(String(s.kills), x, 252, num(104), C.ink, 'right'); put(`${whole}킬`, x, 158, text(26), C.dim, 'right');
  g.fillStyle = C.line; g.fillRect(PAD, 288, W - PAD * 2, 2);
  const cols = [['킬', 'kills', right - 300], ['어시', 'assists', right - 180], ['딜량', 'dmg', right]];
  for (const [k, , at] of cols) put(k, at, 336, text(23), C.dim, 'right');
  s.members.forEach((p, i) => {
    const y = TOP + i * ROW + 36;
    put(p.name, PAD, y, text(33, 600), C.ink, 'left', 500);
    for (const [, k, at] of cols) put((p[k] ?? 0).toLocaleString('ko-KR'), at, y + 1, num(40), C.ink, 'right');
  });
  put(NAME, right, cv.height - 30, text(21, 600), C.dim, 'right');
  return new Promise((ok, no) => cv.toBlob((b) => { cv.width = cv.height = 0; if (b) ok(b); else no(new Error('toBlob')); }, 'image/png'));
}
