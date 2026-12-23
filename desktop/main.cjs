// Pluno 앱: 웹과 같은 화면을 앱 안의 파일로 띄우고, 내려받은 판 파일(.bokgi)을 보여 준다
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url'), { parse, linkOf } = require('./file.cjs');
// 보이는 이름만 바꿨다. package.json의 맨 위 productName(Bokgi)은 기록이 든 폴더 이름이고, 맥의 Bokgi.app은 예전 버전이 업데이트할 때 찾는 이름이라 그대로 둔다(맥에서 보이는 이름은 mac/*.lproj). build.productName을 한글로 하면 맥 앱이 켜지지 않는다
const NAME = 'Pluno';
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '../web/public'), HOME = 'app://bokgi/index.html';
const SITE = (!app.isPackaged && process.env.BOKGI_SITE) || 'https://pubg-review.devsworker.workers.dev';
// 웹에서 새 화면을 받아 쓴다. 화면이 이 앱에 없는 기능을 부르게 되면 SHELL과 web/src/index.js의 SHELL을 함께 올린다
const SHELL = 1, SCREEN = ['index.html', 'style.css', 'app.js', 'review.js', 'tube.js', 'rp.js', 'mortar.js', 'flight.js', 'tools.js', 'spots.js', 'gcoin.js', 'find.js', 'kept.js', 'stats.js', 'pack.js', 'stream.js', 'names.js'];
// 화면이 부르는 바깥 주소. 검색은 우리 서버로, 판 기록은 배그에서 바로 받는다(키도 횟수 제한도 없다)
const FAR = [[/^\/app\/(search|clans|level|tier\/account\.\w{1,64})$/, SITE], [/^\/pubg(\/matches\/[\w-]{1,64})$/, 'https://api.pubg.com/shards/steam'], [/^\/telemetry(\/[\w/.-]+\.json)$/, 'https://telemetry-cdn.pubg.com']];
async function far(req, base, path) {
  try {
    const r = await net.fetch(base + path, req.method === 'POST' ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await req.text() } : { headers: { Accept: 'application/vnd.api+json' } });
    return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json' } });
  } catch { return new Response('', { status: 502 }); }
}
let screen = null, tag = '', asked = 0; // 웹에서 받은 화면과 그 표, 마지막으로 물어본 때
const CSP = fs.readFileSync(path.join(WEB, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const shown = new Map(), waiting = []; // 창마다 보여 줄 판, 켜지기 전에 열라고 받은 파일과 주소
const HIDE = process.platform === 'darwin' && !!process.env.CI; // 맥에서 하는 시험(CI=1)은 창을 숨겨 쓰는 사람의 화면을 가로채지 않는다. 윈도우는 숨긴 창을 찍지 못해 시험이 멈춘다
if (HIDE) app.setActivationPolicy('accessory');
// 창 틀: 윈도우는 제목 줄 없이 창 버튼을 preload.cjs가 그리고, 맥은 신호등만 남긴다. 다른 쪽 모양은 BOKGI_FRAME=win으로 본다
const FRAME = (!app.isPackaged && process.env.BOKGI_FRAME) || ({ win32: 'win', darwin: 'mac' }[process.platform] ?? 'other'), frameOf = (w) => ({ max: w.isMaximized(), full: w.isFullScreen() });
let started = false; // 화면을 내줄 준비가 끝났는지. app.isReady()는 화면을 받는 동안에도 참이라 그때 창을 열면 빈 창이 된다
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const kept = () => path.join(app.getPath('userData'), 'screen.json');
function refresh() {
  try { const old = JSON.parse(fs.readFileSync(kept(), 'utf8')); if (old.app === app.getVersion()) { screen = old.files; tag = old.tag; } } catch { /* 처음 */ } // 앱을 새로 깔았으면 앱에 든 화면이 더 새것일 수 있다
  getScreen().catch(() => {}); // 창은 기다리지 않고 가진 화면으로 연다. 새것이 오면 첫 화면은 저절로 바뀐다
}
// 새 화면이 있으면 받아서 바꾼다. 이미 떠 있는 창은 하던 일이 있을 수 있어 알리기만 하고, 언제 다시 그릴지는 화면(app.js)이 정한다
async function getScreen() {
  asked = Date.now();
  const r = await net.fetch(`${SITE}/app/screen`, { headers: tag ? { 'If-None-Match': tag } : {} });
  if (r.status !== 200) return;
  const d = await r.json(), next = r.headers.get('ETag') ?? '';
  if (d.shell > SHELL || !SCREEN.every((f) => typeof d.files?.[f] === 'string' && d.files[f])) return;
  fs.writeFileSync(`${kept()}.new`, JSON.stringify({ app: app.getVersion(), tag: next, files: d.files })); fs.renameSync(`${kept()}.new`, kept());
  while (BrowserWindow.getAllWindows().some((w) => w.webContents.isLoading())) await new Promise((ok) => setTimeout(ok, 300)); // 여는 중인 창에 옛 파일과 새 파일이 섞이지 않게
  screen = d.files; tag = next;
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('screen');
}
// 켜 둔 채로도 새것을 찾는다. 창을 앞으로 가져오거나 앱 안에서 화면을 옮길 때만 보므로, 게임 중에는 타이머도 통신도 없다
const GAP = 10 * 60_000;
function lookAgain(up) {
  if (Date.now() - asked < GAP) return;
  getScreen().catch(() => {}); up?.look();
}
// 앱 자체의 새 버전. 미리 받아 두고 다시 시작할 때(또는 끌 때) 바꾼다. 진행 상황은 설정창이 보여 준다
function updates() {
  const { autoUpdater } = require('electron-updater'), mac = process.platform === 'darwin';
  let now = null, swap = null, busy = null; // now: { next, percent | ready | failed }
  const tell = (x) => { now = x; for (const w of BrowserWindow.getAllWindows()) w.webContents.send('update', x); return x; };
  const install = () => { if (!now?.ready) return; if (mac) { app.relaunch(); app.quit(); } else autoUpdater.quitAndInstall(true, true); };
  const ready = (next) => tell({ next, ready: true }); // 화면이 다시 시작 띠를 띄운다
  autoUpdater.logger = null; autoUpdater.autoDownload = !mac;
  autoUpdater.on('error', () => { if (now?.next && !now.ready) tell({ next: now.next, failed: '업데이트 실패, 다시' }); });
  autoUpdater.on('download-progress', (p) => tell({ next: now?.next ?? '', percent: Math.floor(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => ready(i.version));
  if (mac) for (const f of ['old', 'old.app']) require('original-fs').rm(path.join(app.getPath('userData'), 'update', f), { recursive: true, force: true }, () => {}); // 바꾸고 남은 옛 버전(old.app은 1.3.11까지의 이름)
  if (mac) app.on('will-quit', () => { try { swap?.(); } catch { /* 옛 버전 그대로. 다음에 켤 때 다시 받는다 */ } });
  const look = async () => {
    const r = await autoUpdater.checkForUpdates().catch(() => null), next = r?.isUpdateAvailable ? r.updateInfo.version : null;
    if (!next) return r && { next };
    if (now?.ready) return now;
    tell({ next, percent: 0 });
    if (mac) fetchMac(autoUpdater.updateInfoAndProvider.provider.resolveFiles(r.updateInfo)[0], (percent) => tell({ next, percent })).then((f) => { swap = f; ready(next); }, (e) => tell({ next, failed: e.where ? '앱을 응용 프로그램 폴더로 옮긴 뒤 다시' : '업데이트 실패, 다시' }));
    return now;
  };
  const check = () => (now && !now.failed ? Promise.resolve(now) : busy ??= look().finally(() => { busy = null; }));
  check();
  return { check, install, look: () => { if (!now?.failed) check(); } }; // 실패한 것은 큰 파일이라 사람이 누를 때만 다시 받는다
}
// 맥의 기본 업데이트 기능은 유료 서명이 있어야 돌아서, 설치 파일을 받아 앱 폴더를 직접 바꾼다. 돌려주는 함수를 부르면 바뀐다
async function fetchMac({ url, info }, percent) {
  const bundle = path.resolve(process.execPath, '../../..'), dir = path.join(app.getPath('userData'), 'update'), dmg = path.join(dir, 'new.dmg'), disk = path.join(dir, 'disk'), fresh = path.join(dir, 'new', 'Bokgi.app'); // 파일 이름이 다르면 맥의 검색과 실행기가 옮긴 뒤에도 그 이름(new)으로 기억한다
  const run = (cmd, ...args) => require('node:util').promisify(require('node:child_process').execFile)(cmd, args);
  try { if (bundle.includes('/AppTranslocation/')) throw 0; fs.accessSync(path.dirname(bundle), fs.constants.W_OK); fs.accessSync(bundle, fs.constants.W_OK); } catch { throw Object.assign(new Error('where'), { where: true }); }
  await run('/usr/bin/hdiutil', 'detach', '-force', disk).catch(() => {}); // 지난번에 중간에 꺼졌을 때
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(disk, { recursive: true });
  const r = await net.fetch(String(url)), hash = require('node:crypto').createHash('sha512'); let got = 0, last = 0;
  if (!r.ok) throw new Error(String(r.status));
  await require('node:stream/promises').pipeline(r.body, async function* (parts) { for await (const b of parts) { hash.update(b); got += b.length; const p = Math.floor((got / info.size) * 100); if (p > last) percent(last = p); yield b; } }, fs.createWriteStream(dmg));
  if (hash.digest('base64') !== info.sha512) throw new Error('sha512');
  await run('/usr/bin/hdiutil', 'attach', '-nobrowse', '-readonly', '-mountpoint', disk, dmg);
  try { await run('/usr/bin/ditto', path.join(disk, 'Bokgi.app'), fresh); } finally { await run('/usr/bin/hdiutil', 'detach', '-force', disk).catch(() => {}); }
  fs.rmSync(dmg);
  return () => { const old = path.join(dir, 'old', 'Bokgi.app'); fs.mkdirSync(path.dirname(old), { recursive: true }); fs.renameSync(bundle, old); try { fs.renameSync(fresh, bundle); } catch (e) { fs.renameSync(old, bundle); throw e; } };
}

function openFile(file, from) {
  let saved;
  try { if (fs.statSync(file).size > 32 << 20) throw new Error('파일이 너무 큼'); saved = parse(fs.readFileSync(file)); }
  catch (e) { dialog.showErrorBox('열 수 없는 파일', `${path.basename(file)}\n${e.code ? '파일을 읽지 못함' : e.message}`); return; }
  app.addRecentDocument(file);
  const w = from && !shown.has(from.webContents.id) ? from : BrowserWindow.getAllWindows().find((x) => !shown.has(x.webContents.id)); // 빈 창이 있으면 거기에
  if (w) { shown.set(w.webContents.id, saved); w.reload(); w.show(); } else show(saved);
}
// 디스코드 버튼(bokgi://)이 가리키는 판
function openLink(url) {
  const spot = linkOf(url), w = spot && BrowserWindow.getAllWindows().find((x) => !shown.has(x.webContents.id));
  if (!spot) return;
  if (w) { w.loadURL(`${HOME}#${spot}`); if (w.isMinimized()) w.restore(); w.show(); w.focus(); } else show(null, spot);
}
const openAny = (x) => (!started ? waiting.push(x) : x.startsWith('bokgi:') ? openLink(x) : openFile(x));
function show(saved, spot) {
  const w = new BrowserWindow({ show: !HIDE, width: 1440, height: 900, minWidth: 800, minHeight: 560, backgroundColor: '#10161f', ...(FRAME === 'other' ? {} : { titleBarStyle: 'hidden', trafficLightPosition: { x: 14, y: 14 } }), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, autoplayPolicy: 'no-user-gesture-required', additionalArguments: [`--frame=${FRAME}`] } }), id = w.webContents.id;
  if (saved) shown.set(id, saved);
  w.on('closed', () => shown.delete(id));
  for (const e of ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) w.on(e, () => w.webContents.send('frame', frameOf(w)));
  // 맥의 마우스 프로그램(Logi Options+ 등)은 사이드 버튼을 버튼 대신 쓸어넘기기로 바꿔 보낸다. 왼쪽이 뒤로
  w.on('swipe', (_, to) => { if (to === 'left' || to === 'right') w.webContents.send('side', to === 'left' ? 3 : 4); });
  // 바깥 링크는 브라우저로, 앱 창은 앱 화면에만
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) e.preventDefault(); });
  w.loadURL(spot ? `${HOME}#${spot}` : HOME);
}
async function choose(from) {
  const r = await dialog.showOpenDialog(...(from ? [from] : []), { filters: [{ name: '배그 상세 전적', extensions: ['bokgi'] }], properties: ['openFile', 'multiSelections'] });
  for (const f of r.filePaths) openFile(f, from);
}
const fromArgs = (argv) => argv.slice(1).filter((x) => x.endsWith('.bokgi') || linkOf(x));

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_, argv, cwd) => { const l = fromArgs(argv); for (const f of l) openAny(linkOf(f) ? f : path.resolve(cwd, f)); if (!l.length) { const w = BrowserWindow.getAllWindows()[0]; if (w) { w.restore(); w.focus(); } else show(); } });
  app.on('open-file', (e, f) => { e.preventDefault(); openAny(f); });
  app.on('open-url', (e, url) => { e.preventDefault(); openAny(url); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  const win = (e) => BrowserWindow.fromWebContents(e.sender);
  ipcMain.handle('frame', (e, what) => { const w = win(e); if (what === 'min') w.minimize(); else if (what === 'max') { if (w.isMaximized()) w.unmaximize(); else w.maximize(); } else if (what === 'close') w.close(); return w.isDestroyed() ? null : frameOf(w); });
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
    if (app.isPackaged) app.setAsDefaultProtocolClient('bokgi');
    // 윈도우는 exe에서 한 번 읽은 앱 이름을 계속 기억해, 이름을 바꾸기 전부터 쓰던 PC의 브라우저에는 "Bokgi 열기"로 나온다. 기억한 이름을 새 이름으로 덮는다. 실패해도 앱은 그대로 쓴다
    if (app.isPackaged && process.platform === 'win32') require('node:child_process').execFile('reg', ['add', 'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\Shell\\MuiCache', '/v', `${process.execPath}.FriendlyAppName`, '/d', NAME, '/f'], { windowsHide: true }, () => {});
    if (app.isPackaged || process.env.BOKGI_SITE) refresh();
    protocol.handle('app', async (req) => {
      const u = new URL(req.url), out = u.host === 'bokgi' && FAR.find(([re]) => re.test(u.pathname));
      if (out) return far(req, out[1], out[1] === SITE ? u.pathname : u.pathname.match(out[0])[1]);
      const file = path.join(WEB, decodeURIComponent(u.pathname)), type = TYPES[path.extname(file)];
      if (u.host !== 'bokgi' || !file.startsWith(WEB + path.sep) || !type) return new Response('', { status: 404 });
      const name = path.relative(WEB, file), headers = { 'Content-Type': type, 'Content-Security-Policy': CSP, ...(SCREEN.includes(name) || screen?.[name] ? { 'Cache-Control': 'no-store' } : {}) }; // 기억해 두면 다시 그려도 옛 화면이 나온다
      if (screen && Object.hasOwn(screen, name)) return new Response(screen[name], { headers });
      if (fs.existsSync(file)) return new Response((await net.fetch(pathToFileURL(file).href)).body, { headers });
      // 앱을 만든 뒤에 나온 맵
      return type === 'image/webp' ? net.fetch(`${SITE}${u.pathname}`) : new Response('', { status: 404 });
    });
    // 유튜브는 어느 앱이 띄우는지 알려야 재생해 준다
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube-nocookie.com/embed/*'] }, (d, done) => done({ requestHeaders: { ...d.requestHeaders, Referer: 'https://com.devsworker.bokgi/' } }));
    // 클립보드 읽기는 앱 화면(붙여넣기 버튼)만. 안에 띄운 유튜브에는 주지 않는다
    session.defaultSession.setPermissionRequestHandler((_, what, done, d) => done(['fullscreen', 'clipboard-sanitized-write'].includes(what) || (what === 'clipboard-read' && d.isMainFrame && d.requestingUrl.startsWith(HOME))));
    const mac = process.platform === 'darwin', up = app.isPackaged && !process.env.CI ? updates() : null;
    const look = () => { if (app.isPackaged || process.env.BOKGI_SITE) lookAgain(up); };
    app.on('browser-window-focus', look); app.on('web-contents-created', (_, c) => c.on('did-navigate-in-page', look));
    // 컴퓨터를 켤 때 실행. 값이 오면 바꾸고, 늘 컴퓨터에 실제로 적힌 상태를 답한다. 개발 중에는 Electron 자체가 등록되므로 하지 않는다
    ipcMain.handle('boot', (_, on) => { if (!app.isPackaged) return null; if (typeof on === 'boolean') app.setLoginItemSettings({ openAtLogin: on }); return app.getLoginItemSettings().openAtLogin; });
    ipcMain.handle('version', () => app.getVersion()); ipcMain.handle('update', () => up?.check() ?? null); ipcMain.handle('install', () => up?.install());
    app.setAboutPanelOptions({ applicationName: NAME });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu', submenu: [{ label: `${NAME} 정보`, role: 'about' }, { type: 'separator' }, { label: `${NAME} 가리기`, role: 'hide' }, { label: '기타 가리기', role: 'hideOthers' }, { label: '모두 보기', role: 'unhide' }, { type: 'separator' }, { label: `${NAME} 종료`, role: 'quit' }] }] : []),
      { label: '파일', submenu: [{ label: '열기…', accelerator: 'CmdOrCtrl+O', click: (_, w) => choose(w) }, ...(mac ? [{ label: '최근 항목', role: 'recentDocuments', submenu: [{ label: '지우기', role: 'clearRecentDocuments' }] }] : []), { type: 'separator' }, { label: '닫기', role: 'close' }] },
      { label: '편집', submenu: [{ label: '복사', role: 'copy' }, { label: '붙여넣기', role: 'paste' }, { label: '모두 선택', role: 'selectAll' }] },
      { label: '보기', submenu: [{ label: '확대', role: 'zoomIn' }, { label: '축소', role: 'zoomOut' }, { label: '원래 크기', role: 'resetZoom' }, { type: 'separator' }, { label: '전체 화면', role: 'togglefullscreen' }] },
    ]));
    started = true;
    for (const f of [...waiting, ...fromArgs(process.argv)]) openAny(f);
    if (!BrowserWindow.getAllWindows().length) show();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) show(); });
  });
}
