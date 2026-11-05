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
Backend por domínio em `com.nexoos`, camadas controller/service/repository/model/dto, injeção por construtor, DTOs record, transações em serviços e migrações Flyway incrementais. Frontend por features, cliente HTTP centralizado em `src/lib/api.ts`, CSS e tokens existentes. Não substituir stack ou design system.
