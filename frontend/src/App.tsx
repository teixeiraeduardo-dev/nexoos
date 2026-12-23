import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { AuthFlow } from './features/auth/AuthFlow';
import { Shell, NavigationTab } from './components/layout/Shell';
import { isViewTab } from './components/layout/navigation';
import { Preloader } from './components/effects/Preloader';
import { UpdateNotice } from './components/feedback/UpdateNotice';
import { Button } from './components/ui/Button';
import { Logo } from './components/ui/Logo';
import { SettingsView, type SettingsTab } from './features/settings/SettingsView';
import { readAccountPreferences } from './lib/accountPreferences';
import { readLoaderStyle } from './lib/loaderStyle';
import type { User } from './types/auth';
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

/** Abertura: as palavras giram, a tela monta atrás delas, o carregamento sai e termina. */
type Opening = 'turning' | 'covering' | 'leaving' | 'gone';

export const AppContent: React.FC = () => {
  const { user, isLoading, connectionError, refresh } = useAuth();
  const [opening, setOpening] = useState<Opening>('turning');
  const [loaderStyle] = useState(readLoaderStyle);

  if (connectionError) {
    return (
      <main className="connection-screen" role="alert">
        <Logo variant="compact" width={56} height={56} decorative />
        <h1>Sem conexão com o NexoOS</h1>
        <p>{connectionError}</p>
        <Button variant="secondary" onClick={refresh}>Tentar novamente</Button>
      </main>
    );
  }

  // Na primeira abertura, preparar os efeitos de vidro ocupa a placa de vídeo por alguns segundos.
  // Por isso a tela só monta com as palavras assentadas: a pausa cai na frase completa, não no meio do giro.
  const ready = !isLoading && opening !== 'turning';
  return (
    <>
      {ready && (user ? <Workspace key={user.id} user={user} /> : <AuthFlow covered={opening === 'covering'} />)}
      {opening !== 'gone' && (
        <Preloader variant={loaderStyle} done={ready} onSettled={() => setOpening('covering')}
          onLeaving={() => setOpening('leaving')} onExited={() => setOpening('gone')} />
      )}
    </>
  );
};

/** Área de trabalho de uma conta. Trocar de conta remonta tudo, sem restos da anterior. */
function Workspace({ user }: { user: User }) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const retry = () => setRevision(value => value + 1);
    window.addEventListener('nexoos:retry', retry);
    return () => window.removeEventListener('nexoos:retry', retry);
  }, []);
  const [currentTab, setCurrentTab] = useState<NavigationTab>(() => {
    const start = readAccountPreferences(user).startTab;
    return isViewTab(start) ? start : 'dashboard';
  });
  const [selectedId, setSelectedId] = useState<number>();
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('profile');
  const navigate = (tab: NavigationTab, id?: number) => {
    setSelectedId(id);
    setCurrentTab(tab);
  };
  const openSettings = (tab: SettingsTab = 'profile') => {
    setSettingsTab(tab);
    setRevision(value => value + 1);
    navigate('settings');
  };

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
      case 'settings':
        return <SettingsView initialTab={settingsTab} />;
      default:
        return isViewTab(currentTab) ? <ModulePlaceholder tab={currentTab} /> : null;
    }
  };

  // Autenticado: renderiza o Shell principal com navegação
  return (
    <Shell currentTab={currentTab} onTabChange={navigate} onOpenSettings={openSettings}>
      <UpdateNotice />
      <React.Fragment key={`${currentTab}-${selectedId ?? 'list'}-${revision}`}>{renderActiveView()}</React.Fragment>
    </Shell>
  );
}

export const App: React.FC = () => {
  return <AppContent />;
};

export default App;
