// 웹에서 내려받은 판 파일(.bokgi): gzip으로 줄인 JSON {v, id, api, tiers}
const { gunzipSync } = require('node:zlib');
exports.VERSION = 1;
// 디스코드 버튼이 여는 주소 bokgi://open/<판@초~계정> → 화면 주소의 # 뒤. 아무 사이트나 부를 수 있어 정해진 모양만 받는다
exports.linkOf = (url) => /^bokgi:\/\/open\/([\w-]{1,64}(?:@\d{1,5})?(?:~account\.\w{1,64})?)$/.exec(url)?.[1] ?? null;
exports.parse = (bytes) => {
  let d;
  try { d = JSON.parse(gunzipSync(bytes, { maxOutputLength: 64 << 20 }).toString()); } catch { throw new Error('Pluno 파일이 아니거나 손상됨'); }
  if (d?.v > exports.VERSION) throw new Error('앱 업데이트 필요');
  if (d?.v !== exports.VERSION || typeof d.id !== 'string' || !d.api?.[`match/${d.id}`]?.players || !Array.isArray(d.tiers)) throw new Error('Pluno 파일이 아니거나 손상됨');
  return d;
};
