# Infraestrutura exclusiva de testes: não importa .env e nunca reutiliza clusters.
. "$PSScriptRoot/../common.ps1"
# common.ps1 usa seu próprio PSScriptRoot para resolver a raiz do projeto.

function Invoke-TestNative([string]$File, [string[]]$Arguments) {
    $previousPreference = $ErrorActionPreference
    $previousEncoding = [Console]::OutputEncoding
    $ErrorActionPreference = 'Continue'
    try {
        [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
        $output = & $File @Arguments 2>&1 | ForEach-Object { "$_" }
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousPreference
        [Console]::OutputEncoding = $previousEncoding
    }
    if ($code -ne 0) { throw "$([IO.Path]::GetFileName($File)) falhou (código $code): $($output -join [Environment]::NewLine)" }
    return $output
}

function Get-TestPort {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    try { $listener.Start(); return $listener.LocalEndpoint.Port } finally { $listener.Stop() }
}

function New-TestCluster {
    $pgCtl = Get-PgExecutable 'pg_ctl'
    foreach ($tool in 'initdb','createdb','psql','pg_isready') { Get-PgExecutable $tool | Out-Null }
    $temporaryRoot = Join-Path $ProjectRoot 'tmp'
    if ((Test-Path -LiteralPath $temporaryRoot) -and
        ((Get-Item -LiteralPath $temporaryRoot).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'tmp não pode ser link para outro diretório.'
    }
    $token = [Guid]::NewGuid().ToString('N')
    $run = Join-Path $ProjectRoot "tmp/nexo-test-$token"
    New-Item -ItemType Directory -Path $run | Out-Null
    [IO.File]::WriteAllText((Join-Path $run '.test-owner'), $token)
    $cluster = [pscustomobject]@{
        Run = $run; Data = (Join-Path $run 'pgdata'); Token = $token
        Port = (Get-TestPort); User = 'nexo_test'; Database = 'nexo_test'
        Password = ([Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N'))
        PgCtl = $pgCtl
    }
    try {
        $passwordFile = Join-Path $run 'init-password'
        [IO.File]::WriteAllText($passwordFile, $cluster.Password)
        Invoke-TestNative (Get-PgExecutable 'initdb') @('-D', $cluster.Data, '-U', $cluster.User,
            '--auth=scram-sha-256', '--pwfile', $passwordFile, '--encoding=UTF8', '--locale=C') | Out-Null
        # Não usar pipeline nem Start-Process -Wait: no Windows aguardariam handles/descendentes do servidor.
        $start = Start-Process $cluster.PgCtl -ArgumentList @('start', '-D', ('"' + $cluster.Data + '"'),
            '-l', ('"' + "$run/postgres.log" + '"'), '-o', ('"-p ' + $cluster.Port + ' -h 127.0.0.1"'), '-w') `
            -WindowStyle Hidden -PassThru -RedirectStandardOutput "$run/start.out" -RedirectStandardError "$run/start.err"
        $null = $start.Handle
        $start.WaitForExit()
        $start.Refresh()
        if ($null -ne $start.ExitCode -and $start.ExitCode -ne 0) {
            throw "Falha ao iniciar PostgreSQL isolado: $([IO.File]::ReadAllText("$run/start.err"))"
        }
        Invoke-TestNative (Get-PgExecutable 'pg_isready') @('-h', '127.0.0.1', '-p', "$($cluster.Port)") | Out-Null
        $previousPassword = $env:PGPASSWORD
        try {
            $env:PGPASSWORD = $cluster.Password
            Invoke-TestNative (Get-PgExecutable 'createdb') @('-w', '-h', '127.0.0.1', '-p', "$($cluster.Port)",
                '-U', $cluster.User, $cluster.Database) | Out-Null
        } finally { $env:PGPASSWORD = $previousPassword }
        Write-Host "Cluster novo e isolado: $run (porta $($cluster.Port))."
        return $cluster
    } catch {
        Remove-TestCluster $cluster
        throw
    }
}

function Remove-TestCluster($Cluster) {
    if (-not $Cluster -or -not (Test-Path -LiteralPath $Cluster.Run)) { return }
    $root = [IO.Path]::GetFullPath((Join-Path $ProjectRoot 'tmp')) + [IO.Path]::DirectorySeparatorChar
    if ((Get-Item -LiteralPath (Join-Path $ProjectRoot 'tmp')).Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw 'Limpeza recusada: tmp não pode ser link para outro diretório.'
    }
    $run = (Resolve-Path -LiteralPath $Cluster.Run).Path
    if (-not $run.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or
        (Split-Path -Leaf $run) -ne "nexo-test-$($Cluster.Token)" -or
        [IO.File]::ReadAllText((Join-Path $run '.test-owner')) -cne $Cluster.Token) {
        throw 'Limpeza recusada: diretório não pertence a esta execução de teste.'
    }
    if ((Get-Item -LiteralPath $run).Attributes -band [IO.FileAttributes]::ReparsePoint -or
        (Get-ChildItem -LiteralPath $run -Recurse -Force | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint })) {
        throw 'Limpeza recusada: link encontrado no diretório de teste.'
    }
    if (Test-Path -LiteralPath "$run/pgdata/postmaster.pid") {
        Invoke-TestNative $Cluster.PgCtl @('stop', '-D', "$run/pgdata", '-m', 'fast', '-w') | Out-Null
    }
    # Caminho absoluto, token de propriedade e ausência de links foram verificados acima.
    Remove-Item -LiteralPath $run -Recurse -Force
    Write-Host 'Cluster isolado encerrado e diretório desta execução removido.'
}

function Invoke-TestSql($Cluster, [string]$Sql, [string]$Database = $Cluster.Database) {
    $previousPassword = $env:PGPASSWORD
    $previousEncoding = $env:PGCLIENTENCODING
    try {
        $env:PGPASSWORD = $Cluster.Password
        $env:PGCLIENTENCODING = 'UTF8'
        # No Windows, argv do psql pode converter acentos pela página ANSI.
        # Arquivo UTF-8 preserva exatamente o SQL e as amostras de teste.
        $sqlFile = Join-Path $Cluster.Run 'query.sql'
        [IO.File]::WriteAllText($sqlFile, $Sql, [Text.UTF8Encoding]::new($false))
        return Invoke-TestNative (Get-PgExecutable 'psql') @('-X', '-w', '-h', '127.0.0.1', '-p', "$($Cluster.Port)",
            '-U', $Cluster.User, '-d', $Database, '-At', '-v', 'ON_ERROR_STOP=1', '-f', $sqlFile)
    } finally {
        $env:PGPASSWORD = $previousPassword
        $env:PGCLIENTENCODING = $previousEncoding
    }
}
