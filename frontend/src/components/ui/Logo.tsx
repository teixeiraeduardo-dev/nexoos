import type { SVGProps } from 'react';

interface LogoProps extends SVGProps<SVGSVGElement> {
  variant?: 'compact' | 'horizontal';
  decorative?: boolean;
}

/** Cores do guia de identidade (nexoOS-identidade.zip, cores.json). */
export const brand = {
  life: '#51DFB3',
  dev: '#6082FF',
  brain: '#AE68FF',
  dark: '#0B0D14',
  light: '#F7F9FF',
} as const;

/** Três módulos, um só N: a curva do LifeOS, a diagonal do DevPilot e a haste do Second Brain. */
const symbol = {
  stem: 'M0 73C36 73 62 94 89 133L100 149V264H0Z',
  diagonal: 'M3 59C21 -3 123 -28 182 56L240 139C270 182 300 205 337 205C319 267 217 292 158 208L100 125C70 82 40 59 3 59Z',
};
/** Até 32 px o guia pede as curvas mais afastadas, como no favicon. */
const small = {
  stem: 'M0 80C35 80 61 104 86 140L100 160V264H0Z',
  diagonal: 'M4 54C21 -1 122 -30 181 54L238 136C271 183 302 210 336 210C319 265 218 294 159 210L102 128C69 81 38 54 4 54Z',
};

const wordmark = [
  'M554 574V451H592V466C600 455 614 448 630 448C659 448 679 468 679 501V574H640V507C640 492 632 484 619 484C604 484 593 494 593 511V574Z',
  'M821 524H729C732 539 743 548 759 548C771 548 779 543 785 534L817 545C807 567 786 578 758 578C719 578 691 551 691 513C691 475 719 447 757 447C796 447 821 475 821 513ZM729 500H784C781 486 771 478 757 478C743 478 733 486 729 500Z',
  'M815 451H860L887 486L914 451H958L910 511L959 574H914L887 538L859 574H815L864 512Z',
  'M953 512.5C953 475 982 447 1021.5 447C1061 447 1090 475 1090 512.5C1090 550 1061 578 1021.5 578C982 578 953 550 953 512.5ZM991 512.5C991 531 1004 544 1021.5 544C1039 544 1052 531 1052 512.5C1052 494 1039 481 1021.5 481C1004 481 991 494 991 512.5Z',
  'M1104 498C1104 451 1140 416 1186 416C1232 416 1268 451 1268 498C1268 545 1232 580 1186 580C1140 580 1104 545 1104 498ZM1125 498C1125 534 1151 561 1186 561C1221 561 1247 534 1247 498C1247 462 1221 435 1186 435C1151 435 1125 462 1125 498Z',
  'M1391 441L1377 456C1366 442 1352 434 1336 434C1317 434 1305 444 1305 458C1305 474 1320 479 1343 487C1371 496 1392 505 1392 534C1392 562 1370 580 1337 580C1312 580 1291 570 1277 550L1291 535C1303 552 1319 561 1338 561C1358 561 1371 551 1371 536C1371 519 1357 513 1332 505C1306 496 1284 488 1284 460C1284 434 1306 416 1337 416C1359 416 1378 425 1391 441Z',
];

/** O N com as três peças; `data-part` permite animar cada uma (tela de carregamento). */
export function LogoSymbol({ compact = false }: { compact?: boolean }) {
  const paths = compact ? small : symbol;
  return (
    <g className="nexoos-logo-symbol">
      <path data-part="life" fill={brand.life} d={paths.stem} />
      <path data-part="dev" fill={brand.dev} d={paths.diagonal} />
      <path data-part="brain" fill={brand.brain} transform="translate(340 264) rotate(180)" d={paths.stem} />
    </g>
  );
}

/**
 * Assinatura do NexoOS. `compact` é só o símbolo; a palavra usa a cor do texto (negativo no fundo escuro).
 * Os mesmos desenhos estão em public/nexoos.svg e public/nexoos-horizontal.svg.
 */
export function Logo({ variant = 'horizontal', decorative = false, className = '', ...props }: LogoProps) {
  const compact = variant === 'compact';
  const height = Number(props.height ?? 40);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={compact ? 40 : Math.round((height * 1280) / 300)}
      height={40}
      {...props}
      viewBox={compact ? '-14 -14 368 292' : '-17 -18 1280 300'}
      className={`nexoos-logo ${className}`}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'NexoOS'}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <LogoSymbol compact={compact && height <= 32} />
      {!compact && (
        <g fill="var(--text, #F7F9FF)" fillRule="evenodd" transform="translate(-146 -368)">
          {wordmark.map(d => <path key={d.slice(0, 12)} d={d} />)}
        </g>
      )}
    </svg>
  );
}
