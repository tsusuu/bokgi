// 배그가 남기는 로그 파일을 읽기만 한다. 게임이 켜져 있는지, 매치에 들어가고 나왔는지를 이것으로만 안다(프로세스, 메모리, 통신, 화면은 보지 않는다)
// 윈도우의 Node는 파일을 FILE_SHARE_READ | WRITE | DELETE로 열어(libuv src/win/fs.c의 fs__open) 게임이 쓰고 지우고 이름을 바꾸는 것을 막지 않는다. 읽고 나면 바로 닫는다
const fsp = require('node:fs/promises'), path = require('node:path');
const JOIN = 'JoinToDedicatedServer()', END = 'Stat DumpHitches -stop', SHUT = 'Log file closed'; // 로그에서 암호화되지 않은 줄. SHUT은 엔진이 끝날 때 적는 말이라 있으면 쓰고, 없어도 된다
const PIECE = 1 << 20, LONG = 64 << 10, MOST = 500, MIN = 60_000, MATCH = 50 * MIN, STILL = 20 * MIN, QUIET = 5 * MIN; // 한 번에 읽는 크기, 가장 긴 줄, 한 번에 넘기는 줄 수, 매치의 길이, 매치 중과 매치 밖에서 로그가 이만큼 조용하면 게임이 꺼진 것으로 본다
const STAMP = /\[(20\d\d)\.(\d\d)\.(\d\d)-(\d\d)\.(\d\d)\.(\d\d):(\d{3})\]/g;
// 로그의 시각은 엔진 설정에 따라 UTC이거나 이 PC의 시각이다. ref(파일이 마지막으로 바뀐 때)에 가까운 쪽으로 읽는다
const both = (x) => { const [y, mo, d, ...t] = x.slice(1).map(Number); return [Date.UTC(y, mo - 1, d, ...t), +new Date(y, mo - 1, d, ...t)]; };

// file(): 볼 파일, finds: 찾을 말. read()는 지난번 뒤로 붙은 줄 가운데 그 말이 든 것만 준다
function tail(file, finds) {
  let key = '', pos = 0, seen = -1, moved = 0, zone = 0;
  async function read() {
    let fd; try { fd = await fsp.open(file(), 'r'); } catch (e) { return { found: false, gone: e.code === 'ENOENT' || e.code === 'ENOTDIR', fresh: false, quiet: Infinity, lines: [] }; }
    try {
      const s = await fd.stat({ bigint: true }), size = Number(s.size), k = `${file()}|${s.dev}|${s.ino}`, fresh = k !== key || size < pos, now = Date.now(), changed = Math.min(now, Number(s.mtimeMs)); // 게임을 다시 켜면 새 파일이 된다
      if (fresh) { key = k; pos = 0; seen = -1; moved = changed; } else moved = Math.max(moved, size === seen ? changed : now);
      const lines = size === seen ? [] : await more(fd, size, seen < 0 ? moved : now); seen = size; return { found: true, fresh, quiet: Date.now() - moved, lines: lines.slice(-MOST) };
    } finally { await fd.close(); }
  }
  async function more(fd, size, ref) {
    const out = [], buf = Buffer.allocUnsafe(Math.min(PIECE, size - pos)); let last = null;
    while (pos < size) {
      const { bytesRead: n } = await fd.read(buf, 0, Math.min(buf.length, size - pos), pos); if (!n) break;
      const b = buf.subarray(0, n), end = b.lastIndexOf(10) + 1; if (!end && n < LONG) break; // 아직 다 적지 않은 줄은 다음에
      const at = new Set(); for (const f of finds) for (let i = b.indexOf(f); i >= 0 && i < end; i = b.indexOf(f, i + 1)) at.add(b.lastIndexOf(10, i) + 1);
      for (const a of [...at].sort((x, y) => x - y)) { const text = b.toString('latin1', a, Math.min(b.indexOf(10, a), a + 400)).replace(/[^\x20-\x7e]/g, ''); out.push({ text, stamp: [...text.matchAll(STAMP)][0] }); }
      last = [...b.toString('latin1', Math.max(0, end - LONG), end).matchAll(STAMP)].at(-1) ?? last; pos += end || n;
    }
    if (last) { const [utc, here] = both(last); zone = Math.abs(utc - ref) <= Math.abs(here - ref) ? 0 : 1; }
    return out.map(({ text, stamp }) => ({ text, at: stamp ? both(stamp)[zone] : ref }));
  }
  let run = Promise.resolve(); return { read: () => run = run.then(read, read) };
}

// 게임 중이라 무거운 일을 미룰지. 로그가 요즘 바뀌었으면 게임 중으로 본다. 로비에 오래 있어 로그가 조용하면 일을 하다가, 다시 움직이면 3초 안에 멈춘다
function playing(file) {
  const log = tail(file, [JOIN, END, SHUT]); let at = 0, now = null, join = 0, shut = false;
  const look = async () => {
    const r = await log.read(); if (!r.found) return !r.gone && Date.now() - ((await fsp.stat(file()).catch(() => null))?.mtimeMs ?? 0) < QUIET; // 배그가 없는 PC이거나, 있는데 열지 못함
    if (r.fresh) { join = 0; shut = false; } for (const l of r.lines) { shut = l.text.includes(SHUT); join = l.text.includes(JOIN) ? l.at : 0; }
    return !shut && r.quiet < (join && Date.now() - join < MATCH ? STILL : QUIET);
  };
  return () => { if (now && Date.now() - at < 3000) return now; at = Date.now(); return now = look(); };
}
const usual = () => (process.platform === 'win32' && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'TslGame', 'Saved', 'Logs', 'TslGame.log') : '');
module.exports = { tail, playing, usual, JOIN, END, SHUT };
