// 감도 칸: [이름표, 글, 가장 작은 값, 가장 큰 값, 소수 자리]. 앱과 서버가 같은 것으로 확인한다
import { FLOORS } from './rp.js';
import { flat } from './nicks.js';
export const SENS = [['dpi', 'DPI', 100, 32000, 0], ['look', '일반', 0, 100, 1], ['vert', '수직', 0, 5, 2], ['aim', '조준', 0, 100, 1], ['ads', '스코프(ADS)', 0, 100, 1], ['x2', '2배', 0, 100, 1], ['x3', '3배', 0, 100, 1], ['x4', '4배', 0, 100, 1], ['x6', '6배', 0, 100, 1], ['x8', '8배', 0, 100, 1], ['x15', '15배', 0, 100, 1]];
export const GROUPS = [...FLOORS.map(([t]) => t).reverse(), '없음']; // 없음: 이번 시즌 경쟁전 기록이 없거나 티어를 모름
export const fits = ([, , min, max, dot], v) => typeof v === 'number' && v >= min && v <= max && Math.abs(v * 10 ** dot - Math.round(v * 10 ** dot)) < 1e-6;
// 아는 칸의 맞는 값만. 하나도 없으면 null
export function cleanSens(o) {
  const l = SENS.filter((f) => o && Object.hasOwn(o, f[0]) && fits(f, o[f[0]])).map(([k]) => [k, o[k]]);
  return l.length ? Object.fromEntries(l) : null;
}
// [[값, 수], ...]에서 q(0~1) 자리의 값
export function spot(list, q) {
  const l = [...list].sort((a, b) => a[0] - b[0]), n = l.reduce((a, x) => a + x[1], 0); let sum = 0;
  for (const [v, c] of l) { sum += c; if (sum >= n * q) return v; } return null;
}
// 앱 파일의 선수(base)에 서버가 준 값(sent: { feels, gone })을 덮는다. 본인이 넣은 값, 승인된 제보, 앱 파일 순서로 이긴다. 장비는 앱 파일에만 있어 출처와 함께 남긴다
export function joinFeels(base, sent) {
  const out = [], names = (p) => [flat(p.name), ...(p.who ?? [])], gone = new Set(sent?.gone);
  for (const p of [...(sent?.feels ?? []).filter((f) => f.own), ...(sent?.feels ?? []).filter((f) => !f.own), ...base.filter((b) => !gone.has(flat(b.name)))]) {
    // 본인이 넣은 값은 확인된 이름(who)으로만 앞의 것을 가린다. 방송국 이름이 같다고 가리지 않는다
    const same = out.find((o) => (o.own ? o.who : names(o)).includes(flat(p.name)) && !p.own); if (!same) out.push({ ...p });
    else if (p.gear) Object.assign(same, { gear: p.gear, gearFrom: p.from, gearSeen: p.seen });
  }
  return out;
}
