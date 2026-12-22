const { contextBridge, ipcRenderer, webUtils } = require('electron');
let fresh = false, tell = () => {}; // 화면이 듣기 전에 온 알림도 놓치지 않게
ipcRenderer.on('screen', () => { fresh = true; tell(); });
contextBridge.exposeInMainWorld('desktop', { online: true, home: () => ipcRenderer.invoke('home'), version: () => ipcRenderer.invoke('version'), update: () => ipcRenderer.invoke('update'), install: () => ipcRenderer.invoke('install'), onUpdate: (f) => ipcRenderer.on('update', (_, s) => f(s)), onScreen: (f) => { tell = f; if (fresh) f(); }, saved: () => ipcRenderer.invoke('saved'), open: () => ipcRenderer.invoke('open'), tier: (account) => ipcRenderer.invoke('tier', account) });
// 창에 끌어다 놓은 파일
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const l = [...e.dataTransfer.files].map((f) => webUtils.getPathForFile(f)).filter(Boolean); if (l.length) ipcRenderer.invoke('drop', l); });
