# Segurança e privacidade

## Modelo de uso

Uma conta em uma máquina local. Backend padrão 127.0.0.1:8080, configurável por SERVER_ADDRESS/SERVER_PORT. A escuta/autenticação do PostgreSQL instalado é responsabilidade do usuário; Compose publica porta em loopback.

No novo Compose, somente HTTP do app é publicado em loopback; banco permanece na rede interna. Java escuta em 0.0.0.0 dentro do container, executado como UID 10001. Senha do banco é obrigatória em variável/.env, sem valor padrão. `.dockerignore` permite somente fontes/configuração de build. Docker real e segurança das imagens ainda não foram verificados.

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

## Aplicativo Windows

- Servidor e banco escutam somente em 127.0.0.1. O PostgreSQL usa senha aleatória por instalação, protegida pelo DPAPI do usuário do Windows.
- A janela usa `contextIsolation` e `sandbox`, sem Node na página. Links externos abrem no navegador padrão e a ponte confere a origem de cada chamada.
- Dados em `%LOCALAPPDATA%\NexoOS` não são criptografados. Backups exportados contêm dados e hash de senha.
- Restaurar executa SQL. Use somente arquivos gerados por você.
- O instalador não tem assinatura digital e não há atualização automática.

## Dados, configuração e logs

Domínio persiste no PostgreSQL configurado; edições não salvas na interface podem se perder. Sem sincronização de nuvem/integração GitHub. Fontes são locais. Instalação baixa dependências; conteúdo/links externos fornecidos pelo usuário podem acessar a rede.

.env, banco, backups e relatórios não devem ser versionados. Scripts leem valores literais sem eval/interpolação, com precedência do ambiente. Backup/restore compartilham configuração, sem senha padrão. Testes isolados geram credenciais por execução.

Banco, SQL de backup e logs não são criptografados pela aplicação. Dumps contêm dados e hashes de senha. Logs de autenticação incluem nomes de usuário; não tratá-los como públicos. Erros inesperados são registrados no servidor e retornam mensagem genérica ao cliente.

Traces/screenshots E2E podem conter dados e credenciais **descartáveis** dos testes; ficam ignorados em tmp. Não publicar capturas pessoais ou logs sem revisão.

## Limites

Sem MFA, rate limiting de login, recuperação/troca de senha por fluxo dedicado, criptografia em repouso, sincronização segura ou hardening de hospedagem pública. Não houve teste de intrusão nem auditoria das dependências Java; o resultado npm posterior está registrado abaixo. Revisão dos arquivos atuais não encontrou segredos; não equivale a auditoria integral de histórico/vulnerabilidades. [Versões reais](../README.md#stack-e-versões).

Restore confirma destino e usa transação única, mas não confere banco vazio nem torna SQL não confiável seguro. Ensaios nunca devem usar banco pessoal. [Procedimento](DATABASE.md).

Auditoria independente posterior à entrega: npm audit sinalizou seis pacotes de desenvolvimento/teste (três moderados, um alto, dois críticos); não houve atualização ou prova de exploração do JAR. O histórico contém senhas padrão antigas em configurações/exemplo e senhas de testes, removidas dos arquivos atuais em 3018e5a. Validade/reutilização dessas credenciais não foi verificada; tratá-las como expostas caso tenham sido utilizadas. Não houve reescrita de histórico.

Os workflows novos têm leitura por padrão e Actions fixadas por SHA. Apenas o job de Release tem contents:write; usa GITHUB_TOKEN temporário, sem PAT embutido. Publicar uma tag v* acionará publicação automática após testes. Nenhuma tag/push/Release foi feita nesta preparação, e a execução remota ainda não foi validada.

## Validação

scripts/verify.ps1 executa 39 testes backend em PostgreSQL, 29 frontend e cinco E2E no Edge, além de build/restore isolado. Há cobertura de CSRF, setup único/concorrência, senha, rotação de sessão, login/logout e API protegida; não é certificação de segurança. [Evidências](ESTADO_ATUAL.md) e [E2E](E2E.md).
