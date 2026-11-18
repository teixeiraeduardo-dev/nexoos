import React, { useEffect, useState, useRef } from 'react';
import {
  Search,
  CheckSquare,
  FolderGit2,
  Target,
  Flame,
  FileText,
  Terminal,
  Code2,
  Bug,
  GraduationCap,
  ArrowRight,
  X,
} from 'lucide-react';
import { useDialogFocus } from '../../lib/useDialogFocus';
import { searchApi } from '../../lib/api';
import { GlobalSearchResponse, SearchResultItem, SearchResultType } from '../../types/search';
import { NavigationTab } from './Shell';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavigationTab, id?: number) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setResults(null);
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const data = await searchApi.global(query.trim());
        if (!cancelled) {
          setResults(data);
          setSelectedIndex(0);
        }
      } catch (err) {
        console.error('Falha na pesquisa global:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 180);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);

  // Handle keyboard navigation
  const allItems = results?.allResults || [];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (allItems.length > 0 ? (prev + 1) % allItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (allItems.length > 0 ? (prev - 1 + allItems.length) % allItems.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allItems[selectedIndex]) {
        handleSelectItem(allItems[selectedIndex]);
      }
    }
  };

  const handleSelectItem = (item: SearchResultItem) => {
    onNavigate(item.targetTab, item.id);
    onClose();
  };

  const getTypeIcon = (type: SearchResultType) => {
    switch (type) {
      case 'TASK':
        return <CheckSquare size={15} style={{ color: 'var(--accent)' }} />;
      case 'PROJECT':
        return <FolderGit2 size={15} style={{ color: '#38bdf8' }} />;
      case 'GOAL':
        return <Target size={15} style={{ color: '#f59e0b' }} />;
      case 'HABIT':
        return <Flame size={15} style={{ color: '#ef4444' }} />;
      case 'NOTE':
        return <FileText size={15} style={{ color: '#a855f7' }} />;
      case 'DEV_SESSION':
      case 'DEV_PROJECT':
        return <Terminal size={15} style={{ color: '#10b981' }} />;
      case 'SNIPPET':
        return <Code2 size={15} style={{ color: '#ec4899' }} />;
      case 'ERROR_SOLUTION':
        return <Bug size={15} style={{ color: '#f97316' }} />;
      case 'STUDY_TRACK':
        return <GraduationCap size={15} style={{ color: '#eab308' }} />;
      default:
        return <Search size={15} />;
    }
  };

  const getTypeLabel = (type: SearchResultType) => {
    switch (type) {
      case 'TASK':
        return 'Tarefas';
      case 'PROJECT':
        return 'Projetos';
      case 'GOAL':
        return 'Objetivos';
      case 'HABIT':
        return 'Hábitos';
      case 'NOTE':
        return 'Notas & Conhecimento';
      case 'DEV_SESSION':
        return 'Diário de Desenvolvimento';
      case 'DEV_PROJECT':
        return 'Projetos de Código';
      case 'SNIPPET':
        return 'Snippets';
      case 'ERROR_SOLUTION':
        return 'Erros & Soluções';
      case 'STUDY_TRACK':
        return 'Trilhas de Estudo';
      default:
        return type;
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
      }}
      onClick={onClose}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Pesquisa global" tabIndex={-1}
        style={{
          width: '90%',
          maxWidth: '640px',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '75vh',
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border)',
            backgroundColor: 'var(--ground)',
          }}
        >
          <Search size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <input aria-label="Pesquisar" maxLength={200}
            ref={inputRef}
            type="text"
            placeholder="Pesquisar em tarefas, notas, projetos, snippets, erros... (↑↓ Enter)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text)',
              fontSize: 'var(--fs-base)',
              fontFamily: 'inherit',
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px',
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Results Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)', fontSize: 'var(--fs-xs)' }}>
              Consultando dados locais...
            </div>
          ) : query.trim() && allItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
              Nenhum resultado encontrado para "<strong>{query}</strong>"
            </div>
          ) : !query.trim() ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)', fontSize: 'var(--fs-xs)' }}>
              Digite uma palavra-chave para buscar em todo o NexoOS (Tarefas, Notas, Projetos, Snippets, Erros, Trilhas).
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {allItems.map((item, idx) => {
                const isSelected = selectedIndex === idx;

                return (
                  <div
                    key={`${item.type}-${item.id}`}
                    onClick={() => handleSelectItem(item)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: isSelected ? 'var(--raised)' : 'transparent',
                      border: '1px solid',
                      borderColor: isSelected ? 'var(--accent)' : 'transparent',
                      cursor: 'pointer',
                      transition: 'all 0.1s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--ground)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {getTypeIcon(item.type)}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: 'var(--fs-sm)',
                              fontWeight: 600,
                              color: isSelected ? 'var(--accent-text)' : 'var(--text)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.title}
                          </span>
                          <span
                            style={{
                              fontSize: '10px',
                              padding: '1px 6px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: 'var(--ground)',
                              color: 'var(--text-muted)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            {getTypeLabel(item.type)}
                          </span>
                        </div>

                        {item.snippet && (
                          <span
                            style={{
                              fontSize: '11px',
                              color: 'var(--text-muted)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              marginTop: '2px',
                            }}
                          >
                            {item.snippet}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '11px' }}>
                      <ArrowRight size={13} style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div
          style={{
            padding: '10px 16px',
            backgroundColor: 'var(--ground)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            color: 'var(--text-muted)',
          }}
        >
          <span>Use <strong>↑</strong> <strong>↓</strong> para navegar, <strong>Enter</strong> para ir ao item</span>
          <span><strong>ESC</strong> para fechar</span>
        </div>
      </div>
    </div>
  );
};

