# NexoOS · Command Deck

Use [tokens.css](frontend/src/styles/tokens.css) para manter a paleta Oceano e a hierarquia visual.

## Cores

| Tokens | Uso |
| --- | --- |
| `--ground` `#0A1A23` e `--surface` `#11252E` | Fundo da área de trabalho e painéis. |
| `--nested`, `--raised`, `--surface-hover` | Campos e áreas internas, sobreposições e estados de interação. |
| `--border`, `--rule`, `--border-control` | Bordas de painéis, divisórias e limites de controles, respectivamente. |
| `--text`, `--text-muted`, `--text-faint` | Texto principal, secundário e auxiliar. |
| `--positive`, `--negative`, `--warning`, `--info` | Estados semânticos. Inclua rótulo ou mensagem além da cor. |
| `--module-life` `#2DD4BF`, `--module-brain` `#3B82F6`, `--module-dev` `#8B5CF6` | LifeOS, Second Brain e DevPilot. |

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
- `Card` usa `surface` por padrão. Use `nested` em áreas internas e `raised` em superfícies sobrepostas.
- `Input` recebe `label`, `helperText` ou `error`. `Badge` usa texto curto para status e categorias.
- `Tooltip` envolve um controle com foco e nome acessível. Use para descrições opcionais que também aparecem ao navegar por teclado. [Radix Tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip)
- Use ícones SVG de Lucide. Dê nome acessível a botões de ícone, mantenha o foco visível e dispense emojis na interface.
- Use `Logo` horizontal para assinatura e `variant="compact"` em espaços estreitos. No Shell, o degradê recebe a tonalidade do módulo. Os SVGs [compacto](frontend/public/nexoos.svg) e [horizontal](frontend/public/nexoos-horizontal.svg) usam a paleta da marca.

## Navegação e movimento

- A barra começa fixada e com rótulos a partir de 1100 px de largura, e a escolha fica salva. Recolhida, mostra os ícones e expande por cima da área de trabalho. Use 60 ms para abrir e 200 ms para fechar.
- No aplicativo Windows, `--titlebar` reserva a faixa dos botões da janela. Ela vale zero no navegador.
- Abra também no foco por teclado. O botão de fixar mantém a barra aberta e permite abrir em telas de toque.
- O indicador ativo desliza entre os itens. Só os ícones da barra seguem o cursor, com deslocamento de até 4 px.
- Cartões ficam imóveis no hover. A borda luminosa segue o cursor com a cor do módulo. O fundo de pontos se desloca até 6 px por eixo.
- Anime os primeiros cartões e linhas visíveis com intervalos de 40 ms. No dashboard, conte as métricas até o valor final e revele gráficos com escala.
- Na troca de módulo, a onda de acento parte do clique. Use View Transitions para cruzar os fades e trazer a próxima tela de 12 px abaixo. Sem a API, use fade e deslize em CSS. Carregue o código das telas junto com o app.
- Com `prefers-reduced-motion`, mostre posições e valores finais sem animação e aplique a cor do módulo imediatamente.

## Liquid Glass

- Aplique vidro só nas barras (sidebar e cabeçalho) e nos botões. As regras ficam em [glass.css](frontend/src/styles/glass.css).
- Cartões, formulários, listas, diálogos, avisos e menus usam superfícies opacas.
- Reserve o desfoque dos botões para os que flutuam sobre imagem, com `data-float`. Os demais usam apenas tinta, borda e realce.
- Chromium recebe refração com `feDisplacementMap` onde ela é aplicada. Os demais navegadores usam blur quando disponível, com tinta semitransparente como alternativa.
- Transparência reduzida ou contraste aumentado usa superfícies opacas.
- `expo-glass-effect` não se aplica: exige Expo e React Native, e o efeito só existe no iOS.

## Entrada

- Login e cadastro compartilham `AuthScreen`, com a cena do farol ao entardecer, a marca e as opções de acesso.
- Mostre como disponível só o que autentica de verdade. "Último acesso" aparece depois de um login concluído.
