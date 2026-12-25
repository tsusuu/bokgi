const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { obs } = require('./obs.cjs'), { fake: serve, wait, PASS } = require('./obs.fake.cjs');
const fake = async (x) => { const S = await serve(x); S.app = () => obs({ conf: () => S.conf, dir: path.join(S.dir, 'app'), slow: 400 }); return S; };

test('우리가 시작한 녹화만 끝내고, 끝나면 이름 뒤에 모드를 붙인다', async (t) => {
  const S = await fake(), a = S.app(); t.after(S.close); assert.equal(await a.start({ tag: 'BATTLE/../ROYALE', join: 7 }), 'ours'); assert.ok(a.on()); assert.equal(await a.start({}), 'ours'); assert.equal(S.count('StartRecord'), 1);
  assert.equal(await a.stop(), 'done'); assert.deepEqual(S.files(), ['2026-12-24 21-00-00 BATTLEROYALE.mkv']); assert.equal(await a.stop(), 'gone'); const [m] = JSON.parse(fs.readFileSync(path.join(S.dir, 'app', 'made.json'), 'utf8')).made; assert.equal(m.name, '2026-12-24 21-00-00 BATTLEROYALE.mkv'); assert.equal(m.join, 7); assert.ok(Date.now() - m.began < 5000);
  fs.writeFileSync(path.join(S.dir, '2026-12-24 21-00-01 X.mkv'), 'old'); await a.start({ tag: 'X' }); assert.equal(await a.stop(), 'done'); assert.equal(fs.readFileSync(path.join(S.dir, '2026-12-24 21-00-01 X.mkv'), 'utf8'), 'old'); assert.ok(S.files().includes('2026-12-24 21-00-01.mkv')); // 덮어쓰지 않는다
  S.remux = 'true'; await a.start({ tag: 'Y' }); await a.stop(); assert.ok(S.files().includes('2026-12-24 21-00-02.mkv')); // OBS가 mp4로 바꾸는 중
  assert.ok(!fs.readFileSync(path.join(S.dir, 'app', 'made.json'), 'utf8').includes(PASS));
});
test('직접 켠 녹화, 중간에 끄고 새로 켠 녹화는 건드리지 않는다', async (t) => {
  const S = await fake(), a = S.app(); t.after(S.close); await S.begin(); assert.equal(await a.start({ tag: 'X' }), 'busy'); assert.equal(await a.stop(), 'gone'); assert.ok(S.rec); await S.end();
  assert.equal(await a.start({ tag: 'X' }), 'ours'); await S.end(); await S.begin(); await wait(30); assert.equal(a.on(), false); assert.equal(await a.stop(), 'gone'); assert.ok(S.rec); assert.equal(S.count('StopRecord'), 0); assert.ok(S.files().every((f) => !f.includes('X')));
});
test('연결이 끊기거나 앱을 다시 켜도 우리 녹화면 이어서 끝내고, 그사이 바뀌었으면 두고 온다', async (t) => {
  const S = await fake(); t.after(S.close); assert.equal(await S.app().start({ tag: 'X' }), 'ours'); S.cut(); await wait(30); let b = S.app(); assert.equal(b.on(), true); assert.equal(await b.start({}), 'ours'); assert.equal(await b.stop(), 'done'); assert.equal(S.files()[0], '2026-12-24 21-00-00 X.mkv');
  b = S.app(); await b.start({ tag: 'X' }); S.cut(); await S.end(); await S.begin(); const f = path.join(S.dir, 'app', 'made.json'), k = JSON.parse(fs.readFileSync(f, 'utf8')); k.own.began -= 60_000; fs.writeFileSync(f, JSON.stringify(k)); b = S.app(); assert.equal(await b.stop(), 'gone'); assert.ok(S.rec); // 1분 전에 시작했어야 하는데 방금 시작한 녹화
});
test('연결하지 못하면 무엇을 바꿔야 하는지 까닭을 주고, 시험은 녹화를 만들지 않는다', async () => {
  const S = await fake(), a = S.app(); assert.deepEqual(await a.test(), { ok: '32.0.1' }); assert.deepEqual(S.asks, ['GetVersion']); S.pass = 'other'; assert.equal(await a.test(), 'auth'); S.write({ server_enabled: false }); assert.equal(await a.test(), 'off'); S.write(); S.close(); await wait(20); assert.equal(await a.start({}), 'port'); assert.equal(a.port(), S.port);
  assert.equal(await obs({ conf: () => '/none', dir: S.dir }).test(), 'none'); const D = await fake(); D.deaf = true; const d = D.app(); assert.equal(await d.start({}), 'fail'); assert.equal(d.on(), false); D.close(); // 디스크가 차서 시작하지 못함
});
test('PubgAutoRecord와 함께: 한쪽이 먼저면 다른 쪽은 물러나고, 녹화는 하나만 생기며 끝낸 쪽만 이름을 바꾼다', async (t) => {
  // 가짜 스크립트: 상태를 보고 시작하고, 시작했으면 끝낼 때 멈추고 제 방식으로 이름을 바꾼다
  const script = (S) => { let mine = false; const b = obs({ conf: () => S.conf, dir: path.join(S.dir, 'script'), slow: 400 }); return { start: async () => { mine = await b.start({ tag: 'SCRIPT' }) === 'ours'; return mine; }, stop: () => (mine ? b.stop() : 'gone') }; };
  for (const first of ['app', 'script']) { const S = await fake(), a = S.app(), s = script(S), go = { app: () => a.start({ tag: 'APP' }), script: s.start }; await go[first](); await go[first === 'app' ? 'script' : 'app'](); await Promise.all([a.stop(), s.stop()]); assert.deepEqual(S.files(), [`2026-12-24 21-00-00 ${first.toUpperCase()}.mkv`]); assert.equal(S.count('StopRecord'), 1); S.close(); }
  // 같은 순간: OBS는 시작을 줄 세워 하므로 둘 다 성공으로 답할 수 있다. 그래도 녹화와 이름은 하나고, 다른 녹화를 끊지 않는다
  const S = await fake({ lag: 30 }), a = S.app(), s = script(S); t.after(S.close); await Promise.all([a.start({ tag: 'APP' }), s.start()]); await Promise.all([a.stop(), s.stop()]); assert.equal(S.files().length, 1); assert.equal(S.rec, null); assert.ok(!/APP.*SCRIPT|SCRIPT.*APP/.test(S.files()[0])); await S.begin(); assert.equal(await a.stop(), 'gone'); assert.equal(await s.stop(), 'gone'); assert.ok(S.rec);
});
