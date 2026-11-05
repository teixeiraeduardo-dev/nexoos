import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  FolderGit2,
  Target,
  Flame,
  CalendarDays,
  FileText,
  Code2,
  BookOpen,
  Bug,
  GraduationCap,
  Search,
  LogOut,
  ChevronRight,
  Database,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';
import { GlobalSearchModal } from './GlobalSearchModal';

export type NavigationTab =
  | 'dashboard'
  | 'tasks'
  | 'projects'
  | 'goals'
  | 'habits'
  | 'weekly_review'
  | 'notes'
  | 'dev_projects'
  | 'dev_diary'
  | 'snippets'
  | 'error_solutions'
  | 'study_tracks';

interface ShellProps {
  currentTab: NavigationTab;
  onTabChange: (tab: NavigationTab, id?: number) => void;
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({ currentTab, onTabChange, children }) => {
  const { user, logout } = useAuth();
  const [isHoveredRail, setIsHoveredRail] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const navItems: Array<{
    id: NavigationTab;
    label: string;
    icon: React.ReactNode;
    category: 'life' | 'brain' | 'dev';
  }> = [
    // LifeOS
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, category: 'life' },
    { id: 'tasks', label: 'Tarefas', icon: <CheckSquare size={18} />, category: 'life' },
    { id: 'projects', label: 'Projetos', icon: <FolderGit2 size={18} />, category: 'life' },
    { id: 'goals', label: 'Objetivos', icon: <Target size={18} />, category: 'life' },
    { id: 'habits', label: 'Hábitos', icon: <Flame size={18} />, category: 'life' },
    { id: 'weekly_review', label: 'Revisão Semanal', icon: <CalendarDays size={18} />, category: 'life' },

    // Second Brain
    { id: 'notes', label: 'Notas & Conhecimento', icon: <FileText size={18} />, category: 'brain' },

    // DevPilot
    { id: 'dev_projects', label: 'Projetos de Código', icon: <Terminal size={18} />, category: 'dev' },
    { id: 'dev_diary', label: 'Diário Dev', icon: <BookOpen size={18} />, category: 'dev' },
    { id: 'snippets', label: 'Snippets', icon: <Code2 size={18} />, category: 'dev' },
    { id: 'error_solutions', label: 'Erros & Soluções', icon: <Bug size={18} />, category: 'dev' },
    { id: 'study_tracks', label: 'Trilhas de Estudo', icon: <GraduationCap size={18} />, category: 'dev' },
  ];

  const currentItem = navItems.find((item) => item.id === currentTab);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', backgroundColor: 'var(--ground)' }}>
      {/* Icon Rail Lateral Esquerdo */}
      <aside
        style={{
          width: isHoveredRail ? '220px' : 'var(--rail-width)',
          backgroundColor: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: isHoveredRail ? 'flex-start' : 'center',
          padding: '16px 0',
          transition: 'width var(--transition-normal)',
          zIndex: 40,
          flexShrink: 0,
        }}
        onMouseEnter={() => setIsHoveredRail(true)}
        onMouseLeave={() => setIsHoveredRail(false)}
      >
        {/* Marca / Logo NexoOS */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: isHoveredRail ? '0 18px 20px 18px' : '0 0 20px 0',
            width: '100%',
            boxSizing: 'border-box',
            borderBottom: '1px solid var(--rule)',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-ink)',
              fontWeight: 800,
              fontSize: '14px',
              letterSpacing: '-0.05em',
              flexShrink: 0,
            }}
          >
            NX
          </div>
          {isHoveredRail && (
            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-base)', color: 'var(--text)', whiteSpace: 'nowrap' }}>
                NexoOS
              </span>
              <span style={{ fontSize: '10px', color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Ambiente Pessoal
              </span>
            </div>
          )}
        </div>

        {/* Itens de Navegação */}
        <nav style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '4px', flex: 1, overflowY: 'auto' }}>
          {navItems.map((item, index) => {
            const isActive = currentTab === item.id;
            const prevItem = navItems[index - 1];
            const isCategoryBreak = prevItem && prevItem.category !== item.category;

            return (
              <React.Fragment key={item.id}>
                {isCategoryBreak && (
                  <div
                    style={{
                      height: '1px',
                      backgroundColor: 'var(--rule)',
                      margin: '6px 14px',
                      width: isHoveredRail ? 'calc(100% - 28px)' : '24px',
                      alignSelf: isHoveredRail ? 'stretch' : 'center',
                    }}
                  />
                )}
                <button
                  onClick={() => onTabChange(item.id)}
                  title={item.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: isHoveredRail ? 'calc(100% - 16px)' : '42px',
                    margin: isHoveredRail ? '0 8px' : '0 auto',
                    padding: isHoveredRail ? '8px 12px' : '0',
                    height: '38px',
                    justifyContent: isHoveredRail ? 'flex-start' : 'center',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isActive ? 'var(--raised)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                    border: 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all var(--transition-fast)',
                    outline: 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--text)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--text-muted)';
                  }}
                >
                  {/* Linha indicadora de seleção ativa (Data Terminal move) */}
                  {isActive && (
                    <div
                      style={{
                        position: 'absolute',
                        left: isHoveredRail ? '0' : '-9px',
                        top: '8px',
                        bottom: '8px',
                        width: '2px',
                        backgroundColor: 'var(--accent)',
                        borderRadius: '2px',
                      }}
                    />
                  )}
                  <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>{item.icon}</span>
                  {isHoveredRail && (
                    <span
                      style={{
                        fontSize: 'var(--fs-sm)',
                        fontWeight: isActive ? 600 : 400,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.label}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Rodapé do Menu com Perfil e Logout */}
        <div
          style={{
            width: '100%',
            padding: isHoveredRail ? '12px 14px' : '12px 0',
            borderTop: '1px solid var(--rule)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isHoveredRail ? 'space-between' : 'center',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--raised)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--accent)',
                flexShrink: 0,
              }}
            >
              {user?.displayName ? user.displayName.substring(0, 2).toUpperCase() : 'US'}
            </div>
            {isHoveredRail && (
              <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    color: 'var(--text)',
                    whiteSpace: 'nowrap',
                    textOverflow: 'ellipsis',
                    overflow: 'hidden',
                    maxWidth: '100px',
                  }}
                >
                  {user?.displayName}
                </span>
                <span style={{ fontSize: '10px', color: 'var(--text-faint)' }}>Admin</span>
              </div>
            )}
          </div>
          {isHoveredRail && (
            <button
              onClick={() => logout()}
              title="Encerrar Sessão"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: '4px',
                borderRadius: 'var(--radius-xs)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, overflow: 'hidden' }}>
        {/* Barra Superior / Header */}
        <header
          style={{
            height: 'var(--header-height)',
            backgroundColor: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 var(--space-6)',
            flexShrink: 0,
          }}
        >
          {/* Breadcrumb e Título */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-faint)' }}>NexoOS</span>
            <ChevronRight size={14} color="var(--text-faint)" />
            <h1 style={{ fontSize: 'var(--fs-base)', fontWeight: 600, margin: 0, color: 'var(--text)' }}>
              {currentItem?.label || 'Visão Geral'}
            </h1>
          </div>

          {/* Indicadores do Sistema e Atalho de Busca */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Indicador de Conexão Localhost / Postgres */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: 'var(--fs-xs)',
                color: 'var(--text-muted)',
                backgroundColor: 'var(--nested)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Database size={12} color="var(--positive)" />
              <span className="font-mono" style={{ fontSize: '11px' }}>127.0.0.1:5432 (Postgres 18)</span>
            </div>

            {/* Tecla de Busca Global */}
            <button
              onClick={() => setIsSearchOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--raised)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 10px',
                color: 'var(--text-muted)',
                fontSize: 'var(--fs-xs)',
                cursor: 'pointer',
              }}
            >
              <Search size={13} />
              <span>Pesquisa global</span>
              <Badge variant="neutral" style={{ fontSize: '10px', padding: '1px 4px' }}>
                Ctrl + K
              </Badge>
            </button>
          </div>
        </header>

        {/* Área de Trabalho / Canvas */}
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 'var(--space-6)',
            backgroundColor: 'var(--ground)',
          }}
        >
          {children}
        </main>
      </div>

      {/* Modal de Pesquisa Global (Command Palette Ctrl+K) */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onTabChange}
      />
    </div>
  );
};
