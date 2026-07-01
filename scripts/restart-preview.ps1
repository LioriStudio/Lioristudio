param(
  [int]$Port = 3001,
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Set-Location $root

$supervisors = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object {
    $_.ProcessId -ne $PID -and
    [string]$_.CommandLine -like "*serve-stable.ps1*" -and
    [string]$_.CommandLine -like "*$Port*"
  }

foreach ($supervisor in $supervisors) {
  Stop-Process -Id $supervisor.ProcessId -Force -ErrorAction SilentlyContinue
}

$nextProcesses = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object {
    $_.ProcessId -ne $PID -and
    [string]$_.CommandLine -like "*next*" -and
    [string]$_.CommandLine -like "*start*" -and
    [string]$_.CommandLine -like "*$Port*"
  }

foreach ($process in $nextProcesses) {
  Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 1

$listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Where-Object { $_.OwningProcess -gt 0 } |
  Select-Object -ExpandProperty OwningProcess -Unique

foreach ($processId in $listeners) {
  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
  $commandLine = [string]$process.CommandLine

  if ($commandLine -like "*$root*" -and $commandLine -like "*next*") {
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
  }
}

Start-Sleep -Seconds 2

if (-not $SkipBuild) {
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) {
    throw "Build failed. Preview server was not started."
  }
}

Start-Process -FilePath "powershell.exe" `
  -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "scripts\serve-stable.ps1", "-Port", "$Port") `
  -WorkingDirectory $root `
  -WindowStyle Hidden

$ready = $false
for ($i = 0; $i -lt 45; $i++) {
  try {
    $response = Invoke-WebRequest -Uri "http://localhost:$Port/" -UseBasicParsing -Method Head -TimeoutSec 2
    if ($response.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
  }

  Start-Sleep -Seconds 1
}

if (-not $ready) {
  throw "Preview server did not become ready on port $Port."
}

Write-Output "Liori Studio preview is running at http://localhost:$Port/"
