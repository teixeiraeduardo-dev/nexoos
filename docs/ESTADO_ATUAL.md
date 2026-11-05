# Estado atual — finalização

Atualizado em 05/11/2026. Branch: `dev/finalizacao`.

## Pronto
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
- P07 e alinhamento dos scripts de configuração validados localmente; commits separados ainda pendentes nesta retomada.

## Próxima tarefa
- Registrar os ajustes de configuração e a P07; encerrar processos isolados e parar. Não iniciar a Fase 3 nesta execução.

## Evidências e limites
- JAR gerado; ainda não inclui o frontend. A suíte padrão continua configurada para H2; nesta execução foram sobrescritos datasource, driver, Flyway e ddl-auto por ambiente para PostgreSQL real.
- PostgreSQL 18.6 isolado validado. Flyway emite aviso de versão mais nova que sua faixa testada; migrações e testes passaram. P09 segue pendente como verificação reproduzível de distribuição.
- Evidências locais ignoradas: `postgres-validation.log`, `backend/target/surefire-reports/` e `tmp/`. Banco pessoal, backups e `.env` preservados.
- README/ROADMAP ainda refletem promessas anteriores; revisão final prevista em P13.

## Bloqueios
Nenhum bloqueio pendente.

## Retomada
Concluir somente os commits desta retomada e parar antes da Fase 3. Não publicar nem alterar main.
