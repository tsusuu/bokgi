const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { tail, playing, JOIN, END, SHUT } = require('./log.cjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'log-')), two = (n, k = 2) => String(n).padStart(k, '0');
const stamp = (ms, utc) => { const d = new Date(ms), g = (k) => d[`get${utc ? 'UTC' : ''}${k}`](); return `[${g('FullYear')}.${two(g('Month') + 1)}.${two(g('Date'))}-${two(g('Hours'))}.${two(g('Minutes'))}.${two(g('Seconds'))}:${two(d.getMilliseconds(), 3)}][ 12]`; };
const join = (ms, utc, mode = 'BATTLEROYALE') => `${stamp(ms, utc)}LogTsl: ${JOIN} [GameModeAliase=${mode}]\r\n`, end = (ms, utc) => `${stamp(ms, utc)}Cmd: ${END}\r\n`;
const junk = (n) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = i % 97 ? 128 + (i * 31) % 120 : 10; return b; };

test('로그: 새로 붙은 줄만, 덜 적힌 줄은 다 적힌 다음에, 시각은 UTC와 이 PC의 시각을 가려 읽는다', async () => {
  const zone = process.env.TZ; process.env.TZ = 'Asia/Seoul'; try {
    for (const utc of [true, false]) {
      const f = path.join(tmp(), 'TslGame.log'), now = Date.now(), log = tail(() => f, [JOIN, END]); assert.deepEqual((await log.read()).found, false);
      fs.writeFileSync(f, Buffer.concat([junk(3 << 20), Buffer.from(join(now - 90_000, utc)), junk(5000), Buffer.from('\n')])); let r = await log.read(); assert.equal(r.fresh, true); assert.equal(r.lines.length, 1); assert.ok(Math.abs(r.lines[0].at - (now - 90_000)) < 5, `utc ${utc}`);
      assert.deepEqual((await log.read()).lines, []); const line = end(now, utc); fs.appendFileSync(f, line.slice(0, 30)); assert.deepEqual((await log.read()).lines, []); fs.appendFileSync(f, line.slice(30)); r = await log.read(); assert.equal(r.lines.length, 1); assert.ok(r.lines[0].text.includes(END)); assert.equal(r.fresh, false); assert.ok(r.quiet < 1000);
      fs.renameSync(f, `${f}.old`); fs.writeFileSync(f, join(now, utc) + end(now + 1, utc) + join(now + 2, utc)); r = await log.read(); assert.equal(r.fresh, true); assert.equal(r.lines.length, 3); // 새 파일
      fs.truncateSync(f, 0); r = await log.read(); assert.equal(r.fresh, true); assert.deepEqual(r.lines, []);
    }
  } finally { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; }
});
test('로그: 줄바꿈 없이 아주 긴 줄도 지나가고, 게임이 이름을 바꾸거나 지우는 것을 막지 않는다', async () => {
  const f = path.join(tmp(), 'TslGame.log'), log = tail(() => f, [JOIN]); fs.writeFileSync(f, Buffer.concat([Buffer.alloc(200 << 10, 65), Buffer.from(`\n${join(Date.now(), true)}`)])); assert.equal((await log.read()).lines.length, 1);
  const r = log.read(); fs.unlinkSync(f); await r; assert.equal((await log.read()).gone, true);
});
test('게임 중인지: 프로세스를 보지 않고 로그로만', async () => {
  const dir = tmp(), f = path.join(dir, 'Logs', 'TslGame.log'), MIN = 60_000, now = Date.now(), one = async (text, quiet) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); fs.utimesSync(f, (now - quiet) / 1000, (now - quiet) / 1000); return playing(() => f)(); };
  assert.equal(await playing(() => f)(), false); assert.equal(await playing(() => '')(), false); // 배그가 없는 PC
  assert.equal(await one('x\n', MIN), true); assert.equal(await one('x\n', 6 * MIN), false); // 상태를 모름: 5분
  assert.equal(await one(join(now - 20 * MIN, true), 10 * MIN), true); assert.equal(await one(join(now - 30 * MIN, true), 21 * MIN), false); assert.equal(await one(join(now - 51 * MIN, true), 6 * MIN), false); // 매치 중: 20분, 접속 뒤 50분
  assert.equal(await one(join(now - 20 * MIN, true) + end(now - 6 * MIN, true), 6 * MIN), false); assert.equal(await one(`${stamp(now, true)}${SHUT}, 12/24/26\n`, 0), false);
  const p = playing(() => f); assert.equal(await one('x\n', 9 * MIN), false); assert.equal(await p(), false); fs.appendFileSync(f, 'y\n'); assert.equal(await p(), false); await new Promise((ok) => setTimeout(ok, 3100)); assert.equal(await p(), true); // 로비에 오래 있다가 다시 움직임
  const src = ['main', 'film', 'log', 'obs', 'record'].map((n) => fs.readFileSync(path.join(__dirname, `${n}.cjs`), 'utf8')).join(''); assert.ok(!/tasklist|TslGame\.exe|Get-Process/i.test(src));
});
