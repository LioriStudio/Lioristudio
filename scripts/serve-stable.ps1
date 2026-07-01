param(
  [int]$Port = 3001
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$stdout = Join-Path $root ".next-start-$Port.log"
$stderr = Join-Path $root ".next-start-$Port.err.log"

Set-Location $root

function Test-PreviewHealth {
  param([int]$CheckPort)

  try {
    $response = Invoke-WebRequest -Uri "http://localhost:$CheckPort/" -UseBasicParsing -Method Head -TimeoutSec 5
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

function Stop-ProjectListener {
  param([object]$Listener)

  if (-not $Listener -or -not $Listener.OwningProcess) {
    return
  }

  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($Listener.OwningProcess)" -ErrorAction SilentlyContinue
  $commandLine = [string]$process.CommandLine
  $isProjectNext = $commandLine -like "*$root*" -and $commandLine -like "*next*"

  if ($isProjectNext) {
    $stoppedAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -LiteralPath $stderr -Value "[$stoppedAt] Port $Port listener did not pass health check; stopping PID $($Listener.OwningProcess)."
    Stop-Process -Id $Listener.OwningProcess -Force -ErrorAction SilentlyContinue
  }
}

while ($true) {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.OwningProcess -gt 0 } |
    Select-Object -First 1

  if ($listener) {
    if (Test-PreviewHealth -CheckPort $Port) {
      $waitingAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
      Add-Content -LiteralPath $stdout -Value "[$waitingAt] Port $Port is healthy; waiting before retry."
      Start-Sleep -Seconds 10
      continue
    }

    Stop-ProjectListener -Listener $listener
    Start-Sleep -Seconds 2
  }

  $startedAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  Add-Content -LiteralPath $stdout -Value "`n[$startedAt] Starting Liori Studio preview on port $Port"

  & npm.cmd run start -- -p $Port >> $stdout 2>> $stderr
  $exitCode = $LASTEXITCODE

  $endedAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  Add-Content -LiteralPath $stderr -Value "[$endedAt] next start exited with code $exitCode. Restarting in 3 seconds."
  Start-Sleep -Seconds 3
}
