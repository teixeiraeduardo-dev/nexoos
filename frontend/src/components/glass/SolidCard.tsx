import type { HTMLAttributes } from 'react';

export interface SolidCardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'li' | 'article' | 'pre';
  variant?: 'surface' | 'raised' | 'nested';
  noPadding?: boolean;
}

export function SolidCard({
  as: Tag = 'div', variant = 'surface', noPadding = false, className = '', ...props
}: SolidCardProps) {
  return <Tag {...props} className={`lg lg--dense nexoos-card ${className}`} data-variant={variant}
    data-no-padding={noPadding || undefined} />;
}
