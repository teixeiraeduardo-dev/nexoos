# Gera desktop/dist/NexoOS-Setup-<versão>.exe com o JAR, um Java reduzido e o PostgreSQL embutidos.
# Não lê .env nem acessa bancos existentes.
# Com -Store, gera desktop/dist/NexoOS-Store-<versão>.appx para enviar ao Partner Center, sem assinatura (a Store assina).
Param([switch]$SkipBackend, [switch]$StageOnly, [switch]$Store)
. "$PSScriptRoot/common.ps1"

$desktop = Join-Path $ProjectRoot 'desktop'
$stage = Join-Path $desktop 'stage'
$jar = Join-Path $ProjectRoot 'backend/target/nexoos-backend-1.0.0.jar'

# 1. JAR com a interface compilada, pelo mesmo build da distribuição atual.
if (-not $SkipBackend) { & "$PSScriptRoot/build.ps1" -SkipTests }
if (-not (Test-Path -LiteralPath $jar)) { throw 'JAR ausente. Execute sem -SkipBackend.' }

# 2. JDK: JAVA_HOME ou o java do PATH, desde que inclua jlink.
$jdk = $env:JAVA_HOME
if (-not $jdk) {
    $java = (Get-Command java -ErrorAction Stop).Source
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $settings = & $java '-XshowSettings:properties' '-version' 2>&1 | ForEach-Object { "$_" }
    $ErrorActionPreference = $previousPreference
    $jdk = ($settings | Where-Object { $_ -match '^\s*java.home = ' } | Select-Object -First 1) -replace '^\s*java.home = ', ''
}
$jlink = Join-Path $jdk 'bin/jlink.exe'
if (-not (Test-Path -LiteralPath $jlink)) { throw "jlink não encontrado em $jdk. Configure JAVA_HOME para um JDK 23 ou superior." }

if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path "$stage/server", "$stage/licenses", "$stage/pgsql/bin", "$stage/pgsql/lib" | Out-Null
Copy-Item -LiteralPath $jar -Destination "$stage/server/nexoos.jar"

$modules = 'java.se,jdk.unsupported,jdk.zipfs,jdk.management,jdk.net,jdk.localedata,jdk.charsets'
& $jlink --add-modules $modules '--include-locales=pt-BR,en' --strip-debug --no-header-files --no-man-pages --compress zip-6 --output "$stage/runtime"
Assert-NativeSuccess 'Criação do runtime Java'
# Nome próprio: identifica o processo no Gerenciador de Tarefas e na limpeza após uma queda.
Copy-Item -LiteralPath "$stage/runtime/bin/java.exe" -Destination "$stage/runtime/bin/nexoos-server.exe"

# 3. Somente os arquivos necessários do PostgreSQL instalado.
$pgBin = Split-Path -Parent (Get-PgExecutable 'postgres')
$pgRoot = Split-Path -Parent $pgBin
$version = & "$pgBin/postgres.exe" --version
# Um banco criado por uma versão principal não abre em outra: trocar este número exige migrar os dados de quem já usa o app.
if ($version -notmatch '\s(\d+)\.' -or [int]$Matches[1] -ne 18) { throw "O aplicativo Windows precisa ser empacotado com o PostgreSQL 18, o mesmo dos bancos já instalados. Encontrado: $version" }
foreach ($tool in 'postgres', 'initdb', 'pg_ctl', 'pg_dump', 'psql') { Copy-Item -LiteralPath "$pgBin/$tool.exe" -Destination "$stage/pgsql/bin" }
Copy-Item -Path "$pgBin/*.dll" -Destination "$stage/pgsql/bin" -Exclude 'boost_*', 'wx*', 'testplug.dll'
Copy-Item -Path "$pgRoot/lib/*.dll" -Destination "$stage/pgsql/lib"
# O PostgreSQL precisa do Visual C++, que não vem num Windows recém-instalado. Ao lado do postgres.exe, ele é achado primeiro.
foreach ($runtime in 'vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll') { Copy-Item -LiteralPath "$env:SystemRoot/System32/$runtime" -Destination "$stage/pgsql/bin" }
Copy-Item -LiteralPath "$pgRoot/share" -Destination "$stage/pgsql/share" -Recurse
foreach ($unused in 'locale', 'doc') {
    if (Test-Path -LiteralPath "$stage/pgsql/share/$unused") { Remove-Item -LiteralPath "$stage/pgsql/share/$unused" -Recurse -Force }
}

# 4. Licenças dos componentes redistribuídos (as do Java ficam em runtime/legal).
Copy-Item -LiteralPath "$ProjectRoot/LICENSE" -Destination "$stage/licenses/NexoOS.txt"
Copy-Item -LiteralPath "$ProjectRoot/THIRD_PARTY_NOTICES.md" -Destination "$stage/licenses"
foreach ($file in 'server_license.txt', 'commandlinetools_3rd_party_licenses.txt') {
    if (Test-Path -LiteralPath "$pgRoot/$file") { Copy-Item -LiteralPath "$pgRoot/$file" -Destination "$stage/licenses/PostgreSQL-$file" }
}
if ($StageOnly) { Write-Host "Arquivos preparados em $stage."; return }

# 5. Instalador.
Push-Location $desktop
try {
    & npm.cmd ci --no-audit --no-fund
    Assert-NativeSuccess 'Instalação das dependências do aplicativo Windows'
    & npm.cmd run $(if ($Store) { 'dist:store' } else { 'dist' })
    Assert-NativeSuccess 'Geração do instalador'
} finally { Pop-Location }
$pattern = if ($Store) { 'NexoOS-Store-*.appx' } else { 'NexoOS-Setup-*.exe' }
$installer = Get-ChildItem "$desktop/dist/$pattern" | Sort-Object LastWriteTime | Select-Object -Last 1
Write-Host "Instalador: $($installer.FullName) ($([math]::Round($installer.Length / 1MB)) MB)"
Write-Host "SHA-256: $((Get-FileHash -LiteralPath $installer.FullName -Algorithm SHA256).Hash)"
if ($Store -and (Get-Content -Raw -LiteralPath "$desktop/package.json" | ConvertFrom-Json).build.appx.identityName -eq 'NexoOS.Teste') {
    Write-Warning 'Pacote com identidade de teste. Antes de enviar, copie identityName, publisher e publisherDisplayName do Partner Center para desktop/package.json.'
}
