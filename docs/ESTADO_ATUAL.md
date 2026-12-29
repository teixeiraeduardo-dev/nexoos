# Estado atual — finalização

Atualizado em 29/12/2026. Branch `dev/finalizacao`.

## Abertura da versão da Store em 29/12/2026

- **Defeito:** a 1.1.1 instalada pela Store não abria ("initdb.exe falhou: Acesso negado"). O `initdb` executa o `postgres.exe` sem acesso ao pacote, e o Windows nega a execução em `WindowsApps`.
- **Correção (1.1.2):** só na versão da Store, `services.js` copia `pgsql` (73 MB) para `pgsql-<versão>` na pasta de dados e executa o banco dali. Uma cópia interrompida é refeita, e as de versões anteriores são removidas. O instalador não muda.
- **Evidência:** com a identidade do pacote 1.1.1 instalado, via `Invoke-CommandInDesktopPackage`, e dados descartáveis, o código anterior repetiu o erro e o novo criou o banco, iniciou o servidor, salvou backup e reabriu. Os 22 testes de `desktop` passaram. `NexoOS-Store-1.1.2.appx` (260 MB, SHA-256 iniciado em FB5E9E89) contém a correção.
- **Não verificado:** a janela da 1.1.2 instalada pela Store e a atualização de 1.1.1 para 1.1.2.
- **Partner Center:** com a confirmação do proprietário, o envio 2 (só o pacote 1.1.2 mudou) foi mandado para certificação em 29/12/2026. Aprovado e disponível na Store no mesmo dia. Falta conferir a abertura pela Store e a atualização da 1.1.1.
- **GitHub:** a pedido do proprietário, a `main` recebeu a correção e a [Release 1.1.2](https://github.com/version: 1.1.2
files:
  - url: NexoOS-Setup-1.1.2.exe
    sha512: RQcNaM+lzAye6BPb0h6+GKttmpOs7ey2APL+4jIiwL12vr9nlVPSvM/ZSU4G8ou1sx77v2gJPYnHITJ7nh1+bw==
    size: 222139245
path: NexoOS-Setup-1.1.2.exe
sha512: RQcNaM+lzAye6BPb0h6+GKttmpOs7ey2APL+4jIiwL12vr9nlVPSvM/ZSU4G8ou1sx77v2gJPYnHITJ7nh1+bw==
releaseDate: '2026-12-29T17:37:37.986Z'
/releases/tag/v1.1.2) foi publicada em 29/12/2026. A execução 52575682280 passou, com 22 testes de `desktop` no pacote; o instalador (SHA-256 iniciado em CA531C2E) confere com o `latest.yml`. **Não verificado:** instalar esse arquivo e atualizar da 1.1.0 por essa Release.
## Pacote da Microsoft Store em 28/12/2026

- **Identidade definitiva:** o proprietário reservou o nome e informou a identidade do produto (`NexoOS.NexoOS`), já em `desktop/package.json`. O pacote foi gerado de novo (SHA-256 iniciado em 2F02D9C3), com o manifesto conferido e 21 testes de `desktop` aprovados. Os itens abaixo sobre identidade de teste, conta e reserva do nome estão resolvidos. Falta o envio ao Partner Center.
- **Partner Center em 28/12/2026:** envio 1 do produto `9NSNSNK1555V` preenchido e salvo, com as seis seções como "Completo": preço gratuito em todos os mercados, público e detectável na busca (alterado a pedido do proprietário, que cancelou a primeira certificação e reenviou no mesmo dia); produtividade; classificação etária; pacote 1.1.1 validado; listagem pt-BR com quatro capturas de dados fictícios; justificativa de `runFullTrust`. Com a confirmação do proprietário, foi **enviado para certificação** no mesmo dia (status "Em certificação"; a Microsoft informa até três dias úteis). A publicação é automática após a aprovação.
- **Pedido:** preparar o pacote da Store, desligar o atualizador nele e redigir a política de privacidade; depois, enviar ao GitHub. Nenhuma tag, Release ou submissão à Store foi feita.
- **Entrega:** `build-desktop.ps1 -Store` gera `NexoOS-Store-<versão>.appx`, sem assinatura. Nele, o `electron-updater` não é carregado e **Configurações** informa que a Store cuida das atualizações. Política em `PRIVACIDADE.md`.
- **Dados:** a versão da Store usa `LocalState\NexoOS`, na pasta do pacote. Em `%LOCALAPPDATA%\NexoOS`, o Windows desviaria só os arquivos novos e alteraria os existentes no lugar, dividindo o banco de quem também usa o instalador. Desinstalar apaga os dados; **Dados e backup** avisa.
- **Evidência:** 21 testes de `desktop` com os arquivos do pacote e 52 do frontend. `NexoOS-Store-1.1.1.appx` (260 MB, SHA-256 iniciado em 25BD3D0D) está íntegro, leva o JAR novo e não contém credenciais, bancos nem registros.
- **Não verificado:** o aplicativo instalado como pacote. Este computador está com o Controle Inteligente de Aplicativos ligado e sem o modo de desenvolvedor. Falta conferir a criação do banco dentro do pacote, a atualização entre versões e a desinstalação. O Windows App Certification Kit também não foi executado.
- **Pendências do proprietário:** criar a conta no Partner Center, reservar o nome e copiar a identidade do produto para `build.appx` em `desktop/package.json` (a atual é de teste); justificar `runFullTrust` no envio.

## Instalador gerado no GitHub e fundos próprios em 23/12/2026

- **Pedido:** preparar o projeto para a assinatura gratuita da SignPath, que exige instalador gerado a partir do código e só componentes de código aberto. A 1.1.0 está publicada; a 1.1.1 ainda não.
- **Fundos:** `CodeRain` (DevPilot) e `Mist` (entrada) substituem `Matrix` e `Fog`, do shadcn.io. Escritos do zero sobre `gl.ts`; mesma fluidez neste computador (55 a 60 quadros por segundo).
- **Release:** o workflow gera o instalador em `windows-2025` com o JAR testado e o PostgreSQL 18.6 oficial, conferido por SHA-256, e roda os testes de `desktop` no pacote. `build-desktop.ps1` recusa outra versão principal do PostgreSQL, porque o runner traz a 17 e ela não abriria os bancos existentes.
- **Licenças:** `THIRD_PARTY_NOTICES.md` traz o aviso MIT do kit Liquid Glass, que faltava.
- **Evidência local:** 16 testes de `desktop` com o pacote oficial do PostgreSQL e 51 do frontend.
- **Instalador do GitHub:** a execução 51399084103, no commit `580c5c8`, gerou o `NexoOS-Setup-1.1.1.exe` (SHA-256 `8246505D…0C22FF`), e os 16 testes de `desktop` passaram lá no pacote. A primeira tentativa parou no Docker porque o Maven Central respondeu 429 (excesso de acessos); repetir bastou. O arquivo baixado confere com o SHA-512 e o tamanho do `latest.yml` e contém o PostgreSQL 18.6 e os avisos de licença.
- **Não verificado:** a janela desse pacote. O Controle Inteligente de Aplicativos deste computador bloqueou o executável sem assinatura, e o bloqueio não foi contornado.

## Publicação no GitHub em 23/12/2026

- **Pedido:** o proprietário autorizou excluir o repositório antigo e criar outro, público, com o mesmo nome, o aplicativo final e o instalador. O novo começa num único commit, com o e-mail oculto do GitHub. O histórico anterior ficou só no computador do proprietário, nos ramos `historico/*` (não enviar), e numa cópia fora do projeto.
- **Defeito achado pela CI:** sem placa de vídeo, o vidro e os fundos eram desenhados pelo processador. No cadastro, com o processador limitado a um terço, a tela caía para 2,5 quadros por segundo e um clique levava 5,7 s. `lib/graphics.ts` agora recusa WebGL por software: os componentes usam o visual simples, e só caixas e chaves mantêm o desenho em canvas. O mesmo clique leva 0,2 s. Com placa de vídeo nada muda.
- **Evidência:** a CI passou inteira no GitHub, com PostgreSQL, 51 testes do frontend, 8 E2E e persistência em Docker.
- **Instalador:** `NexoOS-Setup-1.1.0.exe` (212 MB, SHA-256 iniciado em EE069194, sem assinatura). Substitui o descrito na seção seguinte.

## Atualizações pelo GitHub em 23/12/2026

- **Pedido:** o proprietário escolheu a atualização com download em segundo plano e aviso, e pediu a declaração de privacidade. A verificação em duas etapas da conta GitHub ficou para depois.
- **Entrega (versão 1.1.0):** consulta às Releases ao abrir, download em segundo plano, aviso, backup antes de instalar e reabertura. **Configurações › Atualizações** mostra a versão, procura na hora e desliga a consulta. O workflow de Release cria um rascunho, porque sem o instalador e o `latest.yml` o aplicativo não acha a versão. Uso e publicação no README; limites de confiança em SECURITY.md.
- **Evidência da passagem real:** uma cópia com nome, dados e porta próprios, instalada em pasta com espaço e acento, passou de 1.1.0 para 1.1.1 por um servidor local. O backup foi salvo, o banco fechou limpo, o aplicativo reabriu e a conta e a tarefa continuaram lá. A instalação e os dados do proprietário ficaram idênticos.
- **Defeitos achados nesse teste e corrigidos:**
  - O Controle Inteligente de Aplicativos, ligado neste computador, bloqueou o instalador sem assinatura, e o aplicativo ficou fechado. Agora ele confirma que o instalador começou antes de sair; se não começou, volta na versão atual e explica. A volta foi conferida no aplicativo com um instalador estragado de propósito, que gera o mesmo erro.
  - O `electron-updater` enviava um identificador único da instalação. Agora vai um valor fixo, conferido no servidor local.
  - Sem nenhuma versão publicada, o aplicativo mostrava erro. O executável final, consultando o GitHub de verdade, agora informa que está atualizado.
- **Outras verificações:** sem internet, o aplicativo abre normalmente; com a consulta desligada, nenhum acesso ao abrir. Testes: 16 de `desktop`, 48 do frontend, PostgreSQL com backup/restore e 8 E2E. `npm audit --omit=dev` em `desktop`: zero.
- **Instalador:** `NexoOS-Setup-1.1.0.exe` (213 MB, SHA-256 iniciado em 4E233A54, sem assinatura).
- **Não verificado:** atualizar uma instalação para todos os usuários em `Program Files`, que pede permissão de administrador (se for recusada, o aplicativo deve ficar fechado na versão antiga); download de uma Release real, porque nenhuma foi publicada; e o workflow alterado.
- **Pendência principal:** sem assinatura digital, o Windows pode bloquear tanto a instalação quanto as atualizações. O mesmo arquivo bloqueado foi liberado cinco minutos depois, sem mudança, então o comportamento não é previsível.

## Instalador para outros computadores em 23/12/2026

- **Motivo:** o proprietário vai enviar o instalador a outra pessoa. A conferência do pacote achou dois defeitos presentes desde o primeiro instalador, de 18/12, que não aparecem neste computador.
- **Visual C++ ausente:** o PostgreSQL embutido carregava `vcruntime140.dll`, `vcruntime140_1.dll` e `msvcp140.dll` do Windows, e elas não vêm num Windows recém-instalado. `build-desktop.ps1` agora as copia para `pgsql/bin`, e um teste de `desktop` acusa se faltarem.
- **Acento no caminho do programa:** a instalação por usuário fica em `C:\Users\<nome>\AppData\Local\Programs\NexoOS`. Com acento no nome, o `initdb` falhava ("invalid byte sequence for encoding UTF8") e o aplicativo não abria. Só nesse caso, ele recebe um atalho temporário para a pasta `share` em `C:\ProgramData`, removido em seguida. Instalações existentes não mudam.
- **Testes separados do aplicativo real:** a suíte de `desktop` usava a porta 48620, a mesma do NexoOS instalado. Às 01:43 de 23/12, um teste reiniciou enquanto o proprietário reabria o aplicativo e falou com o servidor dele: consultou o estado e tentou entrar com uma conta fictícia. O login foi recusado antes de qualquer gravação, e o registro do aplicativo não mostra acesso nem conta criada. Agora a suíte usa só portas livres (`port: null`).
- **Evidência:**
  - Os testes novos falharam com o pacote e o código anteriores e passam agora. A suíte de `desktop`, com seis testes, passou em três cópias novas ao mesmo tempo, com programa e dados em pastas com espaço e acento.
  - `scripts/build-desktop.ps1 -SkipBackend` gerou `NexoOS-Setup-1.0.0.exe` (212 MB, SHA-256 iniciado em 53AA1DC7, sem assinatura). Ele substitui o de 22/12. O executável, copiado para uma pasta de usuário "João da Conceição" com dados descartáveis, chegou ao cadastro em 27 s, carregou o Visual C++ do próprio pacote e fechou sem deixar processos.
  - O pacote não contém `.env`, credenciais, bancos, backups, registros nem caminhos ou e-mail do proprietário.
- **Não verificado:** um Windows de fato sem o Visual C++ (não há máquina limpa nem Windows Sandbox aqui; a conferência foi pelas dependências de cada arquivo e pela origem do que é carregado), Windows 10 e o assistente de instalação desta versão.
- **Atenção:** o aplicativo aceita a resposta de qualquer NexoOS na porta 48620. Se dois abrirem no mesmo instante, um pode falar com o servidor do outro por alguns segundos. Para testar o `.exe`, reserve a porta ou garanta que o aplicativo instalado não vai abrir.

## Fundos do shadcn.io e nova tela de carregamento em 22/12/2026

- **DevPilot:** `Matrix`, chuva de 0 e 1 em roxo, nas cinco abas, com as propriedades definidas pelo proprietário. Substitui o Terminal Rain. O movimento e a intensidade de Aparência continuam valendo. Os filtros soltos sobre o fundo ganharam desfoque atrás, para o texto continuar legível.
- **Entrada:** `Fog`, névoa roxa na base da tela, em todas as etapas de acesso e cadastro. Substitui o Spectral Tiles. A nota abaixo da moldura passou a texto claro com halo escuro.
- **Carregamento:** fundo preto, "Construa qualquer coisa com" parado em branco e a última palavra girando em roxo (praticidade, organização, velocidade, NexoOS), com "Carregando a sua experiência" no canto inferior esquerdo. É o novo padrão; os cinco estilos anteriores continuam em Preferências, e uma escolha salva antes desta versão volta ao padrão novo.
- **Aplicativo Windows:** a janela de abertura mostra a mesma tela, e a interface continua dela sem quadro vazio no meio. Os textos de progresso ("Preparando o banco local…") agora são só para leitor de tela.
- **Correções achadas na validação:**
  - os campos de vidro da entrada refletiam a tela de carregamento, e o logo antigo aparecia dentro deles;
  - a frase do carregamento passava por cima do formulário ao sair;
  - a janela do Windows piscava em preto por 19 a 50 ms entre a abertura e a interface;
  - a fonte trocava no primeiro quadro.
- **Evidência:**
  - `scripts/test-postgres.ps1 -Bundle -VerifyBackupRestore`: 49 testes do backend em PostgreSQL 18.6, sete migrações, backup e restauração com 21 tabelas, 12 linhas e 20 sequências idênticas.
  - Frontend: 44 testes, com nove novos para o carregamento. Um deles compara textos e CSS da abertura do Windows com os da interface.
  - Oito cenários E2E no Edge contra o JAR com banco descartável, testes de configuração e cinco testes de `desktop`.
  - Carregamento em oito tamanhos, de 320 a 1920 px, a cerca de 59 quadros por segundo durante o giro. Fica 3,2 s na tela no navegador e 1,7 s no aplicativo Windows, já com a saída.
  - Servidor lento, servidor fora do ar com nova tentativa e movimento reduzido conferidos no Edge.
  - Passagem da abertura do Windows para a interface, com o `main.js` real e um servidor simulado: sem piscada em sete de sete execuções; antes da correção, piscava em quatro de quatro.
  - Contraste no 1% pior dos pixels: 6,3:1 na nota da entrada e 8,2:1 nos filtros do DevPilot.
  - Os quatro arquivos do registro conferem com o original, e o token do registro não está no repositório.
  - `scripts/build-desktop.ps1 -SkipBackend` gerou `NexoOS-Setup-1.0.0.exe` (212 MB, SHA-256 iniciado em BF6EE56A, sem assinatura). A versão empacotada foi aberta duas vezes com `NEXO_DESKTOP_DATA` numa pasta descartável: 24 s até o cadastro na primeira, com a criação do banco, e 12 s na segunda. As fotos da janela, uma a cada 0,1 s ou menos, não mostram quadro vazio na passagem, e nenhum processo restou ao fechar.
- **Não verificado:**
  - o assistente de instalação e a atualização sobre a versão já instalada;
  - desempenho dos fundos em placas de vídeo fracas, Windows 10 e outros navegadores;
  - igualdade pixel a pixel dos fundos do LifeOS e do Second Brain, porque o quadro muda com o tempo. O véu deles só mudou de lugar no código, com o mesmo cálculo.
- **Atenção:**
  - na primeira abertura num computador, compilar os efeitos de vidro trava a tela por cerca de 6 s. Já acontecia antes; agora a pausa cai com a frase parada;
  - ~~a moldura da entrada ficava 52 px à direita do centro em telas largas~~. Corrigido em 23/12 e medido em 0 px de 390 a 1920 px, em login, contas salvas, cadastro e recuperação. O instalador de 23/12 (53AA1DC7) ainda não tem a correção;
  - `TerminalRain.tsx` e `SpectralTiles.tsx` ficaram sem uso e aguardam a decisão do proprietário sobre apagar;
  - o JAR leva também a interface compilada na véspera (1,5 MB), porque a compilação não limpa `backend/target/classes/static`. Nada a referencia.
- Commits: `2e25f50` (DevPilot), `7b4cd5f` (entrada) e `e4cffcd` (carregamento). Sem push, tag ou merge.

## Várias contas, configurações e identidade nexoOS em 21/12/2026

- **Contas:** quantas o proprietário quiser no mesmo computador, cada uma com nome livre e dados próprios. A migração V7 põe `owner_id` nas 17 tabelas de domínio. O Hibernate filtra por conta (`@TenantId`), e `OwnedRepository` aplica o mesmo filtro às buscas por ID.
- **Contas salvas:** o cookie HttpOnly por conta tem token rotativo, e o banco guarda só o hash. A tela de entrada lista as contas e entra sem senha. Remover é possível na entrada e nas configurações.
- **Redefinição por e-mail:** código de 5 dígitos por SMTP (Gmail com senha de app, em `email.json` ou `MAIL_USERNAME`/`MAIL_PASSWORD`). Vale 15 minutos e aceita 5 tentativas; a senha só muda com o código certo. Sem e-mail configurado, vale o código de recuperação.
- **Configurações:** abas Perfil (foto, nome, troca de e-mail por código), Senha e segurança (senha, entrar sem senha, Google, código de recuperação, excluir conta), Preferências (tela inicial, barra, fundo, tela de carregamento), Notificações (resumo diário, hábito no horário, revisão de domingo, avisos), Contas e Dados e backup (aplicativo Windows).
- **Visual:** logo e paleta do kit `nexoOS-identidade` (em `docs/identidade`). Fundos escritos no projeto, sem licença do React Bits Pro: Spectral Tiles na entrada, Voxel Arc verde no LifeOS, Voxel Arc roxo no Second Brain e Terminal Rain no DevPilot. Ghost Type acima da janela de acesso. Preloader com cinco estilos na abertura. Splash e ícone do aplicativo trocados.
- **Correções achadas na validação:**
  - o formulário do código de e-mail herdava o estado "enviado" do formulário anterior e ignorava cliques;
  - o logout abria a entrada antes de a lista de contas salvas chegar;
  - a aba Contas não mostrava contas criadas depois da abertura;
  - a luz dos ladrilhos saturava para o branco;
  - os tons de vidro ainda eram os verde-petróleo antigos.
- **Evidência:**
  - `scripts/verify.ps1` passou:
    - 49 testes do backend em PostgreSQL 18.6, com sete migrações e Hibernate validate;
    - backup e restauração com 21 tabelas, 12 linhas e 20 sequências idênticas, mais o rollback;
    - 35 testes do frontend;
    - oito cenários E2E no Edge, incluindo a segunda conta com dados separados.
  - O ensaio de restauração agora cria a própria conta, porque a V7 exige dono nas linhas.
  - Desktop: 5 testes.
  - `scripts/build-desktop.ps1` gerou `NexoOS-Setup-1.0.0.exe` (211 MB, SHA-256 iniciado em 02ED2116, sem assinatura). A versão empacotada, aberta com `NEXO_DESKTOP_DATA` numa pasta descartável, subiu banco e servidor e fechou sem deixar processos.
  - V7 aplicada sobre um banco V6 com dados, num cluster descartável: todas as linhas preservadas e atribuídas à conta existente, 17 tabelas com dono obrigatório, mesma semana de revisão em duas contas e exclusão em cascata.
  - Capturas a 1366×820 e 390×844 contra o JAR com banco descartável, sem erros no console.
- **Não verificado:**
  - envio real pelo Gmail (os testes usam um carteiro simulado);
  - o assistente de instalação e a atualização sobre a versão já instalada;
  - desempenho dos fundos WebGL em GPUs fracas;
  - a V7 sobre um banco pessoal real.
- **Atenção:**
  - o backup exporta o banco inteiro, com todas as contas do computador;
  - quem copiar o cookie de uma conta salva entra nela sem senha naquele navegador;
  - um código de cinco dígitos é curto, e só o limite de tentativas o protege.

## Liquid Glass, nova entrada e identidade em 19/12/2026

- **Componentes:** todos os componentes enviados pelo proprietário estão em uso nas telas reais. A tabela de componentes e telas está em [DESIGN.md](../DESIGN.md). Os arquivos em `components/liquid-glass/` mantêm o conteúdo do registro; o CLI do shadcn gravou alguns corrompidos e eles foram substituídos. A página de demonstração do botão "Deploy" foi removida. O frontend passou para React 19 e Tailwind v4.
- **Entrada:** login, cadastro, recuperação e código refeitos em `AuthFlow`. Apple removida. O Google usa OAuth com PKCE no navegador do sistema e só aparece quando há credenciais. O cadastro entrega um código de recuperação.
- **Backend:** migração V6 com hash do código, vínculo com conta Google e marca de senha definida. Aplicada também sobre um banco V5 de demonstração com dados.
- **Visual:** logo em N nas telas, no favicon, na abertura e no ícone do Windows; fundo com três correntes, uma por módulo, com intensidade e movimento ajustáveis.
- **Evidência:** `scripts/verify.ps1` passou: 44 testes backend em PostgreSQL 18.6, 33 frontend, backup/restore com 19 tabelas e 44 linhas, configuração e sete E2E no Edge. Depois dela só mudou `usePointerLighting.ts` (remoção de variáveis CSS sem uso); tipos e testes do frontend passaram de novo.
- **Aplicativo:** `scripts/build-desktop.ps1` gerou `NexoOS-Setup-1.0.0.exe` (210 MB, SHA-256 iniciado em 56FE4A92, sem assinatura) e os cinco testes de `desktop` passaram. No executável empacotado, com dados isolados: cadastro, cópia do código, tarefa, backup, restauração, reabertura com login e dados presentes, movimento reduzido sem animações. Com credenciais fictícias, o botão abriu a página do Google no navegador com PKCE.
- **Conferência visual:** entrada, 12 telas, menus e diálogos a 1366 e 390 px.
- **Não verificado:** acesso com uma conta Google real, porque depende de credenciais do proprietário; o retorno foi testado contra um servidor simulado. Também não foram exercitados o assistente de instalação desta versão, a atualização sobre a versão anterior instalada, Windows 10, Docker, CI e outros navegadores.
- **Limite do kit:** o botão de fechar dos avisos (`GlassToast`) tem o rótulo para leitor de tela fixo em inglês, "Close".

## Redesenho e aplicativo Windows em 18/12/2026

- Interface redesenhada com paleta petróleo, navegação com rótulos e vidro restrito a barras e botões. Entrada nova com e-mail; Apple e Google aparecem como indisponíveis. O cadastro passou a aceitar e-mail como identificador, sem migração de banco.
- `scripts/verify.ps1` passou: 39 testes backend em PostgreSQL isolado, 29 frontend, backup/restore com 19 tabelas, testes de configuração e cinco E2E no Edge.
- `scripts/build-desktop.ps1` gerou `NexoOS-Setup-1.0.0.exe` (210 MB, sem assinatura). Os quatro testes de `desktop` passaram, incluindo recuperação após queda.
- Instalador executado em modo silencioso neste Windows 11, com dados isolados. No `.exe` instalado: cadastro, criação de tarefa, backup e restauração pela interface, fechamento sem processos restantes, reabertura com login e tarefa presentes. A primeira abertura levou de 15 a 29 s e a seguinte 11 s. A desinstalação removeu programa e atalhos e preservou os dados.
- Conferência visual no Edge com dados de demonstração: 12 telas a 1366 px e amostras a 920 e 390 px. Movimento reduzido sem animações ativas.
- **Não verificado:** assistente do instalador em modo visual, Windows 10, outro computador, atualização sobre versão anterior e assinatura digital.
- Commits: `15037dc` (e-mail no cadastro), `b66a776` (interface e entrada), `38895ff` (aplicativo Windows) e `228ab1c` (documentação). O `b66a776` inclui também alterações anteriores do frontend que ainda não estavam registradas, como `components/feedback/`. Cópia local do frontend anterior ao redesenho em `tmp/antes-redesign/`, ignorada pelo Git. Sem push, tag ou merge.

## Revisão do vidro Oceano em 21/11/2026

Filtro SVG único, material compartilhado e fundo Oceano. Build do frontend aprovado. Edge a 1366 × 768 com API simulada: contraste mínimo amostrado de 4,86:1 nos três módulos, 4.372 pixels diferentes no ensaio de refração e p95 de 16,8 a 17,0 ms na rolagem de 120 tarefas. Capturas locais em `tmp/lens-*.png`. O frontend não define script de lint. O Biome avulso apontou 12 erros já presentes nos arquivos examinados e nenhum novo.

## Liquid Glass no Command Deck

- Materiais centralizados em `frontend/src/styles/glass.css` e `components/glass/`. As 12 telas herdam o fundo Oceano, o acento e as superfícies do Shell. Cards de leitura e formulários são opacos. O Dashboard usa vidro suave nas métricas, com vidro forte nos overlays. O cabeçalho e o título do Dashboard acompanham a abertura da sidebar.
- Build TypeScript/Vite e 27 testes Vitest passaram. O lint visual da design-taste-frontend registrou 0 falhas e 24 avisos. O inspetor registrou 0 falhas e 2 avisos, sobre o espaço livre do Dashboard com poucos dados e painéis de alturas diferentes. As exceções do inspetor cobrem o degradê, o violeta, o vidro, os botões e a tipografia previstos no tema.
- Edge validou as 12 telas a 1366 px e a entrada dos três módulos a 768 e 390 px. A conferência em `127.0.0.1:8080` usou o build de produção e uma API simulada na sessão de navegador, sem acesso ao banco do Docker. Capturas locais em `tmp/glass-after/`.
- Contraste mínimo amostrado sobre vidro de 7,31:1 no LifeOS, 6,70:1 no Second Brain e 6,85:1 no DevPilot. O Edge confirmou a diferença visual da refração SVG, o blur dos menus e tooltips, o foco e Escape nos diálogos. Também foram verificados movimento reduzido e transparência reduzida emulada.
- Medição isolada dos quadros a 1366 px, com 120 tarefas. O p95 ficou em 16,9 ms na troca de módulo, 17,0 ms na rolagem com sidebar recolhida e 17,1 ms com ela aberta. Antes da mudança, as mesmas amostras ficaram entre 16,9 e 17,1 ms.
- Cinco cenários E2E Edge passaram em 24,9 s no JAR com PostgreSQL descartável. A execução encerrou o Java e removeu o cluster. Evidências locais em `tmp/e2e-evidence-6ca219f3f6344af0be90aee4735fbb26/`.
- Refração ativada em Chromium no cabeçalho, na sidebar expandida e nos modais de criação e edição. Outros motores recebem blur onde disponível. Seletores sem suporte a `::picker(select)` exibem o menu nativo. Os fallbacks de Safari e Firefox foram implementados e seguem sem validação nesses navegadores.

## Fundação visual Command Deck

- Tema Oceano com Geist e JetBrains Mono locais, componentes de base e marca orbital. O acento acompanha a navegação existente. As regras de uso estão em [DESIGN.md](../DESIGN.md).
- Build de produção e 27 testes do frontend passaram. No Edge com API simulada, as seis trocas entre módulos interpolaram os canais OKLCH em 500 ms e chegaram às cores exatas. As combinações de texto verificadas durante as transições atingiram no mínimo 4,74:1.
- O Edge também confirmou movimento reduzido, fontes locais, as duas versões da marca, tooltip por teclado e mouse, pesquisa global, rótulos de formulário e layout a 375 px. Capturas de conferência em `tmp/command-deck/`.

## Preparação de distribuição — após P14

- D01: Dockerfile em estágios Node 24, JDK 25 e JRE 25 Alpine; somente JAR no estágio final, usuário UID 10001. Compose sobe app + PostgreSQL 16, senha obrigatória, banco sem porta publicada, HTTP em 127.0.0.1 e volume por projeto. O antigo volume fixo `nexoos_pgdata` não é reutilizado/migrado. `.dockerignore` permite apenas fontes/configuração de build; Git, .env, dados e evidências ficam fora do contexto.
- `scripts/test-docker.mjs` prepara projeto/volume exclusivos, credenciais efêmeras, arquivo de interpolação vazio (sem ler .env pessoal), setup/login/tarefa e down/up com conferência da conta/tarefa. Encerra containers e preserva somente seu volume sintético para inspeção; nunca usa down -v/prune.
- D01 validado apenas estaticamente: parser YAML e invariantes de loopback/senha/volume/healthcheck; `node --check scripts/test-docker.mjs`; build `mvnw.cmd package -Pbundle -Dfrontend.build.skip=true -DskipTests` passou em JDK 27, reutilizando frontend já compilado. Nova opção permite copiar dist pré-construído sem executar PowerShell em Linux; padrão Windows preservado.
- Docker real **não verificado**: CLI ausente no PATH (`docker version`/`docker compose version`), Docker Desktop ausente no caminho padrão e WSL não instalado. `node scripts/test-docker.mjs` interrompeu antes de criar recursos, com código 1 por Docker indisponível. Evidências ignoradas: `tmp/distribution-docker-check.log` e `tmp/distribution-bundle.log`. Não declarar distribuição Docker pronta.
- D02: CI em pushes/PRs e workflow reutilizável; testes frontend, Maven em PostgreSQL 16 descartável, JAR com dist, E2E Chromium e job de persistência Docker. Release em tag v* depende de todos esses jobs, confere SHA-256 e publica JAR/checksum com GitHub CLI. Actions fixadas em SHAs consultados nos repositórios oficiais; somente publicação tem contents:write. Senhas de teste aleatórias por execução; nenhum segredo literal adicionado.
- D02 validada estaticamente: actionlint (binário local em tmp com SHA-256 conferido), parser YAML com chaves únicas, `bash -n scripts/ci-verify.sh` e `git diff --check` passaram. Execução Linux/Actions, Chromium no runner, JDK/JRE 25 e publicação permanecem **não verificados**. Não há remoto Git configurado; nenhum push/tag/Release foi feito.
- D03: licença MIT adicionada; README começa com três comandos Docker e documenta senha obrigatória, volume, JAR/Releases e ausência de validação Docker/Actions. Arquitetura, banco, segurança, roadmap e AGENTS alinhados. Parser verificou os três YAMLs, nove documentos, 20 links/âncoras e o bloco inicial com três comandos; `git diff --check` passou. `.gitattributes` também fixa LF nas propriedades do Maven Wrapper, evitando URLs com CR no shell Linux. Evidência: `tmp/distribution-static.log`.
- D04: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1` terminou com PASS em 06/11: build do JAR com frontend (npm ci/build), 38 testes backend em PostgreSQL 18.6 (zero falhas/erros/ignorados, também conferidos nos XML Surefire), cinco migrações em banco vazio, 27 testes frontend e cinco E2E Edge em 15,9 s, sem falhas/ignorados. Backup/restore sintético confirmou 19 tabelas, 43 linhas e 18 sequências idênticas, incluindo rollback; testes de configuração e tipos E2E também passaram. Evidência: `tmp/distribution-final.log`.
- Java E2E encerrado; ausência dos clusters `47205db7977948b7b8d334c89950bb75` e `6eed4c6f7a75431284d956455216f7da` conferida após a bateria. Nenhum banco pessoal, backup real ou .env pessoal foi acessado. Artefatos/evidências permanecem ignorados; nenhum arquivo ignorado no índice. Não houve instalação global.
- Preparação encerrada com D01V/D02V pendentes: Docker real, PostgreSQL 16/Java 25/Linux/Chromium no runner e Release **não verificados**. A preparação dos arquivos não equivale a distribuição pública validada. Permanecem os seis alertas npm da auditoria anterior e credenciais padrão antigas no histórico; veja SECURITY.md. Não houve atualização de dependências, auditoria integral das imagens/dependências Java ou reescrita de histórico.
- Commits: `fe8ab10` (Docker), `eb6206e` (CI/Release), `651554f` (MIT/documentação); registro D04 no commit seguinte. Branch `dev/finalizacao`, main inalterada em `930d745f0bb2168a6bc23cc1b6622020c217240d`; sem push, tag, merge ou publicação. Conferência final do status após o commit de registro.

## Entrega final — P14

Fase 5 encerrada. Somente documentação foi alterada nesta fase; nenhuma mudança de aplicação, dependências, dados pessoais ou .env pessoal. Sem push, merge ou reescrita de histórico. A `main` permanece em `930d745f0bb2168a6bc23cc1b6622020c217240d`.

| Critério de pronto | Conferência e evidência |
| --- | --- |
| Compilação backend/frontend | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1` passou em 06/11, incluindo package -Pbundle, npm ci e build TypeScript/Vite |
| Testes backend | 38 no PostgreSQL 18.6, zero falhas/erros/skips; contagens também conferidas nos XML Surefire |
| Testes frontend/E2E | 27 testes em dez arquivos Vitest; cinco cenários Edge contra JAR e outro banco vazio, em 15,1 s |
| Flyway/PostgreSQL vazio | V1–V5 aplicadas com sucesso; diretório do servidor e banco vazio conferidos; Hibernate validate |
| Módulos funcionando | E2E exercitou setup/login/logout/bloqueio de setup, LifeOS, Second Brain, DevPilot e Ctrl+K abrindo registros |
| Diagnóstico inicial | Correções P01–P12 e respectivas regressões mapeadas no ROADMAP; limitações remanescentes documentadas. Não há relatório inicial separado disponível no repositório |
| Distribuição | E2E serviu frontend e API pelo JAR empacotado. `start.ps1 -Build -SkipTests` e perfil bundle conferidos no código; não se iniciou aplicação com configuração pessoal |
| Backup/restore | 19 tabelas, 43 linhas e 18 sequências iguais em outro banco descartável; hash/conteúdo/amostras e rollback por SQL inválido conferidos |
| Documentação | README e seis documentos de orientação/checkpoint atualizados; validação P13 de links, versões e scripts passou. Capturas reais apenas sugeridas |
| Segredos/artefatos/Git | 232 caminhos versionados revisados, nenhum artefato proibido/ignorado no índice ou padrão de segredo encontrado; 12 caminhos do gitignore conferidos; histórico incremental preservado |

Evidências locais ignoradas: `tmp/p13-docs.log`, `tmp/p14-final.log`, `tmp/p14-audit.log`, `backend/target/surefire-reports/` e `tmp/e2e-evidence-721c4f157b01455e856e29168f477933/`. A bateria retornou código zero. Java E2E encerrado; clusters `fecae8c9814040b3baf7ffbfe4f627cd` e `721c4f157b01455e856e29168f477933` removidos, com ausência das pastas conferida. Logs/relatórios foram preservados e ignorados.

P13 foi registrada no commit `7f9428d`. O registro P14 é o commit de entrega seguinte; árvore limpa conferida antes desse registro e verificação final de status prevista imediatamente após o commit, sem outras alterações. Os commits desta fase contêm somente Markdown.

Limites da entrega P14: Edge desktop é o navegador E2E validado; Chromium alternativo, mobile/multibrowser, Docker/PostgreSQL 16 e outros JDKs/plataformas não foram exercitados. LIKE, snippets sem realce, backup SQL sem compressão/criptografia, conta única e ausência de recuperação de senha permanecem escolhas/limitações explícitas. Avisos de compatibilidade Flyway/JDK estão documentados; não houve atualização de dependências ou auditoria integral de segurança. As pendências posteriores de distribuição estão no início deste documento.

Para uso, configurar banco e .env local conforme README e executar `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1 -Build -SkipTests`; abrir `http://127.0.0.1:8080`. Próximos passos sugeridos: revisão pelo proprietário, decisão sobre merge de dev/finalizacao na main e publicação no GitHub; nenhuma dessas ações foi executada/autorizada.

## Pronto
- P13: README reescrito e ROADMAP, ARCHITECTURE, DATABASE, SECURITY e AGENTS alinhados ao código, scripts, migrações, POM/JAR e lockfile. Versões efetivas registradas (JDK 27 com release 23, PostgreSQL 18.6, Compose 16-alpine não validado), contagens reais 38/27/5 e limites de LIKE, snippets, sessões, navegação e restore. Uso local documenta `start.ps1 -Build -SkipTests`, separando credenciais pessoais da bateria isolada. Portfólio sugere capturas reais, sem imagens fabricadas. Validação: nove documentos, 18 links/âncoras locais, nove versões do lockfile, existência dos scripts citados e `git diff --check` passaram; evidência ignorada `tmp/p13-docs.log`. P14 fará a conferência final da entrega.
- P12: `scripts/verify.ps1` reúne a bateria final e interrompe na primeira falha. Em 06/11, passou com código zero: build backend/JAR com frontend, 38 testes backend em PostgreSQL real (zero falhas/erros/skips), cinco migrações Flyway e Hibernate validate; 27 testes frontend; tipos E2E; testes de configuração; cinco E2E no Edge (15,2 s), usando outro cluster vazio. Backup/restore exclusivamente descartável confirmou 19 tabelas, 43 linhas e 18 sequências iguais e rollback de SQL inválido. Nenhuma regressão adicional encontrada.
- Revisão P12: nenhum segredo ou artefato proibido encontrado nos arquivos atuais versionados; verificados padrões de chaves/tokens/URLs com credenciais e referências de configuração/testes. Senhas de testes são efêmeras; exemplo de configuração sem senha. `.gitignore` ampliado para relatórios/cache do Playwright em qualquer nível e cobertura; 12 caminhos de exclusão conferidos. Evidências ignoradas: `tmp/p12-final.log`, `tmp/p12-audit.log`, relatórios Surefire e `tmp/e2e-evidence-d7e614b77e544815be54d9a3a3f7d3e1/`. Ambos os clusters dessa bateria foram encerrados/removidos, assim como o Java E2E; dados pessoais, backups reais e .env pessoal preservados. A revisão por padrões não equivale a auditoria integral de segurança.
- P11: Playwright como dependência local, suíte serial com cinco cenários e comando `scripts/e2e.ps1` reaproveitando o cluster isolado da P09. Gera o JAR com frontend, valida banco vazio/Flyway, usa portas livres e credenciais efêmeras; não importa .env. Cobertura: setup/login/logout e bloqueio do segundo setup, LifeOS, Second Brain com download Markdown e tarefa derivada, DevPilot com etapas e pesquisa Ctrl+K abrindo registros específicos. Instruções em `docs/E2E.md`.
- Validação P11 em 06/11: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e.ps1` passou: build do JAR, cinco migrações, tipos E2E e cinco cenários no Edge (15,7 s). Ajustado o seletor da pesquisa, que antes clicava na consulta repetida na mensagem sem resultados durante o debounce. Evidências ignoradas: `tmp/p11-current.log` e `tmp/e2e-evidence-1b389f80e9c64830ba7eb769ce7f8673/`. Java encerrado e cluster desta execução removido; nenhum dado pessoal utilizado. Chromium alternativo e cobertura mobile/multibrowser não foram executados.
- P10: backup/restore compartilham configuração com o backend, sem senha padrão; `-EnvironmentOnly` permite testes sem ler .env. Backup gera SQL simples sem compressão e só renomeia `.partial` após sucesso. Restore usa psql `-X`, `ON_ERROR_STOP` e transação única, com confirmação do destino. Erros de executável, arquivo e conexão são explícitos; senha/timeout do processo são restaurados. README e DATABASE alinhados ao comportamento.
- Validação P10 e encerramento da Fase 3 em 05/11: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1 -VerifyBackupRestore -Bundle` passou (38 testes backend, cinco migrações em banco vazio e build do JAR com frontend). Backup restaurado em `nexo_restored`, no mesmo cluster descartável: 19 tabelas, 43 linhas e 18 sequências iguais, incluindo contagens, hash de todo o conteúdo e amostra por tabela. Falhas esperadas de arquivo ausente, pg_dump/psql ausentes, banco inacessível e SQL inválido foram exercitadas; rollback sem tabela residual confirmado. Cluster e dumps dessa execução removidos. `scripts/tests/database-config.ps1` passou para .env de fixture/POSTGRES_*/SPRING_DATASOURCE_*, senha ausente e falhas nativas; `npm test` passou (27 testes). Evidências locais ignoradas: `tmp/phase3-postgres.log`, `tmp/phase3-frontend.log`, `tmp/p09-targeted.log`, `tmp/p10-targeted.log` e `tmp/p10-config.log`. Nenhum dado pessoal, backup real ou .env pessoal foi usado/alterado.
- P09: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1` cria cluster SCRAM com senha efêmera, porta livre e diretório exclusivo em tmp; ignora configuração de banco/JVM herdada e não lê o .env pessoal. Confirma o diretório do servidor, banco vazio, migrações e Hibernate validate. Finalização encerra o cluster e remove somente a pasta com token de propriedade, após checar caminho absoluto e links.
- Validação P09 em 05/11: cinco migrações V1–V5 e 38 testes backend passaram no PostgreSQL 18.6, sem falhas/erros/skips; build com `-Bundle` também passou. Cluster `tmp/nexo-test-5f950d95c4bb4bae8563da0564277a83`, porta 54743, encerrado e removido. Evidência ignorada: `tmp/phase3-postgres.log` e relatórios Surefire. Os casts das consultas corrigidos anteriormente passaram; nenhuma nova alteração Java foi necessária. O ensaio inicial revelou conversão ANSI dos acentos em argumentos do psql no Windows: consultas de teste agora usam arquivo UTF-8 e saída UTF-8; repetição validada. A limpeza também ocorreu nessa execução com erro.
- P08: perfil Maven `bundle` executa npm ci/build e copia dist para static no JAR. `scripts/start.ps1 -Build` gera e inicia a distribuição; build/start separados e Vite + start-backend preservados. Fallback para rotas SPA sem capturar API/Swagger/assets; recursos ausentes retornam 404.
- Validação P08: build de distribuição passou; dois testes de roteamento passaram. Edge/Playwright contra o JAR e um PostgreSQL novo verificou interface e rota aninhada, API/status, API protegida (401), asset inexistente (404), OpenAPI e Swagger na mesma porta. Flyway V1–V5 aplicado; processo Java real encerrado e cluster dessa validação removido. Bateria completa reservada para o fim da Fase 3.
- P07: erros de conexão com tentativa de recarga; expiração de sessão retorna ao login; falha de logout mantém a sessão visível. Modais e pesquisa com foco inicial, Tab/Shift+Tab, Escape e retorno ao acionador; autoFocus concorrente removido dos formulários. Navegação com nomes acessíveis, filtros responsivos, notas empilhadas e fontes locais Public Sans/JetBrains Mono.
- Validação P07: `npm test` (27 testes) e `npm run build` passaram. Edge/Playwright abriu as 12 telas em 1440, 768 e 390 px (36 verificações), sem overflow horizontal no workspace, erros de API ou requisições externas; capturas revisadas em desktop, tablet e celular. Exercitados conexão inicial indisponível/recuperação, falha de consulta/recarga, falha de logout, expiração real de sessão, foco do modal de tarefa e Ctrl+K. Usados conta e banco descartáveis; esta inspeção não substitui a futura suíte E2E P11.
- Configuração dos scripts alinhada: start-all consulta host/porta configurados e orienta usar start-backend; backup/restore usam common.ps1, sem senha padrão. `.env` aceita aspas sem interpolação; ambiente tem precedência por variável. Comandos PostgreSQL não pedem senha interativa, propagam falhas e restauram PGPASSWORD.
- Validação de configuração: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tests/database-config.ps1` passou para `.env`, POSTGRES_* e SPRING_DATASOURCE_* nos quatro scripts, senha ausente e falhas nativas. Fixtures e comandos simulados isolados em tmp; não equivale ao ensaio de restauração P10. Inicialização real via start-backend com POSTGRES_* e banco isolado também passou, seguida de setup/login pelo navegador.
- Correção PostgreSQL: casts explícitos nos parâmetros textuais das dez consultas de repositório, incluindo tecnologia. Regressão cobre dez listagens sem filtros/com busca e filtros opcionais de linguagem, categoria e tecnologia.
- Validação de 05/11: Maven `package`, 36 testes, zero falhas/erros/skips em banco novo `test_*` no cluster descartável `tmp/validation-4c199f61eec349078069b07c38416258/pgdata` (porta 63307). Flyway V1–V5 com `success=true`; Hibernate em `validate`, sem geração de schema pelo H2.
- P06: Credenciais padrão removidas; configuração comum e start-backend carregam .env sem eval. CSRF nas escritas, limite bcrypt, rotação de sessão e restrição de conta única (V5). Os seis testes de autenticação passaram também no PostgreSQL nesta retomada, incluindo a restrição V5.
- P05: pesquisa inclui diário e abre registro por ID. Até 25 resultados por categoria, consultas até 200 caracteres e resumos até 143 caracteres. Busca LIKE sem garantia de equivalência de acentos; notas arquivadas ficam fora. Snippets monoespaçados, sem realce sintático. Consultas ainda carregam correspondências antes de limitar (uso local).
- Validação P05: 3 testes backend, 2 frontend e build frontend passaram.
- P04: taxa semanal usa metas dos hábitos ativos e limita contribuição à meta. DAILY=7, WEEKLY=1, CUSTOM=1..7; sequências continuam em dias consecutivos. Check-ins futuros/arquivados e intervalos invertidos são rejeitados. Datas do frontend usam calendário local.
- Validação P04: 8 testes backend, 7 frontend e build frontend passaram.
- P03: pertencimento de marcos/etapas, validação de vínculos, edição sem duplicatas e desvinculação ao excluir pais. Seis regressões novas; 14 testes direcionados passaram.
- P00: plano, regras e checkpoint registrados.
- P02: status Java/TypeScript alinhados, filtros combinados corrigidos e entradas malformadas retornam HTTP 400. Três regressões cobertas.
- P01: compilações restabelecidas; alterações de espaçamento recebidas preservadas.
- Validação desta retomada: Maven `package` passou (23 testes); frontend `npm test` (22 testes) e `npm run build` passaram.

## Em andamento
Nenhuma tarefa em execução. P00–P14 concluídas no escopo registrado; preparação D01–D04 entregue com validações D01V/D02V pendentes.

## Próxima tarefa
- Executar `node scripts/test-docker.mjs` quando Docker estiver disponível. Resolver eventuais falhas antes de considerar containers validados.
- Proprietário decide quando configurar remoto, publicar branch para validar CI, mesclar e publicar tag/Release. Revisar os alertas npm e credenciais históricas antes da publicação; não continuar autonomamente após esta entrega.

## Evidências e limites
- JAR de distribuição inclui o frontend via `-Pbundle`. A suíte Maven padrão continua configurada para H2; `scripts/test-postgres.ps1` configura automaticamente datasource, driver, Flyway e Hibernate validate no cluster descartável. `-Bundle` também empacota o frontend no JAR.
- PostgreSQL 18.6 isolado validado. Flyway emite aviso de versão mais nova que sua faixa testada; migrações e testes passaram.
- Evidências locais ignoradas: `postgres-validation.log`, `backend/target/surefire-reports/` e `tmp/`. Banco pessoal, backups e `.env` preservados.
- Não há banco, backup, `.env`, dependência ou build versionado. A limpeza das baterias se limita aos processos/clusters de cada execução; evidências ficam ignoradas. A P14 não inspecionou nem encerrou serviços pessoais.
- Evidências P07 locais: `tmp/frontend-tests.log`, `tmp/frontend-build.log`, `tmp/p07-ui-results.log` e capturas `tmp/validation-*/p07-*.png`. Scripts de inspeção em tmp são descartáveis; a suíte E2E permanente foi adicionada e validada em P11/P12.
- README/ROADMAP revisados em P13; limites conhecidos explícitos, sem promessas de full-text, realce de sintaxe ou backup comprimido.

## Bloqueios
- Docker indisponível: CLI não encontrada, Docker Desktop ausente no caminho padrão e WSL não instalado. Não foi possível construir/subir containers nem provar persistência no Docker.
- Workflows GitHub e Release não executados: checkout sem remoto e publicação não autorizada nesta tarefa. A revisão estática não substitui execução remota.

## Retomada
P13/P14 e preparação de distribuição registradas. Entrega local em dev/finalizacao, sem push, merge ou reescrita de histórico. Execução encerrada com os limites acima; próximas ações dependem do proprietário.
