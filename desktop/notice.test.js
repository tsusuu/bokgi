const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), net = require('node:net'), { notice, until } = require('./notice.cjs'), { status, pack, pipe } = require('./status.cjs');
const DAY = 86_400_000, at = (h, m = 0, d = 10) => +new Date(2026, 11, d, h, m);
const rig = (dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notice-'))) => { const out = []; return { out, dir, n: notice({ dir, pop: (x) => out.push(x) }) }; };
test('방해금지: 자정을 넘기는 시간과 같은 시각', () => {
  const q = { on: true, from: '20:00', to: '01:00' };
  assert.deepEqual([until(q, at(19, 59)), until(q, at(20)), until(q, at(0, 30)), until(q, at(1))], [0, at(1, 0, 11), at(1), 0]);
  assert.equal(until({ on: true, from: '09:00', to: '18:00' }, at(12)), at(18)); assert.equal(until({ ...q, on: false }, at(21)), 0); assert.equal(until({ on: true, from: '09:00', to: '09:00' }, at(9)), 0);
});
test('꺼 두면 알리지도 타이머도 없고, 이상한 값은 받지 않는다', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(12) }); const { n, out } = rig(); n.done('에란겔', 'x'); n.soon([at(12) - 13.5 * DAY]); t.mock.timers.tick(2 * DAY); assert.equal(out.length, 0);
  assert.deepEqual(n.set({ done: 'yes', quiet: { from: '25:00' } }), { done: false, soon: false, sound: true, quiet: { on: false, from: '20:00', to: '01:00' } });
});
test('사라질 매치: 하루 전에 묶어서 한 번, 방해금지가 끝난 뒤, 앱을 다시 켜도 또 알리지 않는다', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(12) }); const { n, out, dir } = rig(), list = [at(21) - 13 * DAY, at(23) - 13 * DAY, at(12) - 2 * DAY, at(12) - 20 * DAY];
  n.set({ soon: true, quiet: { on: true } }); n.soon(list); t.mock.timers.tick(at(23, 30) - at(12)); assert.equal(out.length, 0);
  t.mock.timers.tick(at(1, 0, 11) - at(23, 30)); assert.deepEqual(out.map((x) => x.title), ['곧 사라질 매치 2개']);
  const b = rig(dir); assert.equal(b.n.state().soon, true); b.n.soon(list); t.mock.timers.tick(9 * DAY); assert.equal(b.out.length, 0); t.mock.timers.tick(2 * DAY); assert.equal(b.out.length, 1); // 이틀 전 매치는 제때 따로
  n.set({ done: true }); t.mock.timers.setTime(at(21, 0, 25)); n.done('에란겔', 'x'); assert.equal(out.filter((x) => x.title === '분석 완료').length, 0); t.mock.timers.setTime(at(15, 0, 26)); n.done('에란겔', 'x'); assert.equal(out.at(-1).spot, 'x');
});
test('디스코드 활동: 인사 뒤에 보내고, 핑에 답하고, 지우면 끊는다. 준비한 번호가 없으면 잇지 않는다', async () => {
  const dir = fs.mkdtempSync('/tmp/d-'), at = (n) => pipe(n, { XDG_RUNTIME_DIR: dir }, false), got = [], wait = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((ok) => { setTimeout(ok, 10); }); assert.ok(f()); }; let peer = null, shut = 0;
  const srv = net.createServer((s) => { peer = s; let b = Buffer.alloc(0); s.on('close', () => shut++); s.on('data', (x) => { b = Buffer.concat([b, x]); while (b.length >= 8 && b.length >= 8 + b.readInt32LE(4)) { const e = 8 + b.readInt32LE(4), op = b.readInt32LE(); got.push([op, JSON.parse(b.subarray(8, e))]); b = b.subarray(e); if (op === 0) { const r = pack(1, { evt: 'READY' }); s.write(r.subarray(0, 5)); setTimeout(() => s.write(r.subarray(5)), 5); } } }); }).listen(at(1)); // 0번은 없고 1번에서 받는다
  const s = status({ id: '123', at }); s.show({ details: '에란겔', state: '#3' }); s.show({ details: '미라마' }); await wait(() => got.length === 2);
  assert.deepEqual(got[0], [0, { v: 1, client_id: '123' }]); assert.equal(got[1][1].args.activity.details, '미라마'); assert.equal(got[1][1].args.activity.type, 3);
  peer.write(pack(3, { a: 1 })); await wait(() => got.length === 3); assert.deepEqual(got[2], [4, { a: 1 }]);
  s.show(null); await wait(() => shut === 1); const off = status({ id: '', at }); off.show({ details: 'x' }); assert.equal(off.ready, false); await new Promise((ok) => { setTimeout(ok, 30); }); assert.equal(got.length, 3); srv.close(); fs.rmSync(dir, { recursive: true });
});
