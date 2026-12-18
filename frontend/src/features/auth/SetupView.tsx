import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../types/auth';
import { AuthScreen, rememberProvider } from './AuthScreen';

const emailPattern = /^[a-z0-9_.+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export const SetupView: React.FC = () => {
  const { setup } = useAuth();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});

    const errors: Record<string, string> = {};
    if (!emailPattern.test(email.trim())) {
      errors.username = 'Informe um e-mail válido, como nome@exemplo.com.';
    }
    if (displayName.trim().length < 2) {
      errors.displayName = 'O nome deve ter pelo menos 2 caracteres.';
    }
    if (password.length < 8) {
      errors.password = 'A senha deve ter no mínimo 8 caracteres.';
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'As senhas não são iguais.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      await setup({ username: email.trim().toLowerCase(), displayName: displayName.trim(), password });
      rememberProvider('email');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.validationErrors) {
        const { username, displayName: name, password: secret, ...others } = apiErr.validationErrors;
        setFieldErrors(apiErr.validationErrors);
        if (!username && !name && !secret) setGeneralError(Object.values(others)[0] ?? apiErr.message);
      } else {
        setGeneralError(apiErr.message || 'Não foi possível criar a conta. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScreen
      intro="Tarefas, notas e código no mesmo lugar."
      title="Criar conta"
      description="O NexoOS usa uma única conta, guardada neste computador. Não há recuperação de senha: anote a sua."
      error={generalError}
      onSubmit={handleSubmit}
      onBack={() => { setGeneralError(null); setFieldErrors({}); setPassword(''); setConfirmPassword(''); }}
      canRestore
    >
      <Input label="Nome" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
        error={fieldErrors.displayName} autoComplete="name" autoFocus />
      <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.username} autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <div className="auth-fields">
        <Input label="Senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password} helperText="Mínimo de 8 caracteres." autoComplete="new-password" />
        <Input label="Confirmar senha" type="password" value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)} error={fieldErrors.confirmPassword} autoComplete="new-password" />
      </div>
      <Button type="submit" variant="primary" size="lg" isLoading={isLoading}>Criar conta</Button>
    </AuthScreen>
  );
};
