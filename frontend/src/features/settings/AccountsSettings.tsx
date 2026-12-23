import { useEffect, useState } from 'react';
import { LogIn, LogOut, Plus, X } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { openAuthAt } from '../auth/authStep';
import { FormError, Section, errorMessage } from './Section';

/** Contas deste computador: trocar sem senha, acrescentar outra, sair ou deixar de lembrar. */
export function AccountsSettings() {
  const { user, savedAccounts, loginSaved, enter, forgetSaved, logout, reloadSaved } = useAuth();
  const [busy, setBusy] = useState<number>();
  const [error, setError] = useState<string>();
  // Uma conta criada ou salva depois da abertura só entra na lista ao recarregar.
  useEffect(() => { void reloadSaved(); }, [reloadSaved]);
  if (!user) return null;
  const others = savedAccounts.filter(account => account.id !== user.id);

  const switchTo = async (id: number) => {
    setBusy(id);
    setError(undefined);
    try {
      enter(await loginSaved(id));
    } catch (failure) {
      setError(errorMessage(failure, 'Não foi possível trocar de conta.'));
      setBusy(undefined);
    }
  };
  const leave = (step?: 'login' | 'signup') => {
    if (step) openAuthAt(step);
    void logout().catch(() => undefined);
  };

  return (
    <>
      <Section title="Contas neste computador" description="Cada conta tem os próprios dados. As salvas trocam sem senha.">
        <ul className="settings-accounts">
          <li data-current="true">
            <Avatar name={user.displayName} src={user.avatar} seed={user.id} size={36} />
            <span><strong>{user.displayName}</strong><small>{user.email ?? user.username}</small></span>
            <span className="settings-badge">Conectada</span>
          </li>
          {others.map(account => (
            <li key={account.id}>
              <Avatar name={account.displayName} src={account.avatar} seed={account.id} size={36} />
              <span><strong>{account.displayName}</strong><small>{account.username}</small></span>
              <Button type="button" size="sm" variant="secondary" isLoading={busy === account.id} disabled={busy !== undefined}
                aria-label={`Trocar para ${account.displayName}`} onClick={() => void switchTo(account.id)}>
                <LogIn size={15} aria-hidden="true" /> Trocar
              </Button>
              <button type="button" className="settings-icon-button" aria-label={`Esquecer ${account.displayName} neste computador`}
                title="Esquecer neste computador" onClick={() => void forgetSaved(account.id)}>
                <X size={15} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <FormError message={error} />
        <div className="settings-actions">
          <Button type="button" variant="secondary" onClick={() => leave('signup')}><Plus size={16} aria-hidden="true" /> Criar outra conta</Button>
          <Button type="button" variant="ghost" onClick={() => leave('login')}><LogIn size={16} aria-hidden="true" /> Entrar com outra conta</Button>
        </div>
      </Section>
      <Section title="Sair" description="Encerra a sessão desta conta. Se ela estiver salva, continua na tela de entrada.">
        <Button type="button" variant="ghost" onClick={() => leave()}><LogOut size={16} aria-hidden="true" /> Encerrar sessão</Button>
      </Section>
    </>
  );
}
