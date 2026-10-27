import React, { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  style = {},
  ...props
}) => {
  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-ink)',
          border: 'none',
          fontWeight: 600,
        };
      case 'secondary':
        return {
          backgroundColor: 'var(--raised)',
          color: 'var(--text)',
          border: '1px solid var(--border)',
          fontWeight: 500,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'var(--text)',
          border: '1px solid var(--border)',
          fontWeight: 500,
        };
      case 'danger':
        return {
          backgroundColor: 'var(--negative-dim)',
          color: 'var(--negative)',
          border: '1px solid var(--negative)',
          fontWeight: 500,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: 'var(--text-muted)',
          border: 'none',
          fontWeight: 500,
        };
    }
  };

  const getSizeStyles = (): React.CSSProperties => {
    switch (size) {
      case 'sm':
        return {
          height: '28px',
          padding: '0 10px',
          fontSize: 'var(--fs-xs)',
          borderRadius: 'var(--radius-sm)',
        };
      case 'md':
        return {
          height: '36px',
          padding: '0 14px',
          fontSize: 'var(--fs-base)',
          borderRadius: 'var(--radius-sm)',
        };
      case 'lg':
        return {
          height: '42px',
          padding: '0 18px',
          fontSize: 'var(--fs-md)',
          borderRadius: 'var(--radius-md)',
        };
    }
  };

  const baseStyles: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    opacity: disabled || isLoading ? 0.6 : 1,
    transition: 'all var(--transition-fast)',
    whiteSpace: 'nowrap',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    boxSizing: 'border-box',
    ...getVariantStyles(),
    ...getSizeStyles(),
    ...style,
  };

  return (
    <button
      disabled={disabled || isLoading}
      style={baseStyles}
      className={`nexoos-btn ${className}`}
      {...props}
    >
      {isLoading ? (
        <span
          style={{
            display: 'inline-block',
            width: '14px',
            height: '14px',
            border: '2px solid currentColor',
            borderRightColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
          }}
        />
      ) : null}
      {children}
    </button>
  );
};
