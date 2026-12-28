# NexoOS

Aplicação local para organizar produtividade, conhecimento e trabalho de desenvolvimento. Reúne **LifeOS**, **Second Brain** e **DevPilot** em um monólito modular Java/Spring, com interface React/TypeScript, persistência PostgreSQL e várias contas locais, cada uma com os próprios dados.

## Baixar e instalar no Windows

1. Abra a [versão mais recente](https://github.com/teixeiraeduardo-dev/nexoos/releases/latest) e, em **Assets**, baixe o arquivo `NexoOS-Setup-<versão>.exe` (cerca de 210 MB).
2. Execute o arquivo e siga o assistente. Não é preciso instalar mais nada.
3. Abra o NexoOS pelo atalho, crie sua conta e guarde o código de recuperação.

Funciona no Windows 10/11 de 64 bits (testado no Windows 11). O instalador não tem assinatura digital: o Windows pode mostrar um aviso ou, com o Controle Inteligente de Aplicativos ligado, bloquear a abertura. Os arquivos `latest.yml` e `.blockmap` servem à atualização automática e não precisam ser baixados.

## Aplicativo para Windows

O NexoOS pode ser instalado no Windows 10/11 x64 como aplicativo comum, com janela própria e atalhos. O instalador já leva Java, PostgreSQL e as bibliotecas do Visual C++: quem usa não precisa instalar nada além dele.

### Gerar o instalador

Requer JDK 23 ou superior com `jlink`, Node 24 e os binários do PostgreSQL 18 (`PG_BIN` indica outra pasta). A versão principal é fixa, porque um banco criado pela 18 não abre em outra. O banco instalado não é acessado nem precisa estar ativo.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-desktop.ps1
```

Resultado: `desktop/dist/NexoOS-Setup-<versão>.exe`, com cerca de 210 MB. O comando mostra o SHA-256. `-SkipBackend` reaproveita o JAR existente e `-StageOnly` prepara os arquivos sem gerar o instalador. Os testes do serviço local rodam em `desktop` com `npm test`, depois da preparação.

### Gerar o pacote da Microsoft Store

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-desktop.ps1 -Store
```

Resultado: `desktop/dist/NexoOS-Store-<versão>.appx`, sem assinatura, porque a Store assina depois da certificação. Ele não abre com dois cliques e serve só para enviar ao Partner Center. Antes do envio, copie os três valores de **Identidade do produto** do Partner Center para `build.appx` em `desktop/package.json`: `identityName`, `publisher` e `publisherDisplayName`. Os atuais são de teste.

Diferenças para o instalador:

- As atualizações vêm da Store, e o aplicativo não consulta o GitHub.
- Os dados ficam na pasta do pacote, em `%LOCALAPPDATA%\Packages\<pacote>\LocalState\NexoOS`, e **são apagados na desinstalação**. Exporte um backup antes.
- As duas versões não compartilham dados. Para trocar, exporte um backup em uma e restaure na outra.

### Instalar e usar

1. Execute o instalador. O assistente pergunta se a instalação é só para você ou para todos os usuários; a segunda opção pede administrador. O arquivo não tem assinatura digital, então o Windows pode avisar ou, com o Controle Inteligente de Aplicativos ligado, bloquear a instalação. Confira o SHA-256 antes de prosseguir.
2. Abra o NexoOS pelo atalho e crie a conta com e-mail e senha. A primeira abertura prepara o banco e demora mais.
3. Guarde o código de recuperação mostrado depois do cadastro. Sem o envio de e-mail configurado, ele é a única forma de trocar uma senha esquecida.
4. O menu da conta, na base da barra lateral, abre **Configurações** (foto, nome, e-mail, senha, preferências, notificações, contas, dados e backup, atualizações) e **Trocar de conta**. `Ctrl+K` leva às mesmas ações.

Cada pessoa pode criar a própria conta no mesmo computador, com o nome que quiser. Com **Lembrar esta conta neste computador** marcado, a conta aparece na tela de entrada e abre com um clique, sem senha. Isso vale até ela ser removida ali ou em **Configurações › Senha e segurança**.

Os dados ficam em `%LOCALAPPDATA%\NexoOS` e permanecem depois da desinstalação. Fechar a janela encerra o servidor e o banco.

### Atualizações

A partir da versão 1.1.0, o NexoOS consulta as Releases deste repositório ao abrir. Quando há uma versão nova, ele baixa em segundo plano e avisa. Nada é instalado sem confirmação. Ao confirmar, ele salva um backup em `%LOCALAPPDATA%\NexoOS\backups`, fecha, instala e abre de novo; os três últimos backups de atualização são mantidos. Sem internet, tudo funciona normalmente.

**Configurações › Atualizações** mostra a versão instalada, procura na hora e permite desligar a consulta ao abrir. Quem usa a 1.0.0 precisa instalar a 1.1.0 manualmente uma vez.

Se o Windows não deixar o instalador abrir, o NexoOS volta na versão atual, com os dados, e explica o motivo. Como o arquivo não tem assinatura digital, isso pode acontecer com o Controle Inteligente de Aplicativos ligado; tentar de novo minutos depois pode funcionar.

### Publicar uma versão

1. Aumente `version` em `desktop/package.json` e no `package-lock.json`, e envie para a `main`.
2. Envie a tag `v` seguida da mesma versão, como `v1.1.1`. O workflow de Release testa o projeto, gera o instalador no Windows a partir do JAR testado e cria um **rascunho** com todos os arquivos.
3. Revise e publique o rascunho. Só então os aplicativos instalados passam a ver a atualização.

Para gerar o instalador sem criar uma versão, inicie o workflow **Release** à mão na aba Actions; ele fica guardado por sete dias como artefato da execução.

### Trazer dados de uma instalação anterior

O aplicativo usa um banco próprio e não importa o banco atual sozinho. Gere um arquivo com `scripts/backup.ps1` e escolha **Restaurar um backup** na primeira tela. O banco de origem não é alterado.

## Código por e-mail (opcional)

Com o envio configurado, **Esqueci minha senha** manda um código de 5 dígitos para o e-mail da conta. A troca de e-mail nas configurações usa o mesmo tipo de código. O padrão é o Gmail:

1. Ative a verificação em duas etapas na conta Google que vai enviar e crie uma [senha de app](https://myaccount.google.com/apppasswords).
2. No aplicativo Windows, crie `%LOCALAPPDATA%\NexoOS\email.json` com `{ "username": "seu.envio@gmail.com", "appPassword": "senha de app" }`. Os campos `host` e `port` são opcionais. Feche e abra o NexoOS. Um arquivo inválido é ignorado e o motivo fica em `logs\email.log`.
3. Em execução local ou Docker, defina `MAIL_USERNAME` e `MAIL_PASSWORD` no ambiente ou no `.env`.

Sem essa configuração, a redefinição continua pelo código de recuperação. O envio real pelo Gmail ainda não foi exercitado; os testes usam um carteiro simulado.

## Acesso com Google (opcional)

O botão **Entrar com o Google** só aparece quando a instalação tem credenciais próprias:

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), configure a tela de consentimento e crie um ID do cliente OAuth do tipo **App para computador**. Enquanto a tela de consentimento estiver em teste, inclua seu e-mail como usuário de teste.
2. No aplicativo Windows, baixe o JSON do cliente e salve como `%LOCALAPPDATA%\NexoOS\google-oauth.json`. O menu da conta tem **Abrir pasta de dados**. Feche e abra o NexoOS. Um arquivo inválido é ignorado e o motivo fica em `logs\google-oauth.log`.
3. Em execução local ou Docker, defina `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no ambiente ou no `.env`.

A página do Google abre no navegador do sistema e volta para o NexoOS em `127.0.0.1`. Uma conta Google ainda desconhecida cria uma conta nova. O primeiro acesso se liga a uma conta existente apenas quando o e-mail verificado é o mesmo. O fluxo foi testado contra um servidor simulado; com o Google real, depende dessas credenciais e ainda não foi exercitado.

## Início rápido com Docker — três comandos

Na raiz do repositório já obtido, com Docker Engine/Desktop e Compose v2 disponíveis, execute no PowerShell:

```powershell
$env:POSTGRES_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Senha do banco' -AsSecureString)).Password
docker compose up -d --build
docker compose ps
```

Abra **http://127.0.0.1:8080** e crie sua conta no setup. A senha acima protege o PostgreSQL; a senha da conta é definida na interface. Guarde a senha do banco para as próximas inicializações. Como alternativa à variável no terminal, o Compose aceita `POSTGRES_PASSWORD` no seu `.env` local; não há senha padrão. Nenhum arquivo `.env` foi criado ou alterado nesta preparação.

**Estado de validação:** Dockerfile/Compose foram conferidos estaticamente, mas Docker está indisponível no ambiente desta entrega. Build da imagem, setup/login e persistência em containers estão **não verificados**. Não confundir os testes locais do JAR/PostgreSQL com validação Docker.

O app publica apenas `127.0.0.1:8080`; `NEXO_HTTP_PORT` altera a porta do host. Dentro do container, Java escuta em `0.0.0.0:8080` para receber o encaminhamento. O PostgreSQL 16 fica na rede interna, sem porta no host. `depends_on: service_healthy` aguarda o healthcheck do banco. O volume `<projeto>_postgres_data` persiste após `docker compose down`; para voltar, use `docker compose up -d` com o mesmo projeto e senha. Mudar a variável de senha não altera a senha de um volume já inicializado.

O antigo Compose usava o volume fixo `nexoos_pgdata`; ele é preservado e **não é migrado/reutilizado** automaticamente. A nova configuração inicia um volume por projeto, sem alterar dados antigos. Scripts locais de backup acessam PostgreSQL via host e não se conectam automaticamente ao banco interno deste Compose; backup/restore desse volume ainda não foi validado.

Para verificar containers com dados sintéticos, execute `node scripts/test-docker.mjs`. O script usa um projeto exclusivo, senha efêmera, porta livre e configuração vazia em tmp, sem ler seu `.env`. Confere setup/login, cria tarefa, executa down/up e verifica conta/dados persistidos. Ao terminar encerra containers, preservando apenas o volume de teste identificado na saída; não remove volumes pessoais.

## JAR nas Releases

Quando o proprietário publicar uma tag `v*` no repositório GitHub, o workflow de Release executará CI (backend em PostgreSQL, frontend, E2E e persistência Docker). Somente após sucesso anexará `nexoos-backend-1.0.0.jar` e seu `.sha256` a uma Release em rascunho, que o proprietário completa e publica ([Publicar uma versão](#publicar-uma-versão)). As Actions são fixadas por SHA; apenas o job de publicação recebe `contents: write`. O nome/versão interna do JAR segue o POM, não é alterado automaticamente pela tag.

Para usar o JAR em vez do aplicativo Windows, baixe os dois arquivos na página de [Releases](https://github.com/teixeiraeduardo-dev/nexoos/releases) e compare o checksum com `Get-FileHash -Algorithm SHA256`.

O JAR já contém a interface e dispensa Node/Maven. Com Java compatível com bytecode 23 e PostgreSQL previamente provisionado, configure o ambiente e execute:

```powershell
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://127.0.0.1:5432/nexoos'
$env:SPRING_DATASOURCE_USERNAME = 'nexoos_user'
$env:SPRING_DATASOURCE_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Senha do banco' -AsSecureString)).Password
java -jar .\nexoos-backend-1.0.0.jar
```

Java direto não lê `.env`. O runtime local validado é JDK 27; Docker/CI declaram Temurin 25, ainda não exercitado neste ambiente. A opção de distribuição não torna a aplicação adequada para exposição pública na rede: ela continua pessoal e local.

## Funcionalidades validadas

- **LifeOS:** dashboard, tarefas com filtros/vínculos, projetos e objetivos com marcos, hábitos com check-in e revisão semanal.
- **Second Brain:** notas Markdown com preview sanitizado, tags, favoritos, arquivamento, vínculos com tarefas/projetos/objetivos, exportação `.md` e tarefa derivada de nota.
- **DevPilot:** projetos de código, sessões do diário, snippets monoespaçados com cópia, erros/soluções e trilhas com etapas.
- **Integração:** pesquisa global por `Ctrl+K`, incluindo diário, que abre o registro escolhido; cadastro, login, logout e troca de senha com código de recuperação. O acesso com Google é opcional e depende de credenciais próprias.

A busca usa **LIKE**, sem full-text, ranking linguístico ou garantia de equivalência de acentos. Snippets não têm realce de sintaxe. O marcador de solução verificada é informado pelo usuário, não comprova automaticamente a correção de código.

## Stack e versões

Conferidas no POM, JAR, lockfile e ferramentas locais em 19/12/2026:

| Componente | Versão/configuração |
| --- | --- |
| Java | Código/bytecode release 23; build e execução validados com Oracle JDK 27 (27+35-2325) |
| Docker / CI declarados | Node 24; Eclipse Temurin JDK/JRE 25 Alpine na imagem; JDK 25 nos runners Linux; execução não verificada |
| Maven Wrapper | 3.6.3; executar dentro de `backend` |
| Spring Boot / Security | 3.3.5 / 6.3.4 |
| Hibernate / Flyway / JDBC PostgreSQL | 6.5.3.Final / 10.10.0 / 42.7.4 |
| springdoc OpenAPI | 2.6.0 |
| PostgreSQL testado | 18.6 local; Compose declara `postgres:16-alpine`, não validado nesta entrega |
| Node.js / npm testados | 24.22.1 / 11.19.1 |
| React / TypeScript / Vite | 19.3.1 / 5.9.3 / 5.4.21 |
| Vitest / Testing Library React / Playwright | 2.1.9 / 16.3.3 / 1.64.1 |
| Tailwind CSS / UI SDK (core e react) | 4.3.5 / 0.1.0-beta.13 |
| Marked / DOMPurify / Lucide React | 18.1.2 / 3.4.17 / 0.460.0 |

Use `npm ci` para respeitar `frontend/package-lock.json`; dependências Java seguem o POM/BOM do Spring Boot. Flyway avisa que PostgreSQL 18.6 está além de sua faixa testada; migrações e testes passaram. Maven/JDK emitem avisos de acesso nativo/APIs depreciadas. Não houve atualização da stack nem validação de todas as combinações de versões.

## Arquitetura resumida

O JAR serve SPA e API na mesma origem. Controllers recebem DTOs, serviços executam regras/transações e repositórios JPA acessam PostgreSQL. Flyway aplica V1–V7; Hibernate usa `validate`. O frontend organiza features e centraliza HTTP/CSRF/sessão em `src/lib/api.ts`.

A modularidade é por pacotes em um processo e banco, sem microsserviços ou isolamento entre contas. Detalhes em [ARCHITECTURE](docs/ARCHITECTURE.md) e [DATABASE](docs/DATABASE.md).

## Instalação e execução no Windows

Pré-requisitos: Git, PowerShell, JDK capaz de compilar release 23 (ambiente validado acima), Node/npm para build e PostgreSQL ativo. O primeiro build baixa dependências; o JAR pronto precisa apenas de Java compatível e PostgreSQL.

1. Obtenha o repositório e abra um terminal na raiz.
2. Provisione um banco vazio e um usuário proprietário, com senha própria. Nomes padrão: `nexoos` e `nexoos_user`. Os scripts de início não criam banco/usuário.
3. Se não existir configuração local, copie manualmente `.env.example` para `.env`, sem sobrescrever um arquivo existente. Preencha `POSTGRES_PASSWORD` e confira host/porta/banco/usuário.
4. Construa e inicie interface e API com um comando:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1 -Build -SkipTests
```

Abra **http://127.0.0.1:8080** e crie a conta. Outras contas podem ser criadas depois; um e-mail repetido é recusado.

`-SkipTests` separa a inicialização com suas credenciais dos testes: valide com a bateria isolada abaixo. Sem essa opção, o build roda a suíte Maven; variáveis `SPRING_DATASOURCE_*` herdadas podem substituir o H2. Não execute testes Maven diretos com credenciais de banco pessoal no ambiente.

```powershell
# Somente gerar a distribuição
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -SkipTests
# Iniciar o JAR já gerado
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1
```

Artefato: `backend/target/nexoos-backend-1.0.0.jar`. Build executa `clean package -Pbundle`, instala frontend com `npm ci` e inclui assets em `BOOT-INF/classes/static`. OpenAPI: `/api/v3/api-docs`; Swagger: `/api/swagger-ui.html`.

### Configuração do .env

| Variável | Padrão / efeito |
| --- | --- |
| `POSTGRES_HOST`, `POSTGRES_PORT` | `127.0.0.1`, `5432` |
| `POSTGRES_DB`, `POSTGRES_USER` | `nexoos`, `nexoos_user` |
| `POSTGRES_PASSWORD` | Obrigatória nos scripts; sem senha padrão |
| `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` | Substituem os valores correspondentes de PostgreSQL |
| `SERVER_ADDRESS`, `SERVER_PORT` | `127.0.0.1`, `8080` |
| `SESSION_TIMEOUT`, `COOKIE_SECURE` | `1440m`, `false` para HTTP local |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Vazias; habilitam o acesso com Google quando preenchidas |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Vazias; habilitam o código por e-mail (Gmail, senha de app) |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM` | `smtp.gmail.com`, `587`; remetente igual a `MAIL_USERNAME` |
| `PG_BIN` | Pasta opcional dos executáveis PostgreSQL para scripts de banco/testes |

Scripts locais carregam `.env`; ambiente tem precedência por variável. O parser aceita valores literais e remove aspas externas, sem interpolação ou comentários na mesma linha. Java iniciado diretamente não carrega esse arquivo. Nunca versione credenciais.

Compose agora sobe app + PostgreSQL **16-alpine**, sem publicar o banco no host; veja o início rápido acima. Os testes locais de `scripts/verify.ps1` continuam usando binários PostgreSQL isolados, sem Docker. Os workflows Linux declaram testes em containers, ainda não executados no GitHub.

### Desenvolvimento

Na raiz: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-backend.ps1`.

Em outro terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite em `http://127.0.0.1:5173` encaminha `/api` a `127.0.0.1:8080`; `NEXO_API_TARGET` no ambiente do Vite altera esse destino.

## Testes e evidências

Bateria completa na raiz, sem ler o `.env` pessoal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1
```

Validação registrada em 21/12/2026: **49 testes backend**, **35 frontend**, **8 cenários E2E no Edge**, builds, sete migrações em PostgreSQL vazio, Hibernate validate, configuração e backup/restore isolados. Contagens não são porcentagem de cobertura nem garantia de todos os caminhos possíveis.

| Escopo | Comando |
| --- | --- |
| Backend em PostgreSQL real | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1` |
| PostgreSQL, restore e build completo | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1 -VerifyBackupRestore -Bundle` |
| Navegador contra JAR e banco novo | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e.ps1` |
| Backend H2, em backend e sem credenciais pessoais no ambiente | `.\mvnw.cmd test` |
| Testes unitários/componentes frontend, em frontend | `npm test` |
| Build frontend, em frontend | `npm run build` |

Backend é majoritariamente integração Spring/MockMvc. H2 gera schema e desabilita Flyway; não substitui PostgreSQL. Scripts isolados usam SCRAM, senha efêmera, porta livre, pasta exclusiva em `tmp` e conferência do servidor/banco vazio; removem somente seu cluster. Exigem `initdb`, `pg_ctl`, `createdb`, `psql`, `pg_isready` e `pg_dump` para backup.

Playwright é dependência local. O script prefere Edge instalado; Chromium alternativo instala em `tmp/playwright-browsers`. Os sete cenários cobrem acesso, recuperação de senha, formulários, LifeOS, Second Brain, DevPilot e pesquisa. [Detalhes E2E](docs/E2E.md). Logs/relatórios em `tmp` e `backend/target/surefire-reports` são ignorados pelo Git.

## Backup e restore

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup.ps1
# Substitua pelo caminho de um arquivo realmente gerado:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/restore.ps1 -BackupFile "backups/SEU_ARQUIVO.sql"
```

Backup gera **SQL simples sem compressão/criptografia**, sem proprietários/privilégios. Só renomeia `.sql.partial` para `.sql` após sucesso. Não há agendamento, rotação ou envio remoto.

Configure explicitamente outro banco vazio antes de restaurar e confira a confirmação de host/porta/nome. O script **não verifica banco vazio**, não cria banco nem limpa tabelas. Usa `psql -X`, `ON_ERROR_STOP` e transação única. SQL não confiável não deve ser executado. O ensaio isolado de 21/12/2026 comparou 21 tabelas (incluindo histórico Flyway), 12 linhas e 20 sequências, além de rollback por erro. O backup leva o banco inteiro, com todas as contas. [Procedimento](docs/DATABASE.md).

## Segurança e privacidade

A [política de privacidade](PRIVACIDADE.md) resume o que o aplicativo guarda e quando usa a internet.

Várias contas com dados separados, BCrypt custo 12, rotação de sessão, cookie de sessão HttpOnly/SameSite=Lax e CSRF nas escritas. Markdown é sanitizado com DOMPurify. O backend usa loopback por padrão, mas o endereço é configurável; PostgreSQL instalado deve ser configurado pelo usuário.

Dados ficam no PostgreSQL escolhido. Não há sincronização de nuvem, telemetria ou envio de dados das contas; URLs/caminhos de projetos são metadados.

O aplicativo Windows consulta o GitHub ao abrir para saber se há versão nova. Nenhum dado das contas nem identificador do computador é enviado; como em qualquer site, o GitHub recebe o endereço IP. A consulta pode ser desligada em **Configurações › Atualizações**; depois disso, ela só acontece ao clicar em **Procurar atualizações**. A execução local e em Docker não faz essa consulta.

Instalação baixa dependências; links/imagens externos nas notas podem gerar requisições do navegador. Banco, backups e logs não são criptografados pela aplicação. A senha esquecida é trocada com o código por e-mail (5 tentativas, 15 minutos) ou com o código de recuperação. Contas lembradas entram sem senha naquele computador. Não há MFA nem limitação de tentativas de login. [Controles e limites](docs/SECURITY.md).

## Estrutura

```text
backend/                 Java/Spring, testes e POM
  src/main/java/com/nexoos/   Pacotes de domínio, common e config
  src/main/resources/db/migration/   V1–V7
frontend/                React/TypeScript, lockfile e Vite
  src/{features,components,context,lib,styles,types}
  e2e/                   Playwright
desktop/                 Aplicativo Windows (Electron) e instalador
scripts/                 Build, início, banco e validação isolada
docs/                    Arquitetura, banco, segurança, E2E e checkpoints
docker-compose.yml       App + PostgreSQL 16 interno e volume por projeto
Dockerfile               Build frontend/JAR e runtime JRE sem privilégios
.github/workflows/       CI de push/PR e Release por tag v*
LICENSE                  Licença MIT do projeto
.env.example             Modelo sem senha
```

## Decisões técnicas e portfólio

- Monólito modular reduz processos de operação local; fronteiras entre domínios são convenções de código.
- DTOs e serviços transacionais separam HTTP de entidades; Flyway versiona o schema e Hibernate confere compatibilidade.
- Sessão no servidor e frontend no JAR simplificam distribuição na mesma origem.
- PostgreSQL descartável detecta diferenças que H2 não reproduz; E2E exercita o artefato empacotado.
- LIKE atende ao uso pessoal atual; grandes volumes exigiriam paginação/limites no banco e reavaliação da busca.

**Screenshots sugeridos:** após funcionalidades, inserir capturas reais de dashboard, nota com preview e trilha DevPilot usando dados descartáveis. A inspeção P07 deixou capturas locais em `tmp/validation-*/p07-*.png`, não publicadas/versionadas. Nenhuma imagem foi criada ou inventada nesta entrega.

## Limitações

Pesquisa carrega correspondências antes de limitar a 25 por categoria; consulta até 200 caracteres e resumo até 143. Notas arquivadas ficam fora da busca global. Registros abrem por estado React, sem URL compartilhável. Sequências de hábitos contam dias consecutivos, inclusive nos semanais; taxa semanal respeita DAILY=7, WEEKLY=1 e CUSTOM=1..7.

E2E validado no Edge desktop; Chromium alternativo e suíte mobile/multibrowser não executados. Inspeção responsiva P07 não certifica acessibilidade integral. Contas compartilhando dados, nuvem, sincronização, atualização de dependências, auditoria integral de segurança e publicação estão fora do escopo.

A auditoria de 06/11 encontrou seis pacotes sinalizados pelo npm (três moderados, um alto e dois críticos, em ferramentas de desenvolvimento/teste). Eles não foram atualizados nesta preparação; a explorabilidade no JAR não foi demonstrada. Senhas padrão antigas permanecem no histórico Git, embora removidas dos arquivos atuais em `3018e5a`; seu eventual uso real não foi verificado. Avaliar dependências e reutilização dessas credenciais antes de decidir a publicação. Nenhum segredo foi adicionado, e o histórico não foi reescrito.

Docker real, JRE 25, PostgreSQL 16, Chromium no runner e execução/publicação das Actions permanecem não verificados. A imagem final contém somente JRE/JAR, mas seu tamanho e segurança não foram medidos/auditados. Tags de imagens acompanham atualizações; não há promessa de build idêntico byte a byte.

## Licença

Código do projeto sob [MIT](LICENSE). Dependências e Maven Wrapper mantêm suas próprias licenças; a licença do projeto não as substitui. Componentes copiados para o repositório estão em [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

[ROADMAP](docs/ROADMAP.md), [plano](docs/PLANO_DE_FINALIZACAO.md) e [checkpoint](docs/ESTADO_ATUAL.md). Merge na `main` e publicação no GitHub dependem de decisão do proprietário.
