// 배그 복기 앱: 웹과 같은 화면을 앱 안의 파일로 띄우고, 내려받은 판 파일(.bokgi)을 보여 준다
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url'), { parse } = require('./file.cjs');
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '../web/public'), HOME = 'app://bokgi/index.html';
const SITE = (!app.isPackaged && process.env.BOKGI_SITE) || 'https://pubg-review.devsworker.workers.dev', RELEASES = 'https://github.com/tsusuu/bokgi/releases/latest';
// 웹에서 새 화면을 받아 쓴다. 화면이 이 앱에 없는 기능을 부르게 되면 SHELL과 web/src/index.js의 SHELL을 함께 올린다
const SHELL = 1, SCREEN = ['index.html', 'style.css', 'app.js', 'review.js', 'tube.js', 'rp.js', 'find.js', 'pack.js', 'stream.js', 'names.js'];
// 화면이 부르는 바깥 주소. 검색은 우리 서버로, 판 기록은 배그에서 바로 받는다(키도 횟수 제한도 없다)
const FAR = [[/^\/app\/(search|clans|level|tier\/account\.\w{1,64})$/, SITE], [/^\/pubg(\/matches\/[\w-]{1,64})$/, 'https://api.pubg.com/shards/steam'], [/^\/telemetry(\/[\w/.-]+\.json)$/, 'https://telemetry-cdn.pubg.com']];
async function far(req, base, path) {
  try {
    const r = await net.fetch(base + path, req.method === 'POST' ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await req.text() } : { headers: { Accept: 'application/vnd.api+json' } });
    return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json' } });
  } catch { return new Response('', { status: 502 }); }
}
let screen = null;
const CSP = fs.readFileSync(path.join(WEB, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp' };
const shown = new Map(), waiting = []; // 창마다 보여 줄 판, 켜지기 전에 열라고 받은 파일
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const kept = () => path.join(app.getPath('userData'), 'screen.json');
async function refresh() {
  let old = null;
  try { old = JSON.parse(fs.readFileSync(kept(), 'utf8')); } catch { /* 처음 */ }
  if (old?.app !== app.getVersion()) old = null; // 앱을 새로 깔았으면 앱에 든 화면이 더 새것일 수 있다
  screen = old?.files ?? null;
  const get = async () => {
    const r = await net.fetch(`${SITE}/app/screen`, { headers: old ? { 'If-None-Match': old.tag } : {} });
    if (r.status !== 200) return;
    const d = await r.json();
    if (d.shell > SHELL || !SCREEN.every((f) => typeof d.files?.[f] === 'string' && d.files[f])) return;
    fs.writeFileSync(`${kept()}.new`, JSON.stringify({ app: app.getVersion(), tag: r.headers.get('ETag') ?? '', files: d.files })); fs.renameSync(`${kept()}.new`, kept());
    if (!BrowserWindow.getAllWindows().length) screen = d.files; // 이미 창을 띄웠으면 다음에 켤 때부터
  };
  await Promise.race([get().catch(() => {}), new Promise((ok) => setTimeout(ok, 2500))]);
}
// 앱 자체의 새 버전. 윈도우는 받아서 갈아 끼우고, 맥은 서명이 없어 스스로 바꿀 수 없으므로 받는 곳을 연다
function updates() {
  const { autoUpdater } = require('electron-updater'), mac = process.platform === 'darwin', ask = async (message, yes) => (await dialog.showMessageBox({ message, buttons: [yes, '나중에'], defaultId: 0, cancelId: 1 })).response === 0;
  autoUpdater.logger = null; autoUpdater.autoDownload = !mac;
  autoUpdater.on('error', () => {});
  if (mac) autoUpdater.on('update-available', async (i) => { if (await ask(`새 버전 ${i.version}`, '다운로드')) shell.openExternal(RELEASES); });
  autoUpdater.on('update-downloaded', async (i) => { if (await ask(`새 버전 ${i.version}`, '다시 시작')) autoUpdater.quitAndInstall(true, true); });
  autoUpdater.checkForUpdates().catch(() => {});
  // quiet: 결과를 설정창이 보여 준다. 새 버전이 있으면 위의 창이 뜬다
  return async (quiet) => { const r = await autoUpdater.checkForUpdates().catch(() => null); if (quiet !== true && !r?.isUpdateAvailable) dialog.showMessageBox({ message: r ? `최신 버전 (${app.getVersion()})` : '업데이트 확인 실패' }); return r && { next: r.isUpdateAvailable ? r.updateInfo.version : null }; };
}

function openFile(file, from) {
  let saved;
  try { if (fs.statSync(file).size > 32 << 20) throw new Error('파일이 너무 큼'); saved = parse(fs.readFileSync(file)); }
  catch (e) { dialog.showErrorBox('열 수 없는 파일', `${path.basename(file)}\n${e.code ? '파일을 읽지 못함' : e.message}`); return; }
  app.addRecentDocument(file);
  const w = from && !shown.has(from.webContents.id) ? from : BrowserWindow.getAllWindows().find((x) => !shown.has(x.webContents.id)); // 빈 창이 있으면 거기에
  if (w) { shown.set(w.webContents.id, saved); w.reload(); w.show(); } else show(saved);
}
function show(saved) {
  const w = new BrowserWindow({ width: 1440, height: 900, minWidth: 800, minHeight: 560, backgroundColor: '#10161f', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, autoplayPolicy: 'no-user-gesture-required' } }), id = w.webContents.id;
  if (saved) shown.set(id, saved);
  w.on('closed', () => shown.delete(id));
  // 바깥 링크는 브라우저로, 앱 창은 앱 화면에만
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) e.preventDefault(); });
  w.loadURL(HOME);
}
async function choose(from) {
  const r = await dialog.showOpenDialog(...(from ? [from] : []), { filters: [{ name: '배그 상세 전적', extensions: ['bokgi'] }], properties: ['openFile', 'multiSelections'] });
  for (const f of r.filePaths) openFile(f, from);
}
const fromArgs = (argv) => argv.slice(1).filter((x) => x.endsWith('.bokgi'));

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_, argv, cwd) => { const l = fromArgs(argv); for (const f of l) openFile(path.resolve(cwd, f)); if (!l.length) { const w = BrowserWindow.getAllWindows()[0]; if (w) { w.restore(); w.focus(); } else show(); } });
  app.on('open-file', (e, f) => { e.preventDefault(); if (app.isReady()) openFile(f); else waiting.push(f); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  const win = (e) => BrowserWindow.fromWebContents(e.sender);
  ipcMain.handle('saved', (e) => shown.get(e.sender.id) ?? null);
  ipcMain.handle('open', (e) => choose(win(e)));
  ipcMain.handle('home', (e) => { shown.delete(e.sender.id); win(e).reload(); });
  ipcMain.handle('drop', (e, l) => { for (const f of l) openFile(String(f), win(e)); });
  ipcMain.handle('tier', async (e, account) => {
    const ticket = shown.get(e.sender.id)?.tickets?.[account];
    if (typeof ticket !== 'string' || !/^account\.\w{1,64}$/.test(account)) return { failed: 401 };
    try { const r = await net.fetch(`${SITE}/app/tier/${account}`, { headers: { 'X-Ticket': ticket } }); return r.ok ? await r.json() : { failed: r.status }; } catch { return { failed: 0 }; }
  });
  app.whenReady().then(async () => {
    if (app.isPackaged) await refresh();
    protocol.handle('app', async (req) => {
      const u = new URL(req.url), out = u.host === 'bokgi' && FAR.find(([re]) => re.test(u.pathname));
      if (out) return far(req, out[1], out[1] === SITE ? u.pathname : u.pathname.match(out[0])[1]);
      const file = path.join(WEB, decodeURIComponent(u.pathname)), type = TYPES[path.extname(file)];
      if (u.host !== 'bokgi' || !file.startsWith(WEB + path.sep) || !type) return new Response('', { status: 404 });
      const name = path.relative(WEB, file), headers = { 'Content-Type': type, 'Content-Security-Policy': CSP };
      if (screen && Object.hasOwn(screen, name)) return new Response(screen[name], { headers });
      if (fs.existsSync(file)) return new Response((await net.fetch(pathToFileURL(file).href)).body, { headers });
      // 앱을 만든 뒤에 나온 맵
      return type === 'image/webp' ? net.fetch(`${SITE}${u.pathname}`) : new Response('', { status: 404 });
    });
    // 유튜브는 어느 앱이 띄우는지 알려야 재생해 준다
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube-nocookie.com/embed/*'] }, (d, done) => done({ requestHeaders: { ...d.requestHeaders, Referer: 'https://com.devsworker.bokgi/' } }));
    session.defaultSession.setPermissionRequestHandler((_, what, done) => done(what === 'fullscreen'));
    const mac = process.platform === 'darwin', check = app.isPackaged && !process.env.CI ? updates() : null;
    ipcMain.handle('version', () => app.getVersion()); ipcMain.handle('update', () => check?.(true) ?? null);
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu' }] : []),
      { label: '파일', submenu: [{ label: '열기…', accelerator: 'CmdOrCtrl+O', click: (_, w) => choose(w) }, ...(mac ? [{ label: '최근 항목', role: 'recentDocuments', submenu: [{ label: '지우기', role: 'clearRecentDocuments' }] }] : []), { type: 'separator' }, ...(check ? [{ label: `업데이트 확인 (${app.getVersion()})`, click: () => check() }] : []), { label: '닫기', role: 'close' }] },
      { label: '편집', submenu: [{ label: '복사', role: 'copy' }, { label: '붙여넣기', role: 'paste' }, { label: '모두 선택', role: 'selectAll' }] },
      { label: '보기', submenu: [{ label: '확대', role: 'zoomIn' }, { label: '축소', role: 'zoomOut' }, { label: '원래 크기', role: 'resetZoom' }, { type: 'separator' }, { label: '전체 화면', role: 'togglefullscreen' }] },
    ]));
    for (const f of [...waiting, ...fromArgs(process.argv)]) openFile(f);
    if (!BrowserWindow.getAllWindows().length) show();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) show(); });
  });
}
