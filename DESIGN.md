# NexoOS · Command Deck

Use [tokens.css](frontend/src/styles/tokens.css) para manter a paleta Oceano e a hierarquia visual.

## Cores

| Tokens | Uso |
| --- | --- |
| `--ground` `#0E1116` e `--surface` `#161B22` | Fundo da área de trabalho e painéis. |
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
- A escala `--fs-*` vai de 12 a 30 px. Use 16 px e entrelinha 1,5 no corpo. Prefira rótulos em caixa de frase.
- Espaços `--space-*` seguem múltiplos de 4 px. Use 8–12 px entre elementos relacionados e 16–24 px dentro de painéis.
- Raios `--radius-xs/sm/md/lg` têm 3/5/8/12 px. Reserve `--radius-full` para badges e formas circulares.
- Use `--shadow-raised` em elevações e `--shadow-overlay` em sobreposições. Painéis comuns usam bordas discretas.
- Use 120 ms para resposta rápida e 180 ms para transições comuns. Respeite `prefers-reduced-motion`.

## Componentes e marca

- `Button` usa a variante `primary` na ação principal. Use `secondary`, `outline`, `ghost` ou `danger` de acordo com a ação.
- `Card` usa `surface` por padrão. Use `nested` em áreas internas e `raised` em superfícies sobrepostas.
- `Input` recebe `label`, `helperText` ou `error`. `Badge` usa texto curto para status e categorias.
- `Tooltip` envolve um controle com foco e nome acessível. Use para descrições opcionais que também aparecem ao navegar por teclado. [Radix Tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip)
- Use ícones SVG de Lucide. Dê nome acessível a botões de ícone, mantenha o foco visível e dispense emojis na interface.
- Use `Logo` horizontal para assinatura e `variant="compact"` em espaços estreitos. No Shell, o degradê recebe a tonalidade do módulo. Os SVGs [compacto](frontend/public/nexoos.svg) e [horizontal](frontend/public/nexoos-horizontal.svg) usam a paleta da marca.

## Navegação e movimento

- A barra ocupa 64 px no layout e expande até 240 px por cima da área de trabalho. O cabeçalho acompanha a expansão para manter o título à vista. Use 60 ms para abrir, 200 ms para fechar e fade atrasado nos rótulos.
- Abra também no foco por teclado. O botão de fixar mantém a barra aberta e permite abrir em telas de toque.
- O indicador ativo desliza entre os itens. Só os ícones da barra seguem o cursor, com deslocamento de até 4 px.
- Cartões ficam imóveis no hover. A borda luminosa segue o cursor com a cor do módulo. O fundo de pontos se desloca até 6 px por eixo.
- Anime os primeiros cartões e linhas visíveis com intervalos de 40 ms. No dashboard, conte as métricas até o valor final e revele gráficos com escala.
- Na troca de módulo, a onda de acento parte do clique. Use View Transitions para cruzar os fades e trazer a próxima tela de 12 px abaixo. Sem a API, use fade e deslize em CSS. Carregue o código das telas junto com o app.
- Com `prefers-reduced-motion`, mostre posições e valores finais sem animação e aplique a cor do módulo imediatamente.

## Liquid Glass

- Use [glass.css](frontend/src/styles/glass.css) para a tinta, a borda, o realce especular e a saturação, derivados do acento do módulo.
- Use `GlassPanel` forte na sidebar, no cabeçalho, na pesquisa global, em tooltips e nos avisos flutuantes. `GlassModal` aplica o mesmo material ao diálogo. Os menus de seleção nativos recebem vidro forte onde o navegador permite personalizar o seletor.
- Use `GlassPanel` suave nas métricas do Dashboard e `GlassButton` nas ações principais, nos filtros em formato de chip e no item ativo da sidebar. Os campos de busca compartilham o vidro suave.
- Use `SolidCard` em listas, tabelas, formulários, no editor de notas e em blocos de código. As linhas de listas longas ficam sem filtros.
- A barra de topo, a sidebar expandida e os modais de edição usam um mapa de deslocamento calculado após mudanças de tamanho. Chromium renderiza a refração com `feDisplacementMap`. Os demais navegadores usam blur quando disponível, com tinta semitransparente como fallback.
- As três manchas do fundo acompanham `--accent`. Movimento reduzido mantém o vidro e pausa a animação. Transparência reduzida ou contraste aumentado usa superfícies opacas.
