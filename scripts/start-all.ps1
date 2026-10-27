# NexoOS — Script de Inicialização Completa do Ambiente Local
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "       NEXOOS — INICIALIZAÇÃO LOCAL       " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Verifica porta 5432 do PostgreSQL
$pgRunning = Test-NetConnection -ComputerName 127.0.0.1 -Port 5432 -InformationLevel Quiet -WarningAction SilentlyContinue

if (-not $pgRunning) {
    Write-Host "[1/3] Iniciando PostgreSQL 18 local..." -ForegroundColor Yellow
    $pgCtl = "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe"
    $pgData = "C:\Program Files\PostgreSQL\18\data"
    if (Test-Path $pgCtl) {
        & $pgCtl start -D $pgData -l "$pgData\server.log"
        Start-Sleep -Seconds 3
    } else {
        Write-Host "Inicie o PostgreSQL ou execute: docker compose up -d" -ForegroundColor Red
    }
} else {
    Write-Host "[1/3] PostgreSQL está ativo na porta 5432." -ForegroundColor Green
}

# 2. Informa como rodar Backend e Frontend
Write-Host "`n[2/3] Para rodar o Backend Spring Boot:" -ForegroundColor Cyan
Write-Host "  cd backend" -ForegroundColor Gray
Write-Host "  .\mvnw.cmd spring-boot:run" -ForegroundColor Gray

Write-Host "`n[3/3] Para rodar o Frontend Vite:" -ForegroundColor Cyan
Write-Host "  cd frontend" -ForegroundColor Gray
Write-Host "  npm run dev" -ForegroundColor Gray

Write-Host "`nAcesso ao Sistema:" -ForegroundColor Green
Write-Host "  Frontend:  http://127.0.0.1:5173" -ForegroundColor White
Write-Host "  Backend:   http://127.0.0.1:8080/api" -ForegroundColor White
Write-Host "  Swagger:   http://127.0.0.1:8080/api/swagger-ui.html" -ForegroundColor White
