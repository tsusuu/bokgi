const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { record } = require('./record.cjs');
const JOIN = 'JoinToDedicatedServer() [GameModeAliase=BATTLEROYALE]', END = 'Stat DumpHitches -stop', SEC = 1000, MIN = 60_000, flush = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((ok) => { setImmediate(ok); }); };
// 시계를 돌리며 로그에 줄을 넣고 OBS에 무엇을 언제 시켰는지 적는다
async function rig(t, { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'record-')), set = {}, T0 = 1_800_000_000_000, rival = false, own = false, lines = [], on = true } = {}) {
  if (!t.mock.timers.on) { t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T0 }); t.mock.timers.on = true; }
  const R = { busy: false, off: null }, S = { dir, did: [], polls: 0, own, R, log: { lines, fresh: true, moved: Date.now(), found: true } }, at = () => (Date.now() - T0) / SEC;
  const rec = { start: async (x) => { if (R.off) return R.off; if (S.own) return 'ours'; if (R.busy) return 'busy'; S.own = true; S.did.push(['start', at(), x.tag]); return 'ours'; }, stop: async () => { if (!S.own) return 'gone'; S.own = false; S.did.push(['stop', at()]); return 'done'; }, on: () => S.own, test: async () => 'port', port: () => 4455 };
  S.put = (text, ms = Date.now()) => { S.log.lines.push({ at: ms, text }); S.log.moved = Date.now(); }; S.fresh = () => { S.log.fresh = true; S.log.lines = []; S.log.moved = Date.now(); };
  S.p = record({ dir, log: () => ({ read: async () => { S.polls++; if (S.broken) throw new Error('log'); const { lines: l, fresh, moved, found } = S.log; S.log.lines = []; S.log.fresh = false; return { found, fresh, quiet: Date.now() - moved, lines: l }; } }), rec, rival: () => rival });
  S.go = async (sec, step = SEC) => { for (let i = 0; i < sec * SEC; i += step) { t.mock.timers.tick(step); await flush(4); } }; if (on) { await S.p.do('set', set); await S.p.do('on'); } else await S.p.start(); await flush(); return S;
}

test('주기와 지연 조합마다 시작과 끝이 늦는 정도가 화면에 보이는 값을 넘지 않는다', async (t) => {
  const { lateBy } = await import('../web/public/film.js'), table = [];
  for (const delay of [0, 30, 60, 120]) for (const every of [5, 10, 30, 60]) {
    const S = await rig(t, { set: { delay, every } }); let a = 0, b = 0; const seen = async () => { const n = S.polls; while (S.polls === n) await S.go(1); }; // 로그를 본 때부터 0.02·0.5·1초 뒤에 접속하고 나간다. 본 바로 뒤가 가장 늦다
    for (const gap of [0.02, 0.5, 1]) { const n = S.did.length; await seen(); await S.go(gap, gap * SEC); const j = Date.now(); S.put(JOIN); await S.go(delay + every * 2 + 5); await seen(); await S.go(gap, gap * SEC); const e = Date.now(); S.put(END); await S.go(every * 2 + 2); const l = S.did.slice(n).map((x) => x[1] * SEC + 1_800_000_000_000); assert.equal(l.length, 2, `${delay}/${every}`); a = Math.max(a, (l[0] - j) / SEC - delay); b = Math.max(b, (l[1] - e) / SEC); }
    const [x, y] = lateBy(delay, every); assert.ok(a <= x + 1 && b <= y + 1, `지연 ${delay} 주기 ${every}: ${a} ${b}`); assert.ok(b > y - 2 && a > x - 2, `지연 ${delay} 주기 ${every}: ${a}/${x} ${b}/${y}`); table.push(`지연 ${delay} 주기 ${every}: 시작 ${a.toFixed(1)}초(표시 ${x}), 끝 ${b.toFixed(1)}초(표시 ${y})`); await S.p.do('off');
  }
  t.diagnostic(table.join('\n'));
});
test('매치 흐름: 짧은 매치, 한 번에 읽힌 끝과 다음 접속, 재접속, 튕김, 50분', async (t) => {
  const S = await rig(t, { set: { every: 60 } }), n = () => S.did.map((x) => x[0]).join(' ');
  await S.go(1); S.put(JOIN); await S.go(20); S.put(END); await S.go(130); assert.equal(n(), ''); // 주기 사이에 시작하고 끝남
  S.put(JOIN); await S.go(125); assert.equal(n(), 'start'); await S.go(300); S.put(END); await S.go(10); S.put(JOIN); await S.go(130); assert.equal(n(), 'start stop start'); // 끝과 다음 접속
  await S.go(60); S.put(JOIN); await S.go(130); assert.equal(n(), 'start stop start'); // 같은 매치에 다시 접속
  S.fresh(); await S.go(61); assert.equal(n(), 'start stop start stop'); S.put(JOIN); await S.go(130); assert.equal(n(), 'start stop start stop start'); // 튕겨서 새 로그
  const began = S.did.at(-1)[1]; for (let i = 0; i < 52; i++) { S.log.moved = Date.now(); await S.go(60, 5000); } assert.equal(n(), 'start stop start stop start stop'); assert.ok(S.did.at(-1)[1] - began <= 50 * 60 + 60); await S.go(300, 5000); assert.equal(S.did.length, 6);
});
test('OBS가 늦게 켜지면 그때부터, 직접 켠 녹화가 있으면 그 매치는 두고, 모드를 가리고, 다른 스크립트가 있으면 뒤로 물러난다', async (t) => {
  let S = await rig(t); S.R.off = 'port'; S.put(JOIN); await S.go(100); assert.deepEqual(S.did, []); assert.deepEqual(S.p.do('state').say, { k: 'off', why: 'port' }); S.R.off = null; await S.go(11); assert.equal(S.did.length, 1); S.put(END); await S.go(11);
  S.R.off = 'auth'; S.put(JOIN); await S.go(90); S.put(END); await S.go(11); S.R.off = null; await S.go(60); assert.equal(S.did.length, 2); S.R.busy = true; S.put(JOIN); await S.go(80); S.R.busy = false; await S.go(100); assert.equal(S.did.length, 2); S.put(END); await S.go(11); await S.p.do('off');
  S = await rig(t, { set: { mode: 'battle' } }); S.put(JOIN.replace('BATTLEROYALE', 'TRAINING')); await S.go(100); assert.equal(S.did.length, 0); S.put(END); await S.go(11); S.put(JOIN); await S.go(75); assert.equal(S.did.length, 1); await S.p.do('off');
  S = await rig(t, { rival: true }); const j = Date.now(); S.put(JOIN); await S.go(90); assert.equal(Math.round(S.did[0][1] - (j - 1_800_000_000_000) / SEC), 75);
});
test('앱을 다시 켬: 하던 매치는 이어 가고, 끝났거나 오래된 매치는 시작하지 않는다', async (t) => {
  // 매치 도중에 켬: 지난 줄들이 한꺼번에 온다
  const boot = async (lines, quiet = 0) => { const N = await rig(t, { set: {} }); await N.p.do('off'); N.did.length = 0; for (const [text, ago] of lines) N.put(text, Date.now() - ago); N.log.moved = Date.now() - quiet; N.log.fresh = true; await N.p.do('on'); await N.go(12); const l = N.did.map((x) => x[0]); await N.p.do('off'); return l.join(' '); };
  assert.equal(await boot([[JOIN, 40 * MIN], [END, 20 * MIN], [JOIN, 5 * MIN]]), 'start'); assert.equal(await boot([[JOIN, 40 * MIN], [END, 20 * MIN]]), ''); assert.equal(await boot([[JOIN, 55 * MIN]]), ''); assert.equal(await boot([[JOIN, 30 * MIN]], 25 * MIN), '');
  // 녹화 중에 앱이 죽었다가: 같은 매치면 이어 가고, 그사이 끝났으면 끝낸다
  for (const [more, want] of [[[], ''], [[END], 'stop'], [null, 'stop']]) { const N = await rig(t), at = Date.now(); N.put(JOIN); await N.go(70); assert.equal(N.own, true); const f = path.join(N.dir, 'set.json'), was = fs.readFileSync(f); await N.p.do('off'); fs.writeFileSync(f, was); const K = await rig(t, { dir: N.dir, own: true, on: false, lines: more === null ? [{ text: JOIN, at: at + 65_000 }] : [{ text: JOIN, at }, ...more.map((text) => ({ text, at: Date.now() }))] }); await K.go(12); assert.equal(K.did.filter((x) => x[0] === 'stop').length ? 'stop' : '', want); await K.p.do('off'); }
  // 녹화 중에 앱을 정상으로 껐다 켬: 하던 녹화는 끝났고, 매치가 이어지면 남은 부분을 새로 녹화한다
  const N = await rig(t), at = Date.now(); N.put(JOIN); await N.go(70); await N.p.end(); assert.equal(N.own, false); const K = await rig(t, { dir: N.dir, on: false, lines: [{ text: JOIN, at }] }); await K.go(5); assert.equal(K.own, true); assert.equal(K.p.do('state').on, true); await K.p.do('off');
});
test('끄면 하던 녹화를 끝내고 로그를 더 보지 않으며, 설정은 다시 켤 때와 앱을 새로 깐 뒤에도 남는다', async (t) => {
  const S = await rig(t, { set: { delay: 30, every: 5, mode: 'battle', junk: 1 } }); S.put(JOIN); await S.go(40); assert.equal(S.own, true); let s = await S.p.do('off'); assert.equal(S.own, false); assert.deepEqual([s.on, s.say, s.rival], [false, null, false]);
  const n = S.polls; S.put(JOIN); await S.go(300); assert.equal(S.polls, n); assert.equal(S.did.length, 2); await S.p.do('set', { delay: 7, every: '5', mode: 'x' }); assert.deepEqual(S.p.do('state').set, { delay: 30, every: 5, mode: 'battle' }); // 목록에 없는 값은 받지 않는다
  let N = await rig(t, { dir: S.dir, on: false }); assert.deepEqual([N.polls, N.p.do('state').on], [0, false]); s = await N.p.do('on'); assert.deepEqual(s.set, { delay: 30, every: 5, mode: 'battle' }); await N.p.end(); N = await rig(t, { dir: S.dir, on: false }); assert.equal(N.p.do('state').on, true); assert.ok(N.polls > 0); await N.p.do('off'); assert.equal(N.p.do('constructor'), null);
});
test('로그를 읽다 틀리면 하던 녹화를 끝내고 멈추며, 다시 켜면 돈다', async (t) => {
  t.mock.method(console, 'error', () => {}); const S = await rig(t); S.put(JOIN); await S.go(70); S.broken = true; await S.go(11); assert.deepEqual([S.own, S.p.do('state').bad], [false, true]); S.broken = false; const s = await S.p.do('on'); assert.deepEqual([s.bad, s.say.k !== null], [false, true]); await S.p.do('off');
});
test('main.cjs는 켤 때까지 record.cjs와 obs.cjs를 불러오지 않는다', () => {
  const l = fs.readFileSync(path.join(__dirname, 'main.cjs'), 'utf8').split('\n').filter((x) => /require\('\.\/(obs|record)\.cjs'\)/.test(x)); assert.equal(l.length, 1); assert.match(l[0], /const recorder = \(\) =>/);
});
