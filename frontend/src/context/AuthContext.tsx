import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { LoginPayload, NewAccount, RecoverPayload, ResetPasswordPayload, SavedAccount, SetupPayload, User } from '../types/auth';
import { authApi } from '../lib/api';
import { applyAccountPreferences } from '../lib/accountPreferences';

interface AuthContextType {
  user: User | null;
  isConfigured: boolean;
  /** Verdadeiro quando esta instalação tem credenciais do Google. */
  googleEnabled: boolean;
  /** Verdadeiro quando os códigos de 5 dígitos podem ser enviados por e-mail. */
  mailEnabled: boolean;
  /** Contas que entram sem senha neste computador. */
  savedAccounts: SavedAccount[];
  isLoading: boolean;
  connectionError: string | null;
  /** Abrem a sessão no servidor, mas o app só muda de tela com `enter`. */
  login: (payload: LoginPayload) => Promise<User>;
  loginSaved: (id: number) => Promise<User>;
  setup: (payload: SetupPayload) => Promise<NewAccount>;
  recover: (payload: RecoverPayload) => Promise<NewAccount>;
  sendResetCode: (email: string) => Promise<void>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<User>;
  forgetSaved: (id: number) => Promise<void>;
  reloadSaved: () => Promise<void>;
  enter: (user: User) => void;
  /** Atualiza os dados da conta conectada depois de uma alteração nas configurações. */
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isConfigured, setIsConfigured] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [mailEnabled, setMailEnabled] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reloadSaved = useCallback(async () => {
    try {
      setSavedAccounts(await authApi.savedAccounts());
    } catch {
      setSavedAccounts([]);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setConnectionError(null);
    try {
      const [status] = await Promise.all([authApi.getStatus(), reloadSaved()]);
      setIsConfigured(status.configured);
      setGoogleEnabled(status.googleEnabled);
      setMailEnabled(Boolean(status.mailEnabled));
      setUser(status.user);
      if (status.user) applyAccountPreferences(status.user);
    } catch {
      setConnectionError('Não foi possível conectar ao NexoOS. Inicie o servidor local e tente novamente.');
    } finally {
      setIsLoading(false);
    }
  }, [reloadSaved]);

  useEffect(() => {
    void refresh();
    const expire = () => { void reloadSaved().finally(() => setUser(null)); };
    window.addEventListener('nexoos:session-expired', expire);
    return () => window.removeEventListener('nexoos:session-expired', expire);
  }, [refresh, reloadSaved]);

  const enter = useCallback((account: User) => {
    applyAccountPreferences(account);
    setUser(account);
    setIsConfigured(true);
  }, []);

  const updateUser = useCallback((account: User) => setUser(account), []);

  const logout = useCallback(async () => {
    await authApi.logout();
    // A lista chega antes da tela de acesso, que escolhe por ela o primeiro passo.
    await reloadSaved();
    setUser(null);
  }, [reloadSaved]);

  const forgetSaved = useCallback(async (id: number) => {
    await authApi.forgetSaved(id);
    setSavedAccounts(current => current.filter(account => account.id !== id));
  }, []);

  return (
    <AuthContext.Provider value={{
      user, isConfigured, googleEnabled, mailEnabled, savedAccounts, isLoading, connectionError,
      login: authApi.login, loginSaved: authApi.loginSaved, setup: authApi.setup, recover: authApi.recover,
      sendResetCode: authApi.sendResetCode, resetPassword: authApi.resetPassword,
      forgetSaved, reloadSaved, enter, updateUser, logout, refresh,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
