param(
    [switch]$Rebuild,
    [switch]$KeepAlive
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$microDir = Join-Path $root "Microservices"
$frontDir = Join-Path $root "frontend"
$logDir = Join-Path $root ".logs"
$pidFile = Join-Path $logDir "pids.json"

$javaExe = $null
if ($env:JAVA_HOME) {
    $javaHomeExe = Join-Path $env:JAVA_HOME "bin\java.exe"
    if (Test-Path $javaHomeExe) {
        $javaExe = $javaHomeExe
    }
}

if (-not $javaExe) {
    $javaCommand = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCommand) {
        $javaExe = $javaCommand.Source
        if ($env:JAVA_HOME -and -not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
            $env:JAVA_HOME = ""
        }
    }
}

if (-not $javaExe) {
    $portableJava = Join-Path $env:TEMP "PawBridge-tools\jdk-21\bin\java.exe"
    if (Test-Path $portableJava) {
        $javaExe = $portableJava
        $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $portableJava)
    }
}

if (-not $javaExe) {
    throw "Khong tim thay Java. Hay cai JDK 21+ hoac dat JAVA_HOME/PATH truoc khi chay."
}

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

# Stop previous processes if running
& (Join-Path $root "stop-all.ps1") | Out-Null
if ($Rebuild) { Start-Sleep -Seconds 2 }

function Wait-Http($url, $label, $maxSeconds = 45) {
    $deadline = (Get-Date).AddSeconds($maxSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400) {
                Write-Host "  [OK] $label" -ForegroundColor Green
                return $true
            }
        } catch {}
        Start-Sleep -Milliseconds 800
    }
    Write-Host "  [WARN] $label chua phan hoi sau ${maxSeconds}s (xem log trong .logs\)" -ForegroundColor Yellow
    return $false
}

$services = @(
    @{ name = "eureka-server";        jar = "eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar";               health = "http://127.0.0.1:8761/eureka/apps" },
    @{ name = "api-gateway";          jar = "api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar";                   health = "http://127.0.0.1:8080/actuator/health" },
    @{ name = "pet-service";          jar = "pet-service\target\pet-service-0.0.1-SNAPSHOT.jar";                   health = "http://127.0.0.1:8082/api/pets" },
    @{ name = "rescue-service";       jar = "rescue-service\target\rescue-service-0.0.1-SNAPSHOT.jar";             health = "http://127.0.0.1:8081/api/rescue-reports" },
    @{ name = "adoption-service";     jar = "adoption-service\target\adoption-service-0.0.1-SNAPSHOT.jar";         health = "http://127.0.0.1:8083/api/adoption-requests" },
    @{ name = "notification-service"; jar = "notification-service\target\notification-service-0.0.1-SNAPSHOT.jar"; health = "http://127.0.0.1:8084/api/notifications" }
)

$missingJar = $false
foreach ($s in $services) {
    if (-not (Test-Path (Join-Path $microDir $s.jar))) { $missingJar = $true }
}

if ($Rebuild -or $missingJar) {
    Write-Host "[0/3] Dang build lai Microservices bang Maven..." -ForegroundColor Cyan
    $mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
    $mvnExe = if ($mvnCmd) { $mvnCmd.Source } else { $null }
    if (-not $mvnExe) {
        $portableMaven = Join-Path $env:TEMP "PawBridge-tools\apache-maven-3.9.9\bin\mvn.cmd"
        if (Test-Path $portableMaven) { $mvnExe = $portableMaven }
    }
    if (-not $mvnExe) {
        Write-Error "Khong tim thay 'mvn' trong PATH. Vui long cai Maven."
        exit 1
    }
    Push-Location $microDir
    & $mvnExe package -DskipTests
    if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }
    Pop-Location
}

$startedPids = @()

Write-Host "[1/3] Dang khoi dong Eureka Server..." -ForegroundColor Cyan
$eureka = $services[0]
$p = Start-Process -FilePath $javaExe -ArgumentList "-jar", $eureka.jar -WorkingDirectory $microDir `
    -RedirectStandardOutput (Join-Path $logDir "$($eureka.name).out.log") `
    -RedirectStandardError (Join-Path $logDir "$($eureka.name).err.log") `
    -WindowStyle Hidden -PassThru
$startedPids += @{ name = $eureka.name; pid = $p.Id }
Wait-Http $eureka.health "eureka-server" 45 | Out-Null

Write-Host "[2/3] Dang khoi dong API Gateway va 4 Microservices..." -ForegroundColor Cyan
foreach ($s in $services[1..($services.Length - 1)]) {
    $p = Start-Process -FilePath $javaExe -ArgumentList "-jar", $s.jar -WorkingDirectory $microDir `
        -RedirectStandardOutput (Join-Path $logDir "$($s.name).out.log") `
        -RedirectStandardError (Join-Path $logDir "$($s.name).err.log") `
        -WindowStyle Hidden -PassThru
    $startedPids += @{ name = $s.name; pid = $p.Id }
}

foreach ($s in $services[1..($services.Length - 1)]) {
    Wait-Http $s.health $s.name 45 | Out-Null
}

Write-Host "[3/3] Dang khoi dong Frontend (Vite)..." -ForegroundColor Cyan
$frontUp = $false
try {
    $r = Invoke-WebRequest -Uri "http://localhost:5173/" -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -eq 200) { $frontUp = $true }
} catch {}

if ($frontUp) {
    Write-Host "  [OK] Frontend dang chay san tai http://localhost:5173/" -ForegroundColor Green
} else {
    if (-not (Test-Path (Join-Path $frontDir "node_modules"))) {
        Push-Location $frontDir
        npm ci
        Pop-Location
    }
    $fp = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm run dev" -WorkingDirectory $frontDir `
        -RedirectStandardOutput (Join-Path $logDir "frontend.out.log") `
        -RedirectStandardError (Join-Path $logDir "frontend.err.log") `
        -WindowStyle Hidden -PassThru
    $startedPids += @{ name = "frontend"; pid = $fp.Id }
    Wait-Http "http://localhost:5173/" "frontend" 30 | Out-Null
}

$startedPids | ConvertTo-Json | Set-Content -Path $pidFile -Encoding UTF8

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  PawBridge da san sang tai 1 dia chi duy nhat:" -ForegroundColor Green
Write-Host "  >>>  http://localhost:5173/  <<<" -ForegroundColor Yellow
Write-Host "  (Trang nhan nuoi: http://localhost:5173/adopt/)" -ForegroundColor Cyan
Write-Host "  (API Gateway: http://localhost:8080/  |  Eureka Dashboard: http://localhost:8761/)" -ForegroundColor DarkGray
Write-Host "  Dung he thong: chay .\stop.bat" -ForegroundColor DarkGray
Write-Host "=====================================================" -ForegroundColor Green

if ($KeepAlive) {
    $ids = $startedPids | ForEach-Object { $_.pid }
    Wait-Process -Id $ids -ErrorAction SilentlyContinue
}
