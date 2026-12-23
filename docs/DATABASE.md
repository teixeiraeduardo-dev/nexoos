# Banco de dados e recuperação

## Versões e migrações

Servidor validado: **PostgreSQL 18.6**, com JDBC 42.7.4, Flyway 10.10.0 e Hibernate 6.5.3.Final. Compose declara **16-alpine**, não executado nesta entrega. Flyway avisa que 18.6 está além de sua faixa testada, mas V1–V7 e a suíte passaram. Nenhum banco pessoal foi migrado nesta validação.

SQL em `backend/src/main/resources/db/migration` é a fonte do schema:

| Migração | Conteúdo |
| --- | --- |
| V1__init_security_and_users.sql | app_users, hash e papel |
| V2__create_lifeos_tables.sql | Projetos/objetivos e marcos, tarefas, hábitos/logs, revisão |
| V3__create_second_brain_tables.sql | Notas, tags e vínculos |
| V4__create_devpilot_tables.sql | Projetos Dev, sessões, snippets, erros/soluções, trilhas/etapas |
| V5__single_local_account.sql | singleton_key com UNIQUE e CHECK, impedindo segunda conta |
| V6__account_recovery_and_google.sql | Hash do código de recuperação, vínculo único com conta Google e marca de senha definida |
| V7__multiple_accounts.sql | Remove a conta única. Acrescenta foto e preferências à conta e `owner_id` (FK com CASCADE e índice) às 17 tabelas de domínio. Os dados existentes passam para a conta mais antiga. A revisão semanal vira única por conta e semana. Cria `verification_codes` e `remembered_accounts` |

Execução normal: Flyway ativo, baseline-on-migrate=false e Hibernate ddl-auto=validate. Schema existente incompatível exige análise/migração, nunca apagar dados como solução. H2 usa create-drop e não executa Flyway.

## Modelo real

**20 tabelas**: 18 de domínio e conta, mais `verification_codes` e `remembered_accounts`. Há ainda `flyway_schema_history` e uma sequência por tabela. Abaixo estão relações/diferenças principais; o SQL contém todos os campos.

| Grupo | Tabelas e relações |
| --- | --- |
| Conta | app_users: username (e-mail, único), password_hash, display_name, role, timestamps, recovery_code_hash, google_subject, password_set, avatar (data URL) e preferences (JSON) |
| Acesso | verification_codes (hash do código de 5 dígitos, finalidade, validade, tentativas) e remembered_accounts (SHA-256 do token do cookie, último uso) |
| Dono | Todas as tabelas de domínio abaixo têm `owner_id`, a conta dona da linha, preenchido e filtrado pelo Hibernate |
| Projetos | projects e project_milestones (project_id, completed, completed_at) |
| Objetivos | goals e goal_milestones (goal_id, completed, completed_at) |
| Tarefas | tasks, project_id e goal_id opcionais |
| Hábitos | habits e habit_logs; unicidade habit_id + log_date |
| Revisão | weekly_reviews, período e reflexão/prioridades |
| Notas | notes: content, is_favorite, is_archived; note_tags tem id, note_id, **name**; note_relations tem target_type/target_id |
| Projetos Dev | dev_projects: project_id opcional, languages, stack, github_repo e local_path |
| Diário | dev_sessions: dev_project_id obrigatório, **session_date**, duration_minutes, activity_summary, challenges, next_steps |
| Código | snippets e error_solutions com dev_project_id opcional |
| Estudo | study_tracks e study_track_steps: step_order, **completed**, completed_at, resource_url e note_id opcional |

Progresso de projetos/objetivos/trilhas é calculado, sem coluna progress_percentage. Etapas têm booleano completed, sem coluna de status. Status de domínio são enums Java/TypeScript persistidos como texto; listas antigas na documentação não são o contrato.

FKs definem CASCADE para dependentes e SET NULL nos vínculos opcionais previstos nas migrações. Serviços também preservam/desvinculam referências ao excluir. O alvo polimórfico de nota não tem FK; a aplicação verifica existência/tipo. SQL manual pode contornar essas regras.

Taxa semanal de hábitos considera ativos, metas DAILY=7, WEEKLY=1 e CUSTOM=1..7 e limita contribuição à meta. Sequências contam dias consecutivos. Frontend usa calendário local nos check-ins; JDBC é configurado em UTC para timestamps.

## Configuração

Provisione banco vazio e usuário proprietário. Padrões: 127.0.0.1:5432, banco nexoos, usuário nexoos_user; sem senha padrão.

Scripts usam common.ps1: ambiente precede .env por variável; SPRING_DATASOURCE_URL/USERNAME/PASSWORD substituem os correspondentes POSTGRES_*. URLs dos scripts têm formato jdbc:postgresql://host:porta/banco. O helper reconstrói a URL ao iniciar; parâmetros adicionais não são propagados por start.ps1.

PG_BIN indica executáveis; valor inválido falha. Sem ele, busca PATH e instalações Windows 18/17/16: descoberta de binários não é matriz de compatibilidade validada. A aplicação não configura escuta/autenticação do PostgreSQL instalado.

O novo Compose sobe app e PostgreSQL 16 sem porta de banco no host; dados ficam em `<projeto>_postgres_data`. O volume antigo fixo `nexoos_pgdata` não é alterado nem reutilizado. Não há migração automática entre esses volumes. `docker compose down` preserva dados; repetir `up` requer o mesmo nome de projeto/configuração. Alterar POSTGRES_PASSWORD não troca a senha de um banco já inicializado. Persistência real em Docker e backup/restore do volume Docker estão não verificados; os scripts abaixo continuam sendo procedimentos para banco acessível pelo host.

## Backup e restauração

Na raiz:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/restore.ps1 -BackupFile "backups/SEU_ARQUIVO.sql"
```

O segundo comando é um modelo: use arquivo existente e configure antes o banco de destino.

Backup usa `pg_dump -F p -b --no-owner --no-privileges`. Produz SQL simples **sem compressão/criptografia** em backups/nexoos_backup_YYYYMMDD_HHMMSS_fff.sql. Só renomeia .sql.partial após sucesso; falhas podem deixar parcial. Não sobrescreve backups existentes. -BackupDir aceita caminho absoluto ou relativo a scripts. Não há backup de papéis globais, agendamento, rotação ou envio remoto.

1. Provisione outro banco vazio e configure explicitamente host/porta/banco/usuário/senha de destino; mantenha o backend desconectado desse destino durante restore.
2. Confira a procedência do SQL e o destino na confirmação. -WhatIf mostra a operação sem executar SQL.
3. Considere sucesso somente após código zero e valide dados/configuração antes de iniciar o sistema no banco restaurado.

Restore aceita extensão .sql, confere existência e usa `psql -X -w -v ON_ERROR_STOP=1 --single-transaction`. **Não verifica banco vazio**; também não cria banco, desconecta sessões, limpa tabelas ou descompacta. Não é mesclagem. SQL arbitrário com controle próprio de transações está fora do contrato; não executar SQL não confiável.

Erros de arquivo/executável/conexão/SQL são propagados. Para dumps do script, erro SQL reverte a transação. Use pg_dump/psql compatíveis com o servidor (18.6 no ensaio). Senha vai pelo ambiente, não por argumento; PGPASSWORD e PGCONNECT_TIMEOUT anteriores são restaurados. -EnvironmentOnly ignora .env.

## Verificação descartável

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1 -VerifyBackupRestore -Bundle
```

Cria cluster SCRAM com senha efêmera, porta livre e marcador de propriedade em tmp/nexo-test-<id>. Confirma diretório do servidor e banco vazio, aplica V1–V7, valida Hibernate e executa 49 testes. Não importa .env pessoal nem reutiliza datasource herdado.

Restaura dados de testes em nexo_restored, no mesmo cluster. Em 21/12/2026, comparou 21 tabelas, 12 linhas e 20 sequências: contagens, hash completo, amostra por tabela e estado de sequências. Testou arquivo/executável ausente, banco inacessível e SQL inválido com rollback. Números são da fixture, não de um usuário.

Ao final, encerra e remove somente sua pasta, após conferir caminho absoluto, token e ausência de links. Dumps do ensaio ficam nessa pasta; nenhum backup real é usado. [Evidências](ESTADO_ATUAL.md).
