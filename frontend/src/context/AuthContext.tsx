import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, LoginPayload, SetupPayload } from '../types/auth';
import { authApi } from '../lib/api';

interface AuthContextType {
  user: User | null;
  isConfigured: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  setup: (payload: SetupPayload) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkStatus = async () => {
    setIsLoading(true);
    try {
      const status = await authApi.getStatus();
      setIsConfigured(status.configured);
      setUser(status.user);
    } catch (err) {
      console.error('Erro ao verificar status de autenticação:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const login = async (payload: LoginPayload) => {
    const loggedUser = await authApi.login(payload);
    setUser(loggedUser);
    setIsConfigured(true);
  };

  const setup = async (payload: SetupPayload) => {
    const createdUser = await authApi.setup(payload);
    setUser(createdUser);
    setIsConfigured(true);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isConfigured,
        isLoading,
        login,
        setup,
        logout,
        refresh: checkStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
