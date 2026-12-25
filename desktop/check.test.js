const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { keys, choose, recall } = require('./check.cjs');

test('배그 설정 파일: 세 폴더에서 저절로 찾고, 없을 때만 고른 파일을 읽고, 쓰지 않는다', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ini-')), was = process.env.LOCALAPPDATA; t.after(() => { recall(path.join(dir, 'none')); if (was === undefined) delete process.env.LOCALAPPDATA; else process.env.LOCALAPPDATA = was; fs.rmSync(dir, { recursive: true }); });
  const ini = (n) => `[/Script/TslGame.TslGameUserSettings]\r\nCustomInputSettins=(ActionKeyList=((ActionName="${n}",Keys=((Key=R)))),AxisKeyList=)\r\n`, mine = path.join(dir, '내 설정.ini'), memo = path.join(dir, 'ini.json'), other = path.join(dir, 'other.ini');
  process.env.LOCALAPPDATA = dir; assert.equal(keys(), null);
  fs.writeFileSync(other, 'hello'); assert.equal(choose(other, memo), false); assert.equal(fs.existsSync(memo), false); assert.equal(choose(path.join(dir, 'gone.ini'), memo), false);
  fs.writeFileSync(mine, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(ini('Picked'), 'utf16le')])); const before = fs.readFileSync(mine);
  assert.equal(choose(mine, memo), true); assert.match(keys(), /Picked/); recall(path.join(dir, 'none'));
  recall(memo); assert.match(keys(), /Picked/); // 앱을 다시 켜도 기억한다
  for (const sub of ['Windows', 'WindowsClient', 'WindowsNoEditor']) { const f = path.join(dir, 'TslGame', 'Saved', 'Config', sub); fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, 'GameUserSettings.ini'), ini(sub)); assert.match(keys(), new RegExp(`"${sub}"`)); }
  assert.deepEqual(fs.readFileSync(mine), before);
});
