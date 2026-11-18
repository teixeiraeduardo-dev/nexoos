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

- A navegação define `data-module="life|brain|dev"` no Shell. `--accent` acompanha o módulo em 500 ms por canais OKLCH registrados com `@property`. Com movimento reduzido, a troca é imediata. [CSS Properties and Values API](https://www.w3.org/TR/css-properties-values-api-1/#animation-behavior), [CSS Color 4](https://www.w3.org/TR/css-color-4/#interpolation)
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
