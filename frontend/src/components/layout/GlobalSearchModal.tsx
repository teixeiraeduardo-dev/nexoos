import { useMemo, useState, type ReactNode } from 'react';
import {
  Boxes, BookOpen, Bug, CheckSquare, Code2, FileText, Flame, FolderGit2, GraduationCap, LayoutGrid,
  Target, Terminal, Zap, type LucideIcon,
} from 'lucide-react';
import { Dialog, DialogBackdrop, DialogContent } from '@ui-sdk/react/dialog';
import { GlassSearch, type GlassSearchLayer } from '../liquid-glass/glass-search';
import { searchApi } from '../../lib/api';
import type { SearchResultType } from '../../types/search';
import { modules, type NavigationTab } from './navigation';

interface Action {
  label: string;
  icon: LucideIcon;
  run: () => void;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavigationTab, id?: number) => void;
  actions?: Action[];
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

export function GlobalSearchModal({ isOpen, onClose, onNavigate, actions = [] }: GlobalSearchModalProps) {
  const [failed, setFailed] = useState(false);

  const layers = useMemo<GlassSearchLayer[]>(() => {
    const icon = (Icon: LucideIcon): ReactNode => <Icon aria-hidden="true" />;
    return [
      {
        value: 'screens', label: 'Telas', icon: icon(LayoutGrid),
        items: modules.flatMap(module => module.views.map(view => ({
          value: view.id, label: view.label, description: module.label, icon: icon(view.icon), keywords: [module.label],
        }))),
      },
      {
        value: 'records', label: 'Itens', icon: icon(Boxes),
        search: async query => {
          try {
            const { allResults } = await searchApi.global(query.trim().slice(0, 200));
            setFailed(false);
            return allResults.map(item => ({
              value: `${item.targetTab}:${item.id}`, label: item.title, icon: icon(recordTypes[item.type]?.icon ?? Boxes),
              description: [recordTypes[item.type]?.label, item.snippet].filter(Boolean).join(' · '),
            }));
          } catch {
            setFailed(true);
            return [];
          }
        },
      },
      {
        value: 'actions', label: 'Ações', icon: icon(Zap),
        items: actions.map(action => ({ value: action.label, label: action.label, icon: icon(action.icon) })),
      },
    ];
  }, [actions]);

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogBackdrop className="search-backdrop" />
      <DialogContent aria-label="Pesquisa global" className="search-dialog">
        <GlassSearch arrive className="w-full!" label="Pesquisar" placeholder="Pesquisar em tarefas, notas, projetos e comandos"
          layers={layers} layersAfter={500} tint={0.88}
          empty={failed ? 'Não foi possível buscar itens locais.' : 'Nenhum resultado.'}
          onAction={(item, layer) => {
            onClose();
            if (layer.value === 'actions') actions.find(action => action.label === item.value)?.run();
            else if (layer.value === 'screens') onNavigate(item.value as NavigationTab);
            else {
              const [tab, id] = item.value.split(':');
              onNavigate(tab as NavigationTab, Number(id));
            }
          }} />
      </DialogContent>
    </Dialog>
  );
}
