import { SVGProps, useId } from 'react';

interface LogoProps extends SVGProps<SVGSVGElement> {
  variant?: 'compact' | 'horizontal';
  decorative?: boolean;
}

export function Logo({ variant = 'horizontal', decorative = false, className = '', ...props }: LogoProps) {
  const gradientId = useId();
  const width = variant === 'compact' ? 40 : 127;
  const ink = `url(#${gradientId})`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={40}
      {...props}
      viewBox={`0 0 ${width} 40`}
      className={`nexoos-logo ${className}`}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'NexoOS'}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="4" y1="34" x2="36" y2="6">
          <stop offset="0" stopColor="var(--logo-start, var(--module-life))" />
          <stop offset=".52" stopColor="var(--logo-middle, var(--module-brain))" />
          <stop offset="1" stopColor="var(--logo-end, var(--module-dev))" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round">
        <ellipse cx="20" cy="20" rx="16.5" ry="6.5" pathLength="100" strokeDasharray="91 9" strokeDashoffset="4" />
        <ellipse cx="20" cy="20" rx="16.5" ry="6.5" pathLength="100" strokeDasharray="91 9" strokeDashoffset="4" transform="rotate(60 20 20)" />
        <ellipse cx="20" cy="20" rx="16.5" ry="6.5" pathLength="100" strokeDasharray="91 9" strokeDashoffset="4" transform="rotate(120 20 20)" />
      </g>
      <circle cx="20" cy="20" r="3.6" fill={ink} />
      {variant === 'horizontal' && (
        <path
          d="M47 27V13l10 14V13m13 12.5c-1 1-2.2 1.5-4 1.5-3 0-4.5-2-4.5-4.5S63.2 18 66 18c2.7 0 4.2 1.9 4.2 4.1H62M74 18l7 9m0-9-7 9m19-4.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm4-2.5c0-4.1 2.6-7 6-7s6 2.9 6 7-2.6 7-6 7-6-2.9-6-7Zm24.5-5.2c-1.1-1.2-2.5-1.8-4.3-1.8-2.6 0-4.3 1.5-4.3 3.5 0 4.9 9 2.2 9 7 0 2-1.9 3.5-4.6 3.5-2.1 0-3.7-.7-5-2.1"
          fill="none"
          stroke="var(--text)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
