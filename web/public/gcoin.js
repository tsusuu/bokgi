// G-COIN 계산. 봇(src/tools.js)과 앱(tools.js)이 같이 쓴다
// [코인, 원, 센트]. 원은 스팀 달러 정가를 밸브 권장 원화 가격(partner.steamgames.com/pricing/explorer, 2026-10-08 표)으로 바꾼 값.
// 실제 가격은 크래프톤이 정하므로 스팀 결제 화면과 다르면 여기를 고친다
export const PACKS = [[100, 1100, 99], [510, 5600, 499], [1050, 11000, 999], [2700, 28000, 2499], [5500, 56000, 4999], [11200, 110000, 9999]];
export const MAX_COIN = 1_000_000;
// n개를 채우는 가장 싼 충전 조합 → { won, cents, packs: [[코인, 몇 번]], coins }
export function gcoinPlan(n) {
  // 많으면 가장 싼 11,200 묶음부터 덜어 내고 나머지만 표에서 찾는다(전부 계산한 것과 같은지는 시험에서 확인)
  const [big] = PACKS.at(-1), bulk = Math.max(0, Math.floor(n / big) - 2), best = table(), count = new Map(bulk ? [[big, bulk]] : []);
  for (let i = Math.ceil((n - bulk * big) / 10); i > 0; i = Math.max(0, i - best[i][1] / 10)) count.set(best[i][1], (count.get(best[i][1]) ?? 0) + 1);
  const packs = [...count].sort((a, b) => b[0] - a[0]);
  const sum = (i) => packs.reduce((s, [c, k]) => s + PACKS.find((p) => p[0] === c)[i] * k, 0);
  return { won: sum(1), cents: sum(2), packs, coins: packs.reduce((s, [c, k]) => s + c * k, 0) };
}
// 10개 단위로 i만큼 채우는 [값, 마지막에 산 상품]. 처음 쓸 때 한 번만 만든다
let made;
function table() {
  if (made) return made;
  const best = [[0, null]];
  // 몇백 원 아끼려고 여러 번 사게 하지 않도록 한 번 살 때마다 100원을 더 친다
  for (let i = 1; i <= PACKS.at(-1)[0] * 3 / 10; i++) best[i] = PACKS.map(([c, p]) => [best[Math.max(0, i - c / 10)][0] + p + 100, c]).reduce((a, b) => (b[0] < a[0] ? b : a));
  return (made = best);
}
// 효율: 1만 원에 받는 G-COIN
export const gcoinRate = ({ coins, won }) => coins / won * 10_000;
