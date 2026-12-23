# Configuração compartilhada. Valores de ambiente têm precedência sobre o .env local.
$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
function Import-NexoEnvironment {
    $envPath = Join-Path $ProjectRoot '.env'
    if (Test-Path -LiteralPath $envPath) {
        foreach ($line in [IO.File]::ReadAllLines($envPath)) {
            if ($line.Trim() -eq '' -or $line.TrimStart().StartsWith('#')) { continue }
            if ($line -notmatch '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$') { throw 'Linha inválida no .env. Use CHAVE=valor.' }
            $key = $Matches[1]
            $value = $Matches[2].Trim()
            if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            if ($null -eq [Environment]::GetEnvironmentVariable($key, 'Process')) {
                [Environment]::SetEnvironmentVariable($key, $value, 'Process')
            }
        }
    }
}

function Get-PgExecutable([string]$Name) {
    if ($env:PG_BIN) {
        $path = Join-Path $env:PG_BIN "$Name.exe"
        if (Test-Path -LiteralPath $path) { return $path }
        throw "Não encontrei $Name em PG_BIN. Corrija o diretório configurado."
    }
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    foreach ($version in 18, 17, 16) {
        $path = "C:\Program Files\PostgreSQL\$version\bin\$Name.exe"
        if (Test-Path -LiteralPath $path) { return $path }
    }
    throw "Não encontrei $Name. Configure PG_BIN para a pasta bin do PostgreSQL."
}

function Get-NexoDatabaseConfig([switch]$EnvironmentOnly) {
    if (-not $EnvironmentOnly) { Import-NexoEnvironment }
    $dbHost = if ($env:POSTGRES_HOST) { $env:POSTGRES_HOST } else { '127.0.0.1' }
    $dbPort = if ($env:POSTGRES_PORT) { $env:POSTGRES_PORT } else { '5432' }
    $dbName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { 'nexoos' }
    if ($env:SPRING_DATASOURCE_URL) {
        if ($env:SPRING_DATASOURCE_URL -notmatch '^jdbc:postgresql://([^/:]+):(\d+)/([^?]+)(?:\?.*)?$') {
            throw 'SPRING_DATASOURCE_URL deve usar jdbc:postgresql://host:porta/banco.'
        }
        $dbHost = $Matches[1]; $dbPort = $Matches[2]; $dbName = $Matches[3]
    }
    $dbUser = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } elseif ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { 'nexoos_user' }
    $dbPassword = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { $env:POSTGRES_PASSWORD }
    if ([string]::IsNullOrWhiteSpace($dbPassword)) { throw 'Configure POSTGRES_PASSWORD (ou SPRING_DATASOURCE_PASSWORD) no ambiente ou .env.' }
    return @{ Host=$dbHost; Port=$dbPort; Database=$dbName; User=$dbUser; Password=$dbPassword }
}

function Invoke-NexoPgCommand([string]$Executable, [string[]]$Arguments, [string]$Operation) {
    $previousPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & $Executable @Arguments
        $code = $LASTEXITCODE
    } finally { $ErrorActionPreference = $previousPreference }
    if ($code -ne 0) { throw "$Operation falhou (código $code). Verifique banco, acesso e mensagem do PostgreSQL acima." }
}

function Assert-NativeSuccess([string]$Operation) {
    if ($LASTEXITCODE -ne 0) { throw "$Operation falhou (código $LASTEXITCODE)." }
}
