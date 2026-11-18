import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { GlassRefraction } from './GlassRefraction';

interface GlassPanelProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'header' | 'section' | 'aside';
  variant?: 'strong' | 'soft';
  refraction?: boolean;
}

export const GlassPanel = forwardRef<HTMLElement, GlassPanelProps>(
  ({ as: Tag = 'div', variant = 'strong', refraction, className = '', children, ...props }, ref) => {
    const surface = useRef<HTMLElement>(null);
    useImperativeHandle(ref, () => surface.current!, []);

    return (
      <Tag {...props} ref={surface as React.Ref<HTMLDivElement>}
        className={`glass-panel ${className}`} data-glass={variant}
        data-glass-lens={refraction || undefined}>
        {refraction && <GlassRefraction surface={surface} />}
        {children}
      </Tag>
    );
  },
);
GlassPanel.displayName = 'GlassPanel';
