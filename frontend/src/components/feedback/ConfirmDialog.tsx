import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import type { ConfirmOptions } from './ConfirmProvider';

interface ConfirmDialogProps extends ConfirmOptions { isOpen: boolean; onCancel: () => void; onConfirm: () => void }
export function ConfirmDialog({ isOpen, onCancel, onConfirm, title, description, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', variant = 'default' }: ConfirmDialogProps) {
  return <Modal isOpen={isOpen} onClose={onCancel} title={title} description={description} maxWidth="440px" closeOnOverlay={false}>
    <div className="feedback-confirm-actions"><Button type="button" variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
      <Button type="button" variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button></div>
  </Modal>;
}
