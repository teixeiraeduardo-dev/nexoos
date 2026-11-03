import React, { useState } from 'react';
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

  const renderActiveView = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardView onNavigate={setCurrentTab} />;
      case 'tasks':
        return <TasksView />;
      case 'projects':
        return <ProjectsView />;
      case 'goals':
        return <GoalsView />;
      case 'habits':
        return <HabitsView />;
      case 'weekly_review':
        return <WeeklyReviewView />;
      case 'notes':
        return <NotesView />;
      case 'dev_projects':
        return <DevProjectsView />;
      case 'dev_diary':
        return <DevDiaryView />;
      case 'snippets':
        return <SnippetsView />;
      case 'error_solutions':
        return <ErrorSolutionsView />;
      case 'study_tracks':
        return <StudyTracksView />;
      default:
        return <ModulePlaceholder tab={currentTab} />;
    }
  };

  // Autenticado: renderiza o Shell principal com navegação
  return (
    <Shell currentTab={currentTab} onTabChange={setCurrentTab}>
      {renderActiveView()}
    </Shell>
  );
};

export const App: React.FC = () => {
  return <AppContent />;
};

export default App;
