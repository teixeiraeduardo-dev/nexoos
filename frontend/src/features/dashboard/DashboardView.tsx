import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Clock, Flame, Plus } from 'lucide-react';
import { formatDay, localDate } from '../../lib/date';
import { dashboardApi, habitsApi, tasksApi } from '../../lib/api';
import type { DashboardData, Habit } from '../../types/lifeos';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SolidCard } from '../../components/glass/SolidCard';
import { SkeletonList, SkeletonStat, useDelayedLoading } from '../../components/feedback/Skeleton';
import { Tooltip } from '../../components/ui/Tooltip';
import './DashboardView.css';

interface DashboardViewProps {
  onNavigate: (tab: 'tasks' | 'projects' | 'weekly_review' | 'habits') => void;
}

interface TaskListProps {
  tasks: DashboardData['upcomingTasks'];
  overdue?: boolean;
  onToggle: (id: number) => void;
}

function MetricValue({ value, suffix = '', className }: { value: number; suffix?: string; className?: string }) {
  const visual = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = visual.current;
    const motion = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
    if (!node || !motion?.matches || !value) return;
    const decimals = String(value).split('.')[1]?.length ?? 0;
    let frame = 0;
    const start = performance.now();
    const finish = () => {
      window.cancelAnimationFrame(frame);
      node.dataset.value = `${value}${suffix}`;
    };
    const update = (time: number) => {
      const progress = Math.min((time - start) / 480, 1);
      if (progress >= 1) {
        finish();
        return;
      }
      node.dataset.value = `${(value * (1 - (1 - progress) ** 3)).toFixed(decimals)}${suffix}`;
      frame = window.requestAnimationFrame(update);
    };
    motion.addEventListener('change', finish);
    update(start);
    return () => {
      motion.removeEventListener('change', finish);
      finish();
    };
  }, [value, suffix]);

  return (
    <strong className={className}>
      <span className="life-dashboard-value">
        <span>{value}{suffix}</span>
        <span ref={visual} aria-hidden="true" data-value={`${value}${suffix}`} />
      </span>
    </strong>
  );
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
            {overdue ? 'Venceu em ' : ''}{formatDay(task.dueDate)}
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
  const showSkeleton = useDelayedLoading(isLoading);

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
            <Button type="button" glass variant="secondary" size="sm" onClick={() => onNavigate('tasks')}>
              <Plus size={14} aria-hidden="true" /> Nova Tarefa
            </Button>
            <Button type="button" glass variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
              <Plus size={14} aria-hidden="true" /> Novo Projeto
            </Button>
            <Button type="button" size="sm" onClick={() => onNavigate('weekly_review')}>
              Revisão da Semana <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      </header>

      <div className="life-dashboard-body">
        {isLoading ? showSkeleton ? (
          <SolidCard className="life-dashboard-state">
            <div className="life-dashboard-stat-skeletons"><SkeletonStat /><SkeletonStat /><SkeletonStat /><SkeletonStat /></div>
            <div className="life-dashboard-panels"><SkeletonList rows={4} /><SkeletonList rows={3} /></div>
          </SolidCard>
        ) : null : (error || !data) ? (
          <SolidCard className="life-dashboard-state life-dashboard-error">
            <div className="life-dashboard-status" role="alert">
              <AlertTriangle size={20} aria-hidden="true" />
              <div>
                <h3>Erro ao carregar o painel</h3>
                <p>{error || 'Os dados do LifeOS estão indisponíveis.'}</p>
              </div>
            </div>
            <Button type="button" variant="secondary" onClick={fetchDashboard}>Tentar novamente</Button>
          </SolidCard>
        ) : (
          <>
                          <dl className="life-dashboard-metrics" aria-label="Resumo do LifeOS">
                <div>
                  <dt><Tooltip content="Tarefas abertas ou em andamento, comparadas ao total cadastrado."><span>Tarefas pendentes</span></Tooltip></dt>
                  <dd><MetricValue value={data.pendingTasks + data.inProgressTasks} /> <span>de {data.totalTasks} tarefas</span></dd>
                  <dd className="life-dashboard-badges">
                    <Badge variant={data.completedTasks > 0 ? 'positive' : 'neutral'}>Concluídas: {data.completedTasks}</Badge>
                    {data.overdueTasks > 0 && <Badge variant="negative">Atrasadas: {data.overdueTasks}</Badge>}
                  </dd>
                </div>
                <div>
                  <dt><Tooltip content="Projetos que ainda estão em andamento."><span>Projetos ativos</span></Tooltip></dt>
                  <dd><MetricValue value={data.activeProjects} /> <span>de {data.totalProjects} cadastrados</span></dd>
                </div>
                <div>
                  <dt><Tooltip content="Objetivos cujo status atual é Em andamento."><span>Metas em andamento</span></Tooltip></dt>
                  <dd><MetricValue value={data.inProgressGoals} /> <span>de {data.totalGoals} objetivos</span></dd>
                  <dd><Badge>Alcançadas: {data.achievedGoals}</Badge></dd>
                </div>
                <div>
                  <dt><Tooltip content="Percentual dos check-ins previstos para esta semana que foram registrados."><span>Consistência de hábitos</span></Tooltip></dt>
                  <dd><MetricValue value={data.habitWeeklyRate} suffix="%" className="life-dashboard-accent" /> <span>taxa semanal</span></dd>
                  <dd className="life-dashboard-rate" aria-hidden="true">
                    <span style={{ '--habit-rate': Math.max(0, Math.min(100, data.habitWeeklyRate)) / 100 } as CSSProperties} />
                  </dd>
                  <dd>Hábitos monitorados diariamente: {data.activeHabits}</dd>
                </div>
              </dl>

            <div className="life-dashboard-panels">
              <SolidCard noPadding>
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
              </SolidCard>

              <SolidCard noPadding>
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
              </SolidCard>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
