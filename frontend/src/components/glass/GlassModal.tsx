import { forwardRef, type HTMLAttributes } from 'react';
import { GlassPanel } from './GlassPanel';

interface GlassModalProps extends HTMLAttributes<HTMLElement> {
  onClose: () => void;
}

export const GlassModal = forwardRef<HTMLElement, GlassModalProps>(
  ({ onClose, className = '', ...props }, ref) => (
    <div className="glass-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <GlassPanel {...props} className={`glass-dialog ${className}`} ref={ref}
        role="dialog" aria-modal="true" tabIndex={-1} />
    </div>
  ),
);
GlassModal.displayName = 'GlassModal';
