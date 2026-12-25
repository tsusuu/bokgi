// 게임 전 점검: 윈도우의 마우스·주사율 설정과 배그 설정 파일을 읽기만 한다. 핑은 사람이 누를 때만 지역별 아마존 AWS로 잰다(배그 서버의 주소는 공개되지 않는다)
const fs = require('node:fs'), path = require('node:path'), net = require('node:net'), dns = require('node:dns/promises'), { execFile } = require('node:child_process');
const REGIONS = { 'ap-northeast-2': '서울', 'ap-northeast-1': '도쿄', 'ap-southeast-1': '싱가포르', 'eu-central-1': '프랑크푸르트', 'us-east-1': '버지니아', 'sa-east-1': '상파울루' };
// 화면마다 지금 해상도에서 고를 수 있는 가장 높은 주사율. 한글은 넣지 않는다(PowerShell 5.1의 출력이 깨진다)
const LOOK = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Windows.Forms; Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Hz {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct Mode {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Device; public ushort Spec, Driver, Size, Extra; public uint Fields; public int X, Y; public uint Turn, Fix; public short Color, Duplex, YRes, TT, Collate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Form; public ushort LogPixels; public uint Bits, W, H, Flags, Rate, I1, I2, Media, Dither, R1, R2, PanW, PanH; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)] static extern bool EnumDisplaySettingsW(string dev, int n, ref Mode m);
  static Mode Blank() { var m = new Mode(); m.Size = (ushort)Marshal.SizeOf(typeof(Mode)); return m; }
  public static uint[] Of(string dev) { var a = Blank(); EnumDisplaySettingsW(dev, -1, ref a); uint top = a.Rate; var m = Blank(); for (int i = 0; EnumDisplaySettingsW(dev, i, ref m); i++) { if (m.W == a.W && m.H == a.H && m.Rate > top) top = m.Rate; m = Blank(); } return new uint[] { a.W, a.H, a.Rate, top }; }
}
'@
$m = Get-ItemProperty 'HKCU:\\Control Panel\\Mouse'
ConvertTo-Json -Compress -Depth 4 @{ speed = [string]$m.MouseSpeed; sens = [string]$m.MouseSensitivity; screens = @([System.Windows.Forms.Screen]::AllScreens | Sort-Object -Property Primary -Descending | ForEach-Object { ,[Hz]::Of($_.DeviceName) }) }`;
const shell = () => new Promise((ok, no) => { execFile(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', LOOK], { windowsHide: true, timeout: 20_000 }, (e, out) => (e ? no(e) : ok(JSON.parse(out)))); });
// 배그의 GameUserSettings.ini에서 해상도와 창 방식. 읽지 못한 값은 null
function game(text) {
  const n = (k) => { const m = text.match(new RegExp(`^${k}=(\\d+)`, 'm')); return m ? Number(m[1]) : null; };
  return { w: n('ResolutionSizeX'), h: n('ResolutionSizeY'), mode: n('FullscreenMode'), vsync: { True: true, False: false }[text.match(/^bUseVSync=(\w+)/m)?.[1]] ?? null };
}
const open = (f) => { const b = fs.readFileSync(f); return b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8'); };
let own = ''; // 저절로 찾지 못해 사람이 고른 파일
function ini(dir = process.env.LOCALAPPDATA) {
  for (const f of [...['WindowsNoEditor', 'WindowsClient', 'Windows'].map((sub) => path.join(dir ?? '', 'TslGame', 'Saved', 'Config', sub, 'GameUserSettings.ini')), own].filter(Boolean)) try { return open(f); } catch { /* 다음 자리 */ }
  return null;
}
const config = (dir) => { const t = ini(dir); return t === null ? null : game(t); };
// 조작키가 적힌 한 줄(배그가 Settins로 적는다). 읽는 법은 화면(web/public/keys.js)이 안다. 파일이 없으면 null, 줄이 없으면 빈 글자
const keys = (dir) => { const t = ini(dir); return t === null ? null : t.match(/^CustomInputSettins=(.*)$/m)?.[1] ?? ''; };
// 고른 파일. 배그 설정 파일이 아니면 쓰지 않고 false. 경로만 file에 남긴다
function choose(f, file) { try { if (!/^\[\/Script\/TslGame\.|^CustomInputSettins=/im.test(open(f))) return false; } catch { return false; } own = f; fs.writeFileSync(file, JSON.stringify({ ini: f })); return true; }
function recall(file) { try { own = String(JSON.parse(fs.readFileSync(file, 'utf8')).ini ?? ''); } catch { /* 고른 적 없음 */ } }
// 지금 상태. 윈도우가 아니면 화면만
async function look(displays) {
  const screens = displays.map((d) => ({ w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor), hz: Math.round(d.displayFrequency), top: null }));
  if (process.platform !== 'win32') return { win: false, screens };
  const s = await shell().catch((e) => (console.error('점검', e), null));
  return { win: true, mouse: s && { boost: s.speed !== '0', speed: Number(s.sens) || null }, screens: s?.screens?.length ? s.screens.map(([w, h, hz, top]) => ({ w, h, hz, top })) : screens, game: config() };
}
const touch = (host, port) => new Promise((ok) => { const t = performance.now(), s = net.connect({ host, port }), end = (v) => { clearTimeout(late); s.destroy(); ok(v); }, late = setTimeout(() => end(null), 900); s.on('connect', () => end(performance.now() - t)); s.on('error', () => end(null)); });
// 연결이 맺어지는 시간(한 번 오가는 시간)을 0.25초마다 잰다. 0.9초 안에 답이 없으면 손실로 센다. { ms: 가운데 값, sway: 이어진 두 값의 차이 평균, lost, of }
async function ping(host, { port = 443, of = 12, gap = 250 } = {}) {
  let ip; try { ip = (await dns.lookup(host, { family: 4 })).address; } catch { return { failed: true }; }
  const all = await Promise.all(Array.from({ length: of }, async (_, i) => { await new Promise((ok) => { setTimeout(ok, i * gap); }); return touch(ip, port); })), l = all.filter((v) => v !== null), by = l.toSorted((a, b) => a - b);
  return l.length ? { ms: by[by.length >> 1], sway: l.slice(1).reduce((n, v, i) => n + Math.abs(v - l[i]), 0) / Math.max(1, l.length - 1), lost: of - l.length, of } : { ms: null, lost: of, of };
}
let busy = null;
const pings = () => (busy ??= Promise.all(Object.entries(REGIONS).map(async ([id, name]) => ({ name, ...await ping(`dynamodb.${id}.amazonaws.com`) }))).finally(() => { busy = null; }));
module.exports = { look, pings, ping, game, config, keys, choose, recall };
