# NexoOS — Script de Restauração do Banco de Dados PostgreSQL
Param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
    Write-Error "O arquivo de backup especificado não foi encontrado: $BackupFile"
}

Write-Host "Aviso: A restauração sobrescreverá os dados existentes na base 'nexoos'." -ForegroundColor Yellow
$confirm = Read-Host "Deseja prosseguir? (S/N)"
if ($confirm -ne 'S' -and $confirm -ne 's') {
    Write-Host "Operação cancelada pelo usuário."
    exit 0
}

$env:PGPASSWORD = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { $env:POSTGRES_PASSWORD }
$pgUser = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { "nexoos_user" }
$psqlPath = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

if (-not (Test-Path $psqlPath)) {
    $psqlPath = "psql"
}

Write-Host "Restaurando base de dados a partir de: $BackupFile" -ForegroundColor Cyan
& $psqlPath -h 127.0.0.1 -p 5432 -U $pgUser -d nexoos -f $BackupFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "Restauração concluída com sucesso." -ForegroundColor Green
} else {
    Write-Error "Falha ao restaurar o banco de dados."
}
