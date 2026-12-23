# NexoOS — preparação do ambiente local de desenvolvimento.
. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig
$pgRunning = Test-NetConnection -ComputerName $db.Host -Port $db.Port -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $pgRunning) {
    throw "PostgreSQL indisponível em $($db.Host):$($db.Port). Inicie o banco configurado no ambiente ou .env."
}
Write-Host "PostgreSQL acessível em $($db.Host):$($db.Port)." -ForegroundColor Green
Write-Host 'Em um terminal, inicie o backend com a configuração local:' -ForegroundColor Cyan
Write-Host "  & '$PSScriptRoot/start-backend.ps1'"
Write-Host 'Em outro terminal, inicie o frontend:' -ForegroundColor Cyan
Write-Host "  Set-Location '$ProjectRoot/frontend'"
Write-Host '  npm run dev'
Write-Host 'Frontend: http://127.0.0.1:5173'
