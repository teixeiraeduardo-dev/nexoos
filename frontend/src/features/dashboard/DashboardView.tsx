import { localDate } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  FolderGit2,
  Target,
  Flame,
  AlertTriangle,
  Clock,
  Plus,
  RefreshCw,
  CheckCircle2,
  Circle,
  ExternalLink,
} from 'lucide-react';
import { dashboardApi, habitsApi, tasksApi } from '../../lib/api';
import { DashboardData, Habit } from '../../types/lifeos';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

interface DashboardViewProps {
  onNavigate: (tab: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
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

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '16px' }}>
        <RefreshCw size={24} className="spin" style={{ color: 'var(--accent)' }} />
        <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
          Consolidando dados do seu LifeOS...
        </span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px' }}>
        <AlertTriangle size={32} color="var(--negative)" style={{ marginBottom: '12px' }} />
        <h3 style={{ margin: '0 0 8px 0', color: 'var(--text)' }}>Erro ao carregar o painel</h3>
        <p style={{ margin: '0 0 20px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>{error}</p>
        <Button variant="secondary" onClick={fetchDashboard}>
          Tentar novamente
        </Button>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Banner / Boas-vindas com Ações Rápidas */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Central de Produtividade
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Visão unificada das suas metas, tarefas ativas e rotina local.
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Button variant="secondary" size="sm" onClick={() => onNavigate('tasks')}>
            <Plus size={14} style={{ marginRight: '6px' }} /> Nova Tarefa
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
            <Plus size={14} style={{ marginRight: '6px' }} /> Novo Projeto
          </Button>
          <Button variant="primary" size="sm" onClick={() => onNavigate('weekly_review')}>
            Revisão da Semana
          </Button>
        </div>
      </div>

      {/* Grid de KPIs Consolidados */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {/* Card Tarefas */}
        <Card variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
              Tarefas Pendentes
            </span>
            <CheckSquare size={16} color="var(--accent)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: 'var(--fs-3xl)', fontWeight: 800, color: 'var(--text)' }}>
              {data.pendingTasks + data.inProgressTasks}
            </span>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              de {data.totalTasks} tarefas
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Badge variant="positive">{data.completedTasks} concluídas</Badge>
            {data.overdueTasks > 0 && <Badge variant="negative">{data.overdueTasks} atrasadas</Badge>}
          </div>
        </Card>

        {/* Card Projetos */}
        <Card variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
              Projetos Ativos
            </span>
            <FolderGit2 size={16} color="var(--info)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: 'var(--fs-3xl)', fontWeight: 800, color: 'var(--text)' }}>
              {data.activeProjects}
            </span>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              de {data.totalProjects} cadastrados
            </span>
          </div>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            Acompanhe entregas e marcos
          </span>
        </Card>

        {/* Card Metas */}
        <Card variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
              Metas em Andamento
            </span>
            <Target size={16} color="var(--warning)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: 'var(--fs-3xl)', fontWeight: 800, color: 'var(--text)' }}>
              {data.inProgressGoals}
            </span>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              de {data.totalGoals} objetivos
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Badge variant="accent">{data.achievedGoals} alcançadas</Badge>
          </div>
        </Card>

        {/* Card Hábitos */}
        <Card variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
              Consistência de Hábitos
            </span>
            <Flame size={16} color="var(--accent)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: 'var(--fs-3xl)', fontWeight: 800, color: 'var(--accent)' }}>
              {data.habitWeeklyRate}%
            </span>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              taxa semanal
            </span>
          </div>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            {data.activeHabits} hábitos monitorados diariamente
          </span>
        </Card>
      </div>

      {/* Grid Principal: Tarefas Prioritárias & Hábitos do Dia */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: 'var(--space-6)',
        }}
      >
        {/* Seção 1: Tarefas Urgentes e Próximas */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} color="var(--accent)" />
              <h3 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text)' }}>
                Tarefas com Prazo Próximo
              </h3>
            </div>
            <button
              onClick={() => onNavigate('tasks')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent)',
                fontSize: 'var(--fs-xs)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Ver todas <ExternalLink size={12} />
            </button>
          </div>

          {data.overdueTasksList.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--negative)', textTransform: 'uppercase' }}>
                Atrasadas ({data.overdueTasksList.length})
              </span>
              {data.overdueTasksList.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    backgroundColor: 'rgba(229, 86, 111, 0.08)',
                    border: '1px solid rgba(229, 86, 111, 0.25)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
                    >
                      <Circle size={16} color="var(--negative)" />
                    </button>
                    <div>
                      <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--text)' }}>
                        {task.title}
                      </span>
                      {task.projectName && (
                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-faint)' }}>
                          {task.projectName}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="negative">Venceu em {task.dueDate}</Badge>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {data.upcomingTasks.length === 0 && data.overdueTasksList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                Nenhuma tarefa pendente com prazo próximo. Ótimo trabalho!
              </div>
            ) : (
              data.upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    backgroundColor: 'var(--raised)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
                    >
                      <Circle size={16} color="var(--text-muted)" />
                    </button>
                    <div>
                      <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--text)' }}>
                        {task.title}
                      </span>
                      {task.projectName && (
                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-faint)' }}>
                          {task.projectName}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="neutral">{task.dueDate}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Seção 2: Hábitos e Rotinas de Hoje */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={16} color="var(--accent)" />
              <h3 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text)' }}>
                Check-in de Hábitos de Hoje
              </h3>
            </div>
            <button
              onClick={() => onNavigate('habits')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent)',
                fontSize: 'var(--fs-xs)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Histórico <ExternalLink size={12} />
            </button>
          </div>

          {activeHabits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
              Nenhum hábito cadastrado ainda. Comece definindo suas rotinas diárias!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeHabits.map((habit) => {
                return (
                  <div
                    key={habit.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      backgroundColor: 'var(--raised)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button
                        onClick={() => handleToggleHabitToday(habit.id)}
                        title="Alternar check-in de hoje"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          color={habit.currentStreak > 0 ? 'var(--accent)' : 'var(--text-muted)'}
                        />
                      </button>
                      <div>
                        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--text)' }}>
                          {habit.name}
                        </span>
                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-faint)' }}>
                          {habit.targetDaysPerWeek}x por semana
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: 'var(--fs-xs)',
                          color: habit.currentStreak > 0 ? 'var(--accent)' : 'var(--text-muted)',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Flame size={13} /> {habit.currentStreak} dias seguidos
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
