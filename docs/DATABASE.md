# NexoOS — Modelo de Banco de Dados e Persistência

## 1. Visão Geral
O **NexoOS** utiliza o **PostgreSQL** como seu mecanismo primário e persistente de dados. Nenhuma informação crítica é mantida exclusivamente no navegador ou em memórias transitórias.

O versionamento do esquema é estritamente controlado pelo **Flyway**, garantindo reprodutibilidade em instalações limpas e auditoria contínua de alterações.

---

## 2. Estratégia de Migrações Flyway

As migrações residem em `backend/src/main/resources/db/migration/`:

- `V1__init_security_and_users.sql`: Estrutura de usuários, credenciais hash (BCrypt) e papéis.
- `V2__create_lifeos_tables.sql`: Tarefas, projetos, marcos, objetivos, hábitos e logs de hábitos.
- `V3__create_second_brain_tables.sql`: Notas de conhecimento, tags, favoritos e associações polimórficas/relacionais.
- `V4__create_devpilot_tables.sql`: Projetos de desenvolvimento, diário de bordo/sessões, biblioteca de snippets de código, base de soluções de erros e trilhas de estudo.
- `V5__single_local_account.sql`: Restrição de conta local única. A busca atual usa LIKE, não FTS.

---

## 3. Esquema Principal das Tabelas (Fase 1 e Subsequentes)

### 3.1 Usuários e Segurança (`app_users`)
- `id` (BIGSERIAL / BIGINT PK)
- `username` (VARCHAR(60) NOT NULL UNIQUE)
- `password_hash` (VARCHAR(255) NOT NULL)
- `display_name` (VARCHAR(100) NOT NULL)
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW())

### 3.2 LifeOS
- `tasks`: id, title, description, status (PENDING, IN_PROGRESS, COMPLETED, CANCELLED), priority (LOW, MEDIUM, HIGH, URGENT), due_date, completed_at, project_id, goal_id, created_at, updated_at.
- `projects`: id, name, description, status (PLANNING, ACTIVE, ON_HOLD, COMPLETED, ARCHIVED), priority, start_date, target_date, repository_url, local_path, progress_percentage, created_at, updated_at.
- `goals`: id, title, description, horizon (SHORT_TERM, MEDIUM_TERM, LONG_TERM), status, target_date, progress_percentage, created_at, updated_at.
- `habits`: id, name, description, frequency (DAILY, WEEKLY, CUSTOM), target_days_per_week, created_at, updated_at.
- `habit_logs`: id, habit_id, log_date, completed (BOOLEAN), notes, created_at (UNIQUE constraint em habit_id + log_date).
- `weekly_reviews`: id, week_start_date, week_end_date, summary, learnings, difficulties, priorities_next_week, created_at.

### 3.3 Second Brain
- `notes`: id, title, content (Markdown format), is_archived (BOOLEAN), is_favorite (BOOLEAN), created_at, updated_at.
- `note_tags`: note_id, tag (VARCHAR(50)).
- `note_relations`: note_id, target_type ('TASK', 'PROJECT', 'GOAL'), target_id.

### 3.4 DevPilot
- `dev_projects`: id, project_id (FK opcional para LifeOS), name, description, languages, github_repo, local_path, status, created_at, updated_at.
- `dev_sessions`: id, dev_project_id, date, duration_minutes, activity_summary, challenges, next_steps, created_at.
- `snippets`: id, title, description, language, code_content, tags, dev_project_id, created_at, updated_at.
- `error_solutions`: id, error_title, error_message, stack_trace, language, technology, root_cause, solution, is_verified (BOOLEAN), dev_project_id, created_at, updated_at.
- `study_tracks`: id, title, description, target_completion_date, status, progress_percentage, created_at, updated_at.
- `study_track_steps`: id, study_track_id, step_order, title, description, status, resource_url, note_id, created_at.

---

## 4. Procedimentos de Backup e Restauração

### 4.1 Gerar Backup Local
Execute o script PowerShell fornecido em `scripts/backup.ps1`:

```powershell
.\scripts\backup.ps1
```
Esse comando utiliza `pg_dump -F p --no-owner --no-privileges`, sem compressão:
`backups/nexoos_backup_YYYYMMDD_HHMMSS_fff.sql`. O arquivo só recebe a extensão final após sucesso; falhas preservam `.sql.partial` para diagnóstico. Não apaga nem sobrescreve backups existentes. `-BackupDir` aceita pasta absoluta ou relativa a scripts.

A configuração é a mesma do backend: `.env` ou variáveis `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`. `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` e `SPRING_DATASOURCE_PASSWORD` têm prioridade. Não há senha padrão; ambiente tem precedência sobre o `.env` para cada variável. `PG_BIN` aponta para a pasta dos executáveis PostgreSQL; valor inválido gera erro explícito. PGPASSWORD e PGCONNECT_TIMEOUT são restaurados após a execução. Senhas não são passadas na linha de comando.

### 4.2 Restaurar Backup
Execute:
```powershell
.\scripts\restore.ps1 -BackupFile "backups/nexoos_backup_20261105_120000_000.sql"
```

Use um **banco de destino vazio, criado previamente**, e confira seu nome, host e porta na confirmação. O script aceita `.sql` simples, valida a existência do arquivo e executa `psql -X -v ON_ERROR_STOP=1 --single-transaction`. Erros SQL interrompem e revertem toda a transação. Ele não desconecta sessões, não apaga dados, não cria o banco e não descompacta arquivos; não faz validação prévia de integridade lógica do SQL. SQL personalizado com controle explícito de transação não faz parte deste contrato.

Executáveis ausentes, credenciais inválidas, banco inacessível, arquivo ausente e falhas SQL produzem erro e código de saída não zero. Use binários PostgreSQL compatíveis com o servidor. Evite alterações no banco durante uma comparação manual; pg_dump já produz um snapshot consistente para o backup.

### 4.3 Verificar sem usar dados pessoais
```powershell
.\scripts\test-postgres.ps1 -VerifyBackupRestore
```
Cria cluster exclusivo em tmp e executa a suíte com Flyway sobre banco vazio. Em seguida, gera um `.sql` dos dados de teste, restaura em outro banco do mesmo cluster e compara quantidade de linhas de todas as tabelas públicas, hashes do conteúdo completo, amostra por tabela e estado de todas as sequências. Inclui falhas de executável/conexão/arquivo/SQL e verifica rollback. O cluster e seus dumps são removidos ao final; nenhum backup real é utilizado ou apagado.
