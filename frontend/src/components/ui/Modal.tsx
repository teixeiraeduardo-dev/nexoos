import React, { useId } from 'react';
import { useDialogFocus } from '../../lib/useDialogFocus';
import { X } from 'lucide-react';
import { GlassModal } from '../glass/GlassModal';
import { useEffect } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
  closeOnOverlay?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = '520px',
  closeOnOverlay = true,
}) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <GlassModal onClose={onClose} closeOnOverlay={closeOnOverlay} ref={dialogRef} aria-labelledby={titleId} aria-describedby={description ? `${titleId}-description` : undefined}
      style={{
        width: '100%',
        maxWidth,
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '90dvh',
      }}
    >
        {/* Header */}
        <div
          style={{
            padding: '20px 16px 12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 id={titleId}
              style={{
                margin: 0,
                fontSize: 'var(--fs-xl)',
                fontWeight: 600,
                color: 'var(--text)',
              }}
            >
              {title}
            </h3>
            {description && (
              <p
                id={`${titleId}-description`}
                style={{
                  margin: '4px 0 0 0',
                  fontSize: 'var(--fs-sm)',
                  color: 'var(--text-muted)',
                }}
              >
                {description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Fechar"
            className="nexoos-icon-button"
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            padding: '8px 24px 24px',
            overflowY: 'auto',
            flex: 1,
          }}
        >
          {children}
        </div>
    </GlassModal>
  );
};
