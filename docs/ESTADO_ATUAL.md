# Estado atual — finalização

Atualizado em 05/11/2026. Branch: `dev/finalizacao`.

## Pronto
- P06: Credenciais padrão removidas; configuração comum e start-backend carregam .env sem eval. CSRF nas escritas, limite bcrypt, rotação de sessão e restrição de conta única (V5). Passaram 6 testes de autenticação backend, 5 frontend e verificação de precedência da configuração. V5 ainda depende da validação PostgreSQL em P09.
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
- P07: primeira tarefa aberta do plano.

## Próxima tarefa
- Executar P07, verificar, atualizar checkpoint e commitar.

## Evidências e limites
- JAR gerado; ainda não inclui o frontend. Testes backend atuais usam H2, não comprovam migrações PostgreSQL.
- PostgreSQL 18 instalado; validação futura usará cluster isolado. Não tocar no banco pessoal, backups ou `.env`.
- README/ROADMAP ainda refletem promessas anteriores; revisão final prevista em P13.

## Bloqueios
Nenhum. Sintaxe inválida de text blocks no teste pendente foi corrigida antes do build.

## Retomada
Ler AGENTS e plano; seguir primeira tarefa aberta. Não publicar nem alterar main.
