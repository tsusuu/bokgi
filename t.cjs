const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a b ')), make = () => require('./display.cjs')(dir, path.join(__dirname, 'display.ps1'));
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), kid = process.argv[2] === 'kid';
let bad = 0; const check = (ok, what, x) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, x === undefined ? '' : JSON.stringify(x)); };
(async () => {
  const d = make();
  if (kid) { const m = JSON.parse(process.argv[3]); console.log('kid', JSON.stringify(await d.set(m))); process.exit(); }
  let t = Date.now(); const a = await d.list(); console.log('list ms', Date.now() - t); check(!!a.now, 'list', a); if (!a.now) process.exit(1);
  const same = (x, y) => x.w === y.w && x.h === y.h, now = async () => (await d.list()).now;
  const m = a.modes.find((x) => !same(x, a.now) && x.w <= a.now.w && x.h >= 600) ?? a.modes.find((x) => !same(x, a.now)); check(!!m, 'another mode', m); if (!m) process.exit(1);
  check((await d.set({ w: 1234, h: 777, hz: 60 })).code === -2, 'unknown mode refused'); await wait(500);
  t = Date.now(); let r = await d.set(m); console.log('set ms', Date.now() - t); check(r.code === 0, 'set', r);
  check(same(await now(), m), 'changed'); r = await d.answer(false); check(r.kept === false, 'back', r); check(same(await now(), a.now), 'reverted');
  r = await d.set(m); t = Date.now(); check(same(await now(), m), 'changed again'); while (Date.now() - t < 18000) await wait(500); check(same(await now(), a.now), 'no answer: reverted by itself');
  r = await d.set(m); r = await d.answer(true); check(r.kept === true, 'keep', r); const l = await d.list(); check(same(l.now, m) && l.was && same(l.was, a.now), 'kept, first size remembered', [l.now, l.was]);
  await wait(3000); check(same(await now(), m), 'still kept');
  r = await d.back(); check(r.code === 0, 'back to first', r); const e = await d.list(); check(same(e.now, a.now) && e.was === null, 'first size', e.now);
  const k = spawnSync(process.execPath, [__filename, 'kid', JSON.stringify(m)], { encoding: 'utf8' }); console.log(k.stdout, k.stderr); check(same(await now(), m), 'app gone, changed'); await wait(17000); check(same(await now(), a.now), 'app gone: reverted by itself');
  process.exit(bad ? 1 : 0);
})();
