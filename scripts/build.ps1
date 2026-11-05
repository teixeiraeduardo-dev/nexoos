Param([switch]$SkipTests)
. "$PSScriptRoot/common.ps1"
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { throw 'Instale um JDK compatível com Java 23.' }
Push-Location (Join-Path $ProjectRoot 'backend')
try {
    $arguments = @('clean', 'package', '-Pbundle')
    if ($SkipTests) { $arguments += '-DskipTests' }
    & .\mvnw.cmd @arguments
    Assert-NativeSuccess 'Build do JAR com frontend'
} finally { Pop-Location }
