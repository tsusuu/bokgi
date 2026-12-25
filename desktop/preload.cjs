const { contextBridge, ipcRenderer, webFrame, webUtils } = require('electron');
let fresh = false, tell = () => {}; // 화면이 듣기 전에 온 알림도 놓치지 않게
ipcRenderer.on('screen', () => { fresh = true; tell(); });
let spot = () => location.hash.slice(1); ipcRenderer.on('rest', () => ipcRenderer.send('spot', spot())); // 게임 대기로 가기 전에 보던 자리
contextBridge.exposeInMainWorld('desktop', { online: true, home: () => ipcRenderer.invoke('home'), version: () => ipcRenderer.invoke('version'), boot: (on) => ipcRenderer.invoke('boot', on), update: () => ipcRenderer.invoke('update'), install: () => ipcRenderer.invoke('install'), game: (x) => ipcRenderer.invoke('game', x), rest: () => ipcRenderer.invoke('rest'), onRest: (f) => { spot = f; }, over: () => ipcRenderer.invoke('over'), idle: (s) => ipcRenderer.invoke('idle', s), moments: (more) => ipcRenderer.invoke('moments', more), notice: (x) => ipcRenderer.invoke('notice', x), soon: (l) => ipcRenderer.send('soon', l), done: (text, spot) => ipcRenderer.send('done', text, spot), onDing: (f) => { ipcRenderer.on('ding', () => f()); }, onGo: (f) => { ipcRenderer.on('go', (_, s) => f(s)); }, status: (x) => ipcRenderer.invoke('status', x), split: true, check: () => ipcRenderer.invoke('check'), pings: () => ipcRenderer.invoke('pings'), keys: (pick) => ipcRenderer.invoke('keys', pick), film: Object.fromEntries(['folders', 'list', 'busy', 'save', 'write', 'done', 'drop', 'show', 'folder', 'note', 'undo'].map((k) => [k, (...a) => ipcRenderer.invoke('film', k, ...a)])), record: (what, x) => ipcRenderer.invoke('record', what, x), onRecord: (f) => { ipcRenderer.removeAllListeners('record'); ipcRenderer.on('record', (_, s) => f(s)); }, onUpdate: (f) => ipcRenderer.on('update', (_, s) => f(s)), onScreen: (f) => { tell = f; if (fresh) f(); }, saved: () => ipcRenderer.invoke('saved'), open: () => ipcRenderer.invoke('open'), tier: (account) => ipcRenderer.invoke('tier', account), ...(process.platform === 'win32' ? { display: (what, x) => ipcRenderer.invoke('display', what, x) } : {}) });
// 맥에서 쓸어넘기기로 온 사이드 버튼을 화면(app.js)이 아는 버튼 신호로
ipcRenderer.on('side', (_, button) => dispatchEvent(new MouseEvent('mouseup', { button, cancelable: true })));
// 창에 끌어다 놓은 파일
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const l = [...e.dataTransfer.files].map((f) => webUtils.getPathForFile(f)).filter(Boolean); if (l.length) ipcRenderer.invoke('drop', l); });
// ── 창 틀: 화면이 고장 나도 창을 닫을 수 있게 버튼은 여기서 그린다. 화면(style.css)은 html의 win·mac 표를 보고 자리만 비켜 준다 ──
const FRAME = process.argv.find((x) => x.startsWith('--frame='))?.slice(8);
if (process.isMainFrame && (FRAME === 'win' || FRAME === 'mac')) {
  let now = {}, bar = null;
  const LINES = { min: 'M4 8h8', max: 'M5.8 4h4.4A1.8 1.8 0 0 1 12 5.8v4.4a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 10.2V5.8A1.8 1.8 0 0 1 5.8 4z', back: 'M6.2 4h4A1.8 1.8 0 0 1 12 5.8v4M5 6.2h3.6a1.2 1.2 0 0 1 1.2 1.2V11a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 11V7.4A1.2 1.2 0 0 1 5 6.2z', close: 'M4.3 4.3l7.4 7.4M11.7 4.3l-7.4 7.4' };
  const draw = () => {
    document.documentElement?.classList.toggle(FRAME, !now.full);
    if (!bar) return;
    bar.hidden = !!now.full;
    const max = bar.children[1]; max.title = now.max ? '이전 크기로' : '최대화'; max.setAttribute('aria-label', max.title); max.querySelector('path').setAttribute('d', now.max ? LINES.back : LINES.max);
  };
  const set = (x) => { if (x) { now = x; draw(); } };
  ipcRenderer.on('frame', (_, x) => set(x)); ipcRenderer.invoke('frame').then(set);
  if (document.documentElement) draw(); else new MutationObserver((_, eye) => { if (document.documentElement) { eye.disconnect(); draw(); } }).observe(document, { childList: true });
  // ::backdrop은 창 전체를 덮고 no-drag를 물려받아, 두면 어디로도 창을 끌 수 없다
  webFrame.insertCSS(`body::before { content: ''; position: fixed; z-index: 0; inset: 0 0 auto; height: 40px; pointer-events: none; -webkit-app-region: drag; }
#win-bar { position: fixed; inset: 6px 8px auto auto; margin: 0; padding: 0; border: 0; overflow: visible; background: none; display: flex; gap: 2px; color: #a9b5bf; -webkit-app-region: no-drag; } #win-bar[hidden], #win-bar::backdrop { display: none; }
#win-bar button { display: grid; place-items: center; width: 36px; height: 32px; padding: 0; border: 0; border-radius: 6px; background: none; color: inherit; cursor: pointer; transition: color .15s, background .15s; } #win-bar svg { filter: drop-shadow(0 0 2px rgb(9 13 20 / .7)); }
#win-bar button:hover { color: #edf2ee; background: rgb(255 255 255 / .12); } #win-bar button:last-child:hover { color: #1d1412; background: #ff8163; } #win-bar button:hover svg { filter: none; }`);
  if (FRAME === 'win') addEventListener('DOMContentLoaded', () => {
    const NS = 'http://www.w3.org/2000/svg';
    bar = document.createElement('div'); bar.id = 'win-bar'; bar.popover = 'manual';
    for (const [what, name] of [['min', '최소화'], ['max', '최대화'], ['close', '닫기']]) {
      const b = document.createElement('button'), svg = document.createElementNS(NS, 'svg'), line = document.createElementNS(NS, 'path');
      b.type = 'button'; b.tabIndex = -1; b.title = name; b.setAttribute('aria-label', name);
      for (const [k, v] of Object.entries({ viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(k, v);
      line.setAttribute('d', LINES[what]); svg.append(line); b.append(svg); b.addEventListener('click', () => ipcRenderer.invoke('frame', what)); bar.append(b);
    }
    // 설정 같은 창(showModal)이 뜨면 그 밖은 눌리지 않으므로 그 안으로 옮겨 맨 위에 다시 띄운다
    const put = () => { const box = [...document.body.children].findLast((x) => x.matches('dialog:modal')) ?? document.body; if (bar.parentNode !== box) { box.append(bar); bar.showPopover(); } };
    put(); new MutationObserver(put).observe(document.body, { childList: true }); draw();
  });
}
