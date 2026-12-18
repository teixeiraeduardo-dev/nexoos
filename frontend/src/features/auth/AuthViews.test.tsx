import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { SetupView } from './SetupView';
import { LoginView } from './LoginView';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../components/feedback/ToastProvider';
import { authApi } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  authApi: {
    getStatus: vi.fn().mockResolvedValue({ configured: false, authenticated: false, user: null }),
    setup: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

const show = (view: JSX.Element) => render(<ToastProvider><AuthProvider>{view}</AuthProvider></ToastProvider>);
const provider = (name: string) => screen.getByRole('button', { name: `Continuar com ${name}` });

describe('Auth Views', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(authApi.login).mockReset();
    vi.mocked(authApi.setup).mockReset();
  });

  it('mostra nome do app e as três opções de acesso', () => {
    show(<LoginView />);
    expect(screen.getByRole('heading', { name: 'NexoOS' })).toBeInTheDocument();
    for (const name of ['a Apple', 'o Google', 'e-mail']) expect(provider(name)).toBeInTheDocument();
    expect(screen.queryByText('Último acesso')).not.toBeInTheDocument();
  });

  it('informa que Apple e Google não estão configurados, sem simular acesso', () => {
    show(<LoginView />);
    fireEvent.click(provider('o Google'));
    expect(screen.getByRole('status')).toHaveTextContent(/o Google não está configurado nesta instalação/i);
    expect(authApi.login).not.toHaveBeenCalled();
    expect(localStorage.getItem('nexoos:last-auth')).toBeNull();
  });

  it('valida campos vazios no cadastro', async () => {
    show(<SetupView />);
    fireEvent.click(provider('e-mail'));
    for (const label of ['Nome', 'E-mail', 'Senha', 'Confirmar senha']) expect(screen.getByLabelText(label)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText(/informe um e-mail válido/i)).toBeInTheDocument();
    expect(authApi.setup).not.toHaveBeenCalled();
  });

  it('valida campos vazios no login', async () => {
    show(<LoginView />);
    fireEvent.click(provider('e-mail'));
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText(/informe seu e-mail e sua senha/i)).toBeInTheDocument();
  });

  it('lembra a última opção somente depois de um login concluído', async () => {
    vi.mocked(authApi.login).mockRejectedValueOnce({ message: 'Usuário ou senha incorretos.' });
    const first = show(<LoginView />);
    fireEvent.click(provider('e-mail'));
    fireEvent.change(screen.getByLabelText('E-mail ou usuário'), { target: { value: 'ana@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-segura' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.');
    expect(localStorage.getItem('nexoos:last-auth')).toBeNull();

    vi.mocked(authApi.login).mockResolvedValueOnce({ id: 1, username: 'ana@exemplo.com', displayName: 'Ana', role: 'ROLE_ADMIN', createdAt: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(localStorage.getItem('nexoos:last-auth')).toBe('email'));
    first.unmount();
    show(<LoginView />);
    expect(provider('e-mail')).toHaveAccessibleDescription('Último acesso');
  });
});
