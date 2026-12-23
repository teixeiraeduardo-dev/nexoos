# Continuidade do NexoOS

Antes de trabalhar, ler `docs/ESTADO_ATUAL.md` e `docs/PLANO_DE_FINALIZACAO.md`.

- Trabalhar em `dev/finalizacao`; não publicar, mesclar em main ou reescrever histórico sem solicitação.
- Usuário autorizou alterações incrementais e commits pequenos (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), sem aprovações intermediárias.
- Manter arquitetura monolítica modular Java/Spring e frontend React/TypeScript. Nomes de código/commits em inglês; comunicação e documentação em português do Brasil.
- Para cada tarefa: implementar, verificar, marcar checkbox, atualizar checkpoint e commitar os arquivos pertinentes.
- Preservar dados reais. Testes PostgreSQL, E2E e restore devem usar banco/cluster isolado; nunca limpar o banco pessoal.
- Nunca versionar senhas, `.env`, backups, dados de PostgreSQL, logs, dependências ou artefatos gerados. Credenciais de testes devem ser efêmeras.
- Não declarar sucesso sem evidência. Testes H2 não substituem Flyway/PostgreSQL real.
- Após três tentativas diferentes bloqueadas, registrar tentativas e motivo no checkpoint e seguir o trabalho independente.
- Nenhum trabalho com subagentes é necessário para esta execução.

## Convenções
Backend por domínio em `com.nexoos`, camadas controller/service/repository/model/dto, injeção por construtor, DTOs record, transações em serviços e migrações Flyway incrementais. Frontend por features, cliente HTTP centralizado em `src/lib/api.ts`, CSS e tokens existentes. O design system pode ser trocado: o proprietário autorizou em 19/12/2026 adotar a Liquid Glass UI (shadcn, React 19, Tailwind v4). Componentes ficam em `frontend/src/components/liquid-glass/`, com o conteúdo exato do registro, sem edição manual, e cada um deve ser conferido contra o registro (o CLI do shadcn corrompeu arquivos). Adaptar sempre por fora, em `components/ui`. Não trocar a stack Java/Spring.

## Baseline validado e comandos
- Java release 23, validado com JDK 27; Spring Boot 3.3.5; PostgreSQL 18.6. Compose declara 16-alpine, não validado nesta entrega. Node 24.22.1/npm 11.19.1; React 19.3.1, TypeScript 5.9.3 e Vite 5.4.21. Versões completas no README e lockfile/POM.
- Bateria isolada, na raiz: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1`. Baseline: 44 testes backend, 33 frontend, sete cenários E2E no Edge e seis migrações Flyway. Não prometer cobertura exaustiva.
- Backend direcionado: `scripts/test-postgres.ps1 -Tests NomeDoTeste`. E2E: `scripts/e2e.ps1`; ambos usam cluster descartável. `-SkipBuild` no E2E pressupõe JAR atual.
- Aplicativo Windows: `scripts/build-desktop.ps1` gera o instalador; `npm test` em `desktop` usa dados descartáveis. Em testes do `.exe`, definir `NEXO_DESKTOP_DATA` para uma pasta isolada.
- Uso local documentado: `scripts/start.ps1 -Build -SkipTests`, após configurar banco/.env pelo usuário. Não iniciar contra dados pessoais durante validação. Testes Maven diretos herdam variáveis de ambiente; preferir sempre o script isolado. Executar o wrapper dentro de backend.
- README descreve uso; docs/ARCHITECTURE.md, DATABASE.md, SECURITY.md e E2E.md detalham contratos/limites. Busca é LIKE, snippets não têm realce, backup é SQL simples sem compressão/criptografia; restore não verifica banco vazio.
- Atualizar documentação a partir do código, lockfile e evidências executadas. Não fabricar screenshots, datas, resultados ou suporte a plataformas não testadas.
- Finalização não autoriza merge/publicação. Encerrar no marco solicitado e registrar pendências/próximas decisões em ESTADO_ATUAL.md.
- Distribuição posterior: Docker/CI declaram JDK/JRE 25 e PostgreSQL 16, ainda não validados em execução neste ambiente. `node scripts/test-docker.mjs` usa projeto/volume exclusivos e não lê .env pessoal; nunca executar o Compose padrão para testes sobre dados existentes. `-Dfrontend.build.skip=true` exige dist previamente compilado e preserva sua inclusão no JAR.
- Workflows estão preparados: push/PR executa CI; tag v* dispara Release após testes. Não criar/pushar tags para testar sem autorização de publicação. A existência dos arquivos não comprova execução no GitHub.
