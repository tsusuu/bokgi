const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('desktop', { online: true, home: () => ipcRenderer.invoke('home'), version: () => ipcRenderer.invoke('version'), update: () => ipcRenderer.invoke('update'), install: () => ipcRenderer.invoke('install'), onUpdate: (f) => ipcRenderer.on('update', (_, s) => f(s)), saved: () => ipcRenderer.invoke('saved'), open: () => ipcRenderer.invoke('open'), tier: (account) => ipcRenderer.invoke('tier', account) });
// 창에 끌어다 놓은 파일
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const l = [...e.dataTransfer.files].map((f) => webUtils.getPathForFile(f)).filter(Boolean); if (l.length) ipcRenderer.invoke('drop', l); });
