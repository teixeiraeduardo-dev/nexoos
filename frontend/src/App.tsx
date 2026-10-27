import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { SetupView } from './features/auth/SetupView';
import { LoginView } from './features/auth/LoginView';
import { Shell, NavigationTab } from './components/layout/Shell';
import { DashboardPlaceholder } from './features/dashboard/DashboardPlaceholder';
import { ModulePlaceholder } from './features/common/ModulePlaceholder';

export const AppContent: React.FC = () => {
  const { user, isConfigured, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');

  if (isLoading) {
    return (
      <div
        style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--ground)',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-ink)',
            fontWeight: 800,
            fontSize: '18px',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
        >
          NX
        </div>
        <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
          Conectando ao NexoOS Local...
        </span>
      </div>
    );
  }

  // Primeiro acesso: sistema sem usuário configurado
  if (!isConfigured) {
    return <SetupView />;
  }

  // Não autenticado: exibe tela de login
  if (!user) {
    return <LoginView />;
  }

  // Autenticado: renderiza o Shell principal com navegação
  return (
    <Shell currentTab={currentTab} onTabChange={setCurrentTab}>
      {currentTab === 'dashboard' ? (
        <DashboardPlaceholder />
      ) : (
        <ModulePlaceholder tab={currentTab} />
      )}
    </Shell>
  );
};

export const App: React.FC = () => {
  return <AppContent />;
};

export default App;
