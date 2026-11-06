# Roadmap e definição de pronto

Estado verificável até 06/11/2026. A execução P00–P14 está no [plano](PLANO_DE_FINALIZACAO.md), substituindo antigas fases que misturavam implementação e promessas.

P13/P14 concluídas: documentação conferida e bateria completa repetida com sucesso em 06/11/2026. Entrega local encerrada; evidências por critério e limitações em [ESTADO_ATUAL](ESTADO_ATUAL.md). Merge e publicação não realizados.

Preparação pública posterior: Dockerfile/Compose app+banco, verificador isolado de persistência, CI/Release por tag e licença MIT adicionados. Verificação estática e bateria Windows passaram; Docker/Actions reais permanecem **não verificados**, com pendências D01V/D02V no plano. Os alertas npm e credenciais antigas no histórico continuam documentados, sem atualização de dependências ou reescrita de Git nesta execução. Não declarar essa distribuição pública validada.

## Entregas funcionais

| Entrega | Estado e evidência |
| --- | --- |
| Conta/sessão | Concluída: setup único, login/logout, CSRF; backend e E2E |
| LifeOS | Concluída no escopo atual: tarefas, projetos/marcos, objetivos, hábitos, revisão e dashboard; backend/frontend/E2E |
| Second Brain | Concluída no escopo atual: Markdown sanitizado, tags, favoritos, vínculos, exportação e tarefa derivada; backend/frontend/E2E |
| DevPilot | Concluída no escopo atual: projetos, diário, snippets, erros/soluções, trilhas/etapas; backend/frontend/E2E |
| Pesquisa | Concluída como LIKE, até 25 por categoria; Ctrl+K abre registros por ID, incluindo diário |
| Distribuição | Concluída: frontend no JAR, scripts PowerShell; roteamento SPA e navegador contra o artefato |
| Banco/recuperação | Concluída: V1–V5 no PostgreSQL 18.6 vazio; restore comparado por conteúdo/sequências |
| Experiência | Conexão/sessão, foco e inspeção de 12 telas em três larguras na P07; sem certificação integral de acessibilidade |
| Suítes | 38 backend, 27 frontend e cinco E2E no Edge passaram na Fase 4; conferência final no checkpoint |

## Correções do diagnóstico registrado

Checkpoint/plano e histórico Git são os registros disponíveis; não há arquivo separado do relatório inicial no repositório.

| Problema | Tratamento |
| --- | --- |
| Compilação/contratos | P01/P02: builds, enums, filtros combinados e HTTP 400 para entradas inválidas |
| Relações, marcos/etapas de outro pai, exclusões | P03: pertencimento, deduplicação e limpeza de referências |
| Metas/datas dos hábitos | P04: taxa por meta semanal, calendário local e rejeição de check-ins inválidos |
| Busca/abertura de registros | P05: diário e seleção por ID; LIKE e limites documentados |
| Configuração, setup, CSRF/sessão | P06 e scripts compartilhados; conta única no banco, credenciais externas |
| Conexão, logout, teclado, layout | P07: recuperação, foco e inspeção responsiva |
| Filtros nulos no PostgreSQL | Casts nas dez consultas e regressão em banco real |
| Distribuição/restore sem comprovação | P08–P10: JAR completo, banco vazio, comparação de restore |
| Ausência de E2E permanente | P11/P12: cinco cenários reais e comando completo de verificação |

## Definição de pronto

Fechamento P13/P14 e evidências em [ESTADO_ATUAL](ESTADO_ATUAL.md), sem antecipar validações:

- Build backend/frontend e testes backend/frontend/E2E passando.
- Flyway em PostgreSQL inicialmente vazio e Hibernate validate.
- Fluxos principais dos três módulos e pesquisa exercitados.
- Problemas registrados corrigidos ou explicitamente limitados.
- Frontend no JAR, comando único de construção/início após configurar banco.
- Backup/restore com dados descartáveis.
- Documentação coerente, revisão de segredos/artefatos e exclusões.
- Histórico local organizado e árvore limpa; sem push/alteração da main.

## Fora do escopo

Full-text, busca sem acentos garantida, ranking, realce/execução de snippets, sincronização/nuvem, multiusuário, integração GitHub, backup comprimido/criptografado/agendado e recuperação de senha não implementados. Solução verificada é marcador do usuário.

Chromium alternativo, E2E mobile/multibrowser, Docker/PostgreSQL 16, outras plataformas/JDKs não validados nesta entrega. Inspeção responsiva não substitui essas suítes. Sem cobertura exaustiva ou auditoria integral de segurança.

## Próximas decisões do proprietário

Revisar entrega; decidir merge de dev/finalizacao na main e publicação no GitHub. Opcionalmente selecionar capturas reais com dados descartáveis para portfólio. Atualização de dependências e funcionalidades exigem escopo próprio. Nenhuma dessas ações está autorizada por este roadmap.
