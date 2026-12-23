# Plano de finalização do NexoOS

Objetivo: versão local utilizável, reproduzível e validada em PostgreSQL real, na branch `dev/finalizacao`.
Cada item é uma unidade de trabalho: implementar, verificar, marcar, atualizar ESTADO_ATUAL.md e fazer commit pequeno em inglês.
Após três tentativas diferentes sem solução, registrar evidências do bloqueio e seguir para o próximo item independente. Nunca declarar concluída uma validação não executada.

## Fase 0 — Retomada e baseline
- [x] P00 Registrar plano, regras de retomada e checkpoint; preservar alterações locais preexistentes.
- [x] P01 Corrigir compilação e executar testes backend/frontend e build frontend de referência.

## Fase 1 — Integridade funcional
- [x] P02 Alinhar status e validações dos contratos Java/TypeScript; corrigir filtros combinados e testar regressões.
- [x] P03 Validar pertencimento de marcos/etapas e integridade das relações; cobrir edição, exclusão e entradas inválidas.
- [x] P04 Corrigir métricas e datas locais dos hábitos, incluindo frequência, arquivamento e check-ins.
- [x] P05 Completar pesquisa e navegação para resultados, incluindo diário; definir explicitamente limites da busca e snippets.

## Fase 2 — Segurança e experiência
- [x] P06 Remover credenciais padrão, carregar configuração local de forma consistente, proteger sessão/CSRF/setup e testar autenticação.
- [x] P07 Tratar erros de rede/sessão, foco e teclado, layouts estreitos e recursos externos; verificar interfaces existentes.

## Fase 3 — Distribuição e PostgreSQL
- [x] P08 Empacotar frontend no JAR e oferecer comando único de build/inicialização, preservando modo de desenvolvimento.
- [x] P09 Criar verificação reproduzível com cluster/banco PostgreSQL isolado; executar Flyway em banco vazio e testes reais dos módulos.
- [x] P10 Corrigir backup/restore com configuração comum e falhas explícitas; testar restauração em banco isolado e comparar dados.

## Fase 4 — Validação ponta a ponta
- [x] P11 Adicionar e executar testes de navegador contra JAR + PostgreSQL: setup/login/logout, LifeOS, notas, DevPilot e pesquisa.
- [x] P12 Executar build e suítes finais, revisar segredos/artefatos/gitignore e resolver regressões encontradas.

## Fase 5 — Entrega
- [x] P13 Atualizar README, ROADMAP, arquitetura, banco, segurança, AGENTS e ESTADO_ATUAL com comandos, evidências e limitações reais.
- [x] P14 Conferir todos os critérios de pronto, commits e estado do Git; registrar entrega final sem publicar nem alterar main.

## Futuro (fora desta execução)
Multiusuário, nuvem e integrações externas permanecem fora do escopo. A preparação de distribuição abaixo foi solicitada após P14; não autoriza push, merge ou publicação nesta execução.

## Distribuição pública — solicitação posterior a P14
- [x] D01 Implementar Docker multi-stage, Compose app/banco, isolamento do contexto e verificador de persistência; conferir sintaxe/configuração e empacotamento local.
- [ ] D01V Validar imagem, setup/login/dados e persistência após down/up em Docker real (bloqueado: Docker/WSL indisponíveis).
- [x] D02 Criar CI e Release por tag v*, com testes, JAR completo e revisão estática dos workflows.
- [ ] D02V Executar os workflows no GitHub e conferir a Release (depende de publicação autorizada pelo proprietário; não executado localmente).
- [x] D03 Adicionar MIT e documentar Docker em três comandos, downloads e limitações reais.
- [x] D04 Executar bateria local completa e registrar evidências/pendências da distribuição.

## Design Command Deck

- [x] Entregar a fundação visual do frontend com tema Oceano, fontes locais, componentes de base, marca orbital e `DESIGN.md`.
- [x] Aplicar as superfícies compartilhadas Liquid Glass ao Shell, às 12 telas e aos overlays, com o tema Oceano e preferências de acessibilidade.

- [x] Ajustar o material de vidro Oceano e verificar refração, contraste e rolagem no frontend.

## Decisões de escopo
Preservar Java/Spring, React/Vite e PostgreSQL. Busca textual pode permanecer baseada em LIKE se limites e comportamento forem documentados e testados; não prometer FTS inexistente. Snippets podem permanecer como código monoespaçado com cópia se a documentação deixar explícita a ausência de realce sintático.
