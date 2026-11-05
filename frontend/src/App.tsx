import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { SetupView } from './features/auth/SetupView';
import { LoginView } from './features/auth/LoginView';
import { Shell, NavigationTab } from './components/layout/Shell';
import { DashboardView } from './features/dashboard/DashboardView';
import { TasksView } from './features/tasks/TasksView';
import { ProjectsView } from './features/projects/ProjectsView';
import { GoalsView } from './features/goals/GoalsView';
import { HabitsView } from './features/habits/HabitsView';
import { WeeklyReviewView } from './features/dashboard/WeeklyReviewView';
import { NotesView } from './features/notes/NotesView';
import { DevProjectsView } from './features/devpilot/DevProjectsView';
import { DevDiaryView } from './features/devpilot/DevDiaryView';
import { SnippetsView } from './features/devpilot/SnippetsView';
import { ErrorSolutionsView } from './features/devpilot/ErrorSolutionsView';
import { StudyTracksView } from './features/devpilot/StudyTracksView';
import { ModulePlaceholder } from './features/common/ModulePlaceholder';

export const AppContent: React.FC = () => {
  const { user, isConfigured, isLoading, connectionError, refresh } = useAuth();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const retry = () => setRevision(value => value + 1);
    window.addEventListener('nexoos:retry', retry);
    return () => window.removeEventListener('nexoos:retry', retry);
  }, []);
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');

  const [selectedId, setSelectedId] = useState<number>();
  const navigate = (tab: NavigationTab, id?: number) => {
    setSelectedId(id);
    setCurrentTab(tab);
  };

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

  if (connectionError) return <main className="connection-screen" role="alert"><h1>NexoOS</h1><p>{connectionError}</p><button onClick={refresh}>Tentar novamente</button></main>;

  // Primeiro acesso: sistema sem usuário configurado
  if (!isConfigured) {
    return <SetupView />;
  }

  // Não autenticado: exibe tela de login
  if (!user) {
    return <LoginView />;
  }

  const renderActiveView = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardView onNavigate={navigate} />;
      case 'tasks':
        return <TasksView selectedId={selectedId} />;
      case 'projects':
        return <ProjectsView selectedId={selectedId} />;
      case 'goals':
        return <GoalsView selectedId={selectedId} />;
      case 'habits':
        return <HabitsView selectedId={selectedId} />;
      case 'weekly_review':
        return <WeeklyReviewView />;
      case 'notes':
        return <NotesView selectedId={selectedId} />;
      case 'dev_projects':
        return <DevProjectsView selectedId={selectedId} />;
      case 'dev_diary':
        return <DevDiaryView selectedId={selectedId} />;
      case 'snippets':
        return <SnippetsView selectedId={selectedId} />;
      case 'error_solutions':
        return <ErrorSolutionsView selectedId={selectedId} />;
      case 'study_tracks':
        return <StudyTracksView selectedId={selectedId} />;
      default:
        return <ModulePlaceholder tab={currentTab} />;
    }
  };

  // Autenticado: renderiza o Shell principal com navegação
  return (
    <Shell currentTab={currentTab} onTabChange={navigate}>
      <React.Fragment key={`${currentTab}-${selectedId ?? 'list'}-${revision}`}>{renderActiveView()}</React.Fragment>
    </Shell>
  );
};

export const App: React.FC = () => {
  return <AppContent />;
};

export default App;
