const test = require('node:test'), assert = require('node:assert'), { gzipSync } = require('node:zlib'), { parse, linkOf } = require('./file.cjs');
const zip = (x) => gzipSync(JSON.stringify(x)), good = { v: 1, id: 'M1', api: { 'match/M1': { players: [] } }, tiers: [] };
test('판 파일 읽기: 맞는 파일만', () => {
  assert.deepEqual(parse(zip(good)), good);
  assert.throws(() => parse(zip({ ...good, v: 2 })), /업데이트/);
  for (const bad of [Buffer.from('abc'), Buffer.alloc(0), zip(null), zip({ ...good, id: 'M2' }), zip({ ...good, tiers: 1 })]) assert.throws(() => parse(bad), /손상/);
});
test('앱 주소: 정해진 모양만', () => {
  assert.equal(linkOf('bokgi://open/0a-b@75~account.x1'), '0a-b@75~account.x1');
  assert.equal(linkOf('bokgi://open/0a-b'), '0a-b');
  assert.equal(linkOf('bokgi://open/p-Some_One-1'), 'p-Some_One-1'); // 닉네임
  for (const bad of ['bokgi://open/', 'bokgi://open/p/name', 'bokgi://open/a#b', 'bokgi://open/a@x', 'https://open/a', 'bokgi://open/a~account.x~share', '--flag']) assert.equal(linkOf(bad), null);
});
