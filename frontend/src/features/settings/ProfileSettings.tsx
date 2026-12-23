import { useRef, useState, type FormEvent } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { accountApi } from '../../lib/api';
import { CodeInput } from '../auth/CodeInput';
import { isEmail } from '../auth/validation';
import { prepareAvatar } from './avatarImage';
import { FormError, Section, useAction } from './Section';

export function ProfileSettings() {
  return (
    <>
      <PhotoSection />
      <NameSection />
      <EmailSection />
    </>
  );
}

function PhotoSection() {
  const { user, updateUser } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const { pending, error, setError, run } = useAction();
  if (!user) return null;

  const choose = async (file?: File) => {
    if (!file) return;
    let avatar: string;
    try {
      avatar = await prepareAvatar(file);
    } catch (failure) {
      setError((failure as Error).message);
      return;
    }
    const { ok, value } = await run(() => accountApi.setAvatar(avatar), 'Foto atualizada.');
    if (ok && value) updateUser(value);
  };

  return (
    <Section title="Foto de perfil" description="Aparece no menu da conta e na escolha de contas ao entrar.">
      <div className="settings-photo">
        <Avatar name={user.displayName} src={user.avatar} seed={user.id} size={88} />
        <div className="settings-actions">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden
            onChange={event => { void choose(event.target.files?.[0]); event.target.value = ''; }} />
          <Button type="button" variant="secondary" isLoading={pending} onClick={() => input.current?.click()}>
            <Camera size={16} aria-hidden="true" /> {user.avatar ? 'Trocar foto' : 'Escolher foto'}
          </Button>
          {user.avatar && (
            <Button type="button" variant="ghost" disabled={pending}
              onClick={async () => { const { ok, value } = await run(() => accountApi.removeAvatar(), 'Foto removida.'); if (ok && value) updateUser(value); }}>
              <Trash2 size={16} aria-hidden="true" /> Remover
            </Button>
          )}
        </div>
      </div>
      <FormError message={error} />
    </Section>
  );
}

function NameSection() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const { pending, error, setError, run } = useAction();
  if (!user) return null;
  const changed = name.trim() !== user.displayName;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return setError('O nome precisa de pelo menos 2 letras.');
    const { ok, value } = await run(() => accountApi.updateProfile(name.trim()), 'Nome atualizado.');
    if (ok && value) updateUser(value);
  };

  return (
    <Section title="Nome da conta" description="Pode ser seu nome ou um apelido, como Pessoal ou Trabalho.">
      <form className="settings-inline-form" onSubmit={save}>
        <Input label="Nome" value={name} onChange={event => setName(event.target.value)} maxLength={100} error={error} autoComplete="name" />
        <Button type="submit" disabled={!changed} isLoading={pending}>Salvar nome</Button>
      </form>
    </Section>
  );
}

function EmailSection() {
  const { user, updateUser, mailEnabled } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sentTo, setSentTo] = useState<string>();
  const [code, setCode] = useState('');
  const { pending, error, setError, run } = useAction();
  if (!user) return null;
  const current = user.email ?? user.username;

  const request = async (event: FormEvent) => {
    event.preventDefault();
    const target = email.trim().toLowerCase();
    if (!isEmail(target)) return setError('Informe um e-mail válido.');
    if (user.hasPassword && !password) return setError('Confirme com a senha atual.');
    const { ok } = await run(() => accountApi.requestEmailChange(target, password), undefined, 'Não foi possível enviar o código.');
    if (ok) { setSentTo(target); setCode(''); setPassword(''); }
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== 5) return setError('Digite os 5 dígitos do código.');
    const { ok, value } = await run(() => accountApi.confirmEmailChange(code), 'E-mail alterado.');
    if (ok && value) { updateUser(value); setSentTo(undefined); setEmail(''); }
  };

  return (
    <Section title="E-mail" description={<>Atual: <strong>{current}</strong>. É com ele que você entra e recebe os códigos.</>}>
      {!mailEnabled ? (
        <p className="settings-note">
          Para trocar o e-mail, o NexoOS precisa enviar um código ao novo endereço. Configure o envio de e-mail
          (arquivo <code>email.json</code> na pasta de dados) e volte aqui.
        </p>
      ) : !sentTo ? (
        <form className="settings-form" onSubmit={request}>
          <Input label="Novo e-mail" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" />
          {user.hasPassword && (
            <Input label="Senha atual" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" />
          )}
          <FormError message={error} />
          <Button type="submit" isLoading={pending}>Enviar código</Button>
        </form>
      ) : (
        <form className="settings-form" onSubmit={confirm}>
          <p className="settings-note">Enviamos um código de 5 dígitos para <strong>{sentTo}</strong>. O e-mail só muda depois da confirmação.</p>
          <CodeInput value={code} onChange={setCode} autoFocus />
          <FormError message={error} />
          <div className="settings-actions">
            <Button type="submit" isLoading={pending}>Confirmar novo e-mail</Button>
            <Button type="button" variant="ghost" onClick={() => { setSentTo(undefined); setError(undefined); }}>Cancelar</Button>
          </div>
        </form>
      )}
    </Section>
  );
}
