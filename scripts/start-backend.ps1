. "$PSScriptRoot/common.ps1"
$db = Get-NexoDatabaseConfig
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://$($db.Host):$($db.Port)/$($db.Database)"
$env:SPRING_DATASOURCE_USERNAME = $db.User
$env:SPRING_DATASOURCE_PASSWORD = $db.Password
Push-Location (Join-Path $ProjectRoot 'backend')
try {
    & .\mvnw.cmd spring-boot:run
    Assert-NativeSuccess 'Inicialização do backend'
} finally { Pop-Location }
