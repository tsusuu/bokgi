// 포장한 앱을 실제로 켜서 확인한다: npm run smoke -- <실행 파일>. 판 파일을 열면 지도 화면이, 그냥 켜면 첫 화면이 떠야 한다
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
const exe = process.argv[2], wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function look(name, port, args, want) {
  const app = spawn(exe, [`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'bokgi-'))}`, `--remote-debugging-port=${port}`, ...args], { stdio: 'ignore', env: { ...process.env, CI: '1' } });
  try {
    let page, text = '';
    for (let i = 0; i < 60 && !page; i++) { await wait(500); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
    assert.ok(page, `${name}: 앱이 켜지지 않음 (종료 ${app.exitCode ?? app.signalCode})`);
    const ws = new WebSocket(page.webSocketDebuggerUrl), left = new Map(); let n = 0;
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    ws.onmessage = (e) => { const d = JSON.parse(e.data); left.get(d.id)?.(d.result); };
    const send = (method, params = {}) => new Promise((ok) => { left.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
    for (let i = 0; i < 40 && !want.every((w) => text.includes(w)); i++) { await wait(500); text = (await send('Runtime.evaluate', { expression: 'document.body?.innerText ?? ""' })).result.value; }
    await wait(1500); fs.writeFileSync(`smoke-${name}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
    assert.ok(want.every((w) => text.includes(w)), `${name}: 화면이 다름\n${text}`);
    if (process.platform === 'win32') { // 컴퓨터를 켤 때 실행. 맥에서는 쓰는 사람의 로그인 항목을 건드리게 되어 하지 않는다
      const boot = async (on) => (await send('Runtime.evaluate', { expression: `desktop.boot(${on})`, awaitPromise: true })).result.value;
      assert.deepEqual([await boot(true), await boot(''), await boot(false)], [true, true, false], `${name}: 컴퓨터를 켤 때 실행이 켜지고 꺼지지 않음`);
    }
    console.log(`✔ ${name}`); ws.close();
  } finally { app.kill(); await wait(1000); }
}
await look('home', 9341, [], ['Pluno', '파일 열기']);
await look('match', 9342, [path.resolve('sample.bokgi')], ['에란겔', '타임라인', 'VOD']);
process.exit();
