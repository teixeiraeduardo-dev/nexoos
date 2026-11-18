import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Clock, Flame, LoaderCircle, Plus } from 'lucide-react';
import { localDate } from '../../lib/date';
import { dashboardApi, habitsApi, tasksApi } from '../../lib/api';
import type { DashboardData, Habit } from '../../types/lifeos';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import './DashboardView.css';

interface DashboardViewProps {
  onNavigate: (tab: 'tasks' | 'projects' | 'weekly_review' | 'habits') => void;
}

interface TaskListProps {
  tasks: DashboardData['upcomingTasks'];
  overdue?: boolean;
  onToggle: (id: number) => void;
}

function TaskList({ tasks, overdue, onToggle }: TaskListProps) {
  return (
    <ul className="life-dashboard-list">
      {tasks.map(task => (
        <li key={task.id} className="life-dashboard-row">
          <Button type="button" variant="ghost" size="sm" className="life-dashboard-toggle"
            aria-label={`Concluir tarefa: ${task.title}`} onClick={() => onToggle(task.id)}>
            <Circle size={17} aria-hidden="true" className={overdue ? 'life-dashboard-overdue' : undefined} />
          </Button>
          <div className="life-dashboard-row-copy">
            <strong>{task.title}</strong>
            {task.projectName && <small>{task.projectName}</small>}
          </div>
          <Badge variant={overdue ? 'negative' : 'neutral'}>
            {overdue ? 'Venceu em ' : ''}{task.dueDate}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [activeHabits, setActiveHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [dash, habits] = await Promise.all([
        dashboardApi.getDashboard(),
        habitsApi.listActive(),
      ]);
      setData(dash);
      setActiveHabits(habits);
    } catch (err: any) {
      setError(err?.message || 'Falha ao carregar métricas do dashboard.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleTask = async (taskId: number) => {
    try {
      await tasksApi.toggleComplete(taskId);
      fetchDashboard();
    } catch (err: any) {
      console.error('Falha ao alternar tarefa:', err);
    }
  };

  const handleToggleHabitToday = async (habitId: number) => {
    try {
      const today = localDate();
      await habitsApi.toggleDay(habitId, today);
      fetchDashboard();
    } catch (err: any) {
      console.error('Falha ao alternar hábito:', err);
    }
  };

  return (
    <div className="life-dashboard">
      <header className="life-dashboard-heading">
        <h2>Central de Produtividade</h2>
        {!isLoading && !error && data && (
          <div className="life-dashboard-actions">
            <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate('tasks')}>
              <Plus size={14} aria-hidden="true" /> Nova Tarefa
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
              <Plus size={14} aria-hidden="true" /> Novo Projeto
            </Button>
            <Button type="button" size="sm" onClick={() => onNavigate('weekly_review')}>
              Revisão da Semana <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      </header>

      <div className="life-dashboard-body">
        {isLoading ? (
          <Card className="life-dashboard-state">
            <div className="life-dashboard-status" role="status">
              <LoaderCircle size={20} className="life-dashboard-loader" aria-hidden="true" />
              <div>
                <h3>Carregando o LifeOS</h3>
                <p>Buscando tarefas, projetos, metas e hábitos.</p>
              </div>
            </div>
            <div className="life-dashboard-skeleton" aria-hidden="true">
              <span /><span /><span /><span />
            </div>
          </Card>
        ) : (error || !data) ? (
          <Card className="life-dashboard-state life-dashboard-error">
            <div className="life-dashboard-status" role="alert">
              <AlertTriangle size={20} aria-hidden="true" />
              <div>
                <h3>Erro ao carregar o painel</h3>
                <p>{error || 'Os dados do LifeOS estão indisponíveis.'}</p>
              </div>
            </div>
            <Button type="button" variant="secondary" onClick={fetchDashboard}>Tentar novamente</Button>
          </Card>
        ) : (
          <>
            <Card noPadding className="life-dashboard-overview">
              <dl className="life-dashboard-metrics" aria-label="Resumo do LifeOS">
                <div>
                  <dt>Tarefas pendentes</dt>
                  <dd><strong>{data.pendingTasks + data.inProgressTasks}</strong> <span>de {data.totalTasks} tarefas</span></dd>
                  <dd className="life-dashboard-badges">
                    <Badge variant={data.completedTasks > 0 ? 'positive' : 'neutral'}>Concluídas: {data.completedTasks}</Badge>
                    {data.overdueTasks > 0 && <Badge variant="negative">Atrasadas: {data.overdueTasks}</Badge>}
                  </dd>
                </div>
                <div>
                  <dt>Projetos ativos</dt>
                  <dd><strong>{data.activeProjects}</strong> <span>de {data.totalProjects} cadastrados</span></dd>
                </div>
                <div>
                  <dt>Metas em andamento</dt>
                  <dd><strong>{data.inProgressGoals}</strong> <span>de {data.totalGoals} objetivos</span></dd>
                  <dd><Badge>Alcançadas: {data.achievedGoals}</Badge></dd>
                </div>
                <div>
                  <dt>Consistência de hábitos</dt>
                  <dd><strong className="life-dashboard-accent">{data.habitWeeklyRate}%</strong> <span>taxa semanal</span></dd>
                  <dd>Hábitos monitorados diariamente: {data.activeHabits}</dd>
                </div>
              </dl>
            </Card>

            <div className="life-dashboard-panels">
              <Card noPadding>
                <section aria-labelledby="life-dashboard-tasks">
                  <header className="life-dashboard-panel-heading">
                    <h3 id="life-dashboard-tasks"><Clock size={17} aria-hidden="true" /> Tarefas com prazo próximo</h3>
                    <Button type="button" variant="ghost" size="sm" onClick={() => onNavigate('tasks')}>
                      Ver todas <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </header>
                  {data.overdueTasksList.length > 0 && (
                    <div className="life-dashboard-group">
                      <h4 className="life-dashboard-overdue">Atrasadas ({data.overdueTasksList.length})</h4>
                      <TaskList tasks={data.overdueTasksList} overdue onToggle={handleToggleTask} />
                    </div>
                  )}
                  {data.upcomingTasks.length > 0 && (
                    <div className="life-dashboard-group">
                      <h4>Próximos prazos</h4>
                      <TaskList tasks={data.upcomingTasks} onToggle={handleToggleTask} />
                    </div>
                  )}
                  {!data.overdueTasksList.length && !data.upcomingTasks.length && (
                    <div className="life-dashboard-empty">
                      <strong>Nenhum prazo próximo</strong>
                      <p>Você não tem tarefas atrasadas nem vencimentos próximos.</p>
                    </div>
                  )}
                </section>
              </Card>

              <Card noPadding>
                <section aria-labelledby="life-dashboard-habits">
                  <header className="life-dashboard-panel-heading">
                    <h3 id="life-dashboard-habits"><Flame size={17} aria-hidden="true" /> Check-in de hoje</h3>
                    <Button type="button" variant="ghost" size="sm" onClick={() => onNavigate('habits')}>
                      Histórico <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </header>
                  {activeHabits.length ? (
                    <ul className="life-dashboard-list">
                      {activeHabits.map(habit => (
                        <li key={habit.id} className="life-dashboard-row">
                          <Button type="button" variant="ghost" size="sm" className="life-dashboard-toggle"
                            aria-label={`Alternar check-in de hoje: ${habit.name}`}
                            onClick={() => handleToggleHabitToday(habit.id)}>
                            <CheckCircle2 size={18} aria-hidden="true"
                              className={habit.currentStreak > 0 ? 'life-dashboard-accent' : undefined} />
                          </Button>
                          <div className="life-dashboard-row-copy">
                            <strong>{habit.name}</strong>
                            <small>{habit.targetDaysPerWeek}x por semana</small>
                          </div>
                          <Badge variant={habit.currentStreak > 0 ? 'accent' : 'neutral'}>
                            {habit.currentStreak === 1 ? '1 dia seguido' : `${habit.currentStreak} dias seguidos`}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="life-dashboard-empty">
                      <strong>Nenhum hábito ativo</strong>
                      <p>Cadastre um hábito para registrar seus check-ins aqui.</p>
                    </div>
                  )}
                </section>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
