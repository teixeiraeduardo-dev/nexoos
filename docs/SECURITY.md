# NexoOS — Diretrizes e Arquitetura de Segurança

## 1. Princípios Fundamentais

O **NexoOS** foi desenhado como um sistema de uso estritamente pessoal e local. A postura de segurança padrão é de **Privilégio Mínimo** e **Superfície de Ataque Reduzida**:

1. **Sem Senhas Hardcoded**: O sistema não contém usuários ou senhas embutidos no código-fonte.
2. **Setup Seguro do Primeiro Usuário**: Na primeira execução em base vazia, a aplicação entra em modo de configuração (`/api/auth/setup`), permitindo que o usuário defina seu nome de usuário e uma senha forte. Uma vez criado o usuário, esse endpoint é desabilitado permanentemente.
3. **Escuta Localhost Estrita**: O servidor backend é configurado por padrão para escutar exclusivamente em `127.0.0.1`. O banco de dados PostgreSQL escuta localmente e não publica portas para a rede local ou externa.
4. **Algoritmo Criptográfico Forte**: As senhas são processadas com `BCryptPasswordEncoder` com custo computacional configurado em 12 (ou Argon2id).
5. **Sessão Segura e Cookies HttpOnly**:
   - Cookie de sessão com sinalizador `HttpOnly` (inacessível via scripts JavaScript).
   - `SameSite=Lax` para mitigar ataques de Cross-Site Request Forgery (CSRF).
   - Sessões gerenciadas e invalidadas ativamente no logout.
6. **Proteção de Dados Sensíveis nos Logs**:
   - Nenhuma senha, token ou corpo sensível de requisição é gravado em logs.
   - Mensagens de erro para o frontend nunca expõem stack traces ou detalhes internos da infraestrutura.
7. **Sanitização de Markdown no Second Brain**:
   - A renderização de anotações Markdown no frontend utiliza sanitização rigorosa (via DOMPurify) para impedir XSS (Cross-Site Scripting), bloqueando scripts embutidos, tags `<script>`, `<iframe>` e handlers arbitrários (`onerror`, `onload`).
8. **Segurança de Caminhos Locais**:
   - Caminhos de diretório informados para projetos de desenvolvimento são tratados como strings informativas de referência rápida, nunca sendo executados ou invocados via subprocessos arbitrários pelo backend sem consentimento explícito.
