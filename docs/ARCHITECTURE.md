# Arquitetura do NexoOS

## Execução e módulos

Monólito modular por pacotes, com um processo Spring Boot e um banco PostgreSQL. Java release 23, validado com JDK 27; Spring Boot 3.3.5, Hibernate 6.5.3.Final e Flyway 10.10.0. Frontend React 18.3.1, TypeScript 5.9.3 e Vite 5.4.21. [Versões completas](../README.md#stack-e-versões).

```mermaid
flowchart LR
    Browser["Navegador React"] -->|HTTP: assets e API| Jar["JAR Spring Boot"]
    Jar --> Security["Sessão e CSRF"]
    Security --> Controllers["Controllers e DTOs"]
    Controllers --> Services["Serviços transacionais"]
    Services --> Repositories["Repositórios JPA"]
    Repositories --> PG["PostgreSQL"]
    Flyway["Flyway V1–V5"] --> PG
```

| Pacote em com.nexoos | Responsabilidade |
| --- | --- |
| security | Conta única, setup, autenticação/sessão |
| tasks, projects, goals, habits | LifeOS, marcos, vínculos e check-ins |
| dashboard | Agregações e revisão semanal |
| knowledge | Notas, tags, relações, exportação e tarefa derivada |
| devpilot | Projetos, sessões, snippets, erros/soluções, trilhas |
| search | Pesquisa global |
| common, config | Respostas/erros, limpeza de referências e configuração |

Domínios usam controller/service/repository/model/dto conforme necessário, injeção por construtor e DTOs record. Serviços concentram regras/transações. Fronteiras são convencionais, sem módulos Maven isolados: há dependências entre serviços/repositórios para relações e pesquisa.

## Persistência e contratos

Flyway aplica V1–V5; Hibernate valida schema na execução normal. Consultas JPA/JPQL usam casts explícitos nos filtros textuais opcionais que precisam deles no PostgreSQL. DTOs separam entidades do contrato HTTP e incluem cálculos de progresso/resumos. Respostas usam ApiResponse/ErrorResponse; tratamento global traduz validação, parâmetros inválidos, regras de negócio e registros ausentes em HTTP.

Marcos/etapas são verificados contra o pai. Destinos polimórficos de notas são validados nos serviços, pois não têm FK; ReferenceCleanupService e regras de exclusão limpam vínculos. [Modelo e migrações](DATABASE.md).

## Frontend e distribuição

Features em `frontend/src/features`, componentes compartilhados, tokens/CSS existentes e fontes locais Public Sans/JetBrains Mono. `src/lib/api.ts` centraliza fetch, credenciais, CSRF e erros de sessão; contexto de autenticação controla setup/login/workspace.

Aba e registro são estado React. Ctrl+K passa tipo/ID à navegação, sem criar URL por registro. Há tratamento de foco, Escape/Tab, recarga após erro de conexão e retorno ao login por sessão expirada. Isso não representa certificação integral de acessibilidade.

Maven `bundle` executa `scripts/build-frontend.ps1` (npm ci + build) e copia dist para static no artefato. O JAR contém `BOOT-INF/classes/static`; não se versionam assets gerados em src/main/resources/static. Fallback SPA preserva 404 de APIs/assets. Backend padrão: 127.0.0.1:8080.

Para frontend já compilado, `-Dfrontend.build.skip=true` pula apenas a execução PowerShell e mantém a cópia de dist no perfil bundle. Docker compila o frontend em Node 24, empacota com JDK 25 e usa imagem final JRE 25 Alpine com UID 10001. Compose publica o app em loopback no host e mantém PostgreSQL 16 interno, com volume por projeto e healthcheck. Essa execução Linux/Docker ainda não foi validada localmente.

CI de push/PR usa runner Ubuntu, testa frontend, PostgreSQL descartável e E2E Chromium, e verifica down/up via Compose. Release por tag v* reutiliza CI e publica somente o JAR testado e checksum após sucesso. Workflows revisados estaticamente; nenhuma execução no GitHub ou publicação realizada.

No desenvolvimento, Vite em 127.0.0.1:5173 encaminha /api ao backend; NEXO_API_TARGET altera o destino. Na distribuição há uma origem. Swagger/OpenAPI: /api/swagger-ui.html e /api/v3/api-docs.

## Decisões, validação e limites

LIKE atende ao uso pessoal atual; limite de 25 por categoria é aplicado em memória, sem full-text ou paginação da consulta global no banco. Snippets têm fonte monoespaçada e cópia, sem realce/execução. Markdown usa Marked e DOMPurify; sanitização não bloqueia necessariamente recursos externos.

38 testes backend, 27 frontend e cinco cenários E2E. `scripts/verify.ps1` valida PostgreSQL vazio, Flyway/Hibernate, build, restore isolado e navegador contra JAR. H2 desabilita Flyway e não comprova compatibilidade PostgreSQL. [Cobertura E2E](E2E.md).

Múltiplas contas, sincronização/nuvem e integração de repositórios não estão implementadas. URLs GitHub/caminhos locais são referências armazenadas.
