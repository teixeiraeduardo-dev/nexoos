# Estado atual — finalização

Atualizado em 05/11/2026. Branch: `dev/finalizacao`.

## Pronto
- P03: pertencimento de marcos/etapas, validação de vínculos, edição sem duplicatas e desvinculação ao excluir pais. Seis regressões novas; 14 testes direcionados passaram.
- P00: plano, regras e checkpoint registrados.
- P02: status Java/TypeScript alinhados, filtros combinados corrigidos e entradas malformadas retornam HTTP 400. Três regressões cobertas.
- P01: compilações restabelecidas; alterações de espaçamento recebidas preservadas.
- Validação desta retomada: Maven `package` passou (23 testes); frontend `npm test` (22 testes) e `npm run build` passaram.

## Em andamento
- P04: métricas de hábitos e datas locais.

## Próxima tarefa
- P04: corrigir taxa semanal, check-ins e datas do frontend.

## Evidências e limites
- JAR gerado; ainda não inclui o frontend. Testes backend atuais usam H2, não comprovam migrações PostgreSQL.
- PostgreSQL 18 instalado; validação futura usará cluster isolado. Não tocar no banco pessoal, backups ou `.env`.
- README/ROADMAP ainda refletem promessas anteriores; revisão final prevista em P13.

## Bloqueios
Nenhum. Sintaxe inválida de text blocks no teste pendente foi corrigida antes do build.

## Retomada
Ler AGENTS e plano; seguir primeira tarefa aberta. Não publicar nem alterar main.
