# NexoOS — Sistema Pessoal de Produtividade, Segundo Cérebro e DevPilot

O **NexoOS** é um sistema completo de produtividade pessoal, organização de conhecimento e apoio ao desenvolvimento de software, concebido para execução local segura no computador do usuário.

Desenvolvido com uma arquitetura **Monólito Modular** de alta performance, integra **Java 23 / Spring Boot 3.3**, **PostgreSQL 18**, **React**, **TypeScript** e **Vite**, com direção visual sofisticada inspirada no estilo *Data Terminal Dark* da skill `design-taste-frontend`.

---

## 🚀 Tecnologias Utilizadas

### Backend
- **Java 23 / JDK 27** com release 23.
- **Spring Boot 3.3.5** (Maven).
- **Spring Web** & **Spring Data JPA** (Hibernate).
- **Spring Security** com **BCrypt** (fator de custo 12) e sessões seguras em cookies `HttpOnly` com `SameSite=Lax`.
- **Flyway** para migrações estritas do banco de dados relacional.
- **Bean Validation** (`jakarta.validation`).
- **OpenAPI 3 / Swagger** (`springdoc-openapi`).
- **JUnit 5**, **Spring Boot Test** e **H2** para testes isolados.

### Frontend
- **React 18** com **TypeScript** e **Vite 5**.
- **Lucide React** para iconografia consistente e com propósito.
- **Vitest** e **React Testing Library** para testes de componentes.
- Sistema de tokens de design em Vanilla CSS puro, sem classes utilitárias invasivas, focado em superfícies flat, bordas discretas de 1px e destaque em Verde-Limão Elétrico (`#bbf43c`).

### Banco de Dados
- **PostgreSQL 18** local com volume persistente (suporta também Docker Compose via `docker-compose.yml`).

---

## 🔒 Segurança e Privacidade por Padrão
- **Zero Senhas Embutidas**: Não existem credenciais padrões no código-fonte.
- **Setup Inicial Protegido**: Na primeira inicialização, a tela de Setup permite a criação do usuário administrador único. Assim que criado, o endpoint é permanentemente bloqueado.
- **Localhost Estrito**: O backend escuta exclusivamente em `127.0.0.1:8080`, e o PostgreSQL escuta em `127.0.0.1:5432`.
- **Sem Envio de Dados à Nuvem**: Todos os dados residem localmente na máquina do usuário.

---

## 📦 Estrutura do Repositório

```text
nexoos/
├── backend/                  # Aplicação Spring Boot (Java 23)
│   ├── src/main/java/com/nexoos/
│   │   ├── config/           # Segurança, OpenAPI, CORS, Web
│   │   ├── common/           # DTOs padronizados, Tratamento Global de Erros
│   │   └── security/         # Entidade User, AuthService, AuthController
│   ├── src/main/resources/
│   │   ├── application.yml   # Configuração local e variáveis
│   │   └── db/migration/     # Migrações versionadas Flyway (V1...)
│   ├── src/test/             # Testes de integração e unitários
│   └── pom.xml
├── frontend/                 # Aplicação React + Vite (TypeScript)
│   ├── src/
│   │   ├── components/       # Componentes de UI (Button, Input, Card, Badge) e Shell
│   │   ├── features/         # Módulos (auth, dashboard, tasks, notes, etc.)
│   │   ├── context/          # AuthContext e estado de sessão
│   │   ├── lib/              # Cliente HTTP apiFetch com CSRF e credenciais
│   │   ├── styles/           # tokens.css e index.css (Design System)
│   │   └── types/            # Tipos e contratos de dados
│   ├── package.json
│   └── vite.config.ts
├── docs/                     # Documentação de Arquitetura, Banco, Segurança e Roadmap
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── SECURITY.md
│   └── ROADMAP.md
├── scripts/                  # Scripts de automação (inicialização, backup, restore)
├── docker-compose.yml        # PostgreSQL com volume persistente para Docker
├── .env.example              # Template de variáveis de ambiente
└── README.md
```

---

## 🛠️ Como Executar o Projeto Localmente

### Pré-requisitos
- **Java 23** ou JDK 27 instalado.
- **Node.js 20+** e **npm**.
- **PostgreSQL 18** local ativo na porta 5432 (ou Docker Compose).

### 1. Inicializar o Banco de Dados
Se estiver utilizando o PostgreSQL instalado localmente:
- Certifique-se de que o serviço está rodando em `127.0.0.1:5432`.
- O banco `nexoos` e o usuário `nexoos_user` com senha `<sua-senha-local>` são utilizados por padrão (customizável via `.env`).

Caso prefira utilizar Docker:
```bash
docker compose up -d
```

### 2. Distribuição local: interface e API na mesma porta
Na raiz do projeto, configure a senha do banco no `.env` ou no ambiente (`POSTGRES_PASSWORD` ou `SPRING_DATASOURCE_PASSWORD`). Não existe senha padrão.

```powershell
.\scripts\start.ps1 -Build
```

O comando executa `clean package -Pbundle`: instala as dependências com `npm ci`, compila o Vite, inclui `dist` em `BOOT-INF/classes/static` e inicia o JAR. Interface: `http://127.0.0.1:8080`; API: `/api`; Swagger: `/api/swagger-ui.html`. Rotas do SPA recebem `index.html`; APIs e arquivos ausentes não recebem o fallback. A navegação interna atual continua controlada pelo React, sem URLs específicas por registro.

Para somente gerar o JAR: `.\scripts\build.ps1`. Para iniciar o JAR já gerado: `.\scripts\start.ps1`. O JAR fica em `backend/target/nexoos-backend-1.0.0.jar`; sua execução requer Java e PostgreSQL, sem Node. `SERVER_PORT` altera a porta; o endereço padrão permanece `127.0.0.1`. O build padrão executa testes backend; `-SkipTests` serve apenas para verificações direcionadas, não comprova a suíte.

### 3. Desenvolvimento: backend e Vite separados
Na raiz do projeto:
```powershell
.\scripts\start-backend.ps1
```
O backend compilará, executará as migrações do Flyway automaticamente e iniciará em `http://127.0.0.1:8080`.
- Documentação interativa Swagger: `http://127.0.0.1:8080/api/swagger-ui.html`

Em outro terminal, acesse a pasta `frontend`:
```powershell
cd frontend
npm install
npm run dev
```
O Vite iniciará o servidor de desenvolvimento em `http://127.0.0.1:5173`.

---

## 🧪 Execução de Testes

### Backend (JUnit 5 + Spring Boot Test)
```powershell
cd backend
.\mvnw.cmd test
```
*Executa testes de integração com banco de dados isolado em memória (H2), cobrindo carga de contexto, setup inicial de usuário, bloqueio de tentativas subsequentes, login, validação de senhas e logout.*

### PostgreSQL real e restauração isolada (Windows)
Na raiz do projeto:
```powershell
.\scripts\test-postgres.ps1
# Inclui comparação de backup/restore e cenários de falha:
.\scripts\test-postgres.ps1 -VerifyBackupRestore
# Bateria da fase com frontend empacotado no JAR:
.\scripts\test-postgres.ps1 -VerifyBackupRestore -Bundle
```
Exige os binários do PostgreSQL (`initdb`, `pg_ctl`, `createdb`, `psql`, `pg_isready`; `pg_dump` para backup), JDK e acesso às dependências Maven. `PG_BIN` pode indicar a pasta bin; se informado incorretamente, o script falha. Sem PG_BIN, usa PATH ou a instalação local 18/17/16.

Cria cluster com autenticação SCRAM, senha efêmera e porta livre em `tmp/nexo-test-<id>`, confirma banco vazio, habilita Flyway e Hibernate validate e executa a suíte no PostgreSQL. Não usa `.env` nem configuração de banco herdada. Confirma as migrações e encerra/remove somente o diretório que criou, inclusive após falhas. A comparação de restore inclui contagens, conteúdo completo, amostras e sequências; nenhum banco pessoal é acessado. Saída e relatórios Surefire mostram as evidências; dados do cluster são descartados. `-Tests ContractRegressionTest` permite uma verificação direcionada, sem equivaler à suíte completa.

### Frontend (Vitest + React Testing Library)
```powershell
cd frontend
npm run test
```
*Executa a suíte de testes de componentes, validações de formulário e interações de interface.*

### Build de Produção do Frontend
```powershell
cd frontend
npm run build
```

---

## 💾 Backup e Restauração de Dados

### Gerar Backup
```powershell
.\scripts\backup.ps1
```
Gera SQL simples, **sem compressão**, em `backups/nexoos_backup_YYYYMMDD_HHMMSS_fff.sql`. Arquivos `.partial` indicam uma tentativa que falhou; não são backups concluídos. Nenhum backup existente é sobrescrito ou apagado.

### Restaurar Backup
```powershell
.\scripts\restore.ps1 -BackupFile "backups/nexoos_backup_20261027_124301.sql"
```

Antes de restaurar, configure explicitamente um **banco vazio de destino**. Backend, start, backup e restore compartilham `.env`/POSTGRES_* e SPRING_DATASOURCE_* (estas últimas têm prioridade). O script exibe banco/host/porta e solicita confirmação; usa psql sem configuração pessoal (`-X`), `ON_ERROR_STOP` e transação única: um erro cancela a restauração. Não cria o banco nem desconecta sessões, não limpa tabelas e não descompacta arquivos. Exige `pg_dump`/`psql` compatíveis com a versão do servidor. `-EnvironmentOnly` ignora `.env`, utilizado pelos testes isolados. Consulte [o procedimento completo](docs/DATABASE.md#4-procedimentos-de-backup-e-restauração).

---

## 🗺️ Roadmap de Fases

- [x] **Fase 0 — Inspeção, Planejamento e Preparação**: Diagnóstico completo, skill `design-taste-frontend` lida, arquitetura e documentação técnica.
- [x] **Fase 1 — Fundação Técnica**: Spring Boot 3.3 + Java 23, Flyway V1, PostgreSQL 18, Spring Security sem credenciais embutidas, Setup inicial seguro, Login/Logout por sessão HttpOnly, Frontend React/Vite/TS com design system completo e testes automatizados.
- [x] **Fase 2 — LifeOS**: Dashboard com KPIs reais calculados, Tarefas, Projetos com marcos e cálculo de progresso, Objetivos com horizontes, Hábitos com histórico e sequências de 7 dias, Revisão Semanal guiada.
- [x] **Fase 3 — Second Brain**: Notas com Markdown seguro (DOMPurify), tags, favoritos, pesquisa real e relacionamentos polimórficos entre entidades, exportação de notas em .md.
- [x] **Fase 4 — DevPilot**: Projetos de software, Diário de programação pesquisável por tempo e desafio, Biblioteca de snippets com destaque e cópia rápida, Base de erros e soluções verificadas, Trilhas de estudo técnicas com checklist interativo.
- [x] **Fase 5 — Integração e Pesquisa Global**: Pesquisa unificada com agrupamento de resultados por tipo, Command Palette modal com atalho global (`Ctrl + K`), busca em português e geração direta de tarefas a partir de notas preservando contexto.
- [x] **Fase 6 — Acabamento, Segurança e Experiência**: Acessibilidade de teclado, contraste, estados de erro e carregamento, proteção CSRF e sessão HttpOnly, total ausência de dados fictícios/mockados em tempo de execução.
- [x] **Fase 7 — Testes Finais, Distribuição Local e Portfólio**: Cobertura completa de testes automatizados no backend (20 testes de integração Spring Boot) e frontend (22 testes Vitest), scripts de backup e restauração automatizados, build de produção validado.
