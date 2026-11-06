# Estado atual — finalização

Atualizado em 06/11/2026. Branch: `dev/finalizacao`.

## Pronto
- P11: Playwright como dependência local, suíte serial com cinco cenários e comando `scripts/e2e.ps1` reaproveitando o cluster isolado da P09. Gera o JAR com frontend, valida banco vazio/Flyway, usa portas livres e credenciais efêmeras; não importa .env. Cobertura: setup/login/logout e bloqueio do segundo setup, LifeOS, Second Brain com download Markdown e tarefa derivada, DevPilot com etapas e pesquisa Ctrl+K abrindo registros específicos. Instruções em `docs/E2E.md`.
- Validação P11 em 06/11: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e.ps1` passou: build do JAR, cinco migrações, tipos E2E e cinco cenários no Edge (15,7 s). Ajustado o seletor da pesquisa, que antes clicava na consulta repetida na mensagem sem resultados durante o debounce. Evidências ignoradas: `tmp/p11-current.log` e `tmp/e2e-evidence-1b389f80e9c64830ba7eb769ce7f8673/`. Java encerrado e cluster desta execução removido; nenhum dado pessoal utilizado. Chromium alternativo e cobertura mobile/multibrowser não foram executados.
- P10: backup/restore compartilham configuração com o backend, sem senha padrão; `-EnvironmentOnly` permite testes sem ler .env. Backup gera SQL simples sem compressão e só renomeia `.partial` após sucesso. Restore usa psql `-X`, `ON_ERROR_STOP` e transação única, com confirmação do destino. Erros de executável, arquivo e conexão são explícitos; senha/timeout do processo são restaurados. README e DATABASE alinhados ao comportamento.
- Validação P10 e encerramento da Fase 3 em 05/11: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1 -VerifyBackupRestore -Bundle` passou (38 testes backend, cinco migrações em banco vazio e build do JAR com frontend). Backup restaurado em `nexo_restored`, no mesmo cluster descartável: 19 tabelas, 43 linhas e 18 sequências iguais, incluindo contagens, hash de todo o conteúdo e amostra por tabela. Falhas esperadas de arquivo ausente, pg_dump/psql ausentes, banco inacessível e SQL inválido foram exercitadas; rollback sem tabela residual confirmado. Cluster e dumps dessa execução removidos. `scripts/tests/database-config.ps1` passou para .env de fixture/POSTGRES_*/SPRING_DATASOURCE_*, senha ausente e falhas nativas; `npm test` passou (27 testes). Evidências locais ignoradas: `tmp/phase3-postgres.log`, `tmp/phase3-frontend.log`, `tmp/p09-targeted.log`, `tmp/p10-targeted.log` e `tmp/p10-config.log`. Nenhum dado pessoal, backup real ou .env pessoal foi usado/alterado.
- P09: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1` cria cluster SCRAM com senha efêmera, porta livre e diretório exclusivo em tmp; ignora configuração de banco/JVM herdada e não lê o .env pessoal. Confirma o diretório do servidor, banco vazio, migrações e Hibernate validate. Finalização encerra o cluster e remove somente a pasta com token de propriedade, após checar caminho absoluto e links.
- Validação P09 em 05/11: cinco migrações V1–V5 e 38 testes backend passaram no PostgreSQL 18.6, sem falhas/erros/skips; build com `-Bundle` também passou. Cluster `tmp/nexo-test-5f950d95c4bb4bae8563da0564277a83`, porta 54743, encerrado e removido. Evidência ignorada: `tmp/phase3-postgres.log` e relatórios Surefire. Os casts das consultas corrigidos anteriormente passaram; nenhuma nova alteração Java foi necessária. O ensaio inicial revelou conversão ANSI dos acentos em argumentos do psql no Windows: consultas de teste agora usam arquivo UTF-8 e saída UTF-8; repetição validada. A limpeza também ocorreu nessa execução com erro.
- P08: perfil Maven `bundle` executa npm ci/build e copia dist para static no JAR. `scripts/start.ps1 -Build` gera e inicia a distribuição; build/start separados e Vite + start-backend preservados. Fallback para rotas SPA sem capturar API/Swagger/assets; recursos ausentes retornam 404.
- Validação P08: build de distribuição passou; dois testes de roteamento passaram. Edge/Playwright contra o JAR e um PostgreSQL novo verificou interface e rota aninhada, API/status, API protegida (401), asset inexistente (404), OpenAPI e Swagger na mesma porta. Flyway V1–V5 aplicado; processo Java real encerrado e cluster dessa validação removido. Bateria completa reservada para o fim da Fase 3.
- P07: erros de conexão com tentativa de recarga; expiração de sessão retorna ao login; falha de logout mantém a sessão visível. Modais e pesquisa com foco inicial, Tab/Shift+Tab, Escape e retorno ao acionador; autoFocus concorrente removido dos formulários. Navegação com nomes acessíveis, filtros responsivos, notas empilhadas e fontes locais Public Sans/JetBrains Mono.
- Validação P07: `npm test` (27 testes) e `npm run build` passaram. Edge/Playwright abriu as 12 telas em 1440, 768 e 390 px (36 verificações), sem overflow horizontal no workspace, erros de API ou requisições externas; capturas revisadas em desktop, tablet e celular. Exercitados conexão inicial indisponível/recuperação, falha de consulta/recarga, falha de logout, expiração real de sessão, foco do modal de tarefa e Ctrl+K. Usados conta e banco descartáveis; esta inspeção não substitui a futura suíte E2E P11.
- Configuração dos scripts alinhada: start-all consulta host/porta configurados e orienta usar start-backend; backup/restore usam common.ps1, sem senha padrão. `.env` aceita aspas sem interpolação; ambiente tem precedência por variável. Comandos PostgreSQL não pedem senha interativa, propagam falhas e restauram PGPASSWORD.
- Validação de configuração: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tests/database-config.ps1` passou para `.env`, POSTGRES_* e SPRING_DATASOURCE_* nos quatro scripts, senha ausente e falhas nativas. Fixtures e comandos simulados isolados em tmp; não equivale ao ensaio de restauração P10. Inicialização real via start-backend com POSTGRES_* e banco isolado também passou, seguida de setup/login pelo navegador.
- Correção PostgreSQL: casts explícitos nos parâmetros textuais das dez consultas de repositório, incluindo tecnologia. Regressão cobre dez listagens sem filtros/com busca e filtros opcionais de linguagem, categoria e tecnologia.
- Validação de 05/11: Maven `package`, 36 testes, zero falhas/erros/skips em banco novo `test_*` no cluster descartável `tmp/validation-4c199f61eec349078069b07c38416258/pgdata` (porta 63307). Flyway V1–V5 com `success=true`; Hibernate em `validate`, sem geração de schema pelo H2.
- P06: Credenciais padrão removidas; configuração comum e start-backend carregam .env sem eval. CSRF nas escritas, limite bcrypt, rotação de sessão e restrição de conta única (V5). Os seis testes de autenticação passaram também no PostgreSQL nesta retomada, incluindo a restrição V5.
- P05: pesquisa inclui diário e abre registro por ID. Até 25 resultados por categoria, consultas até 200 caracteres e resumos até 143 caracteres. Busca LIKE sem garantia de equivalência de acentos; notas arquivadas ficam fora. Snippets monoespaçados, sem realce sintático. Consultas ainda carregam correspondências antes de limitar (uso local).
- Validação P05: 3 testes backend, 2 frontend e build frontend passaram.
- P04: taxa semanal usa metas dos hábitos ativos e limita contribuição à meta. DAILY=7, WEEKLY=1, CUSTOM=1..7; sequências continuam em dias consecutivos. Check-ins futuros/arquivados e intervalos invertidos são rejeitados. Datas do frontend usam calendário local.
- Validação P04: 8 testes backend, 7 frontend e build frontend passaram.
- P03: pertencimento de marcos/etapas, validação de vínculos, edição sem duplicatas e desvinculação ao excluir pais. Seis regressões novas; 14 testes direcionados passaram.
- P00: plano, regras e checkpoint registrados.
- P02: status Java/TypeScript alinhados, filtros combinados corrigidos e entradas malformadas retornam HTTP 400. Três regressões cobertas.
- P01: compilações restabelecidas; alterações de espaçamento recebidas preservadas.
- Validação desta retomada: Maven `package` passou (23 testes); frontend `npm test` (22 testes) e `npm run build` passaram.

## Em andamento
P12: executar a bateria final e concluir a revisão de segredos, artefatos e regras de exclusão.

## Próxima tarefa
- Concluir somente P12 e encerrar a execução antes de P13.

## Evidências e limites
- JAR de distribuição inclui o frontend via `-Pbundle`. A suíte Maven padrão continua configurada para H2; `scripts/test-postgres.ps1` configura automaticamente datasource, driver, Flyway e Hibernate validate no cluster descartável. `-Bundle` também empacota o frontend no JAR.
- PostgreSQL 18.6 isolado validado. Flyway emite aviso de versão mais nova que sua faixa testada; migrações e testes passaram.
- Evidências locais ignoradas: `postgres-validation.log`, `backend/target/surefire-reports/` e `tmp/`. Banco pessoal, backups e `.env` preservados.
- `tmp/` já estava no `.gitignore`; não há banco, backup, `.env`, dependência ou build versionado. API, Maven e Vite usados na validação foram encerrados. PostgreSQL isolado parado via pg_ctl; status final: `no server running`, sem processos postgres.exe remanescentes. Dados temporários preservados, sem exclusões.
- Evidências P07 locais: `tmp/frontend-tests.log`, `tmp/frontend-build.log`, `tmp/p07-ui-results.log` e capturas `tmp/validation-*/p07-*.png`. Scripts de inspeção em tmp são descartáveis; a suíte E2E permanente continua pendente.
- README/ROADMAP ainda refletem promessas anteriores; revisão final prevista em P13.

## Bloqueios
Nenhum bloqueio pendente.

## Retomada
P11 concluída; P12 em andamento. Branch dev/finalizacao; commits pequenos locais, sem push, merge ou reescrita de histórico. Encerrar após a Fase 4, sem iniciar P13/P14.
