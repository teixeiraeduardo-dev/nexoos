import { ButtonHTMLAttributes, forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', size = 'md', isLoading, disabled, className = '', ...props }, ref) => (
    <button
      {...props}
      ref={ref}
      className={`nexoos-btn ${className}`}
      data-variant={variant}
      data-size={size}
      aria-busy={isLoading || props['aria-busy']}
      disabled={disabled || isLoading}
    >
      {isLoading && <LoaderCircle className="nexoos-btn-spinner" size={14} aria-hidden="true" />}
      {children}
    </button>
  )
);

Button.displayName = 'Button';
