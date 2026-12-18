import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export interface ConfirmOptions { title: string; description?: string; confirmLabel?: string; cancelLabel?: string; variant?: 'danger' | 'default' }
interface PendingConfirm extends ConfirmOptions { resolve: (value: boolean) => void }
const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const pendingRef = useRef(pending); pendingRef.current = pending;
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>(resolve => setPending({ ...options, resolve })), []);
  const finish = (result: boolean) => { pendingRef.current?.resolve(result); setPending(null); };
  return <ConfirmContext.Provider value={confirm}>{children}{pending && <Modal isOpen title={pending.title} description={pending.description}
    onClose={() => finish(false)} maxWidth="440px" closeOnOverlay={false}>
    <div className="feedback-confirm-actions">
      <Button type="button" variant="secondary" onClick={() => finish(false)}>{pending.cancelLabel ?? 'Cancelar'}</Button>
      <Button type="button" variant={pending.variant === 'danger' ? 'danger' : 'primary'} onClick={() => finish(true)}>{pending.confirmLabel ?? 'Confirmar'}</Button>
    </div>
  </Modal>}</ConfirmContext.Provider>;
}
export function useConfirm() { const confirm = useContext(ConfirmContext); if (!confirm) throw new Error('useConfirm deve ser usado dentro de ConfirmProvider.'); return confirm; }
