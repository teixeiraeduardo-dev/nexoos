Param(
    [ValidatePattern('^[A-Za-z0-9_.*,]+$')][string]$Tests,
    [switch]$VerifyBackupRestore,
    [switch]$Bundle
)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/lib/isolated-postgres.ps1"
$originalEnvironment = @{}
Get-ChildItem Env: | ForEach-Object { $originalEnvironment[$_.Name] = $_.Value }
$cluster = $null
try {
    # Desconsidera configuração externa de banco/JVM. Não lê nem altera o .env pessoal.
    Get-ChildItem Env: | Where-Object {
        ($_.Name -match '^(SPRING_|POSTGRES_|PG)' -and $_.Name -ne 'PG_BIN') -or
        $_.Name -in @('JAVA_TOOL_OPTIONS','JDK_JAVA_OPTIONS','_JAVA_OPTIONS','MAVEN_OPTS','MAVEN_ARGS')
    } | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name, $null, 'Process') }
    $cluster = New-TestCluster
    $actualData = Invoke-TestSql $cluster 'SHOW data_directory'
    if ([IO.Path]::GetFullPath("$actualData") -ne [IO.Path]::GetFullPath($cluster.Data)) {
        throw 'O servidor conectado não pertence ao cluster descartável.'
    }
    $empty = Invoke-TestSql $cluster "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'"
    if ("$empty" -ne '0') { throw 'O banco de teste deve começar vazio.' }
    $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$($cluster.Port)/$($cluster.Database)"
    $env:SPRING_DATASOURCE_USERNAME = $cluster.User
    $env:SPRING_DATASOURCE_PASSWORD = $cluster.Password
    $env:SPRING_DATASOURCE_DRIVER_CLASS_NAME = 'org.postgresql.Driver'
    $env:SPRING_JPA_HIBERNATE_DDL_AUTO = 'validate'
    $env:SPRING_FLYWAY_ENABLED = 'true'
    $env:SPRING_CONFIG_LOCATION = 'classpath:/application.yml,classpath:/application-test.yml'
    Push-Location (Join-Path $ProjectRoot 'backend')
    try {
        $arguments = @('test', '-Dlogging.level.root=WARN', '-Ddebug=false')
        if ($Bundle) { $arguments[0] = 'package'; $arguments += '-Pbundle' }
        if ($Tests) { $arguments += "-Dtest=$Tests" }
        & .\mvnw.cmd @arguments
        Assert-NativeSuccess 'Testes backend em PostgreSQL isolado'
    } finally { Pop-Location }
    $expected = @(Get-ChildItem "$ProjectRoot/backend/src/main/resources/db/migration/V*.sql").Count
    $migrations = Invoke-TestSql $cluster 'SELECT count(*) FROM flyway_schema_history WHERE success'
    if ([int]"$migrations" -ne $expected) { throw 'Migrações esperadas não foram aplicadas pelo backend no PostgreSQL.' }
    $failed = Invoke-TestSql $cluster 'SELECT count(*) FROM flyway_schema_history WHERE NOT success'
    if ([int]"$failed" -ne 0) { throw 'Há migrações com falha.' }
    Write-Host "PASS: banco inicialmente vazio; $migrations migrações Flyway aplicadas, Hibernate validate e testes concluídos."
    if ($VerifyBackupRestore) { & "$PSScriptRoot/tests/backup-restore.ps1" -Cluster $cluster }
} finally {
    try { Remove-TestCluster $cluster } finally {
        Get-ChildItem Env: | Where-Object { -not $originalEnvironment.ContainsKey($_.Name) } |
            ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name, $null, 'Process') }
        foreach ($key in $originalEnvironment.Keys) { [Environment]::SetEnvironmentVariable($key, $originalEnvironment[$key], 'Process') }
    }
}
