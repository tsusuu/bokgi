// 게시판 글의 모양. 앱은 보내기 전에, 서버는 받은 뒤에 같은 것으로 확인한다
import { cleanCond } from './cond.js';

// 건의는 쓴 사람과 관리자만 본다(영서 지시). 다른 사람에게 보이는 글은 SHARED뿐
export const BOARD = { idea: '건의', cond: '분석 조건' }, STATES = ['받음', '하기로 함', '완료', '안 함'];
// 내려받아 쓰는 자료(SHARED)는 쓴 사람이 남에게 허용할 것을 고른다. 고른 것의 수를 더해 posts.may에 둔다. 열람을 끄면 나머지도 꺼진 것으로 본다
export const SHARED = ['cond'], MAY = { see: 1, take: 2, edit: 4 }, USUAL = MAY.see | MAY.take, may = (bits, k) => !!(bits & MAY.see && bits & MAY[k]);
export const mayOf = (v) => (Number.isInteger(v) && v >= 0 && v <= 7 ? v : null);
// [칸, 이름, 글자 수, 여러 줄인지, 꼭 적을지]
export const FIELDS = {
  idea: [['title', '원하는 기능', 60, false, true], ['text', '설명', 500, true]],
  cond: [['title', '제목', 60, false, true], ['text', '설명', 500, true]],
};
// 줄바꿈 말고 보이지 않는 글자(제어, 글 방향을 뒤집는 것)는 뺀다
const plain = (v, lines) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(lines ? /[^\P{C}\n]/gu : /\p{C}/gu, '').replace(/\n{3,}/g, '\n\n').trim() : '');

// 맞으면 { title, more, may }, 아니면 { bad: 틀린 칸 }
export function clean(kind, o) {
  if (!Object.hasOwn(BOARD, kind) || !o || typeof o !== 'object') return { bad: 'kind' };
  const more = {}, shared = SHARED.includes(kind);
  for (const [k, , max, lines, must] of FIELDS[kind]) { const v = plain(o[k], lines); if (v.length > max || (must && !v)) return { bad: k }; if (v) more[k] = v; }
  if (kind === 'cond' && !(more.cond = cleanCond(o.cond))) return { bad: 'cond' };
  const bits = shared ? mayOf(o.may ?? USUAL) : 0; if (bits === null) return { bad: 'may' };
  if (shared && o.from !== undefined) { if (!Number.isSafeInteger(o.from) || o.from < 1) return { bad: 'from' }; more.from = o.from; } // 고쳐 쓴 글이면 원본 번호
  const { title, ...rest } = more; return { title, more: rest, may: bits };
}
