// 배그 화면 비율: 윈도우 해상도를 게임과 같게 바꾸고 화면을 꽉 채운다. 윈도우와 그래픽 드라이버 설정만 다루고 게임은 건드리지 않는다. 실제로 바꾸는 것은 display.ps1
// 바꾼 뒤 15초 안에 '유지'가 없으면 display.ps1이 스스로 되돌린다. 앱이 꺼지거나 화면이 안 보여도 돌아가게 앱이 아니라 그쪽이 기다린다
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const same = (a, b) => a.w === b.w && a.h === b.h && a.hz === b.hz;

module.exports = (dir, script, run = spawn) => {
  const first = path.join(dir, 'display.json'), answer = path.join(dir, 'display.answer'); // 처음 해상도, display.ps1에 남기는 답
  const original = () => { try { return JSON.parse(fs.readFileSync(first, 'utf8')); } catch { return null; } };
  let trial = null; // 답을 기다리는 동안 그 끝(약속)
  // 한 줄에 답 하나. 첫 답과 끝을 따로 기다린다
  function ask(...args) {
    const p = run(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, ...args.map(String)], { windowsHide: true, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); // detached가 없으면 앱이 꺼질 때 함께 꺼져 되돌리지 못한다
    let text = '', wrong = '', told; const lines = () => text.split('\n').slice(0, -1).filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)), head = new Promise((ok) => { told = ok; });
    p.stdout.on('data', (b) => { text += b; if (lines().length) told(lines()[0]); }); p.stderr.on('data', (b) => { wrong += b; });
    const end = new Promise((ok) => { const done = (e) => { if (e || wrong) console.error('display', e || wrong); told({ failed: 0 }); ok(lines().at(-1) ?? { failed: 0 }); }; p.on('error', done); p.on('close', () => done()); });
    return { head, end };
  }
  const size = (m) => ['-W', m.w, '-H', m.h, '-Hz', m.hz];
  const good = (m) => [m?.w, m?.h, m?.hz].every((v) => Number.isInteger(v) && v > 0 && v < 100_000);
  return {
    // { now, modes: [{ w, h, hz }], was: 처음 해상도(지금과 같으면 null) }
    async list() {
      const r = await ask('-Do', 'list').end; if (!r.now) return { failed: 0 };
      let was = original(); if (was && !trial && same(was, r.now)) { fs.rmSync(first, { force: true }); was = null; }
      return { now: r.now, was, modes: r.modes.split(';').filter(Boolean).map((x) => { const [w, h, hz] = x.split(',').map(Number); return { w, h, hz }; }) };
    },
    // 잠깐 바꿔 본다. { code: 0이면 바뀜, full: 꽉 채움으로 됐는지 }
    async set(m) {
      if (trial || !good(m)) return { failed: 0 };
      fs.rmSync(answer, { force: true });
      const { head, end } = ask('-Do', 'set', ...size(m), '-Answer', answer); trial = end.finally(() => { trial = null; });
      const r = await head;
      if (r.code === 0 && !original()) fs.writeFileSync(first, JSON.stringify(r.was)); // 되돌려졌으면 다음 list가 지운다
      return r;
    },
    // 유지할지 답한다. { kept }
    async answer(keep) { if (!trial) return { kept: false }; fs.writeFileSync(answer, keep ? 'keep' : 'back'); return trial; },
    async back() {
      const m = original(); if (trial || !good(m)) return { failed: 0 };
      return ask('-Do', 'back', ...size(m), '-Fix', m.fix, '-Nv', m.nv).end;
    },
  };
};
