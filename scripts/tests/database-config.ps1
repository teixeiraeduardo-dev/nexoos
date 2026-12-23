# Verifica configuração e propagação sem acessar banco, .env ou backups pessoais.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$fixture = Join-Path $repo ('tmp/config-' + [Guid]::NewGuid().ToString('N'))
$fixtureScripts = Join-Path $fixture 'scripts'
New-Item -ItemType Directory -Path $fixtureScripts, "$fixture/backend" | Out-Null
Copy-Item "$repo/scripts/*.ps1" $fixtureScripts
$keys = @('POSTGRES_HOST','POSTGRES_PORT','POSTGRES_DB','POSTGRES_USER','POSTGRES_PASSWORD',
    'SPRING_DATASOURCE_URL','SPRING_DATASOURCE_USERNAME','SPRING_DATASOURCE_PASSWORD','PGPASSWORD',
    'NEXO_TEST_HOST','NEXO_TEST_PORT','NEXO_TEST_DB','NEXO_TEST_USER','NEXO_TEST_PASSWORD','NEXO_TEST_FAIL')
$saved = @{}
foreach ($key in $keys) {
    $saved[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
    [Environment]::SetEnvironmentVariable($key, $null, 'Process')
}
function Assert-Condition($condition, $message) { if (-not $condition) { throw $message } }
try {
    # Substitui apenas as fronteiras externas nas cópias descartáveis dos scripts.
    @'
function Get-PgExecutable([string]$Name) { return "$PSScriptRoot/fake-pg.ps1" }
function Test-NetConnection {
    [CmdletBinding()] param($ComputerName, $Port, $InformationLevel)
    if ($ComputerName -ne $env:NEXO_TEST_HOST -or $Port -ne $env:NEXO_TEST_PORT) { throw 'Destino incorreto no start-all' }
    return $true
}
'@ | Add-Content -Encoding UTF8 "$fixtureScripts/common.ps1"
    @'
foreach ($pair in @(@('-h',$env:NEXO_TEST_HOST), @('-p',$env:NEXO_TEST_PORT), @('-U',$env:NEXO_TEST_USER))) {
    $index = [Array]::IndexOf($args, $pair[0])
    if ($index -lt 0 -or $args[$index + 1] -ne $pair[1]) { throw 'Argumento PostgreSQL incorreto' }
}
if ($args -notcontains $env:NEXO_TEST_DB -or $env:PGPASSWORD -cne $env:NEXO_TEST_PASSWORD) { throw 'Banco ou senha incorretos' }
if ($args -notcontains '-w') { throw 'Comando pode solicitar senha interativa' }
if ($args -contains '-d' -and $args -notcontains 'ON_ERROR_STOP=1') { throw 'Restore ignora falha SQL' }
if ($args -contains '-F' -and -not $env:NEXO_TEST_FAIL) {
    'SELECT 1;' | Set-Content -LiteralPath $args[([Array]::IndexOf($args, '-f') + 1)]
}
$global:LASTEXITCODE = if ($env:NEXO_TEST_FAIL) { 1 } else { 0 }
'@ | Set-Content -Encoding UTF8 "$fixtureScripts/fake-pg.ps1"
    @'
@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0assert-backend.ps1"
exit /b %errorlevel%
'@ | Set-Content -Encoding ASCII "$fixture/backend/mvnw.cmd"
    @'
$expectedUrl = "jdbc:postgresql://$($env:NEXO_TEST_HOST):$($env:NEXO_TEST_PORT)/$($env:NEXO_TEST_DB)"
if ($env:SPRING_DATASOURCE_URL -ne $expectedUrl -or $env:SPRING_DATASOURCE_USERNAME -ne $env:NEXO_TEST_USER -or $env:SPRING_DATASOURCE_PASSWORD -cne $env:NEXO_TEST_PASSWORD) { exit 1 }
exit 0
'@ | Set-Content -Encoding UTF8 "$fixture/backend/assert-backend.ps1"
    'SELECT 1;' | Set-Content "$fixture/fixture.sql"
    . "$fixtureScripts/common.ps1"
    $rejected = $false
    try { Get-NexoDatabaseConfig | Out-Null } catch { $rejected = $true }
    Assert-Condition $rejected 'Senha ausente deve falhar explicitamente'
    $password = [Guid]::NewGuid().ToString('N') + '$literal`value'
    @("POSTGRES_HOST=127.0.0.2", 'POSTGRES_PORT=55432', 'POSTGRES_DB=config_test',
        'POSTGRES_USER=config_user', ('POSTGRES_PASSWORD="' + $password + '"')) | Set-Content -Encoding UTF8 "$fixture/.env"
    $env:NEXO_TEST_HOST='127.0.0.2'; $env:NEXO_TEST_PORT='55432'
    $env:NEXO_TEST_DB='config_test'; $env:NEXO_TEST_USER='config_user'; $env:NEXO_TEST_PASSWORD=$password
    foreach ($scenario in 'dotenv','environment','spring') {
        if ($scenario -eq 'environment') {
            $env:POSTGRES_PASSWORD=[Guid]::NewGuid().ToString('N')
            $env:NEXO_TEST_PASSWORD=$env:POSTGRES_PASSWORD
        }
        if ($scenario -eq 'spring') {
            $env:SPRING_DATASOURCE_URL='jdbc:postgresql://127.0.0.3:55433/spring_test'
            $env:SPRING_DATASOURCE_USERNAME='spring_user'
            $env:SPRING_DATASOURCE_PASSWORD=[Guid]::NewGuid().ToString('N')
            $env:NEXO_TEST_HOST='127.0.0.3'; $env:NEXO_TEST_PORT='55433'
            $env:NEXO_TEST_DB='spring_test'; $env:NEXO_TEST_USER='spring_user'
            $env:NEXO_TEST_PASSWORD=$env:SPRING_DATASOURCE_PASSWORD
        }
        $env:PGPASSWORD=[Guid]::NewGuid().ToString('N')
        $previous=$env:PGPASSWORD
        & "$fixtureScripts/start-all.ps1" | Out-Null
        & "$fixtureScripts/backup.ps1" | Out-Null
        & "$fixtureScripts/restore.ps1" -BackupFile "$fixture/fixture.sql" -Confirm:$false | Out-Null
        Assert-Condition ($env:PGPASSWORD -ceq $previous) 'PGPASSWORD não foi restaurada'
        & "$fixtureScripts/start-backend.ps1"
        if ($scenario -ne 'spring') {
            foreach ($key in 'SPRING_DATASOURCE_URL','SPRING_DATASOURCE_USERNAME','SPRING_DATASOURCE_PASSWORD') {
                [Environment]::SetEnvironmentVariable($key, $null, 'Process')
            }
        }
        Write-Output "PASS: $scenario nos quatro scripts"
    }
    $env:NEXO_TEST_FAIL='1'
    foreach ($script in 'backup','restore') {
        $rejected=$false
        try {
            if ($script -eq 'backup') { & "$fixtureScripts/backup.ps1" }
            else { & "$fixtureScripts/restore.ps1" -BackupFile "$fixture/fixture.sql" -Confirm:$false }
        } catch { $rejected=$true }
        Assert-Condition $rejected "$script deve propagar falha nativa"
        Assert-Condition ($env:PGPASSWORD -ceq $previous) "$script deixou PGPASSWORD alterada após falha"
    }
    Write-Output 'PASS: senha ausente, falhas nativas e restauração do ambiente'
} finally {
    foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key, $saved[$key], 'Process') }
}
