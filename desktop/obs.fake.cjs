// 시험에 쓰는 가짜 OBS 서버와 배그 로그
const assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http'), { createHash } = require('node:crypto');
const sha = (s) => createHash('sha256').update(s).digest('base64'), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), PASS = 'fake-pass-word';
// 가짜 OBS: obs-websocket 5.x의 Hello·Identify·요청·소식 가운데 쓰는 것만
async function fake({ pass = PASS, port = 0, lag = 5 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-')), conf = path.join(dir, 'config.json'), S = { rec: null, dir, conf, asks: [], remux: 'false', deaf: false, pass }, socks = new Set(); let n = 0;
  const srv = http.createServer().on('upgrade', (q, s) => {
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
    const raw = (op, b) => s.writable && s.write(Buffer.concat([Buffer.from(b.length < 126 ? [128 | op, b.length] : [128 | op, 126, b.length >> 8, b.length & 255]), b])), send = (o) => raw(1, Buffer.from(JSON.stringify(o))), one = { send, in: false }; let buf = Buffer.alloc(0); s.on('error', () => {}); s.on('close', () => socks.delete(one)); one.end = () => s.destroy(); socks.add(one);
    send({ op: 0, d: { obsWebSocketVersion: '5.6.0', rpcVersion: 1, authentication: { challenge: 'ch', salt: 'sa' } } });
    s.on('data', (b) => { buf = Buffer.concat([buf, b]); for (;;) { if (buf.length < 6) return; let len = buf[1] & 127, at = 2; if (len === 126) { len = buf.readUInt16BE(2); at = 4; } if (buf.length < at + 4 + len) return; const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + len)).map((v, i) => v ^ mask[i % 4]), op = buf[0] & 15; buf = buf.subarray(at + 4 + len); if (op === 8) return s.end(); if (op === 1) hear(one, JSON.parse(data)); } });
    one.bye = (code) => { raw(8, Buffer.from([code >> 8, code & 255])); s.end(); };
  });
  const tell = (state, p) => { for (const c of socks) if (c.in) c.send({ op: 5, d: { eventType: 'RecordStateChanged', eventIntent: 64, eventData: { outputActive: !!S.rec, outputState: `OBS_WEBSOCKET_OUTPUT_${state}`, outputPath: p ?? null } } }); };
  S.begin = async () => { if (S.rec || S.deaf) return; const p = path.join(dir, `2026-12-24 21-00-${String(n++).padStart(2, '0')}.mkv`); fs.writeFileSync(p, `video ${n}`); S.rec = { p, at: Date.now() }; await wait(lag); tell('STARTED', p); }; S.end = async () => { const { p } = S.rec ?? {}; if (!p) return; S.rec = null; await wait(lag); tell('STOPPED', p); }; S.cut = () => { for (const c of socks) c.end(); }; S.files = () => fs.readdirSync(dir).filter((f) => f.endsWith('.mkv')).sort(); S.count = (t) => S.asks.filter((x) => x === t).length;
  const DO = { GetVersion: () => ({ obsVersion: '32.0.1' }), GetRecordStatus: () => ({ outputActive: !!S.rec, outputDuration: S.rec ? Date.now() - S.rec.at : 0 }), GetProfileParameter: () => ({ parameterValue: S.remux }), StartRecord: () => (S.rec ? 500 : (S.begin(), {})), StopRecord: () => (S.rec ? (S.end(), {}) : 501) };
  function hear(c, { op, d }) {
    if (op === 1) { if (d.authentication !== sha(sha(S.pass + 'sa') + 'ch')) return c.bye(4009); assert.equal(d.eventSubscriptions, 64); c.in = true; return c.send({ op: 2, d: { negotiatedRpcVersion: 1 } }); }
    S.asks.push(d.requestType); const r = DO[d.requestType](), ok = typeof r === 'object'; c.send({ op: 7, d: { requestType: d.requestType, requestId: d.requestId, requestStatus: { result: ok, code: ok ? 100 : r }, ...(ok && { responseData: r }) } });
  }
  await new Promise((ok) => { srv.listen(port, '127.0.0.1', ok); }); S.port = srv.address().port; S.write = (x) => fs.writeFileSync(conf, JSON.stringify({ server_enabled: true, server_port: S.port, auth_required: true, server_password: PASS, ...x })); S.write(); S.close = () => { S.cut(); srv.close(); };
  return S;
}
module.exports = { fake, wait, PASS };
