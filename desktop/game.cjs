// 게임 중에 쓰는 것: 게임 대기(창을 모두 없애고 트레이만), 메모리 한도, 순간 표시(누른 시각만 적음). 운영체제에 단축키를 등록할 뿐 게임과 화면은 보지 않는다. 모두 끄면 등록한 키도 타이머도 없다
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const BASE = { rest: { on: false, key: 'Ctrl+Alt+F8' }, mark: { on: false, key: 'F8' }, limit: 0 }, LIMITS = [0, 300, 500, 800]; // limit: MB
const CPU = 5, FIRST = 30_000, AGAIN = 60_000, MARKS = 5000; // CPU: 컴퓨터 전체의 몇 %. MARKS: 읽어 주는 순간 표시의 수(최근 것부터)
// 글자와 숫자는 Ctrl·Alt·Cmd와 함께만. 혼자 등록하면 다른 앱에서 그 글자를 칠 수 없다
const good = (k) => typeof k === 'string' && (/^(Ctrl\+)?(Alt\+)?(Shift\+)?(Cmd\+)?(F([1-9]|1\d|2[0-4])|Insert|Home|End|PageUp|PageDown)$/.test(k) || (/^(Ctrl\+)?(Alt\+)?(Shift\+)?(Cmd\+)?[A-Z0-9]$/.test(k) && /Ctrl|Alt|Cmd/.test(k)));
// 운영체제는 함께 누른 키까지 똑같아야 알려 준다. 달리거나(Shift) 앉거나 천천히 걸으며(Ctrl) 눌러도 적히게 한다. Alt는 그래픽 드라이버의 녹화 키와 겹쳐 뺀다
const spread = (k) => (k.includes('+') ? [k] : [k, `Shift+${k}`, `Ctrl+${k}`, `Ctrl+Shift+${k}`]);
const clean = (x) => { const one = (k) => ({ on: x?.[k]?.on === true, key: good(x?.[k]?.key) ? x[k].key : BASE[k].key }); return { rest: one('rest'), mark: one('mark'), limit: LIMITS.includes(x?.limit) ? x.limit : 0 }; };
// 앱의 모든 프로세스를 더한 메모리(MB)와 CPU(지난번에 물은 뒤의 평균). 윈도우는 이 앱만 쓰는 메모리, 맥은 함께 쓰는 것까지 세어 실제보다 크다
const load = (l) => ({ mb: l.reduce((n, p) => n + (p.memory.privateBytes ?? p.memory.workingSetSize), 0) / 1024, cpu: l.reduce((n, p) => n + p.cpu.percentCPUUsage, 0) });

// 배그가 꺼져 있다고 확신할 수 있는지. 배그가 남기는 로그 파일을 읽기만 한다(프로세스, 메모리, 통신, 화면은 보지 않는다). 윈도우의 Node는 다른 프로그램이 쓰고 지우고 이름을 바꾸는 것을 막지 않고 연다. 끝만 읽고 바로 닫으며 내용은 남기지 않는다
// 꺼진 것은 둘뿐: 마지막 줄이 엔진이 끝날 때 적는 말이거나, 컴퓨터를 켠 뒤로 로그가 바뀐 적이 없다. 조용한 로그는 로비에 가만히 있는 것과 구별되지 않으므로 얼마나 오래됐든 꺼진 것으로 보지 않는다. 비정상 종료는 컴퓨터를 다시 켜거나 게임을 다시 켰다 끈 뒤에야 꺼진 것이 된다
const SHUT = /^(\[[^\]]*\])*\s*Log file closed/, END = 4096, SLACK = 60_000;
function closed(file, boot = () => Date.now() - os.uptime() * 1000) {
  let was = null, moved = false; // moved: 앱이 보는 동안 로그가 바뀌었다. 윈도우는 열려 있는 파일의 수정 시각을 늦게 바꾼다
  return async () => {
    let fd; try {
      fd = await fs.promises.open(file, 'r'); const { ino, size, mtimeMs } = await fd.stat(), now = `${ino}|${size}|${mtimeMs}`; moved ||= was !== null && was !== now; was = now;
      const { buffer, bytesRead } = await fd.read(Buffer.alloc(END), 0, END, Math.max(0, size - END)), last = buffer.toString('latin1', 0, bytesRead).replace(/[^\x20-\x7e\n]/g, '').trimEnd().split('\n').at(-1);
      return SHUT.test(last) || (!moved && mtimeMs < boot() - SLACK);
    } catch (e) { if (was) moved = true; if (e.code !== 'ENOENT') console.error('배그 로그', e.code); return false; } finally { await fd?.close(); }
  };
}
const usual = (dir = process.env.LOCALAPPDATA) => path.join(dir ?? '', 'TslGame', 'Saved', 'Logs', 'TslGame.log');

// rest: 창을 모두 없애고 트레이만 남기는 일, wake: 되돌리는 일, resting: 대기 중인지
function game({ app, keys, dir, rest, wake, resting }) {
  const file = path.join(dir, 'game.json'), marks = path.join(dir, 'moments.txt');
  let now = clean((() => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } })()), bad = [], last = 0, timer = null, strikes = 0;
  const mark = () => { const t = Date.now(); if (t - last < 1000) return; last = t; fs.appendFile(marks, `${t}\n`, (e) => { if (e) console.error('순간 표시', e); }); }; // 누르고 있으면 여러 번 올 수 있다
  const DO = { rest: () => (resting() ? wake() : rest()), mark };
  // 다른 앱이 먼저 쓰는 키는 등록되지 않는다. 함께 누르는 변형은 안 되면 그것만 빠진다
  const bind = () => { keys.unregisterAll(); bad = ['rest', 'mark'].filter((k) => { if (!now[k].on) return false; const [ok] = (k === 'mark' ? spread(now[k].key) : [now[k].key]).map((x) => { try { return keys.register(x, DO[k]); } catch { return false; } }); return !ok; }); };
  const over = () => { if (!now.limit) return null; const { mb, cpu } = load(app.getAppMetrics()); return { mb: mb > now.limit, cpu: cpu > CPU }; };
  // 한도를 정했을 때만, 앱이 뒤에 있는 동안만 본다. 잠깐 튄 것에 창을 없애지 않게 두 번 이어서 넘어야 대기로 간다
  const quit = () => { clearTimeout(timer); timer = null; strikes = 0; };
  const look = () => { const o = over(); strikes = o && (o.mb || o.cpu) ? strikes + 1 : 0; if (strikes > 1) { quit(); return rest(); } timer = setTimeout(look, strikes ? FIRST : AGAIN); };
  const behind = () => { quit(); if (now.limit && !resting()) { app.getAppMetrics(); timer = setTimeout(look, FIRST); } };
  bind();
  return {
    state: () => ({ ...now, bad }), over: () => !!over()?.mb, behind, front: quit, calm: () => { strikes = 0; }, // calm: PC를 쓰지 않을 때 하는 계산(main.cjs의 idle)은 한도를 넘은 것으로 세지 않는다
    // 바꾼 것만 받는다. 등록되지 않는 키로는 바꾸지 않고 failed로 알린다
    set(x) {
      const was = now, next = clean({ ...now, ...x }); if (next.rest.key === next.mark.key) return { ...now, bad, failed: 'same' };
      now = next; bind(); const failed = bad.some((k) => x[k]); if (failed) { now = was; bind(); }
      const save = `${file}.new`; fs.writeFileSync(save, JSON.stringify(now)); fs.renameSync(save, file); if (!now.limit) quit();
      return { ...now, bad, ...(failed && { failed: 'used' }) };
    },
    // 적어 둔 시각들(ms). more: 더할 시각들(백업, 휴지통). { drop: 시각 }이면 그것만 지운다
    moments(more) {
      let l = []; try { l = fs.readFileSync(marks, 'utf8').split('\n').map(Number).filter((t) => Number.isSafeInteger(t) && t > 0); } catch { /* 아직 없음 */ }
      if (Array.isArray(more) || more?.drop) { l = Array.isArray(more) ? [...new Set([...l, ...more.filter((t) => Number.isSafeInteger(t) && t > 0)])].sort((a, b) => a - b) : l.filter((t) => t !== more.drop); fs.writeFileSync(`${marks}.new`, l.map((t) => `${t}\n`).join('')); fs.renameSync(`${marks}.new`, marks); }
      return l.slice(-MARKS);
    },
  };
}
module.exports = { game, good, spread, load, closed, usual };
