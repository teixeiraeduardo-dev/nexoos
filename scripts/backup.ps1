# NexoOS — Script de Backup Local do Banco de Dados PostgreSQL
Param(
    [string]$BackupDir = "..\backups"
)

$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$targetDir = Join-Path $PSScriptRoot $BackupDir

if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

$backupFile = Join-Path $targetDir "nexoos_backup_$timestamp.sql"
Write-Host "Iniciando backup da base de dados NexoOS para: $backupFile" -ForegroundColor Cyan

$env:PGPASSWORD = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { $env:POSTGRES_PASSWORD }
$pgUser = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { "nexoos_user" }
$pgDumpPath = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"

if (-not (Test-Path $pgDumpPath)) {
    $pgDumpPath = "pg_dump"
}

& $pgDumpPath -h 127.0.0.1 -p 5432 -U $pgUser -F p -b -v -f $backupFile nexoos

if ($LASTEXITCODE -eq 0) {
    Write-Host "Backup concluído com sucesso: $backupFile" -ForegroundColor Green
} else {
    Write-Error "Falha ao gerar o backup do PostgreSQL."
}
