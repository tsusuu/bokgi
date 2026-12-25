# ASCII only: Windows PowerShell 5.1 reads this file as ANSI. Notes are in display.cjs.
param([string]$Do = 'list', [int]$W, [int]$H, [int]$Hz, [int]$Fix = 1, [int]$Nv = 2, [string]$Answer, [int]$Wait = 15, [switch]$Own)
# The app's direct children die with it. A grandchild lives on and can still undo the change
if ($Do -eq 'set' -and -not $Own) {
  & "$PSHOME\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $PSCommandPath -Do set -W $W -H $H -Hz $Hz -Fix $Fix -Nv $Nv -Answer $Answer -Wait $Wait -Own
  exit $LASTEXITCODE
}
$ErrorActionPreference = 'Stop'
function Say($x) { [Console]::Out.WriteLine((ConvertTo-Json $x -Compress)); [Console]::Out.Flush() }
try {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class Display {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct Mode {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Device;
    public ushort Spec, Driver, Size, Extra; public uint Fields; public int X, Y; public uint Turn, Fix;
    public short Color, Duplex, YRes, TT, Collate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Form;
    public ushort LogPixels; public uint Bits, W, H, Flags, Hz, IcmMethod, IcmIntent, Media, Dither, R1, R2, PanW, PanH;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)] static extern bool EnumDisplaySettingsW(string dev, int n, ref Mode m);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)] static extern int ChangeDisplaySettingsExW(string dev, ref Mode m, IntPtr wnd, uint flags, IntPtr p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)] static extern int ChangeDisplaySettingsExW(string dev, IntPtr m, IntPtr wnd, uint flags, IntPtr p);
  const uint STRETCH = 0x20000000; // DM_DISPLAYFIXEDOUTPUT
  static Mode Blank() { var m = new Mode(); m.Size = (ushort)Marshal.SizeOf(typeof(Mode)); return m; }
  public static Mode Now(string dev) { var m = Blank(); if (!EnumDisplaySettingsW(dev, -1, ref m)) throw new Exception("EnumDisplaySettings"); return m; }
  public static string List(string dev) {
    var seen = new List<string>(); var m = Blank();
    for (int i = 0; EnumDisplaySettingsW(dev, i, ref m); i++) { var s = m.W + "," + m.H + "," + m.Hz; if (m.Bits == 32 && !seen.Contains(s)) seen.Add(s); m = Blank(); }
    return string.Join(";", seen);
  }
  // flags: 0 = until sign-out, 1 = CDS_UPDATEREGISTRY. fix: 1 = DMDFO_STRETCH
  public static int Set(string dev, int w, int h, int hz, int fix, uint flags) {
    var m = Blank();
    for (int i = 0; EnumDisplaySettingsW(dev, i, ref m); i++) {
      if (m.Bits == 32 && m.W == w && m.H == h && m.Hz == hz) {
        m.Fields &= ~STRETCH; m.Fix = 0; var plain = m;
        if (fix > 0) { m.Fields |= STRETCH; m.Fix = (uint)fix; if (ChangeDisplaySettingsExW(dev, ref m, IntPtr.Zero, 2, IntPtr.Zero) != 0) m = plain; }
        return ChangeDisplaySettingsExW(dev, ref m, IntPtr.Zero, flags, IntPtr.Zero);
      }
      m = Blank();
    }
    return -2;
  }
  public static int Reset(string dev) { return ChangeDisplaySettingsExW(dev, IntPtr.Zero, IntPtr.Zero, 0, IntPtr.Zero); }

  // NVAPI (github.com/NVIDIA/nvapi, x64 layout). Ids are from nvapi_interface.h
  [DllImport("nvapi64.dll", EntryPoint = "nvapi_QueryInterface", CallingConvention = CallingConvention.Cdecl)] static extern IntPtr Query(uint id);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int Init();
  [UnmanagedFunctionPointer(CallingConvention.Cdecl, CharSet = CharSet.Ansi)] delegate int IdOf(string name, out uint id);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int Get(ref uint n, IntPtr paths);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int Put(uint n, IntPtr paths, uint flags);
  static T Call<T>(uint id) { var p = Query(id); if (p == IntPtr.Zero) throw new EntryPointNotFoundException(); return (T)(object)Marshal.GetDelegateForFunctionPointer(p, typeof(T)); }
  static bool Read(Get get, ref uint n, IntPtr paths) {
    for (int i = 0; i < 15; i++) { if (get(ref n, paths) == 0) return true; System.Threading.Thread.Sleep(200); } // NVAPI_DEVICE_BUSY right after a mode change
    return false;
  }
  const int PATH = 48, TARGET = 24, SOURCE = 32, DETAILS = 128;
  // Scaling mode of the display, or -1 without an NVIDIA display. want > 0 changes it (NV_SCALING, 2 = GPU full-screen). flags: 2 = NV_DISPLAYCONFIG_SAVE_TO_PERSISTENCE
  public static int Scale(string dev, int want, uint flags) {
    var free = new List<IntPtr>();
    Func<int, IntPtr> room = size => { var p = Marshal.AllocHGlobal(size); free.Add(p); Marshal.Copy(new byte[size], 0, p, size); return p; };
    try {
      uint id, n = 0;
      if (Call<Init>(0x0150e828)() != 0 || Call<IdOf>(0xae457190)(dev, out id) != 0) return -1;
      var get = Call<Get>(0x11abccf8);
      if (!Read(get, ref n, IntPtr.Zero) || n == 0) return -1;
      var paths = room(PATH * (int)n);
      for (int i = 0; i < n; i++) { Marshal.WriteInt32(paths, PATH * i, PATH | 2 << 16); Marshal.WriteIntPtr(paths, PATH * i + 24, room(SOURCE)); }
      if (!Read(get, ref n, paths)) return -1;
      for (int i = 0; i < n; i++) {
        if ((Marshal.ReadInt32(paths, PATH * i + 32) & 1) != 0) return -1; // a display on another GPU: leave the whole layout alone
        int count = Marshal.ReadInt32(paths, PATH * i + 8); var targets = room(TARGET * count);
        for (int j = 0; j < count; j++) { var d = room(DETAILS); Marshal.WriteInt32(d, DETAILS | 1 << 16); Marshal.WriteIntPtr(targets, TARGET * j + 8, d); }
        Marshal.WriteIntPtr(paths, PATH * i + 16, targets);
      }
      if (!Read(get, ref n, paths)) return -1;
      for (int i = 0; i < n; i++) {
        int count = Marshal.ReadInt32(paths, PATH * i + 8); var targets = Marshal.ReadIntPtr(paths, PATH * i + 16);
        for (int j = 0; j < count; j++) {
          if ((uint)Marshal.ReadInt32(targets, TARGET * j) != id) continue;
          var d = Marshal.ReadIntPtr(targets, TARGET * j + 8); int now = Marshal.ReadInt32(d, 8);
          if (want <= 0) return now;
          Marshal.WriteInt32(d, 8, want);
          return Call<Put>(0x5d8cf8de)(n, paths, flags) == 0 ? want : now;
        }
      }
      return -1;
    } catch (DllNotFoundException) { return -1; } catch (EntryPointNotFoundException) { return -1; }
    finally { foreach (var p in free) Marshal.FreeHGlobal(p); }
  }
}
'@
  $dev = [System.Windows.Forms.Screen]::PrimaryScreen.DeviceName
  $was = [Display]::Now($dev); $nvWas = [Display]::Scale($dev, 0, 0)
  $old = @{ w = $was.W; h = $was.H; hz = $was.Hz; fix = $was.Fix; nv = $nvWas }
  if ($Do -eq 'list') { Say @{ now = $old; modes = [Display]::List($dev) }; exit }

  if ($Do -eq 'back') {
    $r = [Display]::Set($dev, $W, $H, $Hz, $Fix, 1)
    if ($r -eq 0 -and $Nv -gt 0 -and $nvWas -gt 0 -and [Display]::Scale($dev, 0, 0) -ne $Nv) { [void][Display]::Scale($dev, $Nv, 2) }
    Say @{ code = $r }; exit
  }

  $kept = $false; $wrote = $false
  try {
    $r = [Display]::Set($dev, $W, $H, $Hz, $Fix, 0)
    if ($r -ne 0) { $kept = $true; Say @{ code = $r }; exit } # nothing changed, nothing to undo
    $nvNow = [Display]::Scale($dev, 0, 0)
    if ($nvNow -gt 2) { $wrote = $true; $nvNow = [Display]::Scale($dev, $Nv, 0) } # 1 and 2 are both full-screen
    $now = [Display]::Now($dev)
    Say @{ code = 0; was = $old; full = ($now.Fix -eq 1 -or $nvNow -eq 1 -or $nvNow -eq 2) }
    $end = [DateTime]::UtcNow.AddSeconds($Wait); $said = ''
    while (-not $said -and [DateTime]::UtcNow -lt $end) { Start-Sleep -Milliseconds 200; if (Test-Path -LiteralPath $Answer) { $said = [string](Get-Content -LiteralPath $Answer -TotalCount 1) } }
    if ($said -eq 'keep' -and [Display]::Set($dev, $W, $H, $Hz, $Fix, 1) -eq 0) { $kept = $true; if ($wrote) { [void][Display]::Scale($dev, $Nv, 2) } } # saved: never undo half of it
  } finally {
    if (-not $kept) {
      if ([Display]::Set($dev, $was.W, $was.H, $was.Hz, $was.Fix, 0) -ne 0) { [void][Display]::Reset($dev) }
      if ($wrote) { [void][Display]::Scale($dev, $nvWas, 0) }
    }
  }
  Say @{ kept = $kept }
} catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }
