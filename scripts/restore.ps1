# NexoOS — restauração com a mesma configuração usada pelo backend.
Param([Parameter(Mandatory=$true)][string]$BackupFile)
. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig
$psqlPath = Get-PgExecutable 'psql'
if (-not (Test-Path -LiteralPath $BackupFile -PathType Leaf)) {
    throw "Backup não encontrado: $BackupFile"
}
Write-Host "A restauração altera '$($db.Database)' em $($db.Host):$($db.Port)." -ForegroundColor Yellow
$confirm = Read-Host 'Deseja prosseguir? (S/N)'
if ($confirm -ne 'S') {
    Write-Host 'Operação cancelada pelo usuário.'
    return
}
$previousPassword = $env:PGPASSWORD
try {
    $env:PGPASSWORD = $db.Password
    & $psqlPath -w -h $db.Host -p $db.Port -U $db.User -d $db.Database -v ON_ERROR_STOP=1 -f $BackupFile
    Assert-NativeSuccess 'Restauração do PostgreSQL'
    Write-Host 'Restauração concluída.' -ForegroundColor Green
} finally {
    $env:PGPASSWORD = $previousPassword
}
