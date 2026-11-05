# Plano de finalização do NexoOS

Objetivo: versão local utilizável, reproduzível e validada em PostgreSQL real, na branch `dev/finalizacao`.
Cada item é uma unidade de trabalho: implementar, verificar, marcar, atualizar ESTADO_ATUAL.md e fazer commit pequeno em inglês.
Após três tentativas diferentes sem solução, registrar evidências do bloqueio e seguir para o próximo item independente. Nunca declarar concluída uma validação não executada.

## Fase 0 — Retomada e baseline
- [x] P00 Registrar plano, regras de retomada e checkpoint; preservar alterações locais preexistentes.
- [ ] P01 Corrigir compilação e executar testes backend/frontend e build frontend de referência.

## Fase 1 — Integridade funcional
- [ ] P02 Alinhar status e validações dos contratos Java/TypeScript; corrigir filtros combinados e testar regressões.
- [ ] P03 Validar pertencimento de marcos/etapas e integridade das relações; cobrir edição, exclusão e entradas inválidas.
- [ ] P04 Corrigir métricas e datas locais dos hábitos, incluindo frequência, arquivamento e check-ins.
- [ ] P05 Completar pesquisa e navegação para resultados, incluindo diário; definir explicitamente limites da busca e snippets.

## Fase 2 — Segurança e experiência
- [ ] P06 Remover credenciais padrão, carregar configuração local de forma consistente, proteger sessão/CSRF/setup e testar autenticação.
- [ ] P07 Tratar erros de rede/sessão, foco e teclado, layouts estreitos e recursos externos; verificar interfaces existentes.

## Fase 3 — Distribuição e PostgreSQL
- [ ] P08 Empacotar frontend no JAR e oferecer comando único de build/inicialização, preservando modo de desenvolvimento.
- [ ] P09 Criar verificação reproduzível com cluster/banco PostgreSQL isolado; executar Flyway em banco vazio e testes reais dos módulos.
- [ ] P10 Corrigir backup/restore com configuração comum e falhas explícitas; testar restauração em banco isolado e comparar dados.

## Fase 4 — Validação ponta a ponta
- [ ] P11 Adicionar e executar testes de navegador contra JAR + PostgreSQL: setup/login/logout, LifeOS, notas, DevPilot e pesquisa.
- [ ] P12 Executar build e suítes finais, revisar segredos/artefatos/gitignore e resolver regressões encontradas.

## Fase 5 — Entrega
- [ ] P13 Atualizar README, ROADMAP, arquitetura, banco, segurança, AGENTS e ESTADO_ATUAL com comandos, evidências e limitações reais.
- [ ] P14 Conferir todos os critérios de pronto, commits e estado do Git; registrar entrega final sem publicar nem alterar main.

## Futuro (fora desta execução)
Nenhuma funcionalidade adicional aprovada. Multiusuário, nuvem e integrações externas permanecem fora do escopo.

## Decisões de escopo
Preservar Java/Spring, React/Vite e PostgreSQL. Busca textual pode permanecer baseada em LIKE se limites e comportamento forem documentados e testados; não prometer FTS inexistente. Snippets podem permanecer como código monoespaçado com cópia se a documentação deixar explícita a ausência de realce sintático.
