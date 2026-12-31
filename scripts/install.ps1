<#
.SYNOPSIS
  Install, list, or uninstall standalone Antigravity theme plugins on Windows.

.EXAMPLE
  .\scripts\install.ps1
  .\scripts\install.ps1 hatsune-miku-theme katou-megumi-theme
  .\scripts\install.ps1 -Uninstall
  .\scripts\install.ps1 -List
#>
[CmdletBinding()]
param(
  [switch]$List,
  [switch]$Uninstall,
  [switch]$Force,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Plugins
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$PluginsSrc = Join-Path $RepoRoot "plugins"
$TargetDir = if ($env:AGY_PLUGINS_DIR) { $env:AGY_PLUGINS_DIR } else { Join-Path $env:USERPROFILE ".gemini\config\plugins" }

$Available = Get-ChildItem -Path $PluginsSrc -Directory |
  Where-Object { Test-Path (Join-Path $_.FullName "plugin.json") } |
  Select-Object -ExpandProperty Name

if ($List) {
  $Available | ForEach-Object { Write-Output $_ }
  exit 0
}

$Targets = if ($Plugins -and $Plugins.Count -gt 0) {
  foreach ($p in $Plugins) {
    if ($Available -notcontains $p) {
      Write-Error "Plugin '$p' not found under $PluginsSrc. Run with -List to inspect available plugins."
    }
  }
  $Plugins
} else {
  $Available
}

if (-not (Test-Path $TargetDir)) {
  New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
}

$Count = 0
foreach ($Name in $Targets) {
  $Src = Join-Path $PluginsSrc $Name
  $Dst = Join-Path $TargetDir $Name

  if ($Uninstall) {
    if (Test-Path $Dst) {
      Remove-Item -Path $Dst -Recurse -Force
      Write-Output "Removed: $Dst"
      $Count++
    } else {
      Write-Output "Not installed: $Name"
    }
    continue
  }

  if (Test-Path $Dst) {
    if ($Force) {
      Remove-Item -Path $Dst -Recurse -Force
    } else {
      Write-Warning "Skipped ${Name}: $Dst already exists (use -Force to replace)"
      continue
    }
  }

  Copy-Item -Path $Src -Destination $Dst -Recurse
  Write-Output "Copied: $Name -> $Dst"
  $Count++
}

if ($Uninstall) {
  Write-Output "Done. Removed $Count plugin(s) from $TargetDir."
} else {
  Write-Output "Done. Installed $Count plugin(s) into $TargetDir."
}
