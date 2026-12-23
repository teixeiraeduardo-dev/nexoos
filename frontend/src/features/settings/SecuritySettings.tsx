import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Trash2 } from 'lucide-react';
import { Switch } from '../../components/liquid-glass/controls/Switch';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { brand } from '../../components/ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { accountApi, authApi } from '../../lib/api';
import { RecoveryCodeDialog } from '../auth/RecoveryCodeDialog';
import { passwordErrors } from '../auth/validation';
import { FormError, Section, errorMessage, useAction } from './Section';

export function SecuritySettings() {
  return (
    <>
      <PasswordSection />
      <RememberSection />
      <RecoverySection />
      <DeleteSection />
    </>
  );
}

function PasswordSection() {
  const { user, updateUser } = useAuth();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, error, run } = useAction();
  if (!user) return null;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const found = passwordErrors(password, confirmation);
    if (user.hasPassword && !current) found.current = 'Informe a senha atual.';
    setErrors(found);
    if (Object.keys(found).length) return;
    const { ok, value } = await run(() => accountApi.changePassword(current, password), user.hasPassword ? 'Senha alterada.' : 'Senha definida.');
    if (ok && value) {
      updateUser(value);
      setCurrent(''); setPassword(''); setConfirmation('');
    }
  };

  return (
    <Section title={user.hasPassword ? 'Alterar senha' : 'Definir senha'}
      description={user.hasPassword ? 'Use pelo menos 8 caracteres.' : 'Esta conta entra com o Google. Defina uma senha para entrar também com o e-mail.'}>
      <form className="settings-form" onSubmit={save}>
        {user.hasPassword && (
          <Input label="Senha atual" type="password" value={current} onChange={event => setCurrent(event.target.value)}
            error={errors.current} autoComplete="current-password" />
        )}
        <div className="settings-pair">
          <Input label="Nova senha" type="password" value={password} onChange={event => setPassword(event.target.value)}
            error={errors.password} autoComplete="new-password" />
          <Input label="Confirmar nova senha" type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)}
            error={errors.confirmation} autoComplete="new-password" />
        </div>
        <FormError message={error} />
        <Button type="submit" isLoading={pending}>{user.hasPassword ? 'Alterar senha' : 'Definir senha'}</Button>
      </form>
    </Section>
  );
}

function RememberSection() {
  const { user, forgetSaved } = useAuth();
  const [saved, setSaved] = useState<boolean>();
  const { error, setError } = useAction();

  useEffect(() => {
    let alive = true;
    authApi.isCurrentSaved().then(value => { if (alive) setSaved(value); }).catch(() => { if (alive) setSaved(false); });
    return () => { alive = false; };
  }, []);
  if (!user) return null;

  const toggle = async (on: boolean) => {
    setSaved(on);
    setError(undefined);
    try {
      if (on) await authApi.saveCurrent(); else await forgetSaved(user.id);
    } catch (failure) {
      setSaved(!on);
      setError(errorMessage(failure, 'Não foi possível alterar.'));
    }
  };

  return (
    <Section title="Este computador" description="Contas salvas aparecem na tela de entrada e abrem sem senha. Ao redefinir a senha, todas deixam de ser lembradas.">
      {saved === undefined ? <p className="settings-note">Carregando…</p> : (
        <Switch size="sm" color={brand.life} label="Entrar sem senha neste computador" checked={saved} onChange={on => void toggle(on)} />
      )}
      <FormError message={error} />
      <p className="settings-note">Acesso com o Google: {user.googleLinked ? 'vinculado a esta conta.' : 'não vinculado.'}</p>
    </Section>
  );
}

function RecoverySection() {
  const { mailEnabled } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <Section title="Código de recuperação"
      description={mailEnabled
        ? 'Reserva para quando o e-mail não estiver disponível. Gerar outro invalida o anterior.'
        : 'Sem envio de e-mail configurado, este código é o único jeito de criar outra senha se você esquecer a atual.'}>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}><KeyRound size={16} aria-hidden="true" /> Gerar código</Button>
      <RecoveryCodeDialog isOpen={open} onClose={() => setOpen(false)} />
    </Section>
  );
}

function DeleteSection() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [typed, setTyped] = useState('');
  const { pending, error, run } = useAction();
  if (!user) return null;

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    const { ok } = await run(() => accountApi.deleteAccount(password), 'Conta excluída.', 'Não foi possível excluir a conta.');
    if (ok) await logout().catch(() => undefined);
  };

  return (
    <Section title="Excluir conta" tone="danger"
      description="Apaga esta conta e todas as tarefas, notas e projetos dela neste computador. As outras contas não mudam.">
      <Button type="button" variant="danger" onClick={() => setOpen(true)}><Trash2 size={16} aria-hidden="true" /> Excluir esta conta</Button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Excluir a conta?" maxWidth="440px"
        description="Não dá para desfazer. Exporte um backup antes se quiser guardar os dados.">
        <form className="settings-form" onSubmit={remove}>
          <Input label={`Digite ${user.displayName} para confirmar`} value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" />
          {user.hasPassword && (
            <Input label="Senha" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" />
          )}
          <FormError message={error} />
          <div className="settings-actions">
            <Button type="submit" variant="danger" isLoading={pending}
              disabled={typed.trim() !== user.displayName || (user.hasPassword && !password)}>Excluir para sempre</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
          </div>
        </form>
      </Modal>
    </Section>
  );
}
