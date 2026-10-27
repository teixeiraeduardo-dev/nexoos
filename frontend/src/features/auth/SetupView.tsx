import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { ApiError } from '../../types/auth';

export const SetupView: React.FC = () => {
  const { setup } = useAuth();
  const [username, setUsername] = useState('');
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
    if (!username.trim() || username.length < 3) {
      errors.username = 'O nome de usuário deve conter pelo menos 3 caracteres.';
    }
    if (!displayName.trim() || displayName.length < 2) {
      errors.displayName = 'O nome de exibição deve conter pelo menos 2 caracteres.';
    }
    if (!password || password.length < 8) {
      errors.password = 'A senha deve conter no mínimo 8 caracteres.';
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'A confirmação de senha não confere.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      await setup({
        username: username.trim().toLowerCase(),
        displayName: displayName.trim(),
        password,
      });
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.validationErrors) {
        setFieldErrors(apiErr.validationErrors);
      } else {
        setGeneralError(apiErr.message || 'Falha ao inicializar o usuário. Tente novamente.');
      }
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
      <div style={{ maxWidth: '460px', width: '100%' }}>
        {/* Cabeçalho do Setup */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-ink)',
              fontWeight: 800,
              fontSize: '20px',
              marginBottom: '16px',
            }}
          >
            NX
          </div>
          <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, marginBottom: '6px' }}>
            Inicialização do NexoOS
          </h1>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Nenhum usuário padrão existe no sistema. Defina sua conta de administrador local para iniciar.
          </p>
        </div>

        {/* Card do Formulário */}
        <Card variant="surface" style={{ padding: 'var(--space-6)' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {generalError && (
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
                <span>{generalError}</span>
              </div>
            )}

            <Input
              label="Nome de Usuário"
              placeholder="ex: eduardo"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={fieldErrors.username}
              helperText="Identificador único para login no notebook (somente letras, números e ponto)."
              autoComplete="username"
              autoFocus
            />

            <Input
              label="Nome de Exibição"
              placeholder="ex: Eduardo Silva"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={fieldErrors.displayName}
              helperText="Como você deseja ser chamado nas telas do sistema."
            />

            <Input
              label="Senha Mestre"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              helperText="Mínimo de 8 caracteres. Será criptografada com BCrypt (custo 12)."
              autoComplete="new-password"
            />

            <Input
              label="Confirmar Senha"
              type="password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
              autoComplete="new-password"
            />

            <div style={{ marginTop: '8px' }}>
              <Button type="submit" variant="primary" size="lg" isLoading={isLoading} style={{ width: '100%' }}>
                <span>Criar Conta e Acessar</span>
                <ArrowRight size={16} />
              </Button>
            </div>
          </form>

          {/* Rodapé de Informação de Segurança */}
          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid var(--rule)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: 'var(--fs-xs)',
              color: 'var(--text-faint)',
            }}
          >
            <ShieldCheck size={14} color="var(--positive)" />
            <span>Execução 100% local em 127.0.0.1. Sem envio de dados à nuvem.</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
