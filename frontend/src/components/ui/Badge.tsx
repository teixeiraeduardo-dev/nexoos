import { HTMLAttributes } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'positive' | 'negative' | 'warning' | 'info' | 'neutral' | 'accent';
}

export function Badge({ variant = 'neutral', className = '', ...props }: BadgeProps) {
  return <span {...props} className={`nexoos-badge ${className}`} data-variant={variant} />;
}
