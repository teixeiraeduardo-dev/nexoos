import React, { HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'raised' | 'nested';
  noPadding?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'surface',
  noPadding = false,
  className = '',
  style = {},
  ...props
}) => {
  const getBgColor = () => {
    switch (variant) {
      case 'raised':
        return 'var(--raised)';
      case 'nested':
        return 'var(--nested)';
      case 'surface':
      default:
        return 'var(--surface)';
    }
  };

  return (
    <div
      style={{
        backgroundColor: getBgColor(),
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: noPadding ? '0' : 'var(--space-5)',
        boxSizing: 'border-box',
        ...style,
      }}
      className={`nexoos-card ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
