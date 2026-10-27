import React, { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { ApiError } from '../../types/auth';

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
      setErrorMessage('Informe seu usuário e senha para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      await login({
        username: username.trim(),
        password,
      });
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setErrorMessage(apiErr.message || 'Usuário ou senha incorretos.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--ground)',
        padding: 'var(--space-4)',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: '400px', width: '100%' }}>
        {/* Identidade */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-ink)',
              fontWeight: 800,
              fontSize: '18px',
              marginBottom: '14px',
            }}
          >
            NX
          </div>
          <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, marginBottom: '4px' }}>
            Acesso ao NexoOS
          </h1>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Ambiente pessoal de produtividade e desenvolvimento
          </p>
        </div>

        {/* Card de Login */}
        <Card variant="surface" style={{ padding: 'var(--space-6)' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {errorMessage && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'var(--negative-dim)',
                  border: '1px solid var(--negative)',
                  color: 'var(--negative)',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <AlertCircle size={16} flex-shrink="0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Input
              label="Usuário"
              placeholder="Seu nome de usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
            />

            <Input
              label="Senha"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            <div style={{ marginTop: '8px' }}>
              <Button type="submit" variant="primary" size="lg" isLoading={isLoading} style={{ width: '100%' }}>
                <span>Entrar no Sistema</span>
                <ArrowRight size={16} />
              </Button>
            </div>
          </form>

          <div
            style={{
              marginTop: '18px',
              paddingTop: '14px',
              borderTop: '1px solid var(--rule)',
              textAlign: 'center',
              fontSize: 'var(--fs-xs)',
              color: 'var(--text-faint)',
            }}
          >
            Autenticação por Sessão Segura e Cookies HttpOnly
          </div>
        </Card>
      </div>
    </div>
  );
};
