# NexoOS — restauração com a mesma configuração usada pelo backend.
[CmdletBinding(SupportsShouldProcess=$true, ConfirmImpact='High')]
Param([Parameter(Mandatory=$true)][string]$BackupFile, [switch]$EnvironmentOnly)
. "$PSScriptRoot/common.ps1"
if (-not (Test-Path -LiteralPath $BackupFile -PathType Leaf)) {
    throw "Backup não encontrado: $BackupFile"
}
if ([IO.Path]::GetExtension($BackupFile) -ne '.sql') { throw 'Informe um backup .sql sem compressão gerado por backup.ps1.' }
$db = Get-NexoDatabaseConfig -EnvironmentOnly:$EnvironmentOnly
$psqlPath = Get-PgExecutable 'psql'
if (-not $PSCmdlet.ShouldProcess("$($db.Database) em $($db.Host):$($db.Port)", 'Restaurar SQL em banco vazio, em transação única')) { return }
$previousPassword = $env:PGPASSWORD
$previousTimeout = $env:PGCONNECT_TIMEOUT
try {
    $env:PGPASSWORD = $db.Password
    $env:PGCONNECT_TIMEOUT = '5'
    Invoke-NexoPgCommand $psqlPath @('-X', '-w', '-h', $db.Host, '-p', $db.Port, '-U', $db.User,
        '-d', $db.Database, '-v', 'ON_ERROR_STOP=1', '--single-transaction', '-f', $BackupFile) 'Restauração do PostgreSQL'
    Write-Host 'Restauração concluída.' -ForegroundColor Green
} finally {
    $env:PGPASSWORD = $previousPassword
    $env:PGCONNECT_TIMEOUT = $previousTimeout
}
