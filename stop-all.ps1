$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $root ".logs\pids.json"

$stopped = @{}

if (Test-Path $pidFile) {
    $items = Get-Content $pidFile -Raw | ConvertFrom-Json
    if ($items -isnot [System.Array]) { $items = @($items) }
    foreach ($item in $items) {
        if ($item.pid -and -not $stopped.ContainsKey($item.pid)) {
            Stop-Process -Id $item.pid -Force -ErrorAction SilentlyContinue
            $stopped[$item.pid] = $true
            Write-Host "  [STOPPED] $($item.name) (PID $($item.pid))" -ForegroundColor Yellow
        }
    }
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

# Also clean up any leftover service processes listening on PawBridge backend ports
foreach ($port in @(8761, 8080, 8081, 8082, 8083, 8084)) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        if ($c.OwningProcess -and -not $stopped.ContainsKey($c.OwningProcess)) {
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            $stopped[$c.OwningProcess] = $true
            Write-Host "  [STOPPED] Port $port (PID $($c.OwningProcess))" -ForegroundColor Yellow
        }
    }
}

if ($stopped.Count -eq 0) {
    Write-Host "Khong co service PawBridge nao dang chay." -ForegroundColor DarkGray
} else {
    Write-Host "Da dung toan bo backend PawBridge." -ForegroundColor Green
}
