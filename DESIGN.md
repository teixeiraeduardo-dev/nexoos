# NexoOS · Command Deck

Use [tokens.css](frontend/src/styles/tokens.css) para manter a paleta da identidade nexoOS e a hierarquia visual. O kit da marca (SVGs, ícones, cores e guia em PDF) está em [docs/identidade](docs/identidade).

## Cores

| Tokens | Uso |
| --- | --- |
| `--ground` `#0E111A`, `--ground-deep` `#0B0D14` e `--surface` `#141925` | Fundo da área de trabalho e painéis. |
| `--nested`, `--raised`, `--surface-hover` | Campos e áreas internas, sobreposições e estados de interação. |
| `--border`, `--rule`, `--border-control` | Bordas de painéis, divisórias e limites de controles, respectivamente. |
| `--text`, `--text-muted`, `--text-faint` | Texto principal, secundário e auxiliar. |
| `--positive`, `--negative`, `--warning`, `--info` | Estados semânticos. Inclua rótulo ou mensagem além da cor. |
| `--module-life` `#51DFB3`, `--module-brain` `#AE68FF`, `--module-dev` `#6082FF` | LifeOS, Second Brain e DevPilot. Os mesmos valores estão em `brand`, exportado por `Logo.tsx`, para os componentes que recebem cor por propriedade. |

- A navegação define `data-module="life|brain|dev"` no Shell. `--accent` acompanha o módulo em 450 ms, em OKLCH, com `cubic-bezier(.22,1,.36,1)`.
- Reserve cerca de 10% ou menos da área visível para o acento. Use em ações principais, foco, seleção e detalhes da marca.
- Use `--accent-text` para texto sobre superfícies escuras, `--accent-ink` sobre preenchimento de acento e `--accent-dim` para fundo discreto. Mantenha no mínimo 4,5:1 para texto comum. [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Tipografia, ritmo e profundidade

- Use Geist em títulos e interface. Reserve JetBrains Mono para código, atalhos e dados técnicos. Ambas são locais. [Fontsource](https://fontsource.org/fonts/geist/about)
- A escala `--fs-*` vai de 12 a 32 px. Use 16 px e entrelinha 1,5 no corpo. Prefira rótulos em caixa de frase.
- Espaços `--space-*` seguem múltiplos de 4 px. Use 8–12 px entre elementos relacionados e 16–24 px dentro de painéis.
- Raios `--radius-xs/sm/md/lg` têm 6/10/14/20 px. Reserve `--radius-full` para badges e formas circulares.
- Use `--shadow-raised` em elevações e `--shadow-overlay` em sobreposições. Painéis comuns usam bordas discretas.
- Use 120 ms para resposta rápida e 200 ms para transições comuns. Respeite `prefers-reduced-motion`.

## Componentes e marca

- `Button` usa a variante `primary` na ação principal. Use `secondary`, `outline`, `ghost` ou `danger` de acordo com a ação.
- `SolidCard` usa `surface` por padrão e `raised` em barras de filtro.
- `Input` recebe `label`, `helperText` ou `error`. `Badge` usa texto curto para status e categorias.
- `Tooltip` envolve um controle com foco e nome acessível. Use para descrições opcionais que também aparecem ao navegar por teclado. [Radix Tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip)
- Use ícones SVG de Lucide. Dê nome acessível a botões de ícone, mantenha o foco visível e dispense emojis na interface.
- Use `Logo` horizontal para assinatura e `variant="compact"` em espaços estreitos. Os SVGs [compacto](frontend/public/nexoos.svg) e [horizontal](frontend/public/nexoos-horizontal.svg) vêm do kit da marca. Até 32 px, `LogoSymbol` usa o desenho simplificado do favicon.
- `Avatar` mostra a foto da conta ou as iniciais sobre um degradê das cores da marca.

## Navegação e movimento

- A barra começa fixada e com rótulos a partir de 1100 px de largura, e a escolha fica salva. Recolhida, mostra os ícones e expande por cima da área de trabalho. Use 60 ms para abrir e 200 ms para fechar.
- No aplicativo Windows, `--titlebar` reserva a faixa dos botões da janela. Ela vale zero no navegador.
- Abra também no foco por teclado. O botão de fixar mantém a barra aberta e permite abrir em telas de toque.
- O indicador ativo desliza entre os itens. Só os ícones da barra seguem o cursor, com deslocamento de até 4 px.
- Cartões ficam imóveis no hover. A borda luminosa segue o cursor com a cor do módulo. O fundo não segue o cursor.
- Anime os primeiros cartões e linhas visíveis com intervalos de 40 ms. No dashboard, conte as métricas até o valor final e revele gráficos com escala.
- Na troca de módulo, a onda de acento parte do clique. Use View Transitions para cruzar os fades e trazer a próxima tela de 12 px abaixo. Sem a API, use fade e deslize em CSS. Carregue o código das telas junto com o app.
- Com `prefers-reduced-motion`, mostre posições e valores finais sem animação e aplique a cor do módulo imediatamente.

## Fundo e identidade

- Cada módulo tem um fundo próprio, sem bibliotecas externas em execução. `VoxelArc` foi escrito no projeto; `Matrix` e `Fog` vêm do registro do shadcn.io:
  - LifeOS: `VoxelArc` verde, um horizonte curvo de cubos que ondula como um mar calmo (WebGL2).
  - Second Brain: `VoxelArc` roxo, mais alto no horizonte.
  - DevPilot: `Matrix`, chuva de 0 e 1 em roxo com a ponta clara (WebGL2). Já é escuro e se apaga no meio da tela, então fica sem o véu e recebe a intensidade como propriedade.
  - Entrada: `Fog`, cinco camadas de névoa roxa junto à base da tela (WebGL2).
- `components/ui/matrix.tsx`, `fog.tsx`, `background-canvas.tsx` e `lib/background-runtime.ts` têm o conteúdo exato do registro, só com os caminhos de importação adaptados. Não edite à mão e confira contra o registro ao atualizar, porque o CLI do shadcn altera os arquivos. O endereço do registro leva um token pessoal: nunca o grave no repositório.
- Texto solto sobre o `Matrix` precisa de uma superfície. Os filtros usam `.nexoos-tabs` ou `.nexoos-chips`, que no DevPilot desfocam o que está atrás.
- `ModuleBackground` cruza os fundos na troca de módulo e mantém o anterior montado por 800 ms. Nas configurações fica o fundo do último módulo aberto.
- Os fundos acompanham o cursor e o clique, limitam a densidade de pixels (1,5 no `VoxelArc`, 2 nos do shadcn.io, que ainda baixam a resolução se a placa de vídeo não acompanhar) e param com a aba oculta. Com movimento reduzido, ou com movimento desligado, desenham um quadro só.
- O controle **Aparência**, no cabeçalho, e **Configurações › Preferências** ajustam intensidade e movimento. A escolha fica salva na conta.
- A marca é o símbolo de três formas do kit nexoOS: verde (LifeOS), azul (DevPilot) e roxo (Second Brain). Respeite a área de proteção do guia e não aplique sombra, contorno ou degradê.
- A abertura usa `Preloader`. O padrão é `LoaderPhrase`: fundo preto, "Construa qualquer coisa com" em branco e a última palavra girando em roxo (`#AE68FF`), com "Carregando a sua experiência" no canto inferior esquerdo. Os cinco estilos com o N (montagem, contador, barras, órbita e cortina) continuam em **Preferências**.
  - O giro é só CSS: a palavra atual sobe 0,45 em e some em 0,1 s, a próxima entra em 0,2 s, uma a cada 0,6 s.
  - Fica no mínimo uma volta na tela (2,6 s), ou 1,1 s no aplicativo Windows e com movimento reduzido. Os tempos estão em `timing`, em `Preloader.tsx`.
  - No aplicativo Windows, `desktop/src/splash.html` mostra a mesma tela enquanto o servidor inicia, e a interface continua dela. Textos e `loader-phrase.css` são iguais nos dois lugares, e um teste confere.
  - A tela de trás só monta depois que as palavras assentam. Na primeira abertura, compilar os efeitos de vidro trava a placa de vídeo por alguns segundos, e a pausa cai na frase completa.
  - `data-glass-skip` no `Preloader` impede que o vidro dos campos reflita o carregamento.

- As barras usam as regras de [glass.css](frontend/src/styles/glass.css). Transparência reduzida ou contraste aumentado usa superfícies opacas e esconde o fundo.

## Entrada

- Contas salvas, login, cadastro, redefinição por e-mail, código de recuperação e código novo são etapas de `AuthFlow`, numa moldura central sobre `Fog`. Uma luz acompanha o cursor dentro da moldura.
- Acima da moldura, `GhostType` escreve a frase de abertura com sugestões fantasmas que são aceitas, como num editor com IA. Espera a tela de carregamento sair para começar. Clicar repete; com movimento reduzido, a frase aparece pronta.
- Com contas salvas, a primeira etapa é a escolha da conta. Sem elas, o login; sem nenhuma conta no computador, o cadastro.
- Mostre só o que funciona. O botão do Google depende de o servidor ter credenciais, e "Recente" aparece depois de um acesso concluído com ele. A redefinição por e-mail só aparece com o envio configurado.
- O código de 5 dígitos usa `CodeInput`: uma caixa por dígito, colar preenche todas e as setas andam entre elas.
- Sem envio de e-mail, o cadastro termina no código de recuperação e só abre o app depois da confirmação de que foi guardado.

## Configurações

- `SettingsView` tem abas verticais (horizontais abaixo de 960 px): Perfil, Senha e segurança, Preferências, Notificações, Contas e, no aplicativo Windows, Dados e backup.
- Cada aba é feita de seções (`Section`) com título, descrição e uma ação. Ações destrutivas ficam numa seção com `data-tone="danger"` e pedem confirmação.
