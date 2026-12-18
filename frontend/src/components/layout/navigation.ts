import {
  Activity, BookOpen, Brain, Bug, CalendarDays, CheckSquare, Code2, FileText,
  Flame, FolderGit2, GraduationCap, LayoutDashboard, Target, Terminal,
} from 'lucide-react';

export const modules = [
  {
    id: 'life', label: 'LifeOS', icon: Activity,
    views: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
      { id: 'projects', label: 'Projetos', icon: FolderGit2 },
      { id: 'goals', label: 'Objetivos', icon: Target },
      { id: 'habits', label: 'Hábitos', icon: Flame },
      { id: 'weekly_review', label: 'Revisão Semanal', icon: CalendarDays },
    ],
  },
  {
    id: 'brain', label: 'Second Brain', icon: Brain,
    views: [{ id: 'notes', label: 'Notas & Conhecimento', icon: FileText }],
  },
  {
    id: 'dev', label: 'DevPilot', icon: Terminal,
    views: [
      { id: 'dev_projects', label: 'Projetos de Código', icon: Terminal },
      { id: 'dev_diary', label: 'Diário Dev', icon: BookOpen },
      { id: 'snippets', label: 'Snippets', icon: Code2 },
      { id: 'error_solutions', label: 'Erros & Soluções', icon: Bug },
      { id: 'study_tracks', label: 'Trilhas de Estudo', icon: GraduationCap },
    ],
  },
] as const;

export type NavigationTab = (typeof modules)[number]['views'][number]['id'];
