import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SetupView } from './SetupView';
import { LoginView } from './LoginView';
import { AuthProvider } from '../../context/AuthContext';

// Mock do authApi
vi.mock('../../lib/api', () => ({
  authApi: {
    getStatus: vi.fn().mockResolvedValue({ configured: false, authenticated: false, user: null }),
    setup: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('Auth Views', () => {
  it('deve renderizar a tela de Setup com todos os campos obrigatórios', async () => {
    render(
      <AuthProvider>
        <SetupView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /inicialização do nexoos/i })).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/nome de usuário/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nome de exibição/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^senha mestre$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirmar senha/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /criar conta e acessar/i })).toBeInTheDocument();
  });

  it('deve exibir validação ao tentar submeter Setup com campos vazios', async () => {
    render(
      <AuthProvider>
        <SetupView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /criar conta e acessar/i })).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', { name: /criar conta e acessar/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/o nome de usuário deve conter pelo menos 3 caracteres/i)).toBeInTheDocument();
  });

  it('deve renderizar a tela de Login com campos de usuário e senha', async () => {
    render(
      <AuthProvider>
        <LoginView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /acesso ao nexoos/i })).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/usuário/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /entrar no sistema/i })).toBeInTheDocument();
  });

  it('deve exibir mensagem de validação ao tentar logar com campos vazios', async () => {
    render(
      <AuthProvider>
        <LoginView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /entrar no sistema/i })).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', { name: /entrar no sistema/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/informe seu usuário e senha para continuar/i)).toBeInTheDocument();
  });
});
