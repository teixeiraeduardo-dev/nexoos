import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import {
  GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle,
} from '../liquid-glass/glass-dialog';
import { GlassSlideToConfirm } from '../liquid-glass/glass-slide-to-confirm';
import { dialogOptics } from '../ui/Modal';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  /** Pede o gesto de deslizar em vez de um clique. Só para exclusões que levam outros registros junto. */
  slideLabel?: string;
}

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions>();
  const [open, setOpen] = useState(false);
  const settle = useRef<((value: boolean) => void) | undefined>(undefined);

  const finish = useCallback((result: boolean) => {
    settle.current?.(result);
    settle.current = undefined;
    setOpen(false);
  }, []);
  const confirm = useCallback((next: ConfirmOptions) => new Promise<boolean>(resolve => {
    settle.current?.(false);
    settle.current = resolve;
    setOptions(next);
    setOpen(true);
  }), []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <GlassDialog alert open={open} onOpenChange={next => { if (!next) finish(false); }}>
        {options && (
          <GlassDialogContent tint={0.86} dim={0.5} optics={dialogOptics} className={options.slideLabel ? 'w-[min(24rem,calc(100vw-2rem))]!' : ''}>
            <GlassDialogTitle>{options.title}</GlassDialogTitle>
            {options.description && <GlassDialogDescription>{options.description}</GlassDialogDescription>}
            {options.slideLabel && (
              // O aviso de conclusão aparece no trilho antes de o diálogo fechar.
              <GlassSlideToConfirm className="mt-2 w-full!" fillClassName="bg-red-500 text-white" successLabel="Confirmado"
                onConfirm={() => { window.setTimeout(() => finish(true), 450); }}>
                {options.slideLabel}
              </GlassSlideToConfirm>
            )}
            <GlassDialogFooter>
              <GlassDialogClose>{options.cancelLabel ?? 'Cancelar'}</GlassDialogClose>
              {!options.slideLabel && (
                <GlassDialogClose variant={options.variant === 'danger' ? 'destructive' : 'solid'} onClick={() => finish(true)}>
                  {options.confirmLabel ?? 'Confirmar'}
                </GlassDialogClose>
              )}
            </GlassDialogFooter>
          </GlassDialogContent>
        )}
      </GlassDialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm deve ser usado dentro de ConfirmProvider.');
  return confirm;
}
