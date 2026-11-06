# NexoOS

Aplicação local para organizar produtividade, conhecimento e trabalho de desenvolvimento. Reúne **LifeOS**, **Second Brain** e **DevPilot** em um monólito modular Java/Spring, com interface React/TypeScript, persistência PostgreSQL e uma única conta pessoal.

## Funcionalidades validadas

- **LifeOS:** dashboard, tarefas com filtros/vínculos, projetos e objetivos com marcos, hábitos com check-in e revisão semanal.
- **Second Brain:** notas Markdown com preview sanitizado, tags, favoritos, arquivamento, vínculos com tarefas/projetos/objetivos, exportação `.md` e tarefa derivada de nota.
- **DevPilot:** projetos de código, sessões do diário, snippets monoespaçados com cópia, erros/soluções e trilhas com etapas.
- **Integração:** pesquisa global por `Ctrl+K`, incluindo diário, que abre o registro escolhido; setup inicial, login e logout.

A busca usa **LIKE**, sem full-text, ranking linguístico ou garantia de equivalência de acentos. Snippets não têm realce de sintaxe. O marcador de solução verificada é informado pelo usuário, não comprova automaticamente a correção de código.

## Stack e versões

Conferidas no POM, JAR, lockfile e ferramentas locais em 06/11/2026:

| Componente | Versão/configuração |
| --- | --- |
| Java | Código/bytecode release 23; build e execução validados com Oracle JDK 27 (27+35-2325) |
| Maven Wrapper | 3.6.3; executar dentro de `backend` |
| Spring Boot / Security | 3.3.5 / 6.3.4 |
| Hibernate / Flyway / JDBC PostgreSQL | 6.5.3.Final / 10.10.0 / 42.7.4 |
| springdoc OpenAPI | 2.6.0 |
| PostgreSQL testado | 18.6 local; Compose declara `postgres:16-alpine`, não validado nesta entrega |
| Node.js / npm testados | 24.22.1 / 11.19.1 |
| React / TypeScript / Vite | 18.3.1 / 5.9.3 / 5.4.21 |
| Vitest / Testing Library React / Playwright | 2.1.9 / 16.3.3 / 1.64.1 |
| Marked / DOMPurify / Lucide React | 18.1.2 / 3.4.17 / 0.460.0 |

Use `npm ci` para respeitar `frontend/package-lock.json`; dependências Java seguem o POM/BOM do Spring Boot. Flyway avisa que PostgreSQL 18.6 está além de sua faixa testada; migrações e testes passaram. Maven/JDK emitem avisos de acesso nativo/APIs depreciadas. Não houve atualização da stack nem validação de todas as combinações de versões.

## Arquitetura resumida

O JAR serve SPA e API na mesma origem. Controllers recebem DTOs, serviços executam regras/transações e repositórios JPA acessam PostgreSQL. Flyway aplica V1–V5; Hibernate usa `validate`. O frontend organiza features e centraliza HTTP/CSRF/sessão em `src/lib/api.ts`.

A modularidade é por pacotes em um processo e banco, sem microsserviços ou isolamento entre contas. Detalhes em [ARCHITECTURE](docs/ARCHITECTURE.md) e [DATABASE](docs/DATABASE.md).

## Instalação e execução no Windows

Pré-requisitos: Git, PowerShell, JDK capaz de compilar release 23 (ambiente validado acima), Node/npm para build e PostgreSQL ativo. O primeiro build baixa dependências; o JAR pronto precisa apenas de Java compatível e PostgreSQL.

1. Obtenha o repositório e abra um terminal na raiz.
2. Provisione um banco vazio e um usuário proprietário, com senha própria. Nomes padrão: `nexoos` e `nexoos_user`. Os scripts de início não criam banco/usuário.
3. Se não existir configuração local, copie manualmente `.env.example` para `.env`, sem sobrescrever um arquivo existente. Preencha `POSTGRES_PASSWORD` e confira host/porta/banco/usuário.
4. Construa e inicie interface e API com um comando:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1 -Build -SkipTests
```

Abra **http://127.0.0.1:8080** e crie a conta pelo setup. Novos setups são rejeitados enquanto houver conta.

`-SkipTests` separa a inicialização com suas credenciais dos testes: valide com a bateria isolada abaixo. Sem essa opção, o build roda a suíte Maven; variáveis `SPRING_DATASOURCE_*` herdadas podem substituir o H2. Não execute testes Maven diretos com credenciais de banco pessoal no ambiente.

```powershell
# Somente gerar a distribuição
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -SkipTests
# Iniciar o JAR já gerado
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1
```

Artefato: `backend/target/nexoos-backend-1.0.0.jar`. Build executa `clean package -Pbundle`, instala frontend com `npm ci` e inclui assets em `BOOT-INF/classes/static`. OpenAPI: `/api/v3/api-docs`; Swagger: `/api/swagger-ui.html`.

### Configuração do .env

| Variável | Padrão / efeito |
| --- | --- |
| `POSTGRES_HOST`, `POSTGRES_PORT` | `127.0.0.1`, `5432` |
| `POSTGRES_DB`, `POSTGRES_USER` | `nexoos`, `nexoos_user` |
| `POSTGRES_PASSWORD` | Obrigatória nos scripts; sem senha padrão |
| `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` | Substituem os valores correspondentes de PostgreSQL |
| `SERVER_ADDRESS`, `SERVER_PORT` | `127.0.0.1`, `8080` |
| `SESSION_TIMEOUT`, `COOKIE_SECURE` | `1440m`, `false` para HTTP local |
| `PG_BIN` | Pasta opcional dos executáveis PostgreSQL para scripts de banco/testes |

Scripts locais carregam `.env`; ambiente tem precedência por variável. O parser aceita valores literais e remove aspas externas, sem interpolação ou comentários na mesma linha. Java iniciado diretamente não carrega esse arquivo. Nunca versione credenciais.

Compose é alternativa declarada, não exercitada nesta entrega: `docker compose up -d db` inicia PostgreSQL **16-alpine**, publica `127.0.0.1:5432` e usa volume persistente. Confira antes conflitos de porta/volume; a publicação não segue `POSTGRES_PORT`. Os testes automatizados usam binários PostgreSQL locais, sem Docker.

### Desenvolvimento

Na raiz: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-backend.ps1`.

Em outro terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite em `http://127.0.0.1:5173` encaminha `/api` a `127.0.0.1:8080`; `NEXO_API_TARGET` no ambiente do Vite altera esse destino.

## Testes e evidências

Bateria completa na raiz, sem ler o `.env` pessoal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1
```

Validação registrada em 06/11/2026: **38 testes backend**, **27 frontend**, **5 cenários E2E no Edge**, builds, cinco migrações em PostgreSQL vazio, Hibernate validate, configuração e backup/restore isolados. Contagens não são porcentagem de cobertura nem garantia de todos os caminhos possíveis.

| Escopo | Comando |
| --- | --- |
| Backend em PostgreSQL real | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1` |
| PostgreSQL, restore e build completo | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1 -VerifyBackupRestore -Bundle` |
| Navegador contra JAR e banco novo | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e.ps1` |
| Backend H2, em backend e sem credenciais pessoais no ambiente | `.\mvnw.cmd test` |
| Testes unitários/componentes frontend, em frontend | `npm test` |
| Build frontend, em frontend | `npm run build` |

Backend é majoritariamente integração Spring/MockMvc. H2 gera schema e desabilita Flyway; não substitui PostgreSQL. Scripts isolados usam SCRAM, senha efêmera, porta livre, pasta exclusiva em `tmp` e conferência do servidor/banco vazio; removem somente seu cluster. Exigem `initdb`, `pg_ctl`, `createdb`, `psql`, `pg_isready` e `pg_dump` para backup.

Playwright é dependência local. O script prefere Edge instalado; Chromium alternativo instala em `tmp/playwright-browsers`. Os cinco cenários cobrem autenticação, LifeOS, Second Brain, DevPilot e pesquisa. [Detalhes E2E](docs/E2E.md). Logs/relatórios em `tmp` e `backend/target/surefire-reports` são ignorados pelo Git.

## Backup e restore

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup.ps1
# Substitua pelo caminho de um arquivo realmente gerado:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/restore.ps1 -BackupFile "backups/SEU_ARQUIVO.sql"
```

Backup gera **SQL simples sem compressão/criptografia**, sem proprietários/privilégios. Só renomeia `.sql.partial` para `.sql` após sucesso. Não há agendamento, rotação ou envio remoto.

Configure explicitamente outro banco vazio antes de restaurar e confira a confirmação de host/porta/nome. O script **não verifica banco vazio**, não cria banco nem limpa tabelas. Usa `psql -X`, `ON_ERROR_STOP` e transação única. SQL não confiável não deve ser executado. O ensaio isolado comparou 19 tabelas (incluindo histórico Flyway), 43 linhas e 18 sequências, além de rollback por erro. [Procedimento](docs/DATABASE.md).

## Segurança e privacidade

Conta única, BCrypt custo 12, rotação de sessão, cookie de sessão HttpOnly/SameSite=Lax e CSRF nas escritas. Markdown é sanitizado com DOMPurify. O backend usa loopback por padrão, mas o endereço é configurável; PostgreSQL instalado deve ser configurado pelo usuário.

Dados ficam no PostgreSQL escolhido. Não há sincronização de nuvem ou integração GitHub; URLs/caminhos de projetos são metadados. Instalação baixa dependências; links/imagens externos nas notas podem gerar requisições do navegador. Banco, backups e logs não são criptografados pela aplicação. Não há recuperação de senha, MFA ou limitação de tentativas de login. [Controles e limites](docs/SECURITY.md).

## Estrutura

```text
backend/                 Java/Spring, testes e POM
  src/main/java/com/nexoos/   Pacotes de domínio, common e config
  src/main/resources/db/migration/   V1–V5
frontend/                React/TypeScript, lockfile e Vite
  src/{features,components,context,lib,styles,types}
  e2e/                   Playwright
scripts/                 Build, início, banco e validação isolada
docs/                    Arquitetura, banco, segurança, E2E e checkpoints
docker-compose.yml       Alternativa PostgreSQL 16
.env.example             Modelo sem senha
```

## Decisões técnicas e portfólio

- Monólito modular reduz processos de operação local; fronteiras entre domínios são convenções de código.
- DTOs e serviços transacionais separam HTTP de entidades; Flyway versiona o schema e Hibernate confere compatibilidade.
- Sessão no servidor e frontend no JAR simplificam distribuição na mesma origem.
- PostgreSQL descartável detecta diferenças que H2 não reproduz; E2E exercita o artefato empacotado.
- LIKE atende ao uso pessoal atual; grandes volumes exigiriam paginação/limites no banco e reavaliação da busca.

**Screenshots sugeridos:** após funcionalidades, inserir capturas reais de dashboard, nota com preview e trilha DevPilot usando dados descartáveis. A inspeção P07 deixou capturas locais em `tmp/validation-*/p07-*.png`, não publicadas/versionadas. Nenhuma imagem foi criada ou inventada nesta entrega.

## Limitações

Pesquisa carrega correspondências antes de limitar a 25 por categoria; consulta até 200 caracteres e resumo até 143. Notas arquivadas ficam fora da busca global. Registros abrem por estado React, sem URL compartilhável. Sequências de hábitos contam dias consecutivos, inclusive nos semanais; taxa semanal respeita DAILY=7, WEEKLY=1 e CUSTOM=1..7.

E2E validado no Edge desktop; Chromium alternativo e suíte mobile/multibrowser não executados. Inspeção responsiva P07 não certifica acessibilidade integral. Multiusuário, nuvem, sincronização, atualização de dependências, auditoria integral de segurança e publicação estão fora do escopo.

[ROADMAP](docs/ROADMAP.md), [plano](docs/PLANO_DE_FINALIZACAO.md) e [checkpoint](docs/ESTADO_ATUAL.md). Merge na `main` e publicação no GitHub dependem de decisão do proprietário.
