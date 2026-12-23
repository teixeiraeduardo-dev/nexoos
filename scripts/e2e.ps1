Param([switch]$SkipBuild, [ValidateSet('chromium','msedge')][string]$Browser)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/lib/isolated-postgres.ps1"
$savedEnvironment = @{}
Get-ChildItem Env: | ForEach-Object { $savedEnvironment[$_.Name] = $_.Value }
$cluster = $null
$app = $null
try {
    # Nenhum .env é importado. Banco, JVM e servidor são exclusivos desta execução.
    Get-ChildItem Env: | Where-Object {
        ($_.Name -match '^(SPRING_|POSTGRES_|PG|SERVER_|NEXO_E2E_|LOGGING_)' -and $_.Name -ne 'PG_BIN') -or
        $_.Name -in @('JAVA_TOOL_OPTIONS','JDK_JAVA_OPTIONS','_JAVA_OPTIONS','MAVEN_OPTS','MAVEN_ARGS','COOKIE_SECURE')
    } | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name, $null, 'Process') }
    if (-not $SkipBuild) {
        Push-Location "$ProjectRoot/backend"
        try {
            & .\mvnw.cmd package -Pbundle -DskipTests
            Assert-NativeSuccess 'Build do JAR para E2E'
        } finally { Pop-Location }
    }
    $jar = Join-Path $ProjectRoot 'backend/target/nexoos-backend-1.0.0.jar'
    if (-not (Test-Path -LiteralPath $jar -PathType Leaf)) { throw 'JAR ausente. Execute sem -SkipBuild.' }
    $cli = Join-Path $ProjectRoot 'frontend/node_modules/@playwright/test/cli.js'
    if (-not (Test-Path -LiteralPath $cli -PathType Leaf)) { throw 'Playwright local ausente. Execute sem -SkipBuild.' }
    & node "$ProjectRoot/frontend/node_modules/typescript/bin/tsc" -p "$ProjectRoot/frontend/tsconfig.e2e.json"
    Assert-NativeSuccess 'Tipos dos testes E2E'
    $env:FORCE_COLOR = $null
    $env:NO_COLOR = $null
    if (-not $Browser) {
        $Browser = if (Test-Path "${env:ProgramFiles(x86)}/Microsoft/Edge/Application/msedge.exe") { 'msedge' } else { 'chromium' }
    }
    $env:NEXO_E2E_BROWSER = $Browser
    if ($Browser -eq 'chromium') {
        $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $ProjectRoot 'tmp/playwright-browsers'
        & node $cli install chromium --only-shell
        Assert-NativeSuccess 'Instalação local do Chromium para E2E'
    }
    $cluster = New-TestCluster
    if ([IO.Path]::GetFullPath("$(Invoke-TestSql $cluster 'SHOW data_directory')") -ne [IO.Path]::GetFullPath($cluster.Data)) {
        throw 'Servidor fora do cluster descartável.'
    }
    if ("$(Invoke-TestSql $cluster "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")" -ne '0') {
        throw 'E2E exige banco inicialmente vazio.'
    }
    $evidence = Join-Path $ProjectRoot "tmp/e2e-evidence-$($cluster.Token)"
    New-Item -ItemType Directory -Path $evidence | Out-Null
    $env:NEXO_E2E_OUTPUT = $evidence
    $env:NEXO_E2E_RUN = $cluster.Token
    $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$($cluster.Port)/$($cluster.Database)"
    $env:SPRING_DATASOURCE_USERNAME = $cluster.User
    $env:SPRING_DATASOURCE_PASSWORD = $cluster.Password
    $env:SPRING_DATASOURCE_DRIVER_CLASS_NAME = 'org.postgresql.Driver'
    $env:SPRING_JPA_HIBERNATE_DDL_AUTO = 'validate'
    $env:SPRING_FLYWAY_ENABLED = 'true'
    $env:SPRING_CONFIG_LOCATION = 'classpath:/application.yml'
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:SERVER_PORT = "$(Get-TestPort)"
    $env:COOKIE_SECURE = 'false'
    $env:DEBUG = 'false'
    $env:NEXO_E2E_BASE_URL = "http://127.0.0.1:$env:SERVER_PORT"
    # Usa o Java real para que o PID encerrado seja o servidor, não um launcher.
    $javaInfo = Invoke-TestNative (Get-Command java -ErrorAction Stop).Source @('-XshowSettings:properties','-version')
    $javaHomeLine = $javaInfo | Where-Object { $_ -match '^\s*java.home = ' } | Select-Object -First 1
    if (-not $javaHomeLine) { throw 'Não foi possível localizar java.home.' }
    $javaPath = Join-Path ($javaHomeLine -replace '^\s*java.home = ', '') 'bin/java.exe'
    $app = Start-Process $javaPath -ArgumentList @('-jar', ('"' + $jar + '"')) -WorkingDirectory $cluster.Run `
        -WindowStyle Hidden -PassThru -RedirectStandardOutput "$evidence/app.log" -RedirectStandardError "$evidence/app-error.log"
    $null = $app.Handle
    $ready = $false
    for ($attempt = 0; $attempt -lt 90; $attempt++) {
        if ($app.HasExited) { throw "JAR encerrou durante a inicialização. Consulte $evidence/app.log" }
        try {
            $status = Invoke-RestMethod "$env:NEXO_E2E_BASE_URL/api/auth/status" -TimeoutSec 2
            if ($status.data.configured -eq $false) { $ready = $true; break }
        } catch { }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw "JAR não ficou pronto com setup vazio. Consulte $evidence/app.log" }
    $expected = @(Get-ChildItem "$ProjectRoot/backend/src/main/resources/db/migration/V*.sql").Count
    if ([int]"$(Invoke-TestSql $cluster 'SELECT count(*) FROM flyway_schema_history WHERE success')" -ne $expected) {
        throw 'Flyway não aplicou todas as migrações no banco E2E.'
    }
    Write-Host "E2E: JAR em $env:NEXO_E2E_BASE_URL; navegador $Browser; evidências em $evidence."
    Push-Location "$ProjectRoot/frontend"
    try {
        & node $cli test
        Assert-NativeSuccess 'Testes de navegador'
    } finally { Pop-Location }
} finally {
    try {
        if ($app -and -not $app.HasExited) {
            $app.Kill()
            if (-not $app.WaitForExit(15000)) { throw 'Java desta execução não encerrou; cluster preservado.' }
            Write-Host 'Java desta execução encerrado.'
        }
        Remove-TestCluster $cluster
    } finally {
        Get-ChildItem Env: | Where-Object { -not $savedEnvironment.ContainsKey($_.Name) } |
            ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name, $null, 'Process') }
        foreach ($key in $savedEnvironment.Keys) { [Environment]::SetEnvironmentVariable($key, $savedEnvironment[$key], 'Process') }
    }
}
