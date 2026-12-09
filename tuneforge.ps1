<#
 TuneForge patcher for Spotify (Windows PowerShell 5.1+). Port of the TuneForge engine that was tested in Node.
 Modes:  Check   = builds a patched copy in %TEMP% and compares it with known-good hashes. CHANGES NOTHING in Spotify.
         Apply   = Check + replaces Apps\xpui.spa (the unmodified original is kept in %APPDATA%\TuneForge\originals).
         Restore = puts the unmodified xpui.spa back.
         Launch  = Apply automatically if Spotify updated, then start Spotify. Never blocks Spotify from starting.
 Only Apps\xpui.spa is ever written. Spotify.exe, DLLs and v8_context_snapshot.bin are only READ.
#>
[CmdletBinding()]
param(
  [ValidateSet('Check','Apply','Restore','Launch')][string]$Mode = 'Check',
  [string]$SpotifyDir = (Join-Path $env:APPDATA 'Spotify'),
  [string]$Original = '',
  [switch]$AllowUnvalidated
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Here    = Split-Path -Parent $MyInvocation.MyCommand.Path
$Payload = Join-Path $Here 'payload'
$TFHome  = Join-Path $env:APPDATA 'TuneForge'
$Apps    = Join-Path $SpotifyDir 'Apps'
$Target  = Join-Path $Apps 'xpui.spa'
$Snap    = Join-Path $SpotifyDir 'v8_context_snapshot.bin'
$Exe     = Join-Path $SpotifyDir 'Spotify.exe'
$Utf8    = New-Object System.Text.UTF8Encoding($false)
$BEGIN   = '<!--tuneforge:begin-->'
$END     = '<!--tuneforge:end-->'
$SNAPTAG = '<script defer="defer" src="/xpui-snapshot.js"></script>'

# Versions this port has been validated for. The hashes come from the Node implementation, which was verified on a real install.
$VALIDATED = @{
  '1.3.11.2657' = @{ Pristine = '43f572824247b19a3690227b5ea951492de9011cf598cedc1b50c8f24ed085d0'; Index = '6b31634fa16e405aa1463a81dfac853afa18285a96ba2a28952152c1f06245f7'; Modules = '63759801bd2b1fa6b9e39f144d51d605c7514074d3b45c2866978af035935e90'; OnDevice = $true }
  '1.3.12.2781' = @{ Pristine = 'a5b8e79d9082e4e3eb9b47de3becd5e1c2c79f4cf114991d9eaa1dc4cfbe028a'; Index = '6b31634fa16e405aa1463a81dfac853afa18285a96ba2a28952152c1f06245f7'; Modules = 'c184439b4a95d4ea81e4be41264f3da3de48c42114e2ec9c5277b14672ebce88'; OnDevice = $false }
}

function Say([string]$m) { Write-Host $m }
function Sha256Bytes([byte[]]$b) { $h = [Security.Cryptography.SHA256]::Create(); (($h.ComputeHash($b) | ForEach-Object { $_.ToString('x2') }) -join '') }
function Sha256File([string]$p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

function Read-ZipEntry($zip, [string]$name) {
  $e = $zip.GetEntry($name); if ($null -eq $e) { return $null }
  $s = $e.Open(); $ms = New-Object IO.MemoryStream
  try { $s.CopyTo($ms) } finally { $s.Dispose() }
  return ,$ms.ToArray()
}
function Test-Patched([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) { return $false }
  $z = [IO.Compression.ZipFile]::OpenRead($path)
  try { $b = Read-ZipEntry $z 'index.html'; if ($null -eq $b) { return $false }; return $Utf8.GetString($b).Contains('tuneforge:begin') }
  finally { $z.Dispose() }
}
function Get-PatchInfo([string]$path) {
  $z = [IO.Compression.ZipFile]::OpenRead($path)
  try {
    $b = Read-ZipEntry $z 'tuneforge/build-info.json'
    if ($null -eq $b) { return $null }
    return ($Utf8.GetString($b) | ConvertFrom-Json)
  } finally { $z.Dispose() }
}

# --- read-only extraction of the embedded xpui modules from the V8 snapshot (same checks as the Node version) ---
function Get-ModulesJs([string]$binPath) {
  $bin = [IO.File]::ReadAllBytes($binPath)
  $start = 'var __webpack_modules__={'; $tail = '//# sourceMappingURL=xpui-modules.js.map'
  foreach ($par in 0, 1) {
    $n = (($bin.Length - $par) -band (-2))
    $s = [Text.Encoding]::Unicode.GetString($bin, $par, $n)
    $i = $s.IndexOf($start, [StringComparison]::Ordinal); if ($i -lt 0) { continue }
    if ($s.IndexOf($start, $i + 1, [StringComparison]::Ordinal) -ge 0) { throw 'Start marker occurs more than once; layout changed.' }
    $t = $s.IndexOf($tail, $i, [StringComparison]::Ordinal); if ($t -lt 0) { continue }
    if ($s.IndexOf($tail, $t + 1, [StringComparison]::Ordinal) -ge 0) { throw 'Tail marker occurs more than once; layout changed.' }
    $len = ($t + $tail.Length) - $i
    $field = [BitConverter]::ToUInt32($bin, $par + 2 * $i - 4)
    if ($field -ne $len) { throw "V8 string length field ($field) does not match measured length ($len); layout changed." }
    return $s.Substring($i, $len)
  }
  throw 'No embedded xpui modules found in v8_context_snapshot.bin.'
}
function Expose-Container([string]$js) {
  $re = [regex]'([\w$]+)=([\w$]+)\.resolve\(([\w$.]+)\),([\w$]+\.g\.window\.getCosmosMessages\|\|)'
  $c = $re.Matches($js).Count
  if ($c -ne 1) { throw "Patch anchor matched $c times (need exactly 1); Spotify layout changed, refusing to patch." }
  return $re.Replace($js, '$1=$2.resolve($3),(window.__TF_CONTAINER__=$2),$4')
}
function Patch-Html([string]$html) {
  foreach ($a in '</head>', '</body>', $SNAPTAG) {
    $c = ([regex]::Matches($html, [regex]::Escape($a))).Count
    if ($c -ne 1) { throw "index.html anchor '$a' found $c times (need exactly 1); refusing to patch." }
  }
  $html = $html.Replace($SNAPTAG, $BEGIN + '<script defer="defer" src="/xpui-modules.js"></script>' + $END + $SNAPTAG)
  $html = $html.Replace('</head>', $BEGIN + '<link href="/tuneforge/user.css" rel="stylesheet">' + $END + '</head>')
  $html = $html.Replace('</body>', $BEGIN + '<script defer="defer" src="/tuneforge/loader.js"></script>' + $END + '</body>')
  return $html
}
function Add-Entry($zip, [string]$name, [byte[]]$bytes) {
  $e = $zip.CreateEntry($name, [IO.Compression.CompressionLevel]::Optimal)
  $s = $e.Open(); try { if ($bytes.Length -gt 0) { $s.Write($bytes, 0, $bytes.Length) } } finally { $s.Dispose() }
}
function Build-Patched([string]$pristine, [string]$outPath, [string]$modulesJs, [string]$spotifyVersion, [string]$pristineHash) {
  if (Test-Path -LiteralPath $outPath) { Remove-Item -LiteralPath $outPath -Force }
  $src = [IO.Compression.ZipFile]::OpenRead($pristine)
  $fs = [IO.File]::Open($outPath, [IO.FileMode]::CreateNew)
  $dst = New-Object IO.Compression.ZipArchive($fs, [IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($e in $src.Entries) {
      $n = $e.FullName
      if ($n.StartsWith('tuneforge/') -or $n -eq 'xpui-modules.js') { throw 'Source archive already contains TuneForge files (it is not the unmodified original).' }
      $ne = $null
      try { $ne = $dst.CreateEntry($n, [IO.Compression.CompressionLevel]::Optimal) } catch { Say "  (skipping entry with unsupported name '$n')"; continue }
      try { $ne.LastWriteTime = $e.LastWriteTime } catch { }
      if ($n.EndsWith('/')) { continue }
      $in = $e.Open(); $out = $ne.Open()
      try {
        if ($n -eq 'index.html') {
          $ms = New-Object IO.MemoryStream; $in.CopyTo($ms)
          $b = $Utf8.GetBytes((Patch-Html ($Utf8.GetString($ms.ToArray())))); $out.Write($b, 0, $b.Length)
        } else { $in.CopyTo($out) }
      } finally { $out.Dispose(); $in.Dispose() }
    }
    Add-Entry $dst 'tuneforge/' (New-Object byte[] 0)
    foreach ($f in Get-ChildItem -LiteralPath $Payload -Recurse -File) {
      $rel = $f.FullName.Substring($Payload.Length).TrimStart('\', '/').Replace('\', '/')
      Add-Entry $dst ('tuneforge/' + $rel) ([IO.File]::ReadAllBytes($f.FullName))
    }
    Add-Entry $dst 'xpui-modules.js' $Utf8.GetBytes($modulesJs)
    $info = [ordered]@{ format = 1; spotifyVersion = $spotifyVersion; pristineSha256 = $pristineHash; modulesSha256 = (Sha256Bytes $Utf8.GetBytes($modulesJs)) }
    Add-Entry $dst 'tuneforge/build-info.json' $Utf8.GetBytes(($info | ConvertTo-Json -Compress))
  } finally { $dst.Dispose(); $fs.Dispose(); $src.Dispose() }
}

function Get-Version { if (-not (Test-Path -LiteralPath $Exe)) { throw "Spotify.exe not found in $SpotifyDir" }; return (Get-Item -LiteralPath $Exe).VersionInfo.ProductVersion }
function Find-Pristine([string]$ver, [string]$store) {
  if ($Original -ne '') {
    if (-not (Test-Path -LiteralPath $Original)) { throw "-Original file not found: $Original" }
    if (Test-Patched $Original) { throw 'The -Original file is already patched.' }
    return (Resolve-Path -LiteralPath $Original).Path
  }
  if (-not (Test-Patched $Target)) { return $Target }
  $stored = Join-Path $store 'xpui.spa'; if (Test-Path -LiteralPath $stored) { return $stored }
  $want = $null; if ($VALIDATED.ContainsKey($ver)) { $want = $VALIDATED[$ver].Pristine }
  if ($want) { foreach ($f in Get-ChildItem -LiteralPath $Apps -Filter 'xpui.spa*' -File) {
      if ($f.FullName -eq $Target -or $f.Name -like '*.tf-new') { continue }
      if ((Sha256File $f.FullName) -eq $want) { return $f.FullName } } }
  throw "xpui.spa is already patched and no unmodified copy for Spotify $ver was found. Run again with -Original <path to an unmodified xpui.spa for this version>."
}

function Invoke-Patch([bool]$apply) {
  if (-not (Test-Path -LiteralPath $Target)) { throw "Apps\xpui.spa not found in $Apps" }
  $ver = Get-Version; $store = Join-Path $TFHome ("originals\" + $ver)
  Say "Spotify version: $ver"
  $pristine = Find-Pristine $ver $store
  $pHash = Sha256File $pristine
  Say "Unmodified xpui.spa: $pristine"; Say "  sha256 $pHash"
  $known = $VALIDATED.ContainsKey($ver)
  if ($known -and $VALIDATED[$ver].Pristine -ne $pHash) { throw "That xpui.spa is not the file TuneForge was validated against for $ver." }
  if (-not $known) { Say "WARNING: Spotify $ver has not been validated by TuneForge. The patch itself is tiny and checked, but it is untested on this version." }
  if ($apply -and -not $known -and -not $AllowUnvalidated) { throw "Spotify $ver is not validated. Re-run with -AllowUnvalidated if you accept that." }

  $modules = Expose-Container (Get-ModulesJs $Snap)
  Say ("Extracted and patched xpui modules: {0} characters" -f $modules.Length)
  $tmp = Join-Path $env:TEMP 'tuneforge-check'; New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  $built = Join-Path $tmp 'xpui.spa'
  Build-Patched $pristine $built $modules $ver $pHash

  $z = [IO.Compression.ZipFile]::OpenRead($built)
  try {
    $ih = Sha256Bytes (Read-ZipEntry $z 'index.html'); $mh = Sha256Bytes (Read-ZipEntry $z 'xpui-modules.js')
    foreach ($need in 'tuneforge/loader.js', 'tuneforge/spicetify-shim.js', 'tuneforge/user.css') { if ($null -eq $z.GetEntry($need)) { throw "Built archive is missing $need" } }
  } finally { $z.Dispose() }
  Say "Built archive: $built"; Say "  index.html sha256       $ih"; Say "  xpui-modules.js sha256  $mh"
  if ($known) {
    if ($ih -eq $VALIDATED[$ver].Index -and $mh -eq $VALIDATED[$ver].Modules) {
      if ($VALIDATED[$ver].OnDevice) { Say 'RESULT: contents are IDENTICAL to the build that was verified on a real Spotify.' }
      else { Say 'RESULT: contents are IDENTICAL to the build TuneForge checked offline (the patched JavaScript parses). Not yet confirmed running on a real Spotify of this version.' }
    }
    else { throw 'RESULT: contents differ from the verified build. Not applying. Please send this output to Claude.' }
  }
  if (-not $apply) { Say 'CHECK ONLY: nothing in your Spotify folder was changed.'; return }

  if (Get-Process -Name Spotify -ErrorAction SilentlyContinue) { throw 'Spotify is running. Quit it completely (tray icon > Quit), then try again.' }
  New-Item -ItemType Directory -Force -Path $store | Out-Null
  $stored = Join-Path $store 'xpui.spa'
  if (-not (Test-Path -LiteralPath $stored)) { Copy-Item -LiteralPath $pristine -Destination $stored }
  $new = Join-Path $Apps 'xpui.spa.tf-new'; Copy-Item -LiteralPath $built -Destination $new -Force
  Move-Item -LiteralPath $new -Destination $Target -Force
  Say "APPLIED. Unmodified original kept at: $stored"
}
function Invoke-Restore {
  $ver = Get-Version; $stored = Join-Path $TFHome ("originals\" + $ver + "\xpui.spa")
  if (-not (Test-Path -LiteralPath $stored)) { throw "No saved original for Spotify $ver in $TFHome. Use your own backup copy of xpui.spa instead." }
  if (Get-Process -Name Spotify -ErrorAction SilentlyContinue) { throw 'Spotify is running. Quit it completely first.' }
  Copy-Item -LiteralPath $stored -Destination $Target -Force
  Say "RESTORED the unmodified xpui.spa for Spotify $ver."
}

try {
  switch ($Mode) {
    'Check'   { Invoke-Patch $false }
    'Apply'   { Invoke-Patch $true }
    'Restore' { Invoke-Restore }
    'Launch'  {
      try {
        if (-not (Get-Process -Name Spotify -ErrorAction SilentlyContinue)) {
          $currentVersion = Get-Version
          if (-not (Test-Patched $Target)) {
            Say 'Spotify was updated or unpatched: applying TuneForge...'
            Invoke-Patch $true
          } else {
            $patchInfo = Get-PatchInfo $Target
            if ($null -eq $patchInfo -or [string]$patchInfo.spotifyVersion -ne $currentVersion) {
              Say ("TuneForge patch is missing version info or is for another Spotify version. Rebuilding for {0}..." -f $currentVersion)
              Invoke-Patch $true
            } else {
              Say ("TuneForge is already current for Spotify {0}." -f $currentVersion)
            }
          }
        }
      }
      catch {
        Say ("TuneForge could not update the patch ({0})." -f $_.Exception.Message)
        # If a stale patch is installed, restore only a backup belonging to this exact Spotify version.
        try {
          if (-not (Get-Process -Name Spotify -ErrorAction SilentlyContinue)) {
            $fallbackVersion = Get-Version
            $fallbackOriginal = Join-Path (Join-Path $TFHome ("originals\\" + $fallbackVersion)) 'xpui.spa'
            if ((Test-Patched $Target) -and (Test-Path -LiteralPath $fallbackOriginal)) {
              Copy-Item -LiteralPath $fallbackOriginal -Destination $Target -Force
              Say ("Restored the unmodified Spotify {0} archive." -f $fallbackVersion)
            } elseif (Test-Patched $Target) {
              Say 'No matching original backup exists; leaving the existing archive untouched.'
            }
          }
        } catch { Say ("Automatic restore was not possible: {0}" -f $_.Exception.Message) }
      }
      Start-Process -FilePath $Exe
    }
  }
} catch {
  Write-Host ("ERROR: " + $_.Exception.Message) -ForegroundColor Red
  if ($Mode -ne 'Launch') { exit 1 }
}
