import { forwardRef, type HTMLAttributes } from 'react';

interface GlassPanelProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'header' | 'section' | 'aside';
  variant?: 'strong' | 'soft';
}

export const GlassPanel = forwardRef<HTMLElement, GlassPanelProps>(
  ({ as: Tag = 'div', variant = 'strong', className = '', children, ...props }, ref) => {
    return (
      <Tag {...props} ref={ref as React.Ref<HTMLDivElement>}
        className={`lg glass-panel ${className}`} data-glass={variant}>
        {children}
      </Tag>
    );
  },
);
GlassPanel.displayName = 'GlassPanel';
