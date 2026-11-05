import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Trash2,
  Edit2,
  AlertCircle,
  FolderGit2,
  Target,
} from 'lucide-react';
import { tasksApi, projectsApi, goalsApi } from '../../lib/api';
import {
  Task,
  TaskRequest,
  TaskStatus,
  Priority,
  Project,
  Goal,
} from '../../types/lifeos';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const TasksView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState<TaskRequest>({
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIUM',
    dueDate: '',
    projectId: null,
    goalId: null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTasks = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (priorityFilter !== 'ALL') params.priority = priorityFilter;
      if (searchQuery.trim()) params.query = searchQuery.trim();

      const [loadedTasks, loadedProjects, loadedGoals] = await Promise.all([
        tasksApi.list(params),
        projectsApi.list(),
        goalsApi.list(),
      ]);
      setTasks(loadedTasks);
      setProjects(loadedProjects);
      setGoals(loadedGoals);
    } catch (err: any) {
      console.error('Falha ao carregar tarefas:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [statusFilter, priorityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTasks();
  };

  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      status: 'PENDING',
      priority: 'MEDIUM',
      dueDate: '',
      projectId: null,
      goalId: null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate || '',
      projectId: task.projectId || null,
      goalId: task.goalId || null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('O título da tarefa é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const payload: TaskRequest = {
        ...formData,
        dueDate: formData.dueDate ? formData.dueDate : null,
        projectId: formData.projectId ? Number(formData.projectId) : null,
        goalId: formData.goalId ? Number(formData.goalId) : null,
      };

      if (editingTask) {
        await tasksApi.update(editingTask.id, payload);
      } else {
        await tasksApi.create(payload);
      }
      setIsModalOpen(false);
      fetchTasks();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar tarefa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleComplete = async (id: number) => {
    try {
      await tasksApi.toggleComplete(id);
      fetchTasks();
    } catch (err: any) {
      console.error('Falha ao alternar tarefa:', err);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (window.confirm('Tem certeza que deseja excluir esta tarefa?')) {
      try {
        await tasksApi.delete(id);
        fetchTasks();
      } catch (err: any) {
        console.error('Falha ao excluir tarefa:', err);
      }
    }
  };

  const getPriorityBadgeVariant = (priority: Priority) => {
    switch (priority) {
      case 'URGENT':
        return 'negative';
      case 'HIGH':
        return 'warning';
      case 'MEDIUM':
        return 'accent';
      case 'LOW':
      default:
        return 'neutral';
    }
  };

  const getStatusBadgeVariant = (status: TaskStatus) => {
    switch (status) {
      case 'COMPLETED':
        return 'positive';
      case 'IN_PROGRESS':
        return 'info';
      case 'CANCELLED':
        return 'neutral';
      case 'PENDING':
      default:
        return 'warning';
    }
  };

  useOpenRecord(selectedId, isLoading, tasksApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Gerenciador de Tarefas
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Controle de ações, prioridades e entregas vinculadas a projetos e metas.
          </span>
        </div>

        <Button variant="primary" onClick={handleOpenCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Nova Tarefa
        </Button>
      </div>

      {/* Barra de Filtros e Busca */}
      <Card variant="raised" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '260px' }}>
            <Input
              placeholder="Buscar tarefa por título ou descrição..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: 1 }}
            />
            <Button type="submit" variant="secondary" size="sm">
              <Search size={14} />
            </Button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Filtro de Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 12px',
                fontSize: 'var(--fs-xs)',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Todos os Status</option>
              <option value="PENDING">Pendentes</option>
              <option value="IN_PROGRESS">Em Progresso</option>
              <option value="COMPLETED">Concluídas</option>
              <option value="CANCELLED">Canceladas</option>
            </select>

            {/* Filtro de Prioridade */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              style={{
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 12px',
                fontSize: 'var(--fs-xs)',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Todas as Prioridades</option>
              <option value="URGENT">Urgente</option>
              <option value="HIGH">Alta</option>
              <option value="MEDIUM">Média</option>
              <option value="LOW">Baixa</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Lista de Tarefas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            Carregando tarefas...
          </div>
        ) : tasks.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '50px 20px' }}>
            <CheckSquare size={36} color="var(--accent)" style={{ marginBottom: '12px' }} />
            <h3 style={{ margin: '0 0 6px 0', color: 'var(--text)' }}>Nenhuma tarefa encontrada</h3>
            <p style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
              Cadastre sua primeira tarefa para manter o foco nas prioridades de hoje.
            </p>
            <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
              <Plus size={14} style={{ marginRight: '6px' }} /> Criar Tarefa
            </Button>
          </Card>
        ) : (
          tasks.map((task) => {
            const isDone = task.status === 'COMPLETED';
            const isOverdue =
              task.dueDate &&
              !isDone &&
              new Date(task.dueDate + 'T23:59:59') < new Date();

            return (
              <div
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 18px',
                  backgroundColor: isDone ? 'var(--surface)' : 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  opacity: isDone ? 0.75 : 1,
                  transition: 'all var(--transition-fast)',
                }}
              >
                {/* Lado Esquerdo: Checkbox + Título + Vínculos */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1, minWidth: 0 }}>
                  <button
                    onClick={() => handleToggleComplete(task.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px 0 0 0',
                      display: 'flex',
                      alignItems: 'center',
                      flexShrink: 0,
                    }}
                    title={isDone ? 'Reabrir tarefa' : 'Concluir tarefa'}
                  >
                    {isDone ? (
                      <CheckCircle2 size={20} color="var(--positive)" />
                    ) : (
                      <Circle size={20} color="var(--text-muted)" />
                    )}
                  </button>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: 'var(--fs-base)',
                        fontWeight: 600,
                        color: isDone ? 'var(--text-muted)' : 'var(--text)',
                        textDecoration: isDone ? 'line-through' : 'none',
                        wordBreak: 'break-word',
                      }}
                    >
                      {task.title}
                    </span>

                    {task.description && (
                      <p
                        style={{
                          margin: 0,
                          fontSize: 'var(--fs-xs)',
                          color: 'var(--text-muted)',
                          lineHeight: 1.4,
                        }}
                      >
                        {task.description}
                      </p>
                    )}

                    {/* Tags de Projeto e Meta */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {task.projectName && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--info)',
                            backgroundColor: 'var(--info-dim)',
                            padding: '1px 6px',
                            borderRadius: 'var(--radius-xs)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <FolderGit2 size={11} /> {task.projectName}
                        </span>
                      )}

                      {task.goalTitle && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--warning)',
                            backgroundColor: 'var(--warning-dim)',
                            padding: '1px 6px',
                            borderRadius: 'var(--radius-xs)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Target size={11} /> {task.goalTitle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Lado Direito: Badges + Ações */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0, marginLeft: '16px' }}>
                  <Badge variant={getPriorityBadgeVariant(task.priority)}>
                    {task.priority}
                  </Badge>

                  <Badge variant={getStatusBadgeVariant(task.status)}>
                    {task.status}
                  </Badge>

                  {task.dueDate && (
                    <Badge variant={isOverdue ? 'negative' : 'neutral'} style={{ display: 'flex', gap: '4px' }}>
                      <Clock size={11} />
                      {task.dueDate}
                    </Badge>
                  )}

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      onClick={() => handleOpenEditModal(task)}
                      title="Editar Tarefa"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: 'var(--radius-xs)',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Edit2 size={15} />
                    </button>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      title="Excluir Tarefa"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: 'var(--radius-xs)',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal de Criação / Edição de Tarefas */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTask ? 'Editar Tarefa' : 'Criar Nova Tarefa'}
        description="Defina os detalhes, prazos e vínculos da sua tarefa."
      >
        <form onSubmit={handleSaveTask} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: 'var(--negative-dim)',
                color: 'var(--negative)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--fs-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} /> {formError}
            </div>
          )}

          <Input
            label="Título da Tarefa *"
            placeholder="Ex: Refatorar camada de persistência"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
            autoFocus
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Descrição / Anotações
            </label>
            <textarea
              rows={3}
              placeholder="Detalhes ou passos para conclusão..."
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              style={{
                backgroundColor: 'var(--raised)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '10px 12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {/* Prioridade */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Prioridade
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta</option>
                <option value="URGENT">Urgente</option>
              </select>
            </div>

            {/* Status */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="PENDING">Pendente</option>
                <option value="IN_PROGRESS">Em Progresso</option>
                <option value="COMPLETED">Concluída</option>
                <option value="CANCELLED">Cancelada</option>
              </select>
            </div>
          </div>

          {/* Data de Vencimento */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Data de Vencimento
            </label>
            <input
              type="date"
              value={formData.dueDate || ''}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              style={{
                backgroundColor: 'var(--raised)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '8px 12px',
                fontSize: 'var(--fs-sm)',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {/* Projeto Vinculado */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Projeto Vinculado
              </label>
              <select
                value={formData.projectId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    projectId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="">Nenhum</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Meta Vinculada */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Objetivo Vinculado
              </label>
              <select
                value={formData.goalId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    goalId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="">Nenhum</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Botões do Rodapé */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingTask ? 'Atualizar Tarefa' : 'Criar Tarefa'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
