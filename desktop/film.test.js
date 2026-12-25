const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { film, steam, inside } = require('./film.cjs');
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'film-'))), put = (f, data, at) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); if (at) fs.utimesSync(f, at / 1000, at / 1000); };
const T = Date.now() - 3 * 3600_000;
async function rig(on = { game: false }) { const dir = tmp(), rec = path.join(dir, 'rec'), out = path.join(dir, 'out'); fs.mkdirSync(rec); const f = film({ dir, out, pick: async () => rec, busy: async () => on.game }); await f.folders({ add: true }); return { dir, rec, out, f, on }; }
const get = (f, p, range) => f.serve(new Request(`app://bokgi${p}`, { headers: range ? { Range: range } : {} }));

test('녹화 찾기: 고른 폴더에서 매치 뒤에 끝난 영상만, 배그가 켜져 있으면 보지 않는다', async () => {
  const { rec, f, on, dir } = await rig(); put(path.join(rec, 'a', '2026.mkv'), '0123456789', T + 1000); put(path.join(rec, 'old.mp4'), 'x', T - 9e6); put(path.join(rec, 'note.txt'), 'x', T + 1000); put(path.join(dir, 'secret.mp4'), 'secret', T + 1000); fs.symlinkSync(path.join(dir, 'secret.mp4'), path.join(rec, 'link.mp4'));
  const { list } = await f.list(T, T + 1e6); assert.deepEqual(list.map((x) => x.name), ['2026.mkv']); assert.ok(!JSON.stringify(list).includes(dir)); // 경로는 주지 않는다
  const r = await get(f, `/film/${list[0].id}/0`, 'bytes=2-5'); assert.equal(r.status, 206); assert.equal(r.headers.get('Content-Range'), 'bytes 2-5/10'); assert.equal(await r.text(), '2345'); assert.equal(await (await get(f, `/film/${list[0].id}/0`)).text(), '0123456789');
  for (const p of ['/film/99/0', `/film/${list[0].id}/1`, '/film/../film.json', '/film/1/0/../../x']) assert.equal((await get(f, p)).status, 404, p);
  fs.rmSync(path.join(rec, 'a', '2026.mkv')); fs.symlinkSync(path.join(dir, 'secret.mp4'), path.join(rec, 'a', '2026.mkv')); assert.equal((await get(f, `/film/${list[0].id}/0`)).status, 404); // 바꿔치기
  on.game = true; assert.deepEqual(await f.list(T, T + 1e6), { busy: true, list: [] }); on.game = false; await f.folders({ drop: 0 }); assert.deepEqual((await f.list(T, T + 1e6)).list, []);
});
test('쓰는 중인 녹화는 크기가 멈출 때까지 빼 둔다', async () => {
  const { rec, f } = await rig(), a = path.join(rec, 'now.mkv'); put(a, 'x'); put(path.join(rec, 'done.mkv'), 'x'); const grow = setInterval(() => fs.appendFileSync(a, 'x'), 200);
  const r = await f.list(T, Date.now() + 1000); clearInterval(grow); assert.deepEqual(r.list.map((x) => x.name), ['done.mkv']); assert.equal(r.growing, 1);
});
test('만든 영상: 있는 파일을 덮지 않고, 그만두거나 창이 닫히면 남기지 않는다', async () => {
  const { out, f } = await rig(); put(path.join(out, '킬.mp4'), 'mine');
  const s = await f.save(1, { name: '../킬', ext: 'mp4', size: 10 }); assert.equal(s.name, '킬 (2).mp4'); await f.write(1, s.id, 3, Uint8Array.of(4, 5)); await f.write(1, s.id, 0, Uint8Array.of(1, 2, 3)); await assert.rejects(f.write(2, s.id, 0, Uint8Array.of(9))); await assert.rejects(f.write(1, s.id, -1, Uint8Array.of(9)));
  assert.equal(await f.done(1, s.id), '킬 (2).mp4'); assert.deepEqual([...fs.readFileSync(path.join(out, '킬 (2).mp4'))], [1, 2, 3, 4, 5]); assert.equal(fs.readFileSync(path.join(out, '킬.mp4'), 'utf8'), 'mine');
  const b = await f.save(1, { name: 'b', ext: 'gif' }), c = await f.save(1, { name: 'c', ext: 'mp4' }); await f.drop(1, b.id); f.gone(1); await new Promise((ok) => setTimeout(ok, 100)); assert.deepEqual(fs.readdirSync(out).sort(), ['킬 (2).mp4', '킬.mp4'].sort()); await assert.rejects(f.write(1, c.id, 0, Uint8Array.of(1)));
  await assert.rejects(f.save(1, { name: 'x', ext: 'exe' })); assert.equal((await f.save(1, { name: 'x', ext: 'mp4', size: 1e18 })).full, true); assert.ok(!inside('/a/b', '/a/bc') && !inside('/a', '/a') && inside('/a', '/a/b'));
});
test('스팀 녹화: 조각을 차례로 잇고, 지워진 앞 조각만큼 시각을 민다', async () => {
  const d = path.join(tmp(), 'bg_578080_20261224_120311'), seg = (n) => `<Representation id="${n}" codecs="${n ? 'mp4a.40.2' : 'avc1.64002a'}"><SegmentTemplate timescale="1000" startNumber="1"><SegmentTimeline><S t="0" d="3000" r="3" /><S d="1000" /></SegmentTimeline></SegmentTemplate></Representation>`;
  put(path.join(d, 'session.mpd'), `<MPD>${seg(0)}${seg(1)}</MPD>`); for (const n of [0, 1]) { put(path.join(d, `init-stream${n}.m4s`), `i${n}`); for (const k of [3, 4, 5]) put(path.join(d, `chunk-stream${n}-0000${k}.m4s`), `${n}${k}`); }
  const l = await steam(d); assert.deepEqual(l.map((t) => [t.codecs, t.starts, t.end, t.parts.length]), [['avc1.64002a', [6, 9, 12], 13, 4], ['mp4a.40.2', [6, 9, 12], 13, 4]]);
  put(path.join(d, 'session.mpd'), '<MPD><AdaptationSet><SegmentTemplate timescale="10" duration="30" startNumber="1"/><Representation codecs="avc1"></Representation></AdaptationSet></MPD>'); assert.deepEqual((await steam(d))[0].starts, [6, 9, 12]);
});
test('편집용 폴더: 새 폴더에만 적고, 주소를 넣고, 그만두면 만든 것만 지운다', async () => {
  const { out, f } = await rig(), one = async (id, name) => { const s = await f.save(1, { name, ext: 'mp4', into: id }); await f.write(1, s.id, 0, Uint8Array.of(1)); return f.done(1, s.id); };
  put(path.join(out, '킬 편집용', 'mine.txt'), 'mine'); const a = await f.folder(1, '../킬 편집용'); assert.equal(a.name, '킬 편집용 (2)'); assert.equal(await one(a.id, '01 킬'), '01 킬.mp4');
  await assert.rejects(f.save(2, { name: 'x', ext: 'mp4', into: a.id })); await assert.rejects(f.save(1, { name: 'x', ext: 'mp4', into: '99' })); await assert.rejects(f.note(2, a.id, [])); await assert.rejects(f.note(1, a.id, [{ name: 'x', ext: 'sh', text: '' }]));
  await f.note(1, a.id, [{ name: '프리미어', ext: 'xml', text: '<p>{DIR}/01.mp4</p>' }]); const dir = path.join(out, a.name); assert.equal(fs.readFileSync(path.join(dir, '프리미어.xml'), 'utf8'), `<p>${require('node:url').pathToFileURL(dir).href}/01.mp4</p>`); await f.undo(1, a.id); assert.equal(fs.readdirSync(dir).length, 2);
  const b = await f.folder(1, 'b'), c = await f.folder(1, 'c'); await one(b.id, 'x'); await one(c.id, 'x'); put(path.join(out, 'c', 'note.txt'), 'mine'); await f.undo(1, b.id); const s = await f.save(1, { name: 'y', ext: 'mp4', into: c.id }); f.gone(1); await new Promise((ok) => setTimeout(ok, 150)); assert.ok(s && !fs.existsSync(path.join(out, 'b'))); assert.deepEqual(fs.readdirSync(path.join(out, 'c')), ['note.txt']);
});
