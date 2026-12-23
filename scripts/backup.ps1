# NexoOS — backup com a mesma configuração usada pelo backend.
Param([string]$BackupDir = '..\backups', [switch]$EnvironmentOnly)
. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig -EnvironmentOnly:$EnvironmentOnly
$pgDumpPath = Get-PgExecutable 'pg_dump'
$targetDir = if ([IO.Path]::IsPathRooted($BackupDir)) { $BackupDir } else { Join-Path $PSScriptRoot $BackupDir }
if (-not (Test-Path -LiteralPath $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss_fff'
$backupFile = Join-Path $targetDir "nexoos_backup_$timestamp.sql"
$partialFile = "$backupFile.partial"
if ((Test-Path -LiteralPath $backupFile) -or (Test-Path -LiteralPath $partialFile)) { throw 'Já existe backup com esse nome. Execute novamente.' }
$previousPassword = $env:PGPASSWORD
$previousTimeout = $env:PGCONNECT_TIMEOUT
try {
    $env:PGPASSWORD = $db.Password
    $env:PGCONNECT_TIMEOUT = '5'
    Invoke-NexoPgCommand $pgDumpPath @('-w', '-h', $db.Host, '-p', $db.Port, '-U', $db.User,
        '-F', 'p', '-b', '--no-owner', '--no-privileges', '-f', $partialFile, $db.Database) 'Backup do PostgreSQL'
    Move-Item -LiteralPath $partialFile -Destination $backupFile
    Write-Host "Backup SQL sem compressão concluído: $backupFile" -ForegroundColor Green
    Write-Output $backupFile
} finally {
    $env:PGPASSWORD = $previousPassword
    $env:PGCONNECT_TIMEOUT = $previousTimeout
}
