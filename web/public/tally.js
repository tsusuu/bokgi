// 지난 매치 하나의 압축을 풀어 세는 일을 화면과 따로(Worker) 한다. 화면에서 하면 통계를 처음 열 때 매치마다 20~40ms씩 멈춘다. kept.js의 digest가 띄우고 다 세면 끝낸다
import { unpack } from './kept.js';
import { Match, run } from './review.js';

// digest의 종류마다 (Match, 그 사람 번호, 계정) → 남길 값. 화면 쪽 make와 같은 함수여야 한다
const lands = async () => { const { FIELDS, terrain } = await import('./mine.js'), { unpack: grid } = await import('./mortar.js'); return Object.fromEntries(await Promise.all(FIELDS.map(async (m) => [m, await terrain(m, grid)]))); };
export const MAKES = {
  brief: async () => (await import('./stats.js')).brief,
  peek: async () => (await import('./stats.js')).peek,
  habit: async () => (await import('./stats.js')).habit,
  why: async () => { const { whyOf } = await import('./deaths.js'); return (m, i, account) => whyOf(m, account); },
  rings: async () => (await import('./duo.js')).rings,
  sense: async () => { const { relief, sense } = await import('./sense.js'); let at; return async (m, i) => run(sense(m, m.team[i], ...at ??= await relief(m.map))); },
  held: async () => (await import('./tier.js')).carried,
  duel: async () => { const { fought } = await import('./tier.js'), { unpack: grid } = await import('./mortar.js'), kinds = new Uint8Array(await grid('maps/kinds.webp')); return (m, i) => fought(m, i, kinds); },
  play: async () => { const { count } = await import('./mine.js'), land = await lands(); return (m, i) => count(m, i, land[m.map]); },
};
if (globalThis.WorkerGlobalScope) {
  let make; // Worker 하나는 한 종류만 센다
  onmessage = async ({ data: { kind, id, account } }) => {
    try {
      make ??= MAKES[kind](); const f = await make, p = await unpack(id), i = p?.players.findIndex((x) => x.a === account) ?? -1; if (i < 0) return postMessage({});
      const m = new Match(); run(m.read(p)); postMessage({ of: await f(m, i, account) });
    } catch (e) { postMessage({ error: String(e?.stack ?? e) }); }
  };
}
