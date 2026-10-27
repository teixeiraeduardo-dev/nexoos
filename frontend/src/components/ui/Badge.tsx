import React, { HTMLAttributes } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'positive' | 'negative' | 'warning' | 'info' | 'neutral' | 'accent';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className = '',
  style = {},
  ...props
}) => {
  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'positive':
        return {
          backgroundColor: 'var(--positive-dim)',
          color: 'var(--positive)',
        };
      case 'negative':
        return {
          backgroundColor: 'var(--negative-dim)',
          color: 'var(--negative)',
        };
      case 'warning':
        return {
          backgroundColor: 'var(--warning-dim)',
          color: 'var(--warning)',
        };
      case 'info':
        return {
          backgroundColor: 'var(--info-dim)',
          color: 'var(--info)',
        };
      case 'accent':
        return {
          backgroundColor: 'var(--accent-dim)',
          color: 'var(--accent)',
        };
      case 'neutral':
      default:
        return {
          backgroundColor: 'var(--raised)',
          color: 'var(--text-muted)',
        };
    }
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        fontSize: 'var(--fs-xs)',
        fontWeight: 500,
        borderRadius: 'var(--radius-full)',
        whiteSpace: 'nowrap',
        lineHeight: 1.4,
        ...getVariantStyles(),
        ...style,
      }}
      className={`nexoos-badge ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
