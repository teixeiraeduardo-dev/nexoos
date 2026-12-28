# Segurança e privacidade

## Modelo de uso

Várias contas em uma máquina local, cada uma com os próprios dados. Backend padrão 127.0.0.1:8080, configurável por SERVER_ADDRESS/SERVER_PORT. A escuta/autenticação do PostgreSQL instalado é responsabilidade do usuário; Compose publica porta em loopback.

No novo Compose, somente HTTP do app é publicado em loopback; banco permanece na rede interna. Java escuta em 0.0.0.0 dentro do container, executado como UID 10001. Senha do banco é obrigatória em variável/.env, sem valor padrão. `.dockerignore` permite somente fontes/configuração de build. Docker real e segurança das imagens ainda não foram verificados.

Não há hospedagem pública validada ou proteção contra alguém com acesso ao sistema operacional/banco. Exposição na rede não faz parte do escopo validado.

## Controles implementados

- Spring Security 6.3.4 e BCrypt **custo 12**; Argon2 não implementado.
- Cadastro (`/api/auth/register`, também aceito em `/setup`) cria quantas contas forem pedidas. O e-mail é único: repetido, recebe 400, inclusive em cadastros simultâneos, por conta da restrição no banco.
- Isolamento por conta (V7): as 17 tabelas de domínio têm `owner_id`, ligado à conta com exclusão em cascata. O Hibernate filtra toda consulta pela conta da sessão (`@TenantId`). As buscas por ID também passam por esse filtro (`OwnedRepository`), porque `findById` do Hibernate o ignora. Abrir, alterar ou excluir um registro de outra conta responde 404. A proteção vale para o acesso pela API; quem tem acesso direto ao banco vê tudo.
- Contas lembradas: o cookie `NEXOOS_ACCOUNT_<id>` (HttpOnly, SameSite=Lax, caminho `/api/auth`, 180 dias) leva um token aleatório. O banco guarda só o SHA-256, e o token muda a cada uso. Quem copiar o cookie entra na conta sem senha naquele navegador. Por isso a opção existe por conta e pode ser desligada em "Senha e segurança". Trocar ou redefinir a senha apaga todos os tokens da conta.
- Códigos por e-mail (redefinição de senha e troca de e-mail): 5 dígitos aleatórios, guardados só em hash BCrypt. Valem 15 minutos e aceitam 5 tentativas, com reenvio após 60 s. Pedir um código para um e-mail sem conta responde igual a um e-mail com conta. Cinco dígitos são um código curto: o limite de tentativas é o que o protege.
- E-mail sai por SMTP (padrão Gmail com STARTTLS, porta 587) com senha de app em `MAIL_PASSWORD` ou em `email.json`, na pasta de dados do aplicativo. Sem essa configuração, a redefinição usa só o código de recuperação.
- Excluir a conta exige a senha atual e apaga os dados dela em cascata.
- Senha de setup: mínimo oito caracteres, máximo 72 bytes UTF-8 para BCrypt e limite declarativo de 100 caracteres. Sem senha inicial/padrão.
- Código de recuperação de 100 bits, mostrado uma vez no cadastro; o banco guarda só o hash BCrypt. Usá-lo troca a senha, invalida o código e gera outro. Gerar um novo código exige sessão e, quando houver, a senha atual.
- Google opcional por Authorization Code com PKCE, `state` e `nonce`, no navegador do sistema, com retorno em 127.0.0.1. A tentativa vale dez minutos e uma vez, e só a sessão que a iniciou recebe o acesso. O token vem do Google por TLS; emissor, destinatário, validade, `nonce` e e-mail verificado são conferidos. O NexoOS não guarda tokens do Google.
- Um primeiro acesso com Google é ligado à conta existente apenas quando o e-mail verificado é o mesmo. Depois disso, vale o identificador da conta Google.
- Rotação do ID da sessão no cadastro/login/recuperação e na entrada por conta salva; logout invalida sessão e remove cookies de sessão/CSRF. Sessões ficam em memória e se perdem ao reiniciar o processo.
- NEXOOS_SESSION: HttpOnly, SameSite=Lax, max-age de 86400 s. Timeout padrão 1440m. COOKIE_SECURE=false atende HTTP local; não configura TLS.
- CSRF nas escritas, incluindo autenticação. XSRF-TOKEN é deliberadamente legível por JavaScript e enviado no header X-XSRF-TOKEN; não é o cookie de sessão.
- /api/** exige autenticação, exceto status/cadastro/login/logout, recuperação, redefinição por código, listagem e entrada de contas salvas, início/conclusão/retorno do Google e documentação Swagger/OpenAPI. Os acessos públicos continuam sujeitos a CSRF.
- CORS lista localhost/127.0.0.1 nas portas 5173, 4173 e 8080 com credenciais. Distribuição usa uma origem.
- Markdown passa por Marked 18.1.2 e DOMPurify 3.4.17. Sanitização reduz XSS, mas não bloqueia necessariamente imagens/links externos.
- Caminhos locais/URLs de projetos são metadados; backend não executa snippets.

## Aplicativo Windows

- Servidor e banco escutam somente em 127.0.0.1. O PostgreSQL usa senha aleatória por instalação, protegida pelo DPAPI do usuário do Windows.
- A janela usa `contextIsolation` e `sandbox`, sem Node na página. Links externos abrem no navegador padrão e a ponte confere a origem de cada chamada.
- Dados em `%LOCALAPPDATA%\NexoOS` não são criptografados. Backups exportados contêm dados e hash de senha.
- Na versão da Microsoft Store, os dados ficam na pasta do pacote (`LocalState\NexoOS`) e são apagados na desinstalação. O `electron-updater` não é carregado: a Store assina e atualiza.
- Restaurar executa SQL. Use somente arquivos gerados por você.
- `email.json`, se existir, guarda a senha de app do Gmail sem criptografia, na pasta de dados. Erros de leitura vão para `logs/email.log`.
- `google-oauth.json`, se existir, fica na pasta de dados sem criptografia. Para apps instalados, o Google não trata esse segredo como confidencial. Não o versione.
- O instalador não tem assinatura digital. O Windows pode avisar ou bloquear, inclusive numa atualização.
- Ao abrir, o aplicativo consulta as Releases do repositório no GitHub por HTTPS. Não envia dados das contas; o GitHub recebe o endereço IP. O identificador por instalação que o `electron-updater` mandaria é substituído por um valor fixo. A consulta pode ser desligada em Configurações › Atualizações.
- O arquivo baixado só é aceito se o SHA-512 bater com o `latest.yml` da mesma Release. Isso protege contra download corrompido, não contra quem controla o repositório: sem assinatura, **a conta do GitHub é o que garante as atualizações**.
- Nada é instalado sem confirmação. O backup feito antes de atualizar fica sem criptografia em `%LOCALAPPDATA%\NexoOS\backups`; os três últimos são mantidos.

## Dados, configuração e logs

Domínio persiste no PostgreSQL configurado; edições não salvas na interface podem se perder. Sem sincronização de nuvem; o único acesso do aplicativo ao GitHub é a consulta de versões. Fontes são locais. Instalação baixa dependências; conteúdo/links externos fornecidos pelo usuário podem acessar a rede.

.env, banco, backups e relatórios não devem ser versionados. Scripts leem valores literais sem eval/interpolação, com precedência do ambiente. Backup/restore compartilham configuração, sem senha padrão. Testes isolados geram credenciais por execução.

Banco, SQL de backup e logs não são criptografados pela aplicação. Dumps contêm dados e hashes de senha. Logs de autenticação incluem nomes de usuário; não tratá-los como públicos. Erros inesperados são registrados no servidor e retornam mensagem genérica ao cliente.

Traces/screenshots E2E podem conter dados e credenciais **descartáveis** dos testes; ficam ignorados em tmp. Não publicar capturas pessoais ou logs sem revisão.

## Limites

Sem MFA, rate limiting de login ou da recuperação, recuperação por e-mail, criptografia em repouso, sincronização segura ou hardening de hospedagem pública. Não houve teste de intrusão nem auditoria das dependências Java; o resultado npm posterior está registrado abaixo. Revisão dos arquivos atuais não encontrou segredos; não equivale a auditoria integral de histórico/vulnerabilidades. [Versões reais](../README.md#stack-e-versões).

Restore confirma destino e usa transação única, mas não confere banco vazio nem torna SQL não confiável seguro. Ensaios nunca devem usar banco pessoal. [Procedimento](DATABASE.md).

Auditoria independente posterior à entrega: npm audit sinalizou seis pacotes de desenvolvimento/teste (três moderados, um alto, dois críticos); não houve atualização ou prova de exploração do JAR. O histórico contém senhas padrão antigas em configurações/exemplo e senhas de testes, removidas dos arquivos atuais em 3018e5a. Validade/reutilização dessas credenciais não foi verificada; tratá-las como expostas caso tenham sido utilizadas. Não houve reescrita de histórico.

Os workflows novos têm leitura por padrão e Actions fixadas por SHA. Apenas o job de Release tem contents:write; usa GITHUB_TOKEN temporário, sem PAT embutido. Uma tag v* cria a Release em rascunho após os testes; a publicação é manual. Nenhuma tag/push/Release foi feita nesta preparação, e a execução remota ainda não foi validada.

## Validação

scripts/verify.ps1 executa 49 testes backend em PostgreSQL, 35 frontend e oito E2E no Edge, além de build/restore isolado. Há cobertura de CSRF, cadastro de várias contas e e-mail repetido sob concorrência, isolamento de dados entre contas, contas salvas, códigos por e-mail, senha, rotação de sessão, login/logout, recuperação, Google contra servidor simulado e API protegida; não é certificação de segurança. [Evidências](ESTADO_ATUAL.md) e [E2E](E2E.md).
