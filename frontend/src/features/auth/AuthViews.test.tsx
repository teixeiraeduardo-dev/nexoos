import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthFlow } from './AuthFlow';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { ToastProvider } from '../../components/feedback/ToastProvider';
import { authApi } from '../../lib/api';
import type { SavedAccount, User } from '../../types/auth';

vi.mock('../../lib/api', () => ({
  authApi: {
    getStatus: vi.fn(), setup: vi.fn(), login: vi.fn(), logout: vi.fn(), recover: vi.fn(),
    startGoogle: vi.fn(), completeGoogle: vi.fn(),
    savedAccounts: vi.fn(), loginSaved: vi.fn(), forgetSaved: vi.fn(),
    sendResetCode: vi.fn(), resetPassword: vi.fn(),
  },
}));

const user: User = { id: 1, username: 'ana@exemplo.com', displayName: 'Ana', role: 'ROLE_ADMIN', createdAt: '', hasPassword: true, hasRecoveryCode: true,
  email: 'ana@exemplo.com', avatar: null, preferences: null, googleLinked: false };
const saved: SavedAccount = { id: 1, displayName: 'Ana', username: 'ana@exemplo.com', avatar: null };

function Screen() {
  const { user: account, isLoading } = useAuth();
  if (isLoading) return null;
  return account ? <p>App de {account.displayName}</p> : <AuthFlow />;
}

async function show({ configured = true, googleEnabled = false, mailEnabled = false, accounts = [] as SavedAccount[] } = {}) {
  vi.mocked(authApi.getStatus).mockResolvedValue({ configured, googleEnabled, mailEnabled, authenticated: false, user: null });
  vi.mocked(authApi.savedAccounts).mockResolvedValue(accounts);
  const view = render(<ToastProvider><AuthProvider><Screen /></AuthProvider></ToastProvider>);
  await screen.findByRole('heading', { level: 1 });
  return view;
}
/** A tela, sem a região oculta em que o kit repete as mensagens para leitores de tela. */
const page = () => within(screen.getByRole('main'));
const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Acesso, cadastro e recuperação', () => {
  beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('não oferece a Apple e só mostra o Google quando o servidor o habilita', async () => {
    const first = await show();
    expect(screen.queryByText(/apple/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /google/i })).not.toBeInTheDocument();
    first.unmount();
    await show({ googleEnabled: true });
    expect(screen.getByRole('button', { name: 'Entrar com o Google' })).toBeEnabled();
    expect(screen.queryByText(/apple/i)).not.toBeInTheDocument();
  });

  it('valida os campos do login sem chamar o servidor', async () => {
    await show();
    press('Entrar');
    await waitFor(() => expect(screen.getByLabelText('E-mail ou usuário')).toHaveAccessibleDescription('Informe seu e-mail.'));
    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription('Informe sua senha.');
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('mostra a recusa do servidor e entra depois de um login aceito', async () => {
    await show();
    type('E-mail ou usuário', 'ana@exemplo.com');
    type('Senha', 'senha-segura');
    vi.mocked(authApi.login).mockRejectedValueOnce({ message: 'Usuário ou senha incorretos.' });
    press('Entrar');
    expect(await page().findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.');
    expect(localStorage.getItem('nexoos:last-auth')).toBeNull();

    vi.mocked(authApi.login).mockResolvedValueOnce(user);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Entrar/ })).toBeEnabled(), { timeout: 4000 });
    press('Entrar');
    expect(await screen.findByText('App de Ana', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(localStorage.getItem('nexoos:last-auth')).toBe('email');
  }, 12_000);

  it('no cadastro, só abre o app depois que o código de recuperação foi guardado', async () => {
    await show({ configured: false });
    press('Criar conta');
    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(/informe um e-mail válido/i));
    expect(authApi.setup).not.toHaveBeenCalled();

    type('Nome da conta', 'Ana'); type('E-mail', ' Ana@Exemplo.com ');
    type('Senha', 'senha-segura'); type('Confirmar senha', 'senha-segura');
    vi.mocked(authApi.setup).mockResolvedValueOnce({ ...user, recoveryCode: 'AAAAA-BBBBB-CCCCC-DDDDD' });
    await waitFor(() => expect(screen.getByRole('button', { name: /^Criar conta/ })).toBeEnabled(), { timeout: 4000 });
    press('Criar conta');
    expect(await screen.findByText('AAAAA-BBBBB-CCCCC-DDDDD', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(authApi.setup).toHaveBeenCalledWith({ username: 'ana@exemplo.com', displayName: 'Ana', password: 'senha-segura', remember: true });
    expect(screen.queryByText('App de Ana')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir o NexoOS' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /guardei este código/i }));
    press('Abrir o NexoOS');
    expect(await screen.findByText('App de Ana', {}, { timeout: 4000 })).toBeInTheDocument();
  }, 15_000);

  it('permite criar outra conta mesmo com uma já configurada', async () => {
    await show();
    press('Criar conta');
    expect(screen.getByRole('heading', { name: 'Nova conta' })).toBeInTheDocument();
    press('Já tenho uma conta');
    expect(screen.getByRole('heading', { name: 'Entrar no NexoOS' })).toBeInTheDocument();
  });

  it('com contas salvas, entra na escolhida sem senha', async () => {
    await show({ accounts: [saved, { id: 2, displayName: 'Trabalho', username: 'ana@empresa.com', avatar: null }] });
    expect(screen.getByRole('heading', { name: 'Escolha uma conta' })).toBeInTheDocument();
    vi.mocked(authApi.loginSaved).mockResolvedValueOnce(user);
    press('Entrar como Ana');
    expect(await screen.findByText('App de Ana', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(authApi.loginSaved).toHaveBeenCalledWith(1);
  });

  it('redefine a senha com o código de 5 dígitos enviado por e-mail', async () => {
    await show({ mailEnabled: true });
    press('Esqueci minha senha');
    expect(screen.getByRole('heading', { name: 'Redefinir a senha' })).toBeInTheDocument();
    type('E-mail da conta', 'ana@exemplo.com');
    vi.mocked(authApi.sendResetCode).mockResolvedValueOnce(undefined);
    press('Enviar código');
    expect(await screen.findByRole('heading', { name: 'Confira seu e-mail' }, { timeout: 4000 })).toBeInTheDocument();
    expect(authApi.sendResetCode).toHaveBeenCalledWith('ana@exemplo.com');

    fireEvent.paste(screen.getByLabelText('Dígito 1 de 5'), { clipboardData: { getData: () => '12345' } });
    type('Senha', 'senha-nova-1'); type('Confirmar senha', 'senha-nova-1');
    vi.mocked(authApi.resetPassword).mockResolvedValueOnce(user);
    expect(screen.getByLabelText('Dígito 5 de 5')).toHaveValue('5');
    await waitFor(() => expect(screen.getByRole('button', { name: /^Redefinir senha/ })).toBeEnabled(), { timeout: 4000 });
    fireEvent.click(screen.getByRole('button', { name: /^Redefinir senha/ }));
    await waitFor(() => expect(authApi.resetPassword).toHaveBeenCalled());
    expect(await screen.findByText('App de Ana', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(authApi.resetPassword).toHaveBeenCalledWith({ email: 'ana@exemplo.com', code: '12345', password: 'senha-nova-1', remember: true });
  }, 12_000);

  it('sem e-mail configurado, troca a senha com o código de recuperação e mostra o novo', async () => {
    await show();
    press('Esqueci minha senha');
    expect(screen.getByRole('heading', { name: 'Criar uma nova senha' })).toBeInTheDocument();
    type('E-mail ou usuário', 'ana@exemplo.com'); type('Código de recuperação', 'AAAAA-BBBBB-CCCCC-DDDDD');
    type('Senha', 'senha-nova-1'); type('Confirmar senha', 'senha-nova-1');
    vi.mocked(authApi.recover).mockResolvedValueOnce({ ...user, recoveryCode: 'EEEEE-FFFFF-GGGGG-HHHHH' });
    press('Trocar senha');
    expect(await screen.findByText('EEEEE-FFFFF-GGGGG-HHHHH', {}, { timeout: 4000 })).toBeInTheDocument();
  }, 10_000);

  it('com o Google, espera o retorno do navegador e só então entra', async () => {
    await show({ googleEnabled: true });
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    vi.mocked(authApi.startGoogle).mockResolvedValue('https://accounts.google.com/o/oauth2/v2/auth?state=x');
    vi.mocked(authApi.completeGoogle)
      .mockResolvedValueOnce({ state: 'PENDING', message: null, user: null, recoveryCode: null })
      .mockResolvedValueOnce({ state: 'DONE', message: null, user, recoveryCode: null });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    press('Entrar com o Google');
    expect(await screen.findByText('Continue no navegador')).toBeInTheDocument();
    expect(tab.location.href).toContain('accounts.google.com');
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(screen.queryByText('App de Ana')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(screen.getByText('App de Ana')).toBeInTheDocument();
    expect(localStorage.getItem('nexoos:last-auth')).toBe('google');
  });

  it('com o Google recusado, explica e devolve o botão', async () => {
    await show({ googleEnabled: true });
    vi.spyOn(window, 'open').mockReturnValue({ location: {}, close: vi.fn() } as unknown as Window);
    vi.mocked(authApi.startGoogle).mockResolvedValue('https://accounts.google.com/x');
    vi.mocked(authApi.completeGoogle).mockResolvedValue({ state: 'FAILED', message: 'Acesso cancelado no Google.', user: null, recoveryCode: null });
    press('Entrar com o Google');
    expect(await screen.findByText('Acesso cancelado no Google.', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar com o Google' })).toBeEnabled();
  });
});
