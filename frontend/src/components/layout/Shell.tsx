import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, LogOut, PanelLeft, RotateCw, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { GlassPanel } from '../glass/GlassPanel';
import { GlassButton } from '../glass/GlassButton';
import { Logo } from '../ui/Logo';
import { Tooltip } from '../ui/Tooltip';
import { GlobalSearchModal } from './GlobalSearchModal';
import { modules, type NavigationTab } from './navigation';
import { usePointerLighting } from './usePointerLighting';
import { useDeckMotion } from './useDeckMotion';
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
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [keyboardExpanded, setKeyboardExpanded] = useState(false);
  const expanded = hovered || pinned || keyboardExpanded;
  const sidebarTimer = useRef<number>();
  const sidebar = useRef<HTMLElement>(null);
  const navItems = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  usePointerLighting(workspace, sidebar, currentTab, isSearchOpen);
  const navigate = useDeckMotion(content, wave, currentTab, onTabChange);

  const scheduleSidebar = (open: boolean, event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(sidebarTimer.current);
    if (open && event.currentTarget.querySelector(':focus-visible')) {
      setHovered(true);
      return;
    }
    sidebarTimer.current = window.setTimeout(() => setHovered(open), open ? 60 : 200);
  };

  useEffect(() => () => window.clearTimeout(sidebarTimer.current), []);

  useLayoutEffect(() => {
    const items = navItems.current;
    if (!items) return;
    const view = items.querySelector<HTMLElement>('[aria-current="page"]');
    const module = items.querySelector<HTMLElement>('[aria-current="true"]');
    const update = () => {
      const active = view?.offsetHeight ? view : module;
      if (active) items.style.setProperty('--indicator-y', `${active.offsetTop + active.offsetHeight / 2}px`);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(items);
    if (view) observer.observe(view);
    return () => observer.disconnect();
  }, [currentTab]);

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
    <div className="deck" data-module={activeModule.id}>
      <div className="glass-depth" aria-hidden="true" />
      <GlassPanel as="aside" className="deck-sidebar" ref={sidebar} data-open={expanded} refraction={expanded}
        onFocus={event => setKeyboardExpanded(event.target.matches(':focus-visible'))}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardExpanded(false); }}
        onPointerEnter={event => scheduleSidebar(true, event)}
        onPointerLeave={event => scheduleSidebar(false, event)}>
        <div className="deck-brand">
          <div className="deck-brand-mark"><Logo variant="compact" /></div>
          <div className="deck-brand-wordmark"><Logo /></div>
        </div>
        <button type="button" className="deck-module-button deck-pin" aria-label="Fixar barra lateral"
          aria-pressed={pinned} onClick={() => setPinned(value => !value)}>
          <PanelLeft size={18} aria-hidden="true" /><span>Fixar barra lateral</span>
        </button>
        <nav className="deck-nav" aria-label="Módulos e telas">
          <div className="deck-nav-items" ref={navItems}>
            <span className="deck-indicator" aria-hidden="true" />
          {modules.map(module => {
            const active = module.id === activeModule.id;
            const ModuleIcon = module.icon;
            return (
              <div className="deck-module" data-active={active} key={module.id}>
                <GlassButton glass={active && !expanded} variant="ghost" type="button" className="deck-module-button" aria-current={active ? 'true' : undefined}
                  aria-label={module.label}
                  onClick={event => navigate(module.views[0].id, undefined, event)}>
                  <ModuleIcon size={18} aria-hidden="true" />
                  <span>{module.label}</span>
                </GlassButton>
                <ul className="deck-module-views" aria-label={module.label}>
                  {module.views.map(({ id, label, icon: Icon }) => (
                    <li key={id}>
                      <GlassButton glass={currentTab === id} variant="ghost" type="button" className="deck-view-button"
                        aria-current={currentTab === id ? 'page' : undefined} onClick={event => navigate(id, undefined, event)}>
                        <Icon size={15} aria-hidden="true" />
                        <span>{label}</span>
                      </GlassButton>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          </div>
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
      </GlassPanel>

      <div className="deck-frame">
        <GlassPanel as="header" className="deck-header" refraction>
          <div className="deck-breadcrumb">
            <span>{activeModule.label}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <h1>{activeView.label}</h1>
          </div>
          <GlassButton glass variant="ghost" type="button" className="deck-search-trigger" aria-label="Pesquisa global"
            aria-haspopup="dialog" onClick={() => setIsSearchOpen(true)}>
            <Search size={16} aria-hidden="true" />
            <span>Buscar no NexoOS</span>
            <kbd>Ctrl + K</kbd>
          </GlassButton>
        </GlassPanel>
        <div className="deck-workspace" ref={workspace}>
          <div className="deck-dots" aria-hidden="true" />
          <div className="deck-spotlight" aria-hidden="true" />
          <main className="workspace deck-content" ref={content}>
            <ConnectionNotice />
            {children}
          </main>
          <div className="deck-wave-layer" aria-hidden="true"><div className="deck-wave" ref={wave} /></div>
        </div>
      </div>

      <div id="deck-overlays" />
      <GlobalSearchModal isOpen={isSearchOpen} onClose={closeSearch} onNavigate={navigate}
        actions={[
          { label: 'Recarregar tela', icon: RotateCw, run: () => window.dispatchEvent(new Event('nexoos:retry')) },
          { label: 'Encerrar sessão', icon: LogOut, run: endSession },
        ]}
      />
    </div>
  );
}
