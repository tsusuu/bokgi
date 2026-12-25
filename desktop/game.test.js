const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { game, good, spread, load, closed } = require('./game.cjs');
function rig(taken = []) {
  const held = new Map(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'game-')), s = { mb: 100, cpu: 0, asked: 0, slept: 0, asleep: false };
  const make = () => game({ dir, app: { getAppMetrics: () => { s.asked++; return [{ memory: { privateBytes: s.mb * 1024, workingSetSize: 9e9 }, cpu: { percentCPUUsage: s.cpu } }]; } }, keys: { unregisterAll: () => held.clear(), register: (k, f) => !taken.includes(k) && !held.has(k) && !!held.set(k, f) }, rest: () => { s.slept++; s.asleep = true; }, wake: () => { s.asleep = false; }, resting: () => s.asleep });
  return { held, dir, s, make, g: make() };
}
test('단축키: 혼자 쓰면 글자를 막는 키와 모르는 모양은 받지 않는다', () => {
  for (const k of ['F8', 'Shift+F8', 'Ctrl+Alt+P', 'Insert', 'F24']) assert.ok(good(k), k);
  for (const k of ['A', 'Shift+A', '1', 'F25', 'Alt+Ctrl+P', 'Ctrl+', 'Escape', '', null, 'F8;x']) assert.ok(!good(k), String(k));
  assert.deepEqual(spread('F8'), ['F8', 'Shift+F8', 'Ctrl+F8', 'Ctrl+Shift+F8']); assert.deepEqual(spread('Alt+F8'), ['Alt+F8']);
});
test('꺼 두면 키도 타이머도 없고, 켠 것은 다시 켜도 남는다', () => {
  const { held, g, s, make } = rig(); assert.equal(held.size, 0); g.behind(); assert.equal(s.asked, 0); assert.equal(g.over(), false); assert.equal(s.asked, 0);
  g.set({ mark: { on: true, key: 'F7' } }); assert.deepEqual([...held.keys()], spread('F7'));
  assert.deepEqual(make().state().mark, { on: true, key: 'F7' }); assert.equal(held.size, 4);
  g.set({ mark: { on: false, key: 'F7' } }); assert.equal(held.size, 0);
});
test('다른 앱이 쓰는 키와 서로 같은 키로는 바뀌지 않는다', () => {
  const { held, g } = rig(['F9', 'Shift+F7']); g.set({ mark: { on: true, key: 'F6' } });
  assert.equal(g.set({ mark: { on: true, key: 'F9' } }).failed, 'used'); assert.equal(g.state().mark.key, 'F6'); assert.ok(held.has('F6'));
  assert.equal(g.set({ rest: { on: true, key: 'F6' } }).failed, 'same');
  assert.equal(g.set({ mark: { on: true, key: 'F7' } }).failed, undefined); assert.ok(held.has('F7') && !held.has('Shift+F7'));
});
test('순간 표시: 대기 중에도 적고, 누르고 있어도 한 번, 백업은 더하기만', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  const { held, g, s } = rig(), settle = () => new Promise((ok) => { setTimeout(ok, 30); }); g.set({ mark: { on: true, key: 'F8' } }); s.asleep = true;
  held.get('F8')(); held.get('Shift+F8')(); await settle(); t.mock.timers.tick(5000); held.get('F8')(); await settle();
  assert.deepEqual(g.moments(), [1e12, 1e12 + 5000]); assert.deepEqual(g.moments([5, 1e12, -1, 'x', 1.5]), [5, 1e12, 1e12 + 5000]);
  assert.deepEqual(g.moments({ drop: 1e12 }), [5, 1e12 + 5000]); assert.deepEqual(g.moments({ drop: 7 }), g.moments()); // 고른 것만 지운다
});
test('한도: 앱이 뒤에 있을 때 두 번 이어서 넘어야 대기로 가고, 앞에 오면 그만 본다', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { g, s } = rig(); g.set({ limit: 300 });
  s.mb = 400; assert.equal(g.over(), true); g.behind(); t.mock.timers.tick(30_000); assert.equal(s.slept, 0);
  s.mb = 200; t.mock.timers.tick(30_000); s.mb = 400; t.mock.timers.tick(60_000); assert.equal(s.slept, 0); t.mock.timers.tick(30_000); assert.equal(s.slept, 1);
  s.asleep = false; s.mb = 100; s.cpu = 20; g.behind(); t.mock.timers.tick(30_000); g.front(); t.mock.timers.tick(600_000); assert.equal(s.slept, 1);
});
test('메모리는 프로세스를 모두 더하고, 윈도우는 이 앱만 쓰는 것으로', () => assert.deepEqual(load([{ memory: { privateBytes: 1024, workingSetSize: 4096 }, cpu: { percentCPUUsage: 1 } }, { memory: { workingSetSize: 2048 }, cpu: { percentCPUUsage: 2 } }]), { mb: 3, cpu: 3 }));
test('배그가 꺼졌는지: 로그로만 보고, 확실할 때만 꺼진 것으로', async (t) => {
  const errors = t.mock.method(console, 'error', () => {}), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'log-')), f = path.join(dir, 'TslGame.log'), HOUR = 3_600_000, up = Date.now() - 24 * HOUR, line = (s) => `[2026.12.24-12.00.00:123][ 12]${s}\r\n`, SHUT = line('Log file closed, 12/24/26 21:00:00');
  const LOBBY = line('LogTsl: Lobby'), MATCH = line('LogTsl: JoinToDedicatedServer() [GameModeAliase=BATTLEROYALE]'), one = (text, hours, boot = up) => { fs.writeFileSync(f, text); const at = (Date.now() - hours * HOUR) / 1000; fs.utimesSync(f, at, at); return closed(f, () => boot)(); };
  assert.equal(await closed(f)(), false, '파일 없음'); assert.equal(errors.mock.callCount(), 0);
  assert.equal(await one(LOBBY, 0), false, '로비'); assert.equal(await one(LOBBY, 23), false, '로비에 오래 가만히'); assert.equal(await one(LOBBY + MATCH, 0), false, '매치 중'); assert.equal(await one(LOBBY + MATCH, 3), false, '비정상 종료: 끝 줄이 없음');
  assert.equal(await one(LOBBY + MATCH + SHUT, 0), true, '정상 종료'); assert.equal(await one(Buffer.concat([Buffer.alloc(3 << 20, 200), Buffer.from(`\n${SHUT}`)]), 0), true, '큰 로그');
  assert.equal(await one(SHUT + LOBBY, 0), false, '끝난 뒤에 이어 적힘'); assert.equal(await one(line('LogChat: Log file closed'), 0), false, '다른 줄에 든 같은 말'); assert.equal(await one('', 0), false, '빈 파일');
  assert.equal(await one(LOBBY + MATCH, 25), true, '비정상 종료 뒤 컴퓨터를 다시 켬'); assert.equal(await one(LOBBY, 24), false, '켠 때와 비슷하면 모름');
  // 앱이 보는 동안: 끝난 게임을 다시 켜면 새 파일이 되고, 수정 시각이 옛날 그대로여도 커지면 켜진 것
  await one(SHUT, 0); let see = closed(f, () => up); assert.equal(await see(), true); fs.renameSync(f, `${f}.old`); assert.equal(await see(), false); fs.writeFileSync(f, LOBBY); assert.equal(await see(), false); fs.appendFileSync(f, SHUT); assert.equal(await see(), true);
  await one(LOBBY, 30); see = closed(f, () => up); assert.equal(await see(), true); fs.appendFileSync(f, LOBBY); const old = (Date.now() - 30 * HOUR) / 1000; fs.utimesSync(f, old, old); assert.equal(await see(), false); assert.equal(await see(), false);
  // 읽지 못함(폴더를 파일처럼), 그리고 읽기만 한다
  assert.equal(await closed(dir, () => Date.now() + HOUR)(), false); assert.equal(errors.mock.callCount(), 1); await one(SHUT, 1); fs.chmodSync(f, 0o444); const was = fs.readFileSync(f, 'latin1'); assert.equal(await closed(f)(), true); assert.equal(fs.readFileSync(f, 'latin1'), was);
  const src = ['game', 'main', 'preload'].map((n) => fs.readFileSync(path.join(__dirname, `${n}.cjs`), 'utf8')).join(''); assert.ok(!/tasklist|TslGame\.exe|Get-Process|wmic/i.test(src));
});
test('쉴 때 하는 계산은 한도를 넘은 것으로 세지 않는다', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { g, s } = rig(); g.set({ limit: 300 }); s.cpu = 20; g.behind();
  for (let i = 0; i < 10; i++) { t.mock.timers.tick(30_000); g.calm(); } assert.equal(s.slept, 0); for (let i = 0; i < 3; i++) t.mock.timers.tick(30_000); assert.equal(s.slept, 1);
});
