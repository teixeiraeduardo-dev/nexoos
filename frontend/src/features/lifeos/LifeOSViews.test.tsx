import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderView } from '../../test/render';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardView } from '../dashboard/DashboardView';
import { TasksView } from '../tasks/TasksView';
import { ProjectsView } from '../projects/ProjectsView';
import { GoalsView } from '../goals/GoalsView';
import { HabitsView } from '../habits/HabitsView';
import { WeeklyReviewView } from '../dashboard/WeeklyReviewView';

// Mock das APIs do LifeOS
vi.mock('../../lib/api', () => ({
  dashboardApi: {
    getDashboard: vi.fn().mockResolvedValue({
      totalTasks: 12,
      pendingTasks: 4,
      inProgressTasks: 2,
      completedTasks: 6,
      overdueTasks: 1,
      totalProjects: 3,
      activeProjects: 2,
      totalGoals: 2,
      inProgressGoals: 2,
      achievedGoals: 0,
      activeHabits: 2,
      habitWeeklyRate: 75.0,
      upcomingTasks: [
        { id: 101, title: 'Finalizar Testes Unitários', priority: 'HIGH', dueDate: '2026-10-30', projectName: 'NexoOS Core' },
      ],
      overdueTasksList: [],
    }),
  },
  habitsApi: {
    listActive: vi.fn().mockResolvedValue([
      {
        id: 1,
        name: 'Leitura Técnica',
        frequency: 'DAILY',
        targetDaysPerWeek: 7,
        color: '#bbf43c',
        archived: false,
        currentStreak: 5,
        longestStreak: 12,
        completionsThisWeek: 4,
        createdAt: '2026-10-01T00:00:00Z',
      },
    ]),
    listAll: vi.fn().mockResolvedValue([]),
    getLogs: vi.fn().mockResolvedValue([]),
    toggleDay: vi.fn().mockResolvedValue({ id: 10, habitId: 1, logDate: '2026-10-27', completed: true }),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    toggleArchive: vi.fn(),
    delete: vi.fn(),
  },
  tasksApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        title: 'Implementar Persistência do LifeOS',
        description: 'Testar repositórios JPA com H2',
        status: 'PENDING',
        priority: 'HIGH',
        dueDate: '2026-10-28',
        projectName: 'NexoOS Core',
        createdAt: '2026-10-20T00:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    toggleComplete: vi.fn(),
    delete: vi.fn(),
  },
  projectsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        name: 'NexoOS Core',
        description: 'Arquitetura e módulos do sistema',
        category: 'DEV',
        status: 'ACTIVE',
        priority: 'URGENT',
        progressPercent: 50.0,
        totalMilestones: 2,
        completedMilestones: 1,
        taskCount: 5,
        milestones: [
          { id: 10, title: 'Fase 1 Fundação', completed: true, createdAt: '2026-10-20T00:00:00Z' },
          { id: 11, title: 'Fase 2 LifeOS', completed: false, createdAt: '2026-10-20T00:00:00Z' },
        ],
        createdAt: '2026-10-20T00:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addMilestone: vi.fn(),
    toggleMilestone: vi.fn(),
    deleteMilestone: vi.fn(),
  },
  goalsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        title: 'Dominar Arquitetura Limpa e Java 27',
        description: 'Evolução técnica com portfólio completo',
        horizon: 'MEDIUM_TERM',
        status: 'IN_PROGRESS',
        progressPercent: 33.3,
        totalMilestones: 3,
        completedMilestones: 1,
        linkedTaskCount: 2,
        milestones: [
          { id: 20, title: 'Compreender Records e Virtual Threads', completed: true, createdAt: '2026-10-20T00:00:00Z' },
        ],
        createdAt: '2026-10-20T00:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addMilestone: vi.fn(),
    toggleMilestone: vi.fn(),
    deleteMilestone: vi.fn(),
  },
  weeklyReviewApi: {
    getCurrent: vi.fn().mockResolvedValue({
      id: 1,
      weekStartDate: '2026-10-26',
      weekEndDate: '2026-11-01',
      summary: 'Semana produtiva com entrega do LifeOS.',
      learnings: 'Modelagem rica e desacoplada.',
      difficulties: 'Nenhum bloqueio crítico.',
      prioritiesNextWeek: 'Iniciar Second Brain.',
      createdAt: '2026-10-27T00:00:00Z',
      updatedAt: '2026-10-27T00:00:00Z',
    }),
    listAll: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
  },
}));

describe('LifeOS Views Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('DashboardView: deve renderizar KPIs reais e lista de hábitos e tarefas', async () => {
    const onNavigate = vi.fn();
    renderView(<DashboardView onNavigate={onNavigate} />);

    await waitFor(() => {
      expect(screen.getByText(/central de produtividade/i)).toBeInTheDocument();
    });

    // KPIs calculados
    expect(screen.getByText(/tarefas pendentes/i)).toBeInTheDocument();
    expect(screen.getByText(/projetos ativos/i)).toBeInTheDocument();
    expect(screen.getByText(/metas em andamento/i)).toBeInTheDocument();
    expect(screen.getByText(/consistência de hábitos/i)).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();

    // Tarefa com prazo próximo
    expect(screen.getByText('Finalizar Testes Unitários')).toBeInTheDocument();
    // Hábito ativo
    expect(screen.getByText('Leitura Técnica')).toBeInTheDocument();
    expect(screen.getByText(/5 dias seguidos/i)).toBeInTheDocument();
  });

  it('TasksView: deve listar tarefas e abrir modal para criação', async () => {
    renderView(<TasksView />);

    await waitFor(() => {
      expect(screen.getByText('Implementar Persistência do LifeOS')).toBeInTheDocument();
    });

    const newTaskBtn = screen.getByRole('button', { name: /nova tarefa/i });
    fireEvent.click(newTaskBtn);

    expect(screen.getByText(/criar nova tarefa/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/título da tarefa/i)).toBeInTheDocument();
  });

  it('ProjectsView: deve listar projetos com barra de progresso percentual', async () => {
    renderView(<ProjectsView />);

    await waitFor(() => {
      expect(screen.getByText('NexoOS Core')).toBeInTheDocument();
    });

    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText(/1 de 2 marcos concluídos/i)).toBeInTheDocument();
  });

  it('GoalsView: deve listar metas estratégicas com horizontes', async () => {
    renderView(<GoalsView />);

    await waitFor(() => {
      expect(screen.getByText('Dominar Arquitetura Limpa e Java 27')).toBeInTheDocument();
    });

    expect(screen.getByText('Médio Prazo')).toBeInTheDocument();
    expect(screen.getByText('33.3%')).toBeInTheDocument();
  });

  it('HabitsView: deve renderizar tabela com os últimos 7 dias de check-in', async () => {
    renderView(<HabitsView />);

    await waitFor(() => {
      expect(screen.getByText('Leitura Técnica')).toBeInTheDocument();
    });

    expect(screen.getByText(/5d/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /novo hábito/i })).toBeInTheDocument();
  });

  it('WeeklyReviewView: deve carregar a revisão semanal corrente e permitir edição', async () => {
    renderView(<WeeklyReviewView />);

    await waitFor(() => {
      expect(screen.getByDisplayValue(/semana produtiva com entrega do lifeos/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/1\. resumo da semana/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. aprendizados & conquistas/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. dificuldades & bloqueios/i)).toBeInTheDocument();
    expect(screen.getByText(/4\. prioridades para a próxima semana/i)).toBeInTheDocument();
  });
});
