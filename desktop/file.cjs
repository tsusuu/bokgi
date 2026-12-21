// 웹에서 내려받은 판 파일(.bokgi): gzip으로 줄인 JSON {v, id, api, tiers}
const { gunzipSync } = require('node:zlib');
exports.VERSION = 1;
exports.parse = (bytes) => {
  let d;
  try { d = JSON.parse(gunzipSync(bytes, { maxOutputLength: 64 << 20 }).toString()); } catch { throw new Error('배그 복기 파일이 아니거나 손상됨'); }
  if (d?.v > exports.VERSION) throw new Error('앱 업데이트 필요');
  if (d?.v !== exports.VERSION || typeof d.id !== 'string' || !d.api?.[`match/${d.id}`]?.players || !Array.isArray(d.tiers)) throw new Error('배그 복기 파일이 아니거나 손상됨');
  return d;
};
