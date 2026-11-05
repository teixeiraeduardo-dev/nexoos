# NexoOS — backup com a mesma configuração usada pelo backend.
Param([string]$BackupDir = '..\backups')
. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig
$pgDumpPath = Get-PgExecutable 'pg_dump'
$targetDir = if ([IO.Path]::IsPathRooted($BackupDir)) { $BackupDir } else { Join-Path $PSScriptRoot $BackupDir }
if (-not (Test-Path -LiteralPath $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss_fff'
$backupFile = Join-Path $targetDir "nexoos_backup_$timestamp.sql"
$previousPassword = $env:PGPASSWORD
try {
    $env:PGPASSWORD = $db.Password
    & $pgDumpPath -w -h $db.Host -p $db.Port -U $db.User -F p -b -f $backupFile $db.Database
    Assert-NativeSuccess 'Backup do PostgreSQL'
    Write-Host "Backup concluído: $backupFile" -ForegroundColor Green
} finally {
    $env:PGPASSWORD = $previousPassword
}
