# Estado atual — finalização

Atualizado em 05/11/2026. Branch: `dev/finalizacao`.

## Pronto
- P04: taxa semanal usa metas dos hábitos ativos e limita contribuição à meta. DAILY=7, WEEKLY=1, CUSTOM=1..7; sequências continuam em dias consecutivos. Check-ins futuros/arquivados e intervalos invertidos são rejeitados. Datas do frontend usam calendário local.
- Validação P04: 8 testes backend, 7 frontend e build frontend passaram.
- P03: pertencimento de marcos/etapas, validação de vínculos, edição sem duplicatas e desvinculação ao excluir pais. Seis regressões novas; 14 testes direcionados passaram.
- P00: plano, regras e checkpoint registrados.
- P02: status Java/TypeScript alinhados, filtros combinados corrigidos e entradas malformadas retornam HTTP 400. Três regressões cobertas.
- P01: compilações restabelecidas; alterações de espaçamento recebidas preservadas.
- Validação desta retomada: Maven `package` passou (23 testes); frontend `npm test` (22 testes) e `npm run build` passaram.

## Em andamento
- P05: pesquisa global e abertura do registro selecionado.

## Próxima tarefa
- P05: incluir diário e navegação por ID, delimitar resultados e testar.

## Evidências e limites
- JAR gerado; ainda não inclui o frontend. Testes backend atuais usam H2, não comprovam migrações PostgreSQL.
- PostgreSQL 18 instalado; validação futura usará cluster isolado. Não tocar no banco pessoal, backups ou `.env`.
- README/ROADMAP ainda refletem promessas anteriores; revisão final prevista em P13.

## Bloqueios
Nenhum. Sintaxe inválida de text blocks no teste pendente foi corrigida antes do build.

## Retomada
Ler AGENTS e plano; seguir primeira tarefa aberta. Não publicar nem alterar main.
