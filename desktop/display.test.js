const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { EventEmitter } = require('node:events');
const old = { w: 1920, h: 1080, hz: 165, fix: 0, nv: 5 };
// 가짜 PowerShell: 부른 인자를 남기고, 시키는 대로 답한다
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'display-')), calls = [];
  const run = (_, args) => { const p = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() }); calls.push({ args: args.slice(6), say: (x) => p.stdout.emit('data', `${JSON.stringify(x)}\r\n`), end: () => p.emit('close') }); return p; };
  return { dir, calls, d: require('./display.cjs')(dir, 'display.ps1', run), first: path.join(dir, 'display.json'), answer: path.join(dir, 'display.answer') };
}
const list = async ({ d, calls }, now) => { const p = d.list(), c = calls.at(-1); c.say({ now, modes: '1920,1080,165;1680,1050,165' }); c.end(); return p; };

test('화면 비율: 유지하면 처음 해상도를 남기고, 되돌리면 지운다', async () => {
  const s = setup(), { d, calls, first, answer } = s;
  fs.writeFileSync(answer, 'keep'); // 지난번 답이 남아 있어도
  const p = d.set({ w: 1680, h: 1050, hz: 165 }), c = calls[0];
  assert.ok(!fs.existsSync(answer)); assert.deepEqual(c.args, ['-Do', 'set', '-W', '1680', '-H', '1050', '-Hz', '165', '-Answer', answer]);
  c.say({ code: 0, was: old, full: true }); assert.equal((await p).full, true);
  assert.deepEqual(await d.set({ w: 1280, h: 800, hz: 60 }), { failed: 0 }, '답하기 전에는 또 바꾸지 않는다'); assert.deepEqual(await d.back(), { failed: 0 });
  const kept = d.answer(true); assert.equal(fs.readFileSync(answer, 'utf8'), 'keep'); c.say({ kept: true }); c.end(); assert.deepEqual(await kept, { kept: true });
  const l = await list(s, { ...old, w: 1680, h: 1050 }); assert.deepEqual(l.was, old); assert.deepEqual(l.modes[1], { w: 1680, h: 1050, hz: 165 });
  // 한 번 더 바꿔도 처음 것이 남는다
  const q = d.set({ w: 1440, h: 900, hz: 60 }); calls.at(-1).say({ code: 0, was: { ...old, w: 1680, h: 1050 } }); await q; calls.at(-1).say({ kept: true }); calls.at(-1).end();
  await new Promise(setImmediate); assert.deepEqual(JSON.parse(fs.readFileSync(first, 'utf8')), old);
  const b = d.back(); assert.deepEqual(calls.at(-1).args, ['-Do', 'back', '-W', '1920', '-H', '1080', '-Hz', '165', '-Fix', '0', '-Nv', '5']); calls.at(-1).say({ code: 0 }); calls.at(-1).end(); assert.equal((await b).code, 0);
  assert.equal((await list(s, old)).was, null); assert.ok(!fs.existsSync(first));
});
test('화면 비율: 이상한 값과 실패', async () => {
  const { d, calls, first } = setup();
  for (const bad of [null, {}, { w: '1680', h: 1050, hz: 60 }, { w: -1, h: 1, hz: 1 }]) assert.deepEqual(await d.set(bad), { failed: 0 });
  assert.equal(calls.length, 0); assert.deepEqual(await d.answer(true), { kept: false });
  const p = d.set({ w: 1680, h: 1050, hz: 60 }); calls[0].say({ code: -2 }); calls[0].end(); assert.equal((await p).code, -2); assert.ok(!fs.existsSync(first));
  const l = d.list(); calls.at(-1).end(); assert.deepEqual(await l, { failed: 0 });
});
