// 녹화 영상: 사람이 고른 폴더에서 매치와 때가 겹치는 파일을 찾아 화면에 읽어 주고, 화면이 만든 영상을 동영상 폴더의 Pluno에 새 파일로 적는다. 원본은 읽기만 한다
// 화면은 웹에서 오므로 경로를 받지 않는다. 화면이 아는 것은 여기서 붙인 번호뿐이다
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), { Readable } = require('node:stream'), { pathToFileURL } = require('node:url');
const KIND = /\.(mp4|m4v|mov|mkv|webm)$/i, TYPE = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska', '.webm': 'video/webm' };
const DEEP = 4, MOST = 5000, SHOWN = 40, FOLDERS = 4, ROOM = 1e9, PIECE = 32 << 20; // 폴더 깊이, 볼 파일 수, 보여 줄 수, 고를 폴더 수, 남겨 둘 디스크, 한 번에 받는 크기
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), inside = (dir, f) => { const r = path.relative(dir, f); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };

// 스팀 녹화(DASH): 폴더 안의 session.mpd와 init-stream0.m4s, chunk-stream0-00001.m4s…. 0은 영상, 1은 소리. 조각이 시작하는 초를 함께 준다
async function steam(dir) {
  const names = await fsp.readdir(dir), mpd = await fsp.readFile(path.join(dir, 'session.mpd'), 'utf8').catch(() => ''), sets = mpd.split(/<Representation\b/).slice(1), out = [];
  for (const n of [0, 1]) {
    const nums = names.map((f) => new RegExp(`^chunk-stream${n}-(\\d+)\\.m4s$`).exec(f)).filter(Boolean).sort((a, b) => a[1] - b[1]), init = `init-stream${n}.m4s`; if (!nums.length || !names.includes(init)) continue;
    const parts = await Promise.all([init, ...nums.map((x) => x[0])].map(async (f) => { const file = path.join(dir, f), s = await fsp.stat(file); return { file, size: s.size, ended: s.mtimeMs }; }));
    // SegmentTemplate은 Representation 안에도, 그 앞(AdaptationSet)에도 올 수 있다
    const set = sets[n] ?? '', head = /<SegmentTemplate\b[^>]*>/.exec(set)?.[0] ?? [...mpd.matchAll(/<SegmentTemplate\b[^>]*>/g)][n]?.[0] ?? '', num = (k, v) => Number(new RegExp(`\\b${k}="(\\d+)"`).exec(head)?.[1] ?? v), scale = num('timescale', 1), first = num('startNumber', 1);
    let t = 0; const line = [...(/<SegmentTimeline>([\s\S]*?)<\/SegmentTimeline>/.exec(set)?.[1] ?? '').matchAll(/<S\b[^>]*>/g)].flatMap(([s]) => { const v = (k) => { const x = new RegExp(`\\b${k}="(\\d+)"`).exec(s); return x && Number(x[1]); }; t = v('t') ?? t; return Array.from({ length: Math.min(MOST, (v('r') ?? 0) + 1) }, () => { const at = t; t += v('d'); return at / scale; }); });
    const step = num('duration', 0) / scale, gone = Math.max(0, line.length - nums.length); // 오래된 조각은 스팀이 지운다
    const starts = nums.map((x, i) => (line.length ? line[gone + i] ?? line.at(-1) : (Number(x[1]) - first) * step)), codecs = /\bcodecs="([^"]+)"/.exec(set)?.[1] ?? '';
    out.push({ parts, starts, codecs, end: line.length ? t / scale : starts.at(-1) + step });
  }
  return out[0] ? out : null;
}
// 이어 붙인 파일처럼 [from, to)만 읽는다
async function* slice(parts, from, to) { let at = 0; for (const p of parts) { const a = Math.max(from, at) - at, b = Math.min(to, at + p.size) - at; if (b > a) yield* fs.createReadStream(p.file, { start: a, end: b - 1, highWaterMark: 1 << 20 }); at += p.size; if (at >= to) return; } }

// out: 만든 영상을 두는 폴더, pick: 폴더 고르는 창, busy: 게임 중인지(log.cjs), made(): 앱이 자동으로 녹화한 것들 [{ name, began, join }]
function film({ dir, out, pick, busy, made = () => [] }) {
  const file = path.join(dir, 'film.json'), known = new Map(), saves = new Map(), sets = new Map(); let n = 0, folders = [];
  try { folders = JSON.parse(fs.readFileSync(file, 'utf8')).folders.filter((f) => typeof f === 'string' && path.isAbsolute(f)).slice(0, FOLDERS); } catch { /* 처음 */ }
  const keep = () => { fs.writeFileSync(`${file}.new`, JSON.stringify({ folders })); fs.renameSync(`${file}.new`, file); };
  const id = (key, x) => { const old = [...known].find(([, v]) => v.key === key)?.[0] ?? String(++n); known.set(old, { ...x, key }); return old; };
  // 고른 폴더 밖을 가리키는 바로가기(링크)는 따라가지 않는다
  async function* walk(top, dir, deep) {
    for (const e of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const f = path.join(dir, e.name); if (e.isFile() && e.name === 'session.mpd') yield { dir }; else if (e.isFile() && KIND.test(e.name)) yield { file: f }; else if (e.isDirectory() && deep && !e.name.startsWith('.')) yield* walk(top, f, deep - 1);
    }
  }
  async function find(x) {
    if (x.file) { const s = await fsp.stat(x.file); return { name: path.basename(x.file), parts: [{ file: x.file, size: s.size }], size: s.size, ended: s.mtimeMs, born: s.birthtimeMs, type: TYPE[path.extname(x.file).toLowerCase()] }; }
    const l = await steam(x.dir); if (!l) return null; const all = l.flatMap((t) => t.parts);
    return { name: path.basename(x.dir), size: all.reduce((a, p) => a + p.size, 0), ended: Math.max(...all.map((p) => p.ended)), born: null, type: 'video/mp4', tracks: l };
  }
  const drop = async (k) => { const s = saves.get(k); if (!s) return; saves.delete(k); await s.fd.close().catch(() => {}); await fsp.rm(s.part, { force: true }); };
  const clean = (name) => name.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/^[. ]+/, '').slice(0, 80).trim() || 'Pluno';
  // 편집용 폴더: 만들다 그만두면 여기서 만든 파일만 지우고, 비었으면 폴더도 지운다
  const wipe = async (k) => { const s = sets.get(k); if (!s) return; sets.delete(k); for (const f of s.files) await fsp.rm(f, { force: true }).catch(() => {}); await fsp.rmdir(s.dir).catch(() => {}); };
  return {
    // x: { add: true } 고르는 창을 띄운다, { drop: 번째 }
    async folders(x, from) {
      if (x?.add && folders.length < FOLDERS) { const f = await pick(from); if (f) { const real = await fsp.realpath(f); if (!folders.includes(real)) { folders.push(real); keep(); } } }
      if (Number.isInteger(x?.drop)) { folders = folders.filter((_, i) => i !== x.drop); keep(); }
      return folders;
    },
    // 매치(ms)와 겹칠 수 있는 녹화. 매치가 시작한 뒤에 끝난 것만. 쓰는 중인 파일은 크기가 멈출 때까지 뺀다
    async list(from, to) {
      if (!Number.isFinite(from) || !Number.isFinite(to)) return { list: [] }; if (await busy()) return { busy: true, list: [] };
      const l = []; let seen = 0, growing = 0; for (const top of folders) for await (const x of walk(top, top, DEEP)) { if (++seen > MOST) break; const f = await find(x).catch(() => null); if (f?.size && f.ended >= from && !(f.born && f.born <= f.ended && f.born > to)) l.push({ ...f, x }); }
      l.sort((a, b) => Math.abs(a.ended - to) - Math.abs(b.ended - to)); l.splice(SHOWN);
      const fresh = l.filter((f) => Date.now() - f.ended < 15_000); if (fresh.length) { await wait(1500); for (const f of fresh) if ((await find(f.x).catch(() => null))?.size !== f.size) { l.splice(l.indexOf(f), 1); growing++; } }
      const auto = new Map(made().map((x) => [x.name, { start: x.began, join: x.join }]));
      return { growing, list: l.map((f) => ({ id: id(f.x.file ?? f.x.dir, f), name: f.name, size: f.size, ended: f.ended, born: f.born, ...auto.get(f.name), ...(f.tracks && { steam: f.tracks.map((t) => ({ codecs: t.codecs, sizes: t.parts.map((p) => p.size), starts: t.starts, end: t.end })) }) })) };
    },
    // app://bokgi/film/<번호>/<0 영상, 1 소리>. 넓은 파일도 달라는 곳만 흘려 준다
    async serve(req) {
      const [, k, t] = /^\/film\/(\d+)\/([01])$/.exec(new URL(req.url).pathname) ?? [], f = known.get(k), parts = f?.tracks ? f.tracks[t]?.parts : t === '0' ? f?.parts : null; if (!parts) return new Response('', { status: 404 });
      for (const p of parts) { const real = await fsp.realpath(p.file).catch(() => ''); if (!folders.some((d) => inside(d, real))) return new Response('', { status: 404 }); if (parts.length > 1) break; } // 그사이 폴더를 뺐거나 바꿔치기했으면
      const size = parts.reduce((a, p) => a + p.size, 0), r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('Range') ?? ''), from = r ? Number(r[1]) : 0, to = Math.min(size, r?.[2] ? Number(r[2]) + 1 : size);
      if (from >= to) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(Readable.toWeb(Readable.from(slice(parts, from, to), { objectMode: false, highWaterMark: 1 << 20 })), { status: r ? 206 : 200, headers: { 'Content-Type': f.type, 'Accept-Ranges': 'bytes', 'Content-Length': String(to - from), 'Cache-Control': 'no-store', ...(r && { 'Content-Range': `bytes ${from}-${to - 1}/${size}` }) } });
    },
    // 새 파일로만 적는다. 같은 이름이 있으면 번호를 붙이고, 끝날 때까지는 .part다. size: 어림한 크기
    async save(who, { name, ext, size, into } = {}) {
      const set = into === undefined ? null : sets.get(into), at = set?.dir ?? out; if (!['mp4', 'mkv', 'webm', 'gif'].includes(ext) || typeof name !== 'string' || (into !== undefined && set?.who !== who)) throw new Error('save'); await fsp.mkdir(out, { recursive: true });
      const d = await fsp.statfs(out), left = d.bavail * d.bsize; if (left < (Number(size) || 0) + ROOM) return { full: true, left };
      const base = clean(name);
      for (let i = 1; i < 1000; i++) { const to = path.join(at, `${base}${i > 1 ? ` (${i})` : ''}.${ext}`), part = `${to}.part`; if (fs.existsSync(to)) continue; try { const fd = await fsp.open(part, 'wx'), k = String(++n); saves.set(k, { who, fd, part, to, set }); return { id: k, name: path.basename(to), left }; } catch (e) { if (e.code !== 'EEXIST') throw e; } }
      throw new Error('name');
    },
    async write(who, k, at, bytes) { const s = saves.get(k); if (s?.who !== who || !Number.isSafeInteger(at) || at < 0 || !(bytes instanceof Uint8Array) || bytes.length > PIECE) throw new Error('write'); let done = 0; while (done < bytes.length) done += (await s.fd.write(bytes, done, bytes.length - done, at + done)).bytesWritten; },
    async done(who, k) { const s = saves.get(k); if (s?.who !== who) throw new Error('done'); saves.delete(k); await s.fd.sync().catch(() => {}); await s.fd.close(); await fsp.link(s.part, s.to).then(() => fsp.rm(s.part), async (e) => { if (e.code === 'EEXIST') throw e; await fsp.rename(s.part, s.to); }); s.set?.files.push(s.to); return path.basename(s.to); }, // link는 있는 파일을 덮지 않는다. 링크를 못 만드는 디스크에서만 옮긴다
    drop: async (who, k) => { if (saves.get(k)?.who === who) await drop(k); },
    // 편집용: 새 폴더를 만들고(folder), 그 안에 영상(save의 into)과 글 파일(note)을 적는다. 글 파일을 적으면 다 만든 것이라 더는 지우지 않는다
    async folder(who, name) {
      if (typeof name !== 'string') throw new Error('folder'); await fsp.mkdir(out, { recursive: true });
      for (let i = 1; i < 1000; i++) { const dir = path.join(out, `${clean(name)}${i > 1 ? ` (${i})` : ''}`); try { await fsp.mkdir(dir); const k = String(++n); sets.set(k, { who, dir, files: [] }); return { id: k, name: path.basename(dir) }; } catch (e) { if (e.code !== 'EEXIST') throw e; } }
      throw new Error('name');
    },
    // files: [{ name, ext, text }]. 글의 {DIR}은 폴더의 주소로 바꾼다
    async note(who, k, files) {
      const s = sets.get(k); if (s?.who !== who || !Array.isArray(files) || files.some((f) => !['srt', 'xml', 'fcpxml'].includes(f?.ext) || typeof f.name !== 'string' || typeof f.text !== 'string')) throw new Error('note');
      const url = pathToFileURL(s.dir).href.replaceAll('&', '&amp;'); for (const f of files) { const to = path.join(s.dir, `${clean(f.name)}.${f.ext}`); await fsp.writeFile(to, f.text.replaceAll('{DIR}', () => url), { flag: 'wx' }); s.files.push(to); }
      sets.delete(k);
    },
    undo: async (who, k) => { if (sets.get(k)?.who === who) await wipe(k); },
    gone: (who) => { Promise.all([...saves].filter(([, s]) => s.who === who).map(([k]) => drop(k))).then(() => Promise.all([...sets].filter(([, s]) => s.who === who).map(([k]) => wipe(k)))).catch(console.error); }, // 창이 닫히거나 다시 그려지면 만들던 파일을 지운다
    out, busy,
  };
}
module.exports = { film, steam, inside };
