# Chamado por test-postgres.ps1; só aceita o cluster pertencente à execução atual.
Param([Parameter(Mandatory=$true)]$Cluster)
$ErrorActionPreference = 'Stop'
$scriptsRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path -LiteralPath "$($Cluster.Run)/.test-owner") -or
    [IO.File]::ReadAllText("$($Cluster.Run)/.test-owner") -cne $Cluster.Token) {
    throw 'Teste de restore exige cluster descartável com marcador de propriedade.'
}
$actualData = Invoke-TestSql $Cluster 'SHOW data_directory'
if ([IO.Path]::GetFullPath("$actualData") -ne [IO.Path]::GetFullPath($Cluster.Data)) {
    throw 'O servidor conectado não pertence ao cluster descartável.'
}

function Set-TestDatabase([string]$Name) {
    $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$($Cluster.Port)/$Name"
    $env:SPRING_DATASOURCE_USERNAME = $Cluster.User
    $env:SPRING_DATASOURCE_PASSWORD = $Cluster.Password
}

function Get-DatabaseSnapshot([string]$Database) {
    $snapshot = @{}
    $tables = Invoke-TestSql $Cluster "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename" $Database
    foreach ($table in $tables) {
        $quoted = '"' + $table.Replace('"','""') + '"'
        # Compara quantidade, conteúdo completo e uma amostra determinística de cada tabela.
        $sql = "SELECT count(*) || '|' || coalesce(md5(string_agg(row_to_json(t)::text, E'\n' ORDER BY row_to_json(t)::text)), md5('')) || '|' || coalesce((jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text)->0)::text, 'null') FROM public.$quoted t"
        $snapshot[$table] = "$(Invoke-TestSql $Cluster $sql $Database)"
    }
    return $snapshot
}

function Assert-ExpectedFailure([scriptblock]$Action, [string]$Message, [string]$ExpectedError) {
    $failed = $false
    try { & $Action | Out-Null } catch {
        if ($_.Exception.Message -notmatch $ExpectedError) { throw }
        $failed = $true
    }
    if (-not $failed) { throw "Falha esperada não ocorreu: $Message" }
    Write-Host "PASS: falha explícita para $Message."
}

$savedUrl=$env:SPRING_DATASOURCE_URL
$savedBin=$env:PG_BIN
$savedPassword=$env:PGPASSWORD
$savedTimeout=$env:PGCONNECT_TIMEOUT
try {
    Set-TestDatabase $Cluster.Database
    # Amostra textual com acentos, quebra de linha, aspas, booleanos, data e relação filha, numa conta própria (V7).
    Invoke-TestSql $Cluster @'
WITH owner AS (
    INSERT INTO app_users(username, password_hash, display_name)
    VALUES ('restore-validation@exemplo.com', 'not-a-real-hash', 'Restauração') RETURNING id
), inserted AS (
    INSERT INTO notes(title, content, is_favorite, owner_id)
    SELECT 'restore-validation', E'Ação, café, aspas '' e quebra\nsegunda linha', true, id FROM owner RETURNING id, owner_id
) INSERT INTO note_tags(note_id, name, owner_id) SELECT id, 'restauração', owner_id FROM inserted;
'@ | Out-Null
    $original = Get-DatabaseSnapshot $Cluster.Database
    $backup = & "$scriptsRoot/backup.ps1" -BackupDir "$($Cluster.Run)/backups" -EnvironmentOnly
    if (-not (Test-Path -LiteralPath $backup -PathType Leaf)) { throw 'Backup SQL não foi gerado.' }
    Invoke-TestSql $Cluster 'CREATE DATABASE nexo_restored' 'postgres' | Out-Null
    Set-TestDatabase 'nexo_restored'
    & "$scriptsRoot/restore.ps1" -BackupFile $backup -EnvironmentOnly -Confirm:$false | Out-Null
    $restored = Get-DatabaseSnapshot 'nexo_restored'
    if ($original.Count -ne $restored.Count) { throw 'Quantidade de tabelas divergiu.' }
    $rows=0
    foreach ($table in $original.Keys) {
        if ($original[$table] -cne $restored[$table]) { throw "Dados divergentes na tabela $table." }
        $count = [int]($original[$table].Split('|')[0]); $rows += $count
        Write-Host "PASS: $table — $count linhas, conteúdo e amostra iguais."
    }
    $sequences = Invoke-TestSql $Cluster "SELECT sequencename FROM pg_sequences WHERE schemaname='public' ORDER BY sequencename"
    foreach ($sequence in $sequences) {
        $sql = 'SELECT last_value, is_called FROM public."' + $sequence.Replace('"','""') + '"'
        if ("$(Invoke-TestSql $Cluster $sql)" -cne "$(Invoke-TestSql $Cluster $sql 'nexo_restored')") { throw "Sequência divergente: $sequence" }
    }
    Assert-ExpectedFailure { & "$scriptsRoot/restore.ps1" -BackupFile "$($Cluster.Run)/missing.sql" -EnvironmentOnly -Confirm:$false } 'arquivo inexistente' 'Backup não encontrado'
    foreach ($script in 'backup','restore') {
        $env:PG_BIN=Join-Path $Cluster.Run 'missing-bin'
        Assert-ExpectedFailure {
            if ($script -eq 'backup') { & "$scriptsRoot/backup.ps1" -BackupDir "$($Cluster.Run)/backups" -EnvironmentOnly }
            else { & "$scriptsRoot/restore.ps1" -BackupFile $backup -EnvironmentOnly -Confirm:$false }
        } "$script sem executável PostgreSQL" 'Não encontrei (pg_dump|psql) em PG_BIN'
        $env:PG_BIN=$savedBin
    }
    $env:SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$(Get-TestPort)/unreachable"
    foreach ($script in 'backup','restore') {
        Assert-ExpectedFailure {
            if ($script -eq 'backup') { & "$scriptsRoot/backup.ps1" -BackupDir "$($Cluster.Run)/backups" -EnvironmentOnly }
            else { & "$scriptsRoot/restore.ps1" -BackupFile $backup -EnvironmentOnly -Confirm:$false }
        } "$script com banco inacessível" 'PostgreSQL.*falhou'
    }
    Set-TestDatabase 'nexo_restored'
    $invalid = Join-Path $Cluster.Run 'invalid.sql'
    'CREATE TABLE rollback_probe(id int); SELECT deliberately_invalid_sql;' | Set-Content -Encoding UTF8 $invalid
    Assert-ExpectedFailure { & "$scriptsRoot/restore.ps1" -BackupFile $invalid -EnvironmentOnly -Confirm:$false } 'SQL inválido' 'Restauração do PostgreSQL.*falhou'
    if ("$(Invoke-TestSql $Cluster "SELECT count(*) FROM pg_tables WHERE tablename='rollback_probe'" 'nexo_restored')" -ne '0') {
        throw 'Restore com erro deixou alteração parcial.'
    }
    if ($env:PGPASSWORD -cne $savedPassword -or $env:PGCONNECT_TIMEOUT -cne $savedTimeout) { throw 'Credenciais/timeout não restaurados.' }
    Write-Host "PASS: restore isolado; $($original.Count) tabelas, $rows linhas e $(@($sequences).Count) sequências idênticas; rollback confirmado."
} finally {
    $env:SPRING_DATASOURCE_URL=$savedUrl
    $env:PG_BIN=$savedBin
}
