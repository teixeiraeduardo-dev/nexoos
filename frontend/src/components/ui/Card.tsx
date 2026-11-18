import { HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'raised' | 'nested';
  noPadding?: boolean;
}

export function Card({ variant = 'surface', noPadding = false, className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`nexoos-card ${className}`}
      data-variant={variant}
      data-no-padding={noPadding || undefined}
    />
  );
}
