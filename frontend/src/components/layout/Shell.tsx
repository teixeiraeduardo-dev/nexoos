import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, LogOut, RotateCw, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { Logo } from '../ui/Logo';
import { Tooltip } from '../ui/Tooltip';
import { GlobalSearchModal } from './GlobalSearchModal';
import { modules, type NavigationTab } from './navigation';
import { usePointerLighting } from './usePointerLighting';
import './command-deck.css';

export type { NavigationTab } from './navigation';

interface ShellProps {
  currentTab: NavigationTab;
  onTabChange: (tab: NavigationTab, id?: number) => void;
  children: ReactNode;
}

export function Shell({ currentTab, onTabChange, children }: ShellProps) {
  const { user, logout } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  usePointerLighting(workspace, currentTab, isSearchOpen);

  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const endSession = () => { void logout().catch(() => {}); };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!event.repeat) setIsSearchOpen(open => !open);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const activeModule = modules.find(module => module.views.some(view => view.id === currentTab)) ?? modules[0];
  const activeView = activeModule.views.find(view => view.id === currentTab) ?? activeModule.views[0];

  return (
    <div className="deck" data-module={activeModule.id} data-ui>
      <aside className="deck-sidebar">
        <div className="deck-brand"><Logo /></div>
        <nav className="deck-nav" aria-label="Módulos e telas">
          {modules.map(module => {
            const active = module.id === activeModule.id;
            const ModuleIcon = module.icon;
            return (
              <div className="deck-module" data-active={active} key={module.id}>
                <button type="button" className="deck-module-button" aria-current={active ? 'true' : undefined}
                  onClick={() => onTabChange(module.views[0].id)}>
                  <ModuleIcon size={18} aria-hidden="true" />
                  <span>{module.label}</span>
                </button>
                <ul className="deck-module-views" aria-label={module.label}>
                  {module.views.map(({ id, label, icon: Icon }) => (
                    <li key={id}>
                      <button type="button" className="deck-view-button"
                        aria-current={currentTab === id ? 'page' : undefined} onClick={() => onTabChange(id)}>
                        <Icon size={15} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="deck-account">
          <span className="deck-initials" aria-hidden="true">{user?.displayName?.slice(0, 2).toUpperCase() || 'US'}</span>
          <span className="deck-account-name">{user?.displayName}</span>
          <Tooltip content="Encerrar sessão" side="right">
            <button type="button" className="deck-icon-button" aria-label="Encerrar sessão" onClick={endSession}>
              <LogOut size={17} aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </aside>

      <div className="deck-frame">
        <header className="deck-header">
          <div className="deck-breadcrumb">
            <span>{activeModule.label}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <h1>{activeView.label}</h1>
          </div>
          <button type="button" className="deck-search-trigger" aria-label="Pesquisa global"
            aria-haspopup="dialog" onClick={() => setIsSearchOpen(true)}>
            <Search size={16} aria-hidden="true" />
            <span>Buscar no NexoOS</span>
            <kbd>Ctrl + K</kbd>
          </button>
        </header>
        <div className="deck-workspace" ref={workspace}>
          <div className="deck-spotlight" aria-hidden="true" />
          <main className="workspace deck-content">
            <ConnectionNotice />
            {children}
          </main>
        </div>
      </div>

      <GlobalSearchModal isOpen={isSearchOpen} onClose={closeSearch} onNavigate={onTabChange}
        actions={[
          { label: 'Recarregar tela', icon: RotateCw, run: () => window.dispatchEvent(new Event('nexoos:retry')) },
          { label: 'Encerrar sessão', icon: LogOut, run: endSession },
        ]}
      />
    </div>
  );
}
