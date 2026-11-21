import { GlassModal } from '../glass/GlassModal';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  ArrowRight, BookOpen, Bug, CheckSquare, Code2, FileText, Flame, FolderGit2,
  GraduationCap, Search, Target, Terminal, X, type LucideIcon,
} from 'lucide-react';
import { useDialogFocus } from '../../lib/useDialogFocus';
import { searchApi } from '../../lib/api';
import type { SearchResultItem, SearchResultType } from '../../types/search';
import { modules, type NavigationTab } from './navigation';

interface Action {
  label: string;
  icon: LucideIcon;
  run: () => void;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavigationTab, id?: number, event?: MouseEvent<HTMLElement>) => void;
  actions?: Action[];
}

interface Command extends Action {
  key: string;
  context?: string;
  detail?: string;
  run: (event?: MouseEvent<HTMLElement>) => void;
}

const recordTypes: Record<SearchResultType, { icon: LucideIcon; label: string }> = {
  TASK: { icon: CheckSquare, label: 'Tarefas' },
  PROJECT: { icon: FolderGit2, label: 'Projetos' },
  GOAL: { icon: Target, label: 'Objetivos' },
  HABIT: { icon: Flame, label: 'Hábitos' },
  NOTE: { icon: FileText, label: 'Notas & Conhecimento' },
  DEV_SESSION: { icon: BookOpen, label: 'Diário de Desenvolvimento' },
  DEV_PROJECT: { icon: Terminal, label: 'Projetos de Código' },
  SNIPPET: { icon: Code2, label: 'Snippets' },
  ERROR_SOLUTION: { icon: Bug, label: 'Erros & Soluções' },
  STUDY_TRACK: { icon: GraduationCap, label: 'Trilhas de Estudo' },
};

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function GlobalSearchModal({ isOpen, onClose, onNavigate, actions = [] }: GlobalSearchModalProps) {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const activeOption = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<{ term: string; items: SearchResultItem[]; failed?: boolean }>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const term = query.trim();

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setRemote(undefined);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !term) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchApi.global(term);
        if (!cancelled) setRemote({ term, items: data.allResults });
      } catch {
        if (!cancelled) setRemote({ term, items: [], failed: true });
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [term, isOpen]);

  useEffect(() => {
    activeOption.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedIndex]);

  if (!isOpen) return null;

  const matches = (text: string) => normalize(text).includes(normalize(term));
  const go = (tab: NavigationTab, id?: number) => (event?: MouseEvent<HTMLElement>) => {
    if (event?.detail) onNavigate(tab, id, event);
    else if (id !== undefined) onNavigate(tab, id);
    else onNavigate(tab);
  };
  const groups: Array<{ label: string; commands: Command[] }> = [
    {
      label: 'Módulos',
      commands: modules.filter(module => matches(module.label)).map(module => ({
        key: module.id, label: module.label, icon: module.icon, run: go(module.views[0].id),
      })),
    },
    {
      label: 'Telas',
      commands: term ? modules.flatMap(module => module.views
        .filter(view => matches(`${view.label} ${module.label}`))
        .map(view => ({
          key: view.id, label: view.label, context: module.label,
          icon: view.icon, run: go(view.id),
        }))) : [],
    },
    {
      label: 'Ações',
      commands: actions.filter(action => matches(action.label)).map(action => ({ ...action, key: action.label })),
    },
    {
      label: 'Itens',
      commands: term && remote?.term === term ? remote.items.map(item => ({
        key: `${item.type}-${item.id}`, label: item.title, context: recordTypes[item.type]?.label ?? item.type,
        icon: recordTypes[item.type]?.icon ?? Search, detail: item.snippet,
        run: go(item.targetTab, item.id),
      })) : [],
    },
  ];
  const commands = groups.flatMap(group => group.commands);
  const index = Math.min(selectedIndex, commands.length - 1);
  const selected = commands[index];
  const optionId = (command: Command) => `${listId}-${command.key.replace(/ /g, '-')}`;

  const execute = (command: Command, event?: MouseEvent<HTMLElement>) => {
    onClose();
    command.run(event);
  };

  const updateQuery = (value: string) => {
    if (value.trim() !== term) setRemote(undefined);
    setQuery(value);
    setSelectedIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || !commands.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSelectedIndex((index + step + commands.length) % commands.length);
    } else if (event.key === 'Enter' && selected) {
      event.preventDefault();
      execute(selected);
    }
  };

  const remotePending = Boolean(term && remote?.term !== term);
  return (
    <GlassModal className="deck-palette" ref={dialogRef} onClose={onClose}
      aria-label="Pesquisa global">
        <div className="deck-query">
          <Search size={20} aria-hidden="true" />
          <input className="lg lg--pill" data-glass="soft" ref={inputRef} role="combobox" aria-label="Pesquisar" aria-controls={listId}
            aria-expanded="true" aria-autocomplete="list" aria-activedescendant={selected && optionId(selected)}
            maxLength={200} placeholder="Pesquisar em tarefas, notas, projetos e comandos"
            value={query} onChange={event => updateQuery(event.target.value)} onKeyDown={handleKeyDown} />
          {query && (
            <button type="button" className="deck-icon-button" aria-label="Limpar pesquisa"
              onClick={() => { updateQuery(''); inputRef.current?.focus(); }}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="deck-escape" aria-label="Fechar pesquisa" onClick={onClose}>Esc</button>
        </div>

        <div className="deck-palette-body">
          <div id={listId} role="listbox" aria-label="Resultados">
            {groups.filter(group => group.commands.length > 0).map(group => (
              <div className="deck-command-group" key={group.label} role="group" aria-label={group.label}>
                <p aria-hidden="true">{group.label}</p>
                {group.commands.map(command => (
                  <div className="deck-command" role="option" id={optionId(command)} key={command.key}
                    aria-selected={command === selected} ref={command === selected ? activeOption : undefined}
                    onClick={event => execute(command, event)}>
                    <command.icon size={17} aria-hidden="true" />
                    <span className="deck-command-copy">
                      <strong>{command.label}</strong>
                      {command.detail && <small>{command.detail}</small>}
                    </span>
                    {command.context && <small className="deck-command-context">{command.context}</small>}
                    <ArrowRight size={14} className="deck-command-arrow" aria-hidden="true" />
                  </div>
                ))}
              </div>
            ))}
          </div>
          {remotePending && <p className="deck-search-status" role="status">Buscando itens locais...</p>}
          {term && remote?.failed && <p className="deck-search-status" role="status">Não foi possível buscar itens locais.</p>}
          {term && !remotePending && !remote?.failed && !commands.length && (
            <p className="deck-search-status" role="status">Nenhum resultado para “{term}”.</p>
          )}
        </div>
        <div className="deck-palette-footer">
          <span><kbd>↑</kbd> <kbd>↓</kbd> Navegar</span>
          <span><kbd>Enter</kbd> Executar</span>
        </div>
    </GlassModal>
  );
}
