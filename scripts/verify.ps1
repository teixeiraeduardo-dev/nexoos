$ErrorActionPreference = 'Stop'
# Bateria completa em bancos novos; não importa .env nem usa dados pessoais.
& "$PSScriptRoot/test-postgres.ps1" -Bundle -VerifyBackupRestore
Push-Location (Join-Path $PSScriptRoot '../frontend')
try {
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Testes frontend falharam.' }
    & node node_modules/typescript/bin/tsc -p tsconfig.e2e.json
    if ($LASTEXITCODE -ne 0) { throw 'Tipos dos testes E2E inválidos.' }
} finally { Pop-Location }
& "$PSScriptRoot/tests/database-config.ps1"
# O JAR acima acaba de ser gerado; E2E recebe outro cluster, sem dados da suíte Java.
& "$PSScriptRoot/e2e.ps1" -SkipBuild
Write-Host 'PASS: build, PostgreSQL real, backup/restore, frontend, configuração e E2E.'
