import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../types/auth';
import { AuthScreen, rememberProvider } from './AuthScreen';

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim() || !password) {
      setErrorMessage('Informe seu e-mail e sua senha para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      await login({ username: username.trim(), password });
      rememberProvider('email');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setErrorMessage(apiErr.message || 'E-mail ou senha incorretos.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScreen
      intro="Que bom ver você de novo."
      title="Entrar"
      description="Use o e-mail ou o nome de usuário da sua conta."
      error={errorMessage}
      onSubmit={handleSubmit}
      onBack={() => { setErrorMessage(null); setPassword(''); }}
    >
      <Input label="E-mail ou usuário" value={username} onChange={(e) => setUsername(e.target.value)}
        autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
      <Input label="Senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password" />
      <Button type="submit" variant="primary" size="lg" isLoading={isLoading}>Entrar</Button>
    </AuthScreen>
  );
};
