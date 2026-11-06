# Segurança e privacidade

## Modelo de uso

Uma conta em uma máquina local. Backend padrão 127.0.0.1:8080, configurável por SERVER_ADDRESS/SERVER_PORT. A escuta/autenticação do PostgreSQL instalado é responsabilidade do usuário; Compose publica porta em loopback.

Não há isolamento entre contas, hospedagem pública validada ou proteção contra alguém com acesso ao sistema operacional/banco. Exposição na rede não faz parte do escopo validado.

## Controles implementados

- Spring Security 6.3.4 e BCrypt **custo 12**; Argon2 não implementado.
- Setup aceita o primeiro usuário, recusa novos enquanto existir conta e V5 garante conta única, inclusive contra concorrência. Não é bloqueio independente do estado do banco.
- Senha de setup: mínimo oito caracteres, máximo 72 bytes UTF-8 para BCrypt e limite declarativo de 100 caracteres. Sem senha inicial/padrão.
- Rotação do ID da sessão no setup/login; logout invalida sessão e remove cookies de sessão/CSRF. Sessões ficam em memória e se perdem ao reiniciar o processo.
- NEXOOS_SESSION: HttpOnly, SameSite=Lax, max-age de 86400 s. Timeout padrão 1440m. COOKIE_SECURE=false atende HTTP local; não configura TLS.
- CSRF nas escritas, incluindo autenticação. XSRF-TOKEN é deliberadamente legível por JavaScript e enviado no header X-XSRF-TOKEN; não é o cookie de sessão.
- /api/** exige autenticação, exceto status/setup/login/logout e documentação Swagger/OpenAPI. Setup público continua sujeito a CSRF e conta única.
- CORS lista localhost/127.0.0.1 nas portas 5173, 4173 e 8080 com credenciais. Distribuição usa uma origem.
- Markdown passa por Marked 18.1.2 e DOMPurify 3.4.17. Sanitização reduz XSS, mas não bloqueia necessariamente imagens/links externos.
- Caminhos locais/URLs de projetos são metadados; backend não executa snippets.

## Dados, configuração e logs

Domínio persiste no PostgreSQL configurado; edições não salvas na interface podem se perder. Sem sincronização de nuvem/integração GitHub. Fontes são locais. Instalação baixa dependências; conteúdo/links externos fornecidos pelo usuário podem acessar a rede.

.env, banco, backups e relatórios não devem ser versionados. Scripts leem valores literais sem eval/interpolação, com precedência do ambiente. Backup/restore compartilham configuração, sem senha padrão. Testes isolados geram credenciais por execução.

Banco, SQL de backup e logs não são criptografados pela aplicação. Dumps contêm dados e hashes de senha. Logs de autenticação incluem nomes de usuário; não tratá-los como públicos. Erros inesperados são registrados no servidor e retornam mensagem genérica ao cliente.

Traces/screenshots E2E podem conter dados e credenciais **descartáveis** dos testes; ficam ignorados em tmp. Não publicar capturas pessoais ou logs sem revisão.

## Limites

Sem MFA, rate limiting de login, recuperação/troca de senha por fluxo dedicado, criptografia em repouso, sincronização segura ou hardening de hospedagem pública. Não houve teste de intrusão ou auditoria de dependências. Revisão dos arquivos atuais não encontrou segredos; não equivale a auditoria integral de histórico/vulnerabilidades. [Versões reais](../README.md#stack-e-versões).

Restore confirma destino e usa transação única, mas não confere banco vazio nem torna SQL não confiável seguro. Ensaios nunca devem usar banco pessoal. [Procedimento](DATABASE.md).

## Validação

scripts/verify.ps1 executa 38 testes backend em PostgreSQL, 27 frontend e cinco E2E no Edge, além de build/restore isolado. Há cobertura de CSRF, setup único/concorrência, senha, rotação de sessão, login/logout e API protegida; não é certificação de segurança. [Evidências](ESTADO_ATUAL.md) e [E2E](E2E.md).
