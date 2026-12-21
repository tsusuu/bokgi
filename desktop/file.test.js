const test = require('node:test'), assert = require('node:assert'), { gzipSync } = require('node:zlib'), { parse } = require('./file.cjs');
const zip = (x) => gzipSync(JSON.stringify(x)), good = { v: 1, id: 'M1', api: { 'match/M1': { players: [] } }, tiers: [] };
test('판 파일 읽기: 맞는 파일만', () => {
  assert.deepEqual(parse(zip(good)), good);
  assert.throws(() => parse(zip({ ...good, v: 2 })), /업데이트/);
  for (const bad of [Buffer.from('abc'), Buffer.alloc(0), zip(null), zip({ ...good, id: 'M2' }), zip({ ...good, tiers: 1 })]) assert.throws(() => parse(bad), /손상/);
});
