// Pluno 앱: 웹과 같은 화면을 앱 안의 파일로 띄우고, 내려받은 판 파일(.bokgi)을 보여 준다
const { app, BrowserWindow, Menu, Notification, Tray, dialog, globalShortcut, ipcMain, nativeImage, net, powerMonitor, protocol, screen: monitors, session, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url'), { parse, linkOf } = require('./file.cjs'), { game, closed } = require('./game.cjs'), { notice } = require('./notice.cjs'), { status } = require('./status.cjs'), { look: inspect, pings, keys: gameKeys, choose: ownIni, recall } = require('./check.cjs'), { film } = require('./film.cjs'), { playing, tail, usual: usualLog, JOIN, END } = require('./log.cjs');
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
const parts = new Set(), mains = () => BrowserWindow.getAllWindows().filter((w) => !parts.has(w)); // parts: 다시보기에서 떼어 낸 창
const shown = new Map(), waiting = []; // 창마다 보여 줄 판, 켜지기 전에 열라고 받은 파일과 주소
const HIDE = process.platform === 'darwin' && !!process.env.CI; // 맥에서 하는 시험(CI=1)은 창을 숨겨 쓰는 사람의 화면을 가로채지 않는다. 윈도우는 숨긴 창을 찍지 못해 시험이 멈춘다
if (HIDE) app.setActivationPolicy('accessory');
// 창 틀: 윈도우는 제목 줄 없이 창 버튼을 preload.cjs가 그리고, 맥은 신호등만 남긴다. 다른 쪽 모양은 BOKGI_FRAME=win으로 본다
const FRAME = (!app.isPackaged && process.env.BOKGI_FRAME) || ({ win32: 'win', darwin: 'mac' }[process.platform] ?? 'other'), frameOf = (w) => ({ max: w.isMaximized(), full: w.isFullScreen() });
let started = false; // 화면을 내줄 준비가 끝났는지. app.isReady()는 화면을 받는 동안에도 참이라 그때 창을 열면 빈 창이 된다
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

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
  while (mains().some((w) => w.webContents.isLoading())) await new Promise((ok) => setTimeout(ok, 300)); // 여는 중인 창에 옛 파일과 새 파일이 섞이지 않게
  screen = d.files; tag = next;
  for (const w of mains()) w.webContents.send('screen');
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
  let now = null, swap = null, busy = null, stop = null; // now: { next, percent | ready | failed }, stop: 받는 것을 멈추는 함수
  const tell = (x) => { now = x; for (const w of mains()) w.webContents.send('update', x); return x; };
  const install = () => { if (!now?.ready) return; if (mac) { app.relaunch(); app.quit(); } else autoUpdater.quitAndInstall(true, true); };
  const ready = (next) => tell({ next, ready: true }); // 화면이 다시 시작 띠를 띄운다
  autoUpdater.logger = null; autoUpdater.autoDownload = !mac;
  autoUpdater.on('error', () => { if (now?.next && !now.ready) tell({ next: now.next, failed: '업데이트 실패, 다시' }); });
  autoUpdater.on('download-progress', (p) => now && tell({ next: now?.next ?? '', percent: Math.floor(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => ready(i.version));
  if (mac) for (const f of ['old', 'old.app']) require('original-fs').rm(path.join(app.getPath('userData'), 'update', f), { recursive: true, force: true }, () => {}); // 바꾸고 남은 옛 버전(old.app은 1.3.11까지의 이름)
  if (mac) app.on('will-quit', () => { try { swap?.(); } catch { /* 옛 버전 그대로. 다음에 켤 때 다시 받는다 */ } });
  const look = async () => {
    const r = await autoUpdater.checkForUpdates().catch(() => null), next = r?.isUpdateAvailable ? r.updateInfo.version : null;
    if (!next) return r && { next };
    if (now?.ready) return now;
    tell({ next, percent: 0 });
    const cut = new AbortController(), { signal } = cut; stop = () => { cut.abort(); r.cancellationToken?.cancel(); }; r.downloadPromise?.catch(() => {}); // 실패는 위의 error가 알린다
    if (mac) fetchMac(autoUpdater.updateInfoAndProvider.provider.resolveFiles(r.updateInfo)[0], (percent) => { if (!signal.aborted) tell({ next, percent }); }, signal).then((f) => { swap = f; ready(next); }, (e) => signal.aborted || tell({ next, failed: e.where ? '앱을 응용 프로그램 폴더로 옮긴 뒤 다시' : '업데이트 실패, 다시' }));
    return now;
  };
  const check = () => (now && !now.failed ? Promise.resolve(now) : busy ??= look().finally(() => { busy = null; }));
  check();
  // 게임 대기: 받던 것을 멈춘다. 돌아오면 다시 찾아 처음부터 받는다
  const rest = () => { if (!(now?.percent < 100)) return; stop?.(); now = null; asked = 0; };
  return { check, install, rest, look: () => { if (!now?.failed) check(); } }; // 실패한 것은 큰 파일이라 사람이 누를 때만 다시 받는다
}
// 맥의 기본 업데이트 기능은 유료 서명이 있어야 돌아서, 설치 파일을 받아 앱 폴더를 직접 바꾼다. 돌려주는 함수를 부르면 바뀐다
async function fetchMac({ url, info }, percent, signal) {
  const bundle = path.resolve(process.execPath, '../../..'), dir = path.join(app.getPath('userData'), 'update'), dmg = path.join(dir, 'new.dmg'), disk = path.join(dir, 'disk'), fresh = path.join(dir, 'new', 'Bokgi.app'); // 파일 이름이 다르면 맥의 검색과 실행기가 옮긴 뒤에도 그 이름(new)으로 기억한다
  const run = (cmd, ...args) => require('node:util').promisify(require('node:child_process').execFile)(cmd, args);
  try { if (bundle.includes('/AppTranslocation/')) throw 0; fs.accessSync(path.dirname(bundle), fs.constants.W_OK); fs.accessSync(bundle, fs.constants.W_OK); } catch { throw Object.assign(new Error('where'), { where: true }); }
  await run('/usr/bin/hdiutil', 'detach', '-force', disk).catch(() => {}); // 지난번에 중간에 꺼졌을 때
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(disk, { recursive: true });
  const r = await net.fetch(String(url), { signal }), hash = require('node:crypto').createHash('sha512'); let got = 0, last = 0;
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
  const w = from && !shown.has(from.webContents.id) ? from : mains().find((x) => !shown.has(x.webContents.id)); // 빈 창이 있으면 거기에
  if (w) { shown.set(w.webContents.id, saved); w.reload(); w.show(); } else show(saved);
}
// 디스코드 버튼(bokgi://)이 가리키는 판
function openLink(url) {
  const spot = linkOf(url), w = spot && mains().find((x) => !shown.has(x.webContents.id));
  if (!spot) return;
  if (w) { w.loadURL(`${HOME}#${spot}`); if (w.isMinimized()) w.restore(); w.show(); w.focus(); } else show(null, spot);
}
const openAny = (x) => (!started ? waiting.push(x) : x.startsWith('bokgi:') ? openLink(x) : openFile(x));
// 창 자리를 적어 두었다가 다음에 같은 모니터의 같은 자리에 연다. 모니터를 뺐으면 처음 자리
const places = () => { try { return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'windows.json'), 'utf8')) ?? {}; } catch { return {}; } };
const placed = (k) => { const p = places()[k], b = p?.box; return b && [b.x, b.y, b.width, b.height].every(Number.isInteger) && monitors.getAllDisplays().some(({ workArea: a }) => b.x + b.width > a.x + 100 && b.x < a.x + a.width - 100 && b.y >= a.y - 10 && b.y < a.y + a.height - 60) ? p : null; };
const boxOf = (w) => ({ box: w.getNormalBounds(), max: w.isMaximized() }), keep = (k, at) => { try { fs.writeFileSync(path.join(app.getPath('userData'), 'windows.json'), JSON.stringify({ ...places(), [k]: at })); } catch (e) { console.error('창 자리', e); } };
const PREFS = { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, autoplayPolicy: 'no-user-gesture-required', additionalArguments: [`--frame=${FRAME}`] }, FACE = { backgroundColor: '#10161f', ...(FRAME === 'other' ? {} : { titleBarStyle: 'hidden', trafficLightPosition: { x: 14, y: 14 } }), autoHideMenuBar: true };
const framed = (w) => { for (const e of ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) w.on(e, () => w.webContents.send('frame', frameOf(w))); };
// 다시보기의 오른쪽 패널을 떼어 낸 창. 같은 화면이 그리므로 따로 읽거나 계산하는 것이 없다. 본 창을 닫으면 함께 닫는다
function split(w, c) {
  parts.add(c); framed(c); let at = null; for (const e of ['move', 'resize']) c.on(e, () => { at = boxOf(c); }); c.on('closed', () => { parts.delete(c); if (at) keep('part', at); }); // 화면이 닫으면 close가 오지 않아 옮길 때마다 기억해 둔다
  w.on('closed', () => c.isDestroyed() || c.destroy());
  c.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); c.webContents.on('will-navigate', (e) => e.preventDefault());
  if (HIDE) return; if (placed('part')?.max) c.maximize(); c.showInactive();
}
function show(saved, spot, at = mains().length ? undefined : placed('main') ?? undefined) { // at: 창 자리(대기하기 전이나 지난번)
  awake();
  const w = new BrowserWindow({ show: !HIDE, width: 1440, height: 900, ...at?.box, minWidth: 800, minHeight: 560, ...FACE, webPreferences: PREFS }), id = w.webContents.id;
  if (saved) shown.set(id, saved);
  w.on('closed', () => { shown.delete(id); unseen(id); }); w.webContents.on('did-start-navigation', (d) => { if (d.isMainFrame && !d.isSameDocument) unseen(id); });
  w.on('close', () => keep('main', boxOf(w))); framed(w);
  // 맥의 마우스 프로그램(Logi Options+ 등)은 사이드 버튼을 버튼 대신 쓸어넘기기로 바꿔 보낸다. 왼쪽이 뒤로
  w.on('swipe', (_, to) => { if (to === 'left' || to === 'right') w.webContents.send('side', to === 'left' ? 3 : 4); });
  // 바깥 링크는 브라우저로, 앱 창은 앱 화면에만
  w.webContents.setWindowOpenHandler(({ url, frameName }) => { if (url === 'about:blank' && frameName.startsWith('part')) return { action: 'allow', overrideBrowserWindowOptions: { show: false, width: 460, height: 860, ...placed('part')?.box, minWidth: 340, minHeight: 360, ...FACE, webPreferences: PREFS } }; if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('did-create-window', (c) => split(w, c));
  w.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) e.preventDefault(); });
  if (at?.max && !HIDE) w.maximize(); if (at?.full && !HIDE) w.setFullScreen(true);
  w.loadURL(spot ? `${HOME}#${spot}` : HOME);
}
// ── 디스코드 활동 표시: 매치를 보고 있는 창이 닫히거나 새로 그려지면 지운다 ──
const disc = status(!app.isPackaged && process.env.BOKGI_DISCORD ? { id: process.env.BOKGI_DISCORD } : {}); let seen = 0; // seen: 표시를 켠 창
const unseen = (id) => { if (seen === id) { seen = 0; disc.show(null); } };
// ── 알림: 소리는 고른 출력 장치로 나가게 화면이 낸다. 게임 대기 중이라 창이 없으면 운영체제의 소리 ──
const pops = new Set(); // 누르기 전에 지워지지 않게 잡아 둔다
function pop({ title, body, spot, sound }) {
  const w = mains()[0], n = new Notification({ title, body, silent: !sound || !!w }); pops.add(n);
  n.on('close', () => pops.delete(n)); n.on('click', () => { pops.delete(n); if (asleep) wake(); const x = mains().find((y) => !shown.has(y.webContents.id)); if (!x) return show(null, spot || undefined); if (spot) x.webContents.send('go', spot); if (HIDE) return; if (x.isMinimized()) x.restore(); x.show(); x.focus(); });
  n.show(); if (sound) w?.webContents.send('ding');
}
// ── 게임 대기: 창을 모두 없애 화면·받기·계산이 함께 끝나고 트레이만 남는다. 돌아오면 보던 자리에 다시 연다 ──
let asleep = null, tray = null; // asleep: 없앤 창들
const spotOf = (w) => new Promise((ok) => { // 다시보기는 보던 장면까지. 화면이 답하지 않으면 주소에 적힌 자리
  const id = w.webContents.id, end = (s) => { clearTimeout(late); ipcMain.off('spot', got); ok(s); }, got = (e, s) => { if (e.sender.id === id) end(String(s)); }, late = setTimeout(() => end(new URL(w.webContents.getURL() || HOME).hash.slice(1)), 300);
  ipcMain.on('spot', got); w.webContents.send('rest');
});
async function sleep(up) {
  if (asleep) return;
  const wins = mains(), at = wins.map((w) => ({ saved: shown.get(w.webContents.id), box: w.getNormalBounds(), max: w.isMaximized(), full: w.isFullScreen() })); asleep = at;
  if (wins[0]) keep('main', boxOf(wins[0])); for (const c of parts) c.hide(); for (const w of wins) w.hide(); // 게임으로 바로 넘어가게 먼저 숨긴다
  const spots = await Promise.all(wins.map(spotOf)); if (asleep !== at) return void [...parts, ...wins].forEach((w) => w.isDestroyed() || HIDE || w.show()); // 그사이 다시 열었다
  at.forEach((x, i) => { x.spot = spots[i]; });
  const big = nativeImage.createFromPath(path.join(__dirname, 'icon.png')), icon = big.resize({ width: 16, height: 16 }); for (const n of [1.25, 1.5, 2]) icon.addRepresentation({ scaleFactor: n, buffer: big.resize({ width: 16 * n, height: 16 * n }).toPNG() });
  tray = new Tray(icon); tray.setToolTip(`${NAME} 게임 대기`); tray.setContextMenu(Menu.buildFromTemplate([{ label: `${NAME} 열기`, click: wake }, { label: '종료', click: () => app.quit() }])); if (process.platform !== 'darwin') tray.on('click', wake); // 맥은 누르면 메뉴가 나온다
  if (!HIDE) app.dock?.hide(); up?.rest(); for (const w of wins) w.destroy();
}
function awake() { if (!asleep) return; asleep = null; tray?.destroy(); tray = null; if (!HIDE) app.dock?.show(); }
function wake() { const l = asleep; if (!l) return; if (!tray) return void (asleep = null); awake(); for (const x of l) show(x.saved, x.spot, x); if (!l.length) show(); } // 아직 창을 없애기 전이면 sleep이 다시 보인다
async function choose(from) {
  const r = await dialog.showOpenDialog(...(from ? [from] : []), { filters: [{ name: '배그 상세 전적', extensions: ['bokgi'] }], properties: ['openFile', 'multiSelections'] });
  for (const f of r.filePaths) openFile(f, from);
}
const fromArgs = (argv) => argv.slice(1).filter((x) => x.endsWith('.bokgi') || linkOf(x));

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_, argv, cwd) => { const l = fromArgs(argv); for (const f of l) openAny(linkOf(f) ? f : path.resolve(cwd, f)); if (!l.length) { const w = mains()[0]; if (asleep) wake(); else if (w) { w.restore(); w.focus(); } else show(); } });
  app.on('open-file', (e, f) => { e.preventDefault(); openAny(f); });
  app.on('open-url', (e, url) => { e.preventDefault(); openAny(url); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin' && !asleep) app.quit(); });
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
  if (process.platform === 'win32') { // 배그 화면 비율(편의기능). 다른 곳에는 이 기능이 없어 카드도 나오지 않는다(preload.cjs)
    const display = require('./display.cjs')(app.getPath('userData'), app.isPackaged ? path.join(process.resourcesPath, 'display.ps1') : path.join(__dirname, 'display.ps1'));
    ipcMain.handle('display', (_, what, x) => (Object.hasOwn(display, what) ? display[what](x) : { failed: 0 }));
  }
  app.whenReady().then(async () => {
    if (app.isPackaged) app.setAsDefaultProtocolClient('bokgi');
    // 윈도우는 exe에서 한 번 읽은 앱 이름을 계속 기억해, 이름을 바꾸기 전부터 쓰던 PC의 브라우저에는 "Bokgi 열기"로 나온다. 기억한 이름을 새 이름으로 덮는다. 실패해도 앱은 그대로 쓴다
    if (app.isPackaged && process.platform === 'win32') require('node:child_process').execFile('reg', ['add', 'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\Shell\\MuiCache', '/v', `${process.execPath}.FriendlyAppName`, '/d', NAME, '/f'], { windowsHide: true }, () => {});
    if (app.isPackaged || process.env.BOKGI_SITE) refresh();
    // 녹화 영상(film.cjs). 게임 중이면 쉰다. 폴더는 여기서 띄운 창으로만 고른다
    const dev = (k) => (!app.isPackaged && process.env[k]) || '', logAt = path.join(app.getPath('userData'), 'log.json'); let logFile = dev('BOKGI_LOG') || usualLog(); try { logFile = JSON.parse(fs.readFileSync(logAt, 'utf8')).file || logFile; } catch { /* 고른 적 없음 */ }
    const shut = new Map(), off = () => { if (!shut.has(logFile)) shut.set(logFile, closed(logFile)); return shut.get(logFile)(); }; // 배그가 꺼졌다고 확신할 때만 참(game.cjs)
    const busy = playing(() => logFile), tapes = path.join(app.getPath('userData'), 'record'), noted = (f) => { try { return JSON.parse(fs.readFileSync(path.join(tapes, f), 'utf8')); } catch { return {}; } }, reel = film({ dir: app.getPath('userData'), out: (!app.isPackaged && process.env.BOKGI_VIDEOS) || path.join(app.getPath('videos'), NAME), busy, made: () => noted('made.json').made ?? [], pick: async (w) => (!app.isPackaged && process.env.BOKGI_PICK) || (await dialog.showOpenDialog(w, { properties: ['openDirectory'], defaultPath: app.getPath('videos') })).filePaths[0] });
    const watched = new Set();
    const own = (e) => { const { id } = e.sender; if (!watched.has(id)) { watched.add(id); const end = () => reel.gone(id); e.sender.on('destroyed', () => { watched.delete(id); end(); }); e.sender.on('did-start-navigation', (d) => { if (d.isMainFrame && !d.isSameDocument) end(); }); e.sender.on('render-process-gone', end); } return id; };
    ipcMain.handle('film', (e, what, ...a) => ({ folders: () => reel.folders(a[0], win(e)), list: () => reel.list(a[0], a[1]), busy, save: () => reel.save(own(e), a[0]), write: () => reel.write(own(e), ...a), done: () => reel.done(own(e), a[0]), drop: () => reel.drop(own(e), a[0]), folder: () => reel.folder(own(e), a[0]), note: () => reel.note(own(e), ...a), undo: () => reel.undo(own(e), a[0]), show: () => { fs.mkdirSync(reel.out, { recursive: true }); return shell.openPath(reel.out); } })[what]?.());
    // 자동 녹화(record.cjs). 켠 적이 없으면 불러오지도 로그를 읽지도 않는다. 화면은 무엇을 하라고만 하고 파일이나 주소를 넘기지 못한다
    let auto = null; const recorder = () => { if (auto) return auto; const { obs, usual } = require('./obs.cjs'); return auto = require('./record.cjs').record({ dir: tapes, rec: obs({ conf: () => dev('BOKGI_OBS') || usual(), dir: tapes }), log: () => tail(() => logFile, [JOIN, END]), rival: () => fs.existsSync(dev('BOKGI_RIVAL') || path.join(app.getPath('documents'), 'PubgAutoRecord')), tell: (s) => { for (const w of mains()) w.webContents.send('record', s); } }); };
    if (process.platform === 'win32' || dev('BOKGI_OBS')) {
      ipcMain.handle('record', async (e, what, x) => {
        if (!auto && what !== 'on') return { on: false, set: noted('set.json').set ?? {} }; if (what !== 'log') return recorder().do(what, x);
        const f = dev('BOKGI_PICK_LOG') || (await dialog.showOpenDialog(win(e), { properties: ['openFile'], defaultPath: path.dirname(logFile || app.getPath('home')), filters: [{ name: '배그 로그', extensions: ['log'] }] })).filePaths[0]; if (f) { logFile = f; fs.writeFileSync(logAt, JSON.stringify({ file: f })); } return auto.do('set', {});
      });
      if (noted('set.json').on) recorder().start(); let left = false; app.on('will-quit', (e) => { if (left || !auto?.on()) return; e.preventDefault(); left = true; Promise.race([auto.end(), new Promise((ok) => { setTimeout(ok, 8000); })]).finally(() => app.quit()); }); // 앱을 끄면 하던 녹화도 끝낸다
    } else ipcMain.handle('record', () => null);
    // 배그가 리플레이를 지우기 전에 베껴 둔다. 창을 앞으로 가져올 때만 보고 타이머는 두지 않는다
    protocol.handle('app', async (req) => {
      const u = new URL(req.url); if (u.host === 'bokgi' && u.pathname.startsWith('/film/')) return reel.serve(req); const out = u.host === 'bokgi' && FAR.find(([re]) => re.test(u.pathname));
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
    const play = game({ app, keys: globalShortcut, dir: app.getPath('userData'), rest: () => sleep(up), wake, resting: () => !!asleep });
    app.on('browser-window-blur', play.behind); app.on('browser-window-focus', play.front); app.on('will-quit', () => globalShortcut.unregisterAll());
    ipcMain.handle('game', (_, x) => (x && typeof x === 'object' ? play.set(x) : play.state())); ipcMain.handle('rest', () => { sleep(up); }); ipcMain.handle('over', () => play.over()); ipcMain.handle('moments', (_, more) => play.moments(more));
    // 밀린 매치를 미리 계산해도 되는지(web/public/find.js의 countAhead). away: PC를 쓰지 않은 초. game: 배그가 꺼진 것이 확실할 때만 false, 아니면 null. s초가 안 됐거나 배터리로 쓰는 중이면 로그를 읽지 않는다
    ipcMain.handle('idle', async (_, s) => { const at = { away: powerMonitor.getSystemIdleTime(), battery: powerMonitor.isOnBatteryPower() }; if (!(at.away >= s) || at.battery) return at; const game = await off() ? false : null; if (game === false) play.calm(); return { ...at, game }; });
    if (process.platform === 'win32') app.setAppUserModelId('com.devsworker.bokgi'); // 설치 프로그램이 바로가기에 적은 이름과 같아야 윈도우가 알림을 띄운다
    const bell = notice({ dir: app.getPath('userData'), pop }); ipcMain.handle('notice', (_, x) => (x && typeof x === 'object' ? bell.set(x) : bell.state())); ipcMain.on('soon', (_, l) => bell.soon(l)); ipcMain.on('done', (_, text, spot) => bell.done(text, spot));
    ipcMain.handle('check', () => inspect(monitors.getAllDisplays())); ipcMain.handle('pings', () => pings()); const iniFile = path.join(app.getPath('userData'), 'ini.json'); recall(iniFile);
    // pick: 저절로 찾지 못했을 때 사람이 파일을 고른다. 답은 조작키 줄, 배그 설정 파일이 아니면 false
    ipcMain.handle('keys', async (e, pick) => { if (pick !== true) return gameKeys(); const f = (!app.isPackaged && process.env.BOKGI_INI) || (await dialog.showOpenDialog(win(e), { properties: ['openFile'], filters: [{ name: 'GameUserSettings.ini', extensions: ['ini'] }] })).filePaths[0]; return f && !ownIni(f, iniFile) ? false : gameKeys(); });
    ipcMain.handle('status', (e, x) => { if (x) { seen = e.sender.id; disc.show(x); } else if (x === null) unseen(e.sender.id); return disc.ready; });
    app.setAboutPanelOptions({ applicationName: NAME });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu', submenu: [{ label: `${NAME} 정보`, role: 'about' }, { type: 'separator' }, { label: `${NAME} 가리기`, role: 'hide' }, { label: '기타 가리기', role: 'hideOthers' }, { label: '모두 보기', role: 'unhide' }, { type: 'separator' }, { label: `${NAME} 종료`, role: 'quit' }] }] : []),
      { label: '파일', submenu: [{ label: '열기…', accelerator: 'CmdOrCtrl+O', click: (_, w) => choose(w) }, ...(mac ? [{ label: '최근 항목', role: 'recentDocuments', submenu: [{ label: '지우기', role: 'clearRecentDocuments' }] }] : []), { type: 'separator' }, { label: '닫기', role: 'close' }] },
      { label: '편집', submenu: [{ label: '복사', role: 'copy' }, { label: '붙여넣기', role: 'paste' }, { label: '모두 선택', role: 'selectAll' }] },
      { label: '보기', submenu: [{ label: '확대', role: 'zoomIn' }, { label: '축소', role: 'zoomOut' }, { label: '원래 크기', role: 'resetZoom' }, { type: 'separator' }, { label: '전체 화면', role: 'togglefullscreen' }] },
    ]));
    started = true;
    for (const f of [...waiting, ...fromArgs(process.argv)]) openAny(f);
    if (!mains().length) show();
    app.on('activate', () => { if (asleep) wake(); else if (!mains().length) show(); });
  });
}
