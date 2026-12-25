// 디스코드 활동 표시: 이 PC에 켜진 디스코드 앱에 바로 말한다. 우리 서버는 거치지 않는다. 연결을 끊으면 디스코드가 표시를 지운다. 매치를 볼 때만 이어져 있다
const net = require('node:net'), path = require('node:path'), { randomUUID } = require('node:crypto');
const ID = '1580873124424060973'; // 봇과 로그인에 쓰는 디스코드 앱(Pluno)의 공개 번호. 그 앱의 이름이 프로필에 나온다. 비우면 설정에 줄이 나오지 않는다
const pipe = (n, env = process.env, win = process.platform === 'win32') => (win ? `\\\\?\\pipe\\discord-ipc-${n}` : path.join(env.XDG_RUNTIME_DIR || env.TMPDIR || '/tmp', `discord-ipc-${n}`));
const pack = (op, d) => { const b = Buffer.from(JSON.stringify(d)), h = Buffer.alloc(8); h.writeInt32LE(op); h.writeInt32LE(b.length, 4); return Buffer.concat([h, b]); };
function status({ id = ID, at = pipe } = {}) {
  let sock = null, now = null, live = false; // now: 보여 줄 것
  const tell = () => sock.write(pack(1, { cmd: 'SET_ACTIVITY', nonce: randomUUID(), args: { pid: process.pid, activity: { type: 3, instance: false, ...now } } }));
  // 디스코드가 여럿 켜져 있으면 번호가 올라간다. 꺼져 있으면 그만두고 다음 매치를 열 때 다시 해 본다
  const dial = (n) => {
    if (n > 9 || !now) return; let buf = Buffer.alloc(0), ok = live = false;
    const s = sock = net.connect(at(n));
    s.on('connect', () => s.write(pack(0, { v: 1, client_id: id })));
    s.on('data', (b) => {
      buf = Buffer.concat([buf, b]);
      while (buf.length >= 8) {
        const op = buf.readInt32LE(), len = buf.readInt32LE(4); if (len < 0 || len > 1 << 20) return void s.destroy(); if (buf.length < 8 + len) return;
        const body = buf.subarray(8, 8 + len); buf = buf.subarray(8 + len);
        if (op === 3) s.write(pack(4, JSON.parse(body)));
        else if (op === 2) return void s.destroy();
        else if (!ok && op === 1) { ok = live = true; if (now) tell(); }
      }
    });
    s.on('error', () => {}); s.on('close', () => { if (sock !== s) return; sock = null; if (!ok) dial(n + 1); });
  };
  return {
    ready: !!id,
    // { details, state } · null이면 지운다
    show(x) {
      now = x && id ? { details: String(x.details).slice(0, 128), ...(x.state && { state: String(x.state).slice(0, 128) }), timestamps: { start: Date.now() } } : null;
      if (!now) { const s = sock; sock = null; s?.destroy(); } else if (!sock) dial(0); else if (live) tell(); // 아직 인사 중이면 답이 왔을 때 지금 것을 보낸다
    },
  };
}
module.exports = { status, pipe, pack };
