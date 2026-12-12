$ErrorActionPreference = "Stop"

Write-Host "Restarting db container..." -ForegroundColor Yellow
docker compose restart db | Out-Null

Write-Host "Waiting for Postgres (up to 20 seconds)..." -ForegroundColor Yellow
$ok = $false
for ($i = 0; $i -lt 10; $i++) {
    Start-Sleep -Seconds 2
    $result = docker compose exec -T db pg_isready -U postgres 2>&1
    if ($result -match "accepting connections") {
        $ok = $true
        break
    }
    Write-Host "  attempt $($i + 1)/10..." -ForegroundColor DarkGray
}

if ($ok) {
    Write-Host "DB ready. You can run npm run dev." -ForegroundColor Green
} else {
    Write-Host "DB not responding after 20 seconds." -ForegroundColor Red
    Write-Host "Docker Desktop might be hung - restart it fully:" -ForegroundColor Red
    Write-Host "  right-click Docker icon in tray -> Quit Docker Desktop" -ForegroundColor Red
    Write-Host "  wait 10 seconds -> start Docker Desktop again" -ForegroundColor Red
    exit 1
}