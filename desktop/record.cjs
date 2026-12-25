// 자동 녹화: 배그 로그의 줄을 보고 매치마다 언제 OBS에 녹화를 시작하고 끝내 달라고 할지 정한다. 켰을 때만 불러온다(main.cjs). 게임 프로세스와 화면은 보지 않는다
const fs = require('node:fs'), path = require('node:path'), { END } = require('./log.cjs');
const MIN = 60_000, LONG = 50 * MIN, STALE = 5 * MIN, AGAIN = 10_000, APART = 15_000, TRIES = 18; // 매치의 길이, 로그가 이만큼 조용하면 이미 끝난 매치로 본다, OBS에 다시 묻는 사이, PubgAutoRecord보다 늦게 시작하는 만큼, 끝내지 못할 때 다시 해 보는 횟수
const JOIN = /JoinToDedicatedServer\(\) \[GameModeAliase=([\w-]{1,40})\]/, OK = { delay: [0, 30, 60, 120], every: [5, 10, 30, 60], mode: ['all', 'battle'] };

// i: { now, set, kept, rival, boot, log: { found, fresh, quiet, lines: [{ at, text }] }, did: { what, got } }. cur: 지금 매치 { at: 접속, mode, phase: wait | rec | stop | skip }, next: 끝내는 동안 들어온 다음 매치
function step({ now, set, kept, rival, boot, log, did }) {
  const { delay, mode, every } = { delay: 60, mode: 'all', every: 10, ...set }; let { cur = null, next = null } = kept ?? {}, act = null, seen = !boot || !cur;
  const over = () => { if (cur?.phase === 'stop') next = null; else if (cur?.phase === 'rec') cur = { ...cur, phase: 'stop', again: 0, tries: 0 }; else cur = null; };
  if (did?.what === 'start') { if (did.got === 'ours') Object.assign(cur, { phase: 'rec', why: null }); else if (did.got === 'busy') cur.phase = 'skip'; else Object.assign(cur, { why: did.got, again: now + AGAIN }); }
  if (did?.what === 'stop') { if (did.got === 'done' || did.got === 'gone' || ++cur.tries >= TRIES) { cur = next; next = null; } else cur.again = now + AGAIN; }
  if (log.fresh && !boot) over(); // 게임을 다시 켰다
  for (const { at, text } of log.lines) {
    const now2 = cur?.phase === 'stop' ? next : cur, j = JOIN.exec(text); if (now2 && at < now2.at - 2000) continue; // 앱을 다시 켜면 지난 줄도 온다
    if (j) { if (cur && Math.abs(at - cur.at) <= 2000) seen = true; if (now2 || now - at >= LONG) continue; const m = { at, mode: j[1], phase: mode === 'battle' && j[1] !== 'BATTLEROYALE' ? 'skip' : 'wait' }; if (cur) next = m; else cur = m; } // 끝나지 않은 매치에 또 들어온 것은 재접속
    else if (text.includes(END)) over();
  }
  if (log.found && !seen) over(); // 앱이 꺼진 사이 로그가 바뀌었다
  if (cur && cur.phase !== 'stop' && now - cur.at >= LONG) over();
  let wake = now + LONG, say = { k: 'idle' };
  if (cur?.phase === 'wait') {
    const due = Math.max(cur.at + delay * 1000 + (rival ? APART : 0), cur.again ?? 0); wake = due; say = cur.why ? { k: 'off', why: cur.why } : { k: 'soon', at: due };
    if (now >= due) { if (log.quiet < STALE) act = { start: { tag: cur.mode, join: cur.at } }; else { wake = now + MIN; say = { k: 'idle' }; } }
  } else if (cur?.phase === 'stop') { wake = cur.again; say = { k: 'rec' }; if (now >= cur.again) act = { stop: true }; } else if (cur) { wake = cur.at + LONG; say = { k: cur.phase === 'rec' ? 'rec' : 'skip' }; }
  return { act, wake, every: every * 1000, keep: { cur, next }, say };
}

// dir: 설정과 기억할 것을 두는 폴더, log: 로그 읽기(log.cjs), rec: OBS(obs.cjs), rival(): PubgAutoRecord가 있는지, tell: 상태가 바뀌면
function record({ dir, log, rec, rival = () => false, tell = () => {} }) {
  const file = path.join(dir, 'set.json'); let { on = false, set = {}, keep = null } = (() => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } })(), live = null, bad = false; // live: 돌고 있는 것
  const save = () => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${file}.new`, JSON.stringify({ on, set, keep })); fs.renameSync(`${file}.new`, file); };
  const state = () => ({ on, set, bad, rival: on && rival(), say: live?.say ?? null, log: live?.found ?? null });
  const turn = (me) => me.run = me.run.then(() => look(me)); // 때가 되어 도는 것과 설정을 바꿔 도는 것이 겹치지 않게
  async function look(me) {
    if (live !== me) return; clearTimeout(me.timer);
    try {
      const r = await me.log.read(); let { lines, fresh } = r, did = null; const was = JSON.stringify([me.say, me.found]); me.found = r.found;
      if (me.boot || lines.length || fresh || Date.now() >= me.wake) for (let i = 0; i < 4 && live === me; i++) {
        const o = step({ now: Date.now(), set, kept: structuredClone(keep), rival: rival(), boot: me.boot, log: { ...r, fresh, lines }, did }), kept = JSON.stringify(keep);
        me.boot = fresh = false; lines = []; Object.assign(me, { wake: o.wake, every: o.every, say: o.say }); keep = o.keep; if (JSON.stringify(keep) !== kept) save();
        if (o.act?.start) did = { what: 'start', got: await rec.start(o.act.start) }; else if (o.act?.stop) did = { what: 'stop', got: await rec.stop() }; else break;
      }
      if (JSON.stringify([me.say, me.found]) !== was) tell(state());
    } catch (e) { if (live !== me) return; console.error('자동 녹화', e); live = null; bad = true; tell(state()); return rec.stop().catch(console.error); }
    if (live === me) me.timer = setTimeout(turn, Math.min(me.every, Math.max(200, me.wake - Date.now())), me);
  }
  async function begin() { if (live || !on) return; bad = false; live = { run: Promise.resolve(), log: log(), boot: true, wake: 0, every: 10_000, say: null, found: null }; await turn(live); }
  // 끄거나 앱을 닫으면 하던 녹화를 끝내고 이름을 붙인다. 남겨 두면 아무도 끝내 주지 않는다
  async function end() { const me = live; live = null; if (me) clearTimeout(me.timer); await rec.stop(); keep = null; save(); }
  let busy = Promise.resolve(); const line = (f) => busy = busy.catch(() => {}).then(f).then(() => { const s = state(); tell(s); return s; });
  const DO = {
    state, on: () => line(async () => { on = true; save(); await begin(); }), off: () => line(async () => { on = false; await end(); }),
    set: (x) => line(async () => { for (const k in OK) if (OK[k].includes(x?.[k])) set[k] = x[k]; save(); if (live) { live.wake = 0; await turn(live); } }),
    test: async () => { const r = await rec.test(); return typeof r === 'string' ? { why: r, port: rec.port() } : r; },
  };
  return { do: (what, x) => (Object.hasOwn(DO, what) ? DO[what](x) : null), start: () => line(begin), end: () => line(end), on: () => rec.on() };
}
module.exports = { record };
