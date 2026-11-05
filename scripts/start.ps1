Param([switch]$Build, [switch]$SkipTests)
. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig
if ($Build) { & "$PSScriptRoot/build.ps1" -SkipTests:$SkipTests }
$jar = Join-Path $ProjectRoot 'backend/target/nexoos-backend-1.0.0.jar'
if (-not (Test-Path -LiteralPath $jar)) { throw 'JAR ausente. Execute scripts/start.ps1 -Build.' }
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { throw 'Java não encontrado no PATH.' }
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://$($db.Host):$($db.Port)/$($db.Database)"
$env:SPRING_DATASOURCE_USERNAME = $db.User
$env:SPRING_DATASOURCE_PASSWORD = $db.Password
& java -jar $jar
Assert-NativeSuccess 'Inicialização do NexoOS'
