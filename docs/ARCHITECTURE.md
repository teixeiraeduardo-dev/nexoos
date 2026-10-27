# NexoOS — Arquitetura do Sistema

## 1. Visão Geral
O **NexoOS** é um sistema pessoal de produtividade, organização de conhecimento e ambiente de apoio ao desenvolvimento de software, concebido para execução local segura no notebook do usuário.

A arquitetura adotada é um **Monólito Modular** (Modular Monolith) desacoplado, onde o backend gerencia persistência relacional com PostgreSQL, regras de domínio e segurança, enquanto o frontend em React + TypeScript proporciona uma interface fluida, densa e com direção de design orientada ao estilo *Data Terminal / Modern Dark*.

---

## 2. Diagrama de Arquitetura

```
+--------------------------------------------------------------------------+
|                            Navegador Web (Local)                         |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  |                     Frontend (React + Vite + TS)                   |  |
|  |                                                                    |  |
|  |  +-------------------+  +-------------------+  +----------------+  |  |
|  |  |    LifeOS UI      |  |  Second Brain UI  |  |  DevPilot UI   |  |  |
|  |  | (Tarefas/Habitos) |  |   (Notas/Busca)   |  | (Snippets/Etc) |  |  |
|  |  +-------------------+  +-------------------+  +----------------+  |  |
|  |  +--------------------------------------------------------------+  |  |
|  |  |               Design System / Token Theme Tokens             |  |  |
|  |  +--------------------------------------------------------------+  |  |
|  |  |     Camada de API Client (Fetch + Cookies HttpOnly/Session)  |  |  |
|  +--+---------------------------------+----------------------------+--+  |
+---------------------------------------|----------------------------------+
                                        | HTTP / JSON (Proxy /api)
                                        v
+--------------------------------------------------------------------------+
|                         Backend (Spring Boot / Java)                     |
|                              Escuta em 127.0.0.1                         |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  |                     Camada de Segurança (Spring Security)          |  |
|  |          - Setup inicial de usuário único sem senha hardcoded       |  |
|  |          - Autenticação real com BCrypt + Sessão Segura            |  |
|  |          - Proteção de endpoints /api/** exceto auth pública       |  |
|  +--------------------------------------------------------------------+  |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  |                     Módulos de Domínio (Controllers & Services)     |  |
|  |   [Security]   [Dashboard]   [Tasks]   [Projects]   [Goals]        |  |
|  |   [Habits]     [Notes]       [Snippets][DevDiary]   [Knowledge]    |  |
|  |   [Study]      [GlobalSearch]                                      |  |
|  +--------------------------------------------------------------------+  |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  |               Persistência e Integridade (Spring Data JPA)         |  |
|  |          - Repositórios desacoplados por agregado                   |  |
|  |          - Transações explícitas (@Transactional)                  |  |
|  |          - Migrações versionadas com Flyway                        |  |
|  +------------------------------------+-------------------------------+  |
+---------------------------------------|----------------------------------+
                                        | JDBC / SQL
                                        v
+--------------------------------------------------------------------------+
|                     PostgreSQL (Local / Docker Compose)                  |
|                              Porta 5432 (127.0.0.1)                      |
|                                                                          |
|  Tabelas: users, tasks, projects, goals, habits, habit_logs, notes,     |
|           snippets, dev_sessions, error_solutions, study_tracks, etc.    |
+--------------------------------------------------------------------------+
```

---

## 3. Padrões de Design e Estratégias Técnicas

### 3.1 Backend
- **Framework**: Spring Boot 3.3.x com Java 23.
- **Isolamento de Contratos**: Entidades JPA nunca são expostas na camada HTTP. Toda comunicação é realizada via DTOs (Data Transfer Objects) com validação declarativa (`jakarta.validation`).
- **Tratamento Centralizado de Erros**: `@ControllerAdvice` padroniza mensagens amigáveis em português (`ErrorResponseDTO`), registrando logs detalhados sem expor stack traces ou dados sensíveis ao cliente.
- **Documentação de API**: OpenAPI 3 / Swagger integrado para documentar todos os endpoints.

### 3.2 Frontend
- **Framework**: React 18 / 19 com Vite e TypeScript rigoroso.
- **Estilo Visual**: Tokens baseados no skill `design-taste-frontend` (Estilo *Data Terminal Dark* com acento Electric Lime).
- **Sem Dependências Desnecessárias**: Vanilla CSS estruturado com tokens de design customizados, evitando excesso de bibliotecas pesadas e mantendo alta fidelidade visual e controle fino de layout.
- **Acessibilidade e Microinterações**: Foco visível, suporte completo a navegação por teclado, estados de loading, empty states informativos e tratamento gracioso de falhas de rede.

---

## 4. Comunicação e Integração
No modo de desenvolvimento, o servidor Vite executa na porta 5173 e faz proxy de todas as chamadas `/api/*` diretamente para o backend Spring Boot em `127.0.0.1:8080`.
Para distribuição e produção, o frontend compilado em `dist/` pode ser servido pelo Spring Boot como assets estáticos em `src/main/resources/static`.
