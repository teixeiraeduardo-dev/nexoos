import { ButtonHTMLAttributes, forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  glass?: boolean;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ children, variant = 'primary', size = 'md', glass = variant === 'primary', isLoading, disabled, className = '', ...props }, ref) => (
    <button
      {...props}
      ref={ref}
      className={`lg lg--pill nexoos-btn ${className}`}
      data-variant={variant}
      data-glass={glass ? 'soft' : undefined}
      data-size={size}
      aria-busy={isLoading || props['aria-busy']}
      disabled={disabled || isLoading}
    >
      {isLoading && <LoaderCircle className="nexoos-btn-spinner" size={14} aria-hidden="true" />}
      {children}
    </button>
  )
);

GlassButton.displayName = 'GlassButton';
