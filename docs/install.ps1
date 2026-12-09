# Discord Phoenix + Sunbird + zerobun0/sunbird-plugins, for Windows 10/11 (x64 or arm64).
#
#   irm https://zerobun0.github.io/sunbird-plugins/install.ps1 | iex
#
# What it does, in order:
#   1. Installs Discord Phoenix into %LOCALAPPDATA%\DiscordPhoenix. With PowerShell 7 available it downloads the build
#      Sunbird supports straight from Discord's own server (update.sunbird.tools pins it, SHA-256 checked); without it,
#      it runs the installer Sunbird's site links to, checked against the SHA-256 Sunbird publishes.
#   2. Installs the Sunbird launcher from its latest GitHub release (SHA-256 checked) and starts Discord with it.
#   3. Adds the zerobun0/sunbird-plugins repository and installs its plugins, so they update by themselves.
# Your normal Discord install is never touched. Remove everything with: %LOCALAPPDATA%\Sunbird\sunbird.exe --uninstall
param([switch]$DryRun, [switch]$NoPlugins, [switch]$NoPwsh)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is many times faster without the progress bar
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$arm = $env:PROCESSOR_ARCHITECTURE -eq 'ARM64'
$local = $env:LOCALAPPDATA
$work = Join-Path $env:TEMP ("phoenix-install-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $work | Out-Null
$headers = @{ 'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }

function Step($text) { Write-Host "`n> $text" -ForegroundColor Cyan }
function Fetch($url, $out) { Invoke-WebRequest -Uri $url -OutFile $out -Headers $headers -UseBasicParsing }
function Verify($file, $sha) {
  $got = (Get-FileHash -Algorithm SHA256 $file).Hash.ToLower()
  if ($got -ne $sha.ToLower()) { throw "SHA-256 mismatch for $(Split-Path $file -Leaf): expected $sha, got $got" }
  Write-Host "  SHA-256 ok" -ForegroundColor Green
}

try {
  Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$local\DiscordPhoenix\app\*" } | Stop-Process -Force

  # 1. Discord Phoenix ---------------------------------------------------------------------------------------------
  $pwsh = if ($NoPwsh) { $null } else { Get-Command pwsh -ErrorAction SilentlyContinue }
  if ($pwsh) {
    Step "Downloading Discord Phoenix from Discord's server"
    $pins = Invoke-RestMethod -Uri 'https://update.sunbird.tools/discord.json' -Headers $headers
    $key = if ($arm) { 'windows-aarch64' } else { 'windows-x86_64' }
    $pin = $pins.distros.$key
    if ($pin.url -notlike 'https://*.dl2.discordapp.net/*') { throw "Unexpected download host: $($pin.url)" }
    Write-Host "  build $($pin.version)"
    $distro = Join-Path $work 'phoenix.distro'
    Fetch $pin.url $distro
    Verify $distro $pin.sha256
    Step "Unpacking"
    $tar = Join-Path $work 'phoenix.tar'
    & $pwsh.Source -NoProfile -Command "`$i=[IO.File]::OpenRead('$distro'); `$o=[IO.File]::Create('$tar'); `$b=New-Object IO.Compression.BrotliStream(`$i,[IO.Compression.CompressionMode]::Decompress); `$b.CopyTo(`$o); `$b.Dispose(); `$o.Dispose(); `$i.Dispose()"
    $unpacked = Join-Path $work 'unpacked'
    New-Item -ItemType Directory -Path $unpacked | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $tar -C $unpacked
    $sig = Get-AuthenticodeSignature (Join-Path $unpacked 'files\Discord.exe')
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike 'CN=Discord Inc.*') { throw "Discord.exe is not signed by Discord Inc." }
    Write-Host "  Discord.exe signed by Discord Inc." -ForegroundColor Green
    if (-not $DryRun) {
      $app = "$local\DiscordPhoenix\app"
      New-Item -ItemType Directory -Path $app -Force | Out-Null
      Copy-Item -Path (Join-Path $unpacked 'files\*') -Destination $app -Recurse -Force
      Write-Host "  installed to $app"
    }
  } else {
    Step "Downloading the Discord Phoenix installer Sunbird links to"
    $src = Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/sunbird-tools/site/main/src/lib/discord.ts' -Headers $headers -UseBasicParsing
    $name = if ($arm) { 'windows-arm64-setup.exe' } else { 'windows-x64-setup.exe' }
    $m = [regex]::Match($src.Content, "'(desktop/[^']+/$name)':\s*'([0-9a-f]{64})'")
    if (-not $m.Success) { throw "Couldn't find $name on Sunbird's site." }
    $setup = Join-Path $work $name
    Fetch ("https://dl.redeem.saarland/" + $m.Groups[1].Value) $setup
    Verify $setup $m.Groups[2].Value
    if (-not $DryRun) {
      Step "Running the Discord Phoenix installer (finish it, then come back here)"
      Start-Process -FilePath $setup -Wait
    }
  }

  # 2. Sunbird -----------------------------------------------------------------------------------------------------
  Step "Downloading Sunbird"
  $rel = Invoke-RestMethod -Uri 'https://api.github.com/repos/sunbird-tools/sunbird/releases/latest' -Headers $headers
  $assetName = if ($arm) { 'sunbird-windows-aarch64.exe' } else { 'sunbird-windows-x86_64.exe' }
  $asset = $rel.assets | Where-Object { $_.name -eq $assetName }
  if (-not $asset) { throw "Sunbird $($rel.tag_name) has no $assetName." }
  Write-Host "  Sunbird $($rel.tag_name)"
  $sunbird = Join-Path $work $assetName
  Fetch $asset.browser_download_url $sunbird
  if ($asset.digest -like 'sha256:*') { Verify $sunbird $asset.digest.Substring(7) }

  # 3. Plugins -----------------------------------------------------------------------------------------------------
  if (-not $NoPlugins) {
    Step "Adding zerobun0/sunbird-plugins"
    $repo = 'https://github.com/zerobun0/sunbird-plugins/releases/latest/download/external.json'
    $base = $repo.Substring(0, $repo.LastIndexOf('/') + 1)
    $index = Invoke-RestMethod -Uri $repo -Headers $headers
    $home_ = "$local\DiscordPhoenix\sunbird"
    $plugins = Join-Path $home_ 'plugins'
    $staged = Join-Path $work 'plugins'
    New-Item -ItemType Directory -Path $staged | Out-Null
    $sources = @{}
    foreach ($p in $index) {
      $file = Join-Path $staged "$($p.name).js"
      Fetch ($base + $p.url) $file
      if ((Get-FileHash -Algorithm SHA256 $file).Hash.ToLower() -ne $p.sha256) { throw "SHA-256 mismatch for plugin $($p.name)" }
      $sources[$p.name] = $repo
    }
    Write-Host "  $(@($index).Count) plugins downloaded and checked" -ForegroundColor Green
    if (-not $DryRun) {
      New-Item -ItemType Directory -Path $plugins -Force | Out-Null
      Copy-Item -Path (Join-Path $staged '*') -Destination $plugins -Force
      $reposFile = Join-Path $home_ 'repos.json'
      $repos = @()
      if (Test-Path $reposFile) { $repos = @(Get-Content $reposFile -Raw | ConvertFrom-Json) }
      if ($repos -notcontains $repo) { $repos += $repo }
      ConvertTo-Json -InputObject @($repos) | Set-Content -Path $reposFile -Encoding UTF8
      $srcFile = Join-Path $home_ 'plugin-sources.json'
      if (Test-Path $srcFile) {
        (Get-Content $srcFile -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { if (-not $sources.ContainsKey($_.Name)) { $sources[$_.Name] = $_.Value } }
      }
      $sources | ConvertTo-Json | Set-Content -Path $srcFile -Encoding UTF8
    }
  }

  if ($DryRun) {
    Step "Dry run finished: everything downloaded and checked, nothing installed."
  } else {
    Step "Installing Sunbird and starting Discord Phoenix"
    Start-Process -FilePath $sunbird
    Write-Host "`nDone. Log in, then open Settings > Sunbird for plugins (turn on Staff Unlock for experiments)." -ForegroundColor Green
    Write-Host "Always open Discord with the 'Sunbird' shortcut so the plugins load."
  }
} catch {
  Write-Host "`nInstall failed: $($_.Exception.Message)" -ForegroundColor Red
} finally {
  if (-not $DryRun) { Start-Sleep 5 }
  Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
}
