import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../lib/api';
import type { ApiError } from '../../types/auth';
import { RecoveryCode } from './RecoveryCode';
import './auth.css';

/** Gera um novo código de recuperação para quem já está na conta. O anterior deixa de valer. */
export function RecoveryCodeDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Código de recuperação" maxWidth="440px" closeOnOverlay={false}
      description="Ele permite criar outra senha se você esquecer a atual.">
      {isOpen && <RecoveryCodeForm onClose={onClose} />}
    </Modal>
  );
}

function RecoveryCodeForm({ onClose }: { onClose: () => void }) {
  const { user, enter } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [code, setCode] = useState<string>();
  const [kept, setKept] = useState(false);
  const needsPassword = user?.hasPassword !== false;

  const generate = async (event: FormEvent) => {
    event.preventDefault();
    if (needsPassword && !password) return setError('Informe sua senha atual.');
    setIsLoading(true);
    setError(undefined);
    try {
      setCode(await authApi.replaceRecoveryCode(password));
      if (user) enter({ ...user, hasRecoveryCode: true });
    } catch (failure) {
      setError((failure as ApiError).message ?? 'Não foi possível gerar o código.');
    } finally {
      setIsLoading(false);
    }
  };

  if (code) {
    return (
      <div className="recovery-dialog">
        <RecoveryCode code={code} kept={kept} onKeptChange={setKept} />
        <div className="feedback-confirm-actions"><Button type="button" disabled={!kept} onClick={onClose}>Concluir</Button></div>
      </div>
    );
  }
  return (
    <form className="recovery-dialog" onSubmit={generate} noValidate>
      <p>{user?.hasRecoveryCode
        ? 'O código atual não pode ser exibido de novo. Ao gerar outro, o anterior deixa de valer.'
        : 'Esta conta ainda não tem um código.'}</p>
      {needsPassword
        ? <Input label="Senha atual" type="password" autoComplete="current-password" value={password} error={error}
            onChange={event => setPassword(event.target.value)} />
        : error && <p role="alert">{error}</p>}
      <div className="feedback-confirm-actions">
        <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button type="submit" isLoading={isLoading}>Gerar código</Button>
      </div>
    </form>
  );
}
