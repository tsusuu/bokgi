// OBS에 녹화를 시작하고 끝내 달라고만 한다(obs-websocket 5.x, 127.0.0.1). 앱이 시작해 달라고 해서 시작된 녹화만 끝내고 이름을 바꾼다. 다른 녹화는 건드리지 않는다
// 비밀번호는 연결할 때마다 OBS의 설정 파일에서 읽어 그 자리에서만 쓴다. 어디에도 적거나 보내지 않고, 화면에도 주지 않는다. OBS의 설정은 바꾸지 않는다
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), { createHash } = require('node:crypto');
const KIND = /\.(mp4|m4v|mov|mkv|flv|ts|webm)$/i, OUTPUTS = 64, KEPT = 300, SLIP = 5000; // OUTPUTS: 녹화 소식만 받는다, KEPT: 기억할 녹화 수, SLIP: 다시 연결했을 때 녹화한 길이가 이만큼 어긋나면 다른 녹화로 본다(ms)
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), why = (k) => Object.assign(new Error(k), { why: k }), sha = (s) => createHash('sha256').update(s).digest('base64');
const usual = () => (process.env.APPDATA ? path.join(process.env.APPDATA, 'obs-studio', 'plugin_config', 'obs-websocket', 'config.json') : '');

// conf: OBS의 설정 파일, dir: 우리 녹화를 적어 둘 폴더(앱을 껐다 켜도 이어서 끝내게). slow: 답을 기다리는 시간(ms)
function obs({ conf, dir, slow = 10_000 }) {
  const file = path.join(dir, 'made.json'); let ws = null, own = null, loose = false, port = 0, made = [], n = 0, going = false; const asks = new Map(), waits = new Set(); // own: 지금 녹화 중인 우리 것, loose: 연결이 끊겨 아직 우리 것인지 모름
  try { ({ own = null, made = [] } = JSON.parse(fs.readFileSync(file, 'utf8'))); loose = !!own; } catch { /* 처음 */ }
  const keep = () => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${file}.new`, JSON.stringify({ own, made: made.slice(-KEPT) })); fs.renameSync(`${file}.new`, file); }, lose = () => { own = null; loose = false; keep(); };
  // 녹화 소식을 기다린다. 연결이 끊기면 던진다
  const until = (state, ms) => { let end; const p = new Promise((ok, no) => { const late = setTimeout(() => end(null, why('slow')), ms), w = { state, end: (v, e) => end(v, e) }; end = (v, e) => { clearTimeout(late); waits.delete(w); if (e) no(e); else ok(v); }; waits.add(w); }); p.catch(() => {}); return Object.assign(p, { drop: () => end(null) }); };
  function heard(type, d) {
    if (type === 'RecordFileChanged' && own?.path) { own.path = d.newOutputPath; return keep(); } // OBS가 파일을 나눴다. 마지막 파일을 우리 것으로 본다
    if (type !== 'RecordStateChanged') return; const w = [...waits].find((x) => x.state === d.outputState); if (w) return w.end(d.outputPath ?? null);
    if (own && ['OBS_WEBSOCKET_OUTPUT_STARTED', 'OBS_WEBSOCKET_OUTPUT_STOPPED'].includes(d.outputState)) lose(); // 사람이 껐거나 새로 켰다
  }
  async function dial() {
    if (ws) return; let c; try { c = JSON.parse((await fsp.readFile(conf(), 'utf8')).replace(/^\uFEFF/, '')); } catch { throw why('none'); }
    if (c.server_enabled !== true) throw why('off'); port = Number.isInteger(c.server_port) && c.server_port > 0 && c.server_port < 65536 ? c.server_port : 4455;
    await new Promise((ok, no) => {
      const s = new WebSocket(`ws://127.0.0.1:${port}`), late = setTimeout(() => { no(why('slow')); s.close(); }, Math.min(slow, 5000)); let shook = false;
      s.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; } const { op, d } = m;
        if (op === 0) { const a = d.authentication; if (a && !c.server_password) { no(why('auth')); return s.close(); } s.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, eventSubscriptions: OUTPUTS, ...(a && { authentication: sha(sha(c.server_password + a.salt) + a.challenge) }) } })); } else if (op === 2) { c = null; clearTimeout(late); shook = true; ws = s; ok(); } else if (op === 5) heard(d.eventType, d.eventData ?? {}); else if (op === 7) { asks.get(d.requestId)?.(d); asks.delete(d.requestId); }
      };
      s.onerror = () => {}; s.onclose = (e) => { clearTimeout(late); if (!shook) return no(why({ 4009: 'auth', 4010: 'old' }[e.code] ?? 'port')); if (ws === s) { ws = null; loose = !!own; } for (const f of asks.values()) f(null); asks.clear(); for (const w of [...waits]) w.end(null, why('port')); };
    });
  }
  const bye = () => { if (!own) { ws?.close(); ws = null; } };
  const ask = (type, data) => new Promise((ok, no) => { if (!ws) return no(why('port')); const id = String(++n), late = setTimeout(() => { asks.delete(id); no(why('slow')); }, slow); asks.set(id, (d) => { clearTimeout(late); if (d) ok({ code: d.requestStatus.code, ...d.responseData }); else no(why('port')); }); ws.send(JSON.stringify({ op: 6, d: { requestType: type, requestId: id, ...(data && { requestData: data }) } })); });
  // 지금 녹화가 우리 것인지. 연결이 이어져 있었으면 그사이 소식으로 알고, 끊겼었으면 녹화한 길이로 견준다(중간에 일시 정지했으면 아니라고 본다. 남의 녹화를 끄는 것보다 낫다)
  async function mine() { if (!own) return false; const s = await ask('GetRecordStatus'); if (!own) return false; if (!s.outputActive || (loose && Math.abs(s.outputDuration - (Date.now() - own.began)) > SLIP)) { lose(); return false; } loose = false; return true; }
  // 같은 이름이 있으면 덮지 않고 그대로 둔다. OBS가 저절로 mp4로 바꾸는 중이면 그 파일을 찾지 못하게 되므로 두고 온다
  async function name(from, tag) {
    const { dir: d, name: b, ext } = path.parse(from), to = path.join(d, `${b} ${tag}${ext}`); if (!tag || !KIND.test(ext) || !path.isAbsolute(from) || b.toLowerCase().includes(tag.toLowerCase())) return from;
    if ((await ask('GetProfileParameter', { parameterCategory: 'Video', parameterName: 'AutoRemux' }).catch(() => ({}))).parameterValue === 'true') return from;
    for (let i = 0; i < 5; i++) { try { if (!(await fsp.lstat(from)).isFile() || fs.existsSync(to)) return from; await fsp.link(from, to).then(() => fsp.rm(from), async (e) => { if (['EEXIST', 'ENOENT'].includes(e.code)) throw e; await fsp.rename(from, to); }); return to; } catch (e) { if (['EEXIST', 'ENOENT'].includes(e.code)) return from; await wait(1000); } } return from; // 백신 등이 잡고 있으면 조금 뒤에
  }
  async function start({ tag = '', join = null } = {}) {
    await dial(); if (await mine()) return 'ours'; if ((await ask('GetRecordStatus')).outputActive) return 'busy';
    going = true; const on = until('OBS_WEBSOCKET_OUTPUT_STARTED', slow), r = await ask('StartRecord').catch((e) => { on.drop(); throw e; }); if (r.code !== 100) { on.drop(); return r.code === 500 ? 'busy' : 'fail'; }
    const p = await on.catch((e) => { if (e.why === 'slow') return undefined; throw e; }); if (p === undefined) return 'fail'; // 디스크가 찼거나 인코더가 없으면 OBS가 시작하지 못한다
    own = { began: Date.now(), path: p, tag: tag.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 40), join }; loose = false; made.push({ name: p && path.win32.basename(p), began: own.began, join }); keep(); return 'ours';
  }
  async function stop() {
    if (!own) return 'gone'; await dial(); if (!await mine()) return 'gone';
    const off = until('OBS_WEBSOCKET_OUTPUT_STOPPED', slow * 6), r = await ask('StopRecord').catch((e) => { off.drop(); throw e; }); if (r.code !== 100) { off.drop(); lose(); return 'gone'; }
    const at = await off ?? r.outputPath, was = own, l = made.at(-1); lose();
    if (typeof at === 'string' && (!was.path || path.normalize(at) === path.normalize(was.path))) { const to = await name(at, was.tag).catch(() => at); if (l?.began === was.began) { l.name = path.win32.basename(to); keep(); } } return 'done';
  }
  // 한 번에 하나씩. 답: 'ours' 'busy' 'fail' 'done' 'gone' 또는 연결하지 못한 까닭
  let run = Promise.resolve(); const line = (f) => (...a) => run = run.then(async () => { try { return await f(...a); } catch (e) { if (!e.why) throw e; return e.why; } finally { going = false; bye(); } });
  return { start: line(start), stop: line(stop), test: line(async () => { await dial(); return { ok: (await ask('GetVersion')).obsVersion }; }), port: () => port, on: () => !!own || going };
}
module.exports = { obs, usual };
