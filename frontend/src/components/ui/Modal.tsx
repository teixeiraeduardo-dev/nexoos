import type { CSSProperties, ReactNode, TransitionEvent } from 'react';
import { X } from 'lucide-react';
import { GlassDialog, GlassDialogContent, GlassDialogDescription, GlassDialogTitle } from '../liquid-glass/glass-dialog';
import { DialogClose } from '@ui-sdk/react/dialog';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: string;
  closeOnOverlay?: boolean;
}

/**
 * Diálogo de formulário sobre GlassDialog. O vidro é mais denso que o padrão do kit porque estes
 * painéis têm campos e textos longos.
 */
export function Modal({ isOpen, onClose, title, description, children, maxWidth = '520px', closeOnOverlay = true }: ModalProps) {
  return (
    <GlassDialog open={isOpen} dismissible={closeOnOverlay} onOpenChange={open => { if (!open) onClose(); }}>
      <GlassDialogContent className="nexoos-dialog" dim={0.5} tint={0.9} blur={18} optics={dialogOptics}
        onTransitionEnd={remeasureGlass} style={{ '--dialog-width': maxWidth } as CSSProperties}>
        <header className="nexoos-dialog-header">
          <div>
            <GlassDialogTitle>{title}</GlassDialogTitle>
            {description && <GlassDialogDescription className="mt-1!">{description}</GlassDialogDescription>}
          </div>
          <DialogClose aria-label="Fechar" className="nexoos-icon-button"><X size={18} aria-hidden="true" /></DialogClose>
        </header>
        <div className="nexoos-dialog-body">{children}</div>
      </GlassDialogContent>
    </GlassDialog>
  );
}

/**
 * O diálogo entra em escala, e os controles de vidro dentro dele se medem nesse instante. Quando a
 * entrada termina, o evento que o motor do kit usa para refazer as medidas é disparado.
 */
function remeasureGlass(event: TransitionEvent<HTMLElement>) {
  if (event.propertyName === 'scale' && event.target === event.currentTarget) window.dispatchEvent(new Event('resize'));
}

/** Vidro no tom do Oceano em vez do preto do kit. */
export const dialogOptics = { dark: { tintColor: '#0d2029', borderColor: '#9fc6d2', borderAlpha: 0.4 } };
