import { forwardRef, type HTMLAttributes } from 'react';
import { GlassPanel } from './GlassPanel';

interface GlassModalProps extends HTMLAttributes<HTMLElement> {
  onClose: () => void;
  refraction?: boolean;
}

export const GlassModal = forwardRef<HTMLElement, GlassModalProps>(
  ({ onClose, refraction = true, className = '', ...props }, ref) => (
    <div className="glass-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <GlassPanel {...props} className={`glass-dialog ${className}`} ref={ref} refraction={refraction}
        role="dialog" aria-modal="true" tabIndex={-1} />
    </div>
  ),
);
GlassModal.displayName = 'GlassModal';
