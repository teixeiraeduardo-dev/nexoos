import { formatDay } from '../../lib/date';
import { priorityLabel, statusLabel } from '../../lib/labels';
import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import { useConfirm } from '../../components/feedback/ConfirmProvider';
import { SkeletonList, useDelayedLoading } from '../../components/feedback/Skeleton';
import { useToast } from '../../components/feedback/ToastProvider';
import {
  CheckSquare,
  Plus,
  Search,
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
import { SolidCard } from '../../components/glass/SolidCard';
import { Badge } from '../../components/ui/Badge';
import { Checkbox } from '../../components/liquid-glass/controls/Checkbox';
import { DateField } from '../../components/ui/DateField';
import { SearchField } from '../../components/ui/SearchField';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { PageAction } from '../../components/ui/PageAction';
import { SelectField } from '../../components/ui/SelectField';

export const TasksView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const confirm = useConfirm();
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const showSkeleton = useDelayedLoading(isLoading);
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
        toast.success('Tarefa atualizada.');
      } else {
        await tasksApi.create(payload);
        toast.success('Tarefa criada.');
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
      toast.info('Tarefa atualizada.', { action: { label: 'Desfazer', onClick: () => { void tasksApi.toggleComplete(id).then(fetchTasks); } } });
    } catch (err: any) {
      console.error('Falha ao alternar tarefa:', err);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (await confirm({ title: 'Tem certeza que deseja excluir esta tarefa?', variant: 'danger' })) {
      try {
        await tasksApi.delete(id);
        fetchTasks();
        toast.success('Tarefa excluída.');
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

        <PageAction icon={<Plus size={17} />} onClick={handleOpenCreateModal}>Nova Tarefa</PageAction>
      </div>

      {/* Barra de Filtros e Busca */}
      <SolidCard variant="raised" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: '1 1 260px', minWidth: 0 }}>
            <SearchField label="Buscar tarefas" placeholder="Buscar por título ou descrição"
              value={searchQuery} onChange={setSearchQuery} />
            <Button glass type="submit" variant="secondary" aria-label="Buscar tarefas">
              <Search size={14} />
            </Button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Filtro de Status */}
            <SelectField hideLabel label="Filtrar por status" value={statusFilter}
              onChange={(value) => setStatusFilter(value)}
              options={[
                { value: 'ALL', label: 'Todos os Status' },
                { value: 'PENDING', label: 'Pendentes' },
                { value: 'IN_PROGRESS', label: 'Em Progresso' },
                { value: 'COMPLETED', label: 'Concluídas' },
                { value: 'CANCELLED', label: 'Canceladas' },
              ]} />

            {/* Filtro de Prioridade */}
            <SelectField hideLabel label="Filtrar por prioridade" value={priorityFilter}
              onChange={(value) => setPriorityFilter(value)}
              options={[
                { value: 'ALL', label: 'Todas as Prioridades' },
                { value: 'URGENT', label: 'Urgente' },
                { value: 'HIGH', label: 'Alta' },
                { value: 'MEDIUM', label: 'Média' },
                { value: 'LOW', label: 'Baixa' },
              ]} />
          </div>
        </div>
      </SolidCard>

      {/* Lista de Tarefas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {isLoading ? showSkeleton ? (
          <SkeletonList rows={6} />
        ) : null : tasks.length === 0 ? (
          <SolidCard style={{ textAlign: 'center', padding: '50px 20px' }}>
            <CheckSquare size={36} color="var(--accent)" style={{ marginBottom: '12px' }} />
            <h3 style={{ margin: '0 0 6px 0', color: 'var(--text)' }}>Nenhuma tarefa encontrada</h3>
            <p style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
              Cadastre sua primeira tarefa para manter o foco nas prioridades de hoje.
            </p>
            <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
              <Plus size={14} style={{ marginRight: '6px' }} /> Criar Tarefa
            </Button>
          </SolidCard>
        ) : (
          tasks.map((task) => {
            const isDone = task.status === 'COMPLETED';
            const isOverdue =
              task.dueDate &&
              !isDone &&
              new Date(task.dueDate + 'T23:59:59') < new Date();

            return (
              <SolidCard
                key={task.id}
                variant={isDone ? 'surface' : 'raised'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px 16px',
                  padding: '12px 14px 12px 18px',
                }}
              >
                {/* Lado Esquerdo: Checkbox + Título + Vínculos */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: '1 1 14rem', minWidth: 0 }}>
                  <div className="nexoos-check-record" data-done={isDone}>
                    <Checkbox shape="circle" color="#51DFB3" checked={isDone} label={task.title}
                      description={task.description || undefined} onChange={() => handleToggleComplete(task.id)} />
                    {/* Tags de Projeto e Meta */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingLeft: '34px' }}>
                      {task.projectName && (
                        <span
                          style={{
                            fontSize: 'var(--fs-xs)',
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
                            fontSize: 'var(--fs-xs)',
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto' }}>
                  <Badge variant={getPriorityBadgeVariant(task.priority)}>
                    {priorityLabel(task.priority)}
                  </Badge>

                  <Badge variant={getStatusBadgeVariant(task.status)}>
                    {statusLabel(task.status)}
                  </Badge>

                  {task.dueDate && (
                    <Badge variant={isOverdue ? 'negative' : 'neutral'} style={{ display: 'flex', gap: '4px' }}>
                      <Clock size={11} />
                      {formatDay(task.dueDate)}
                    </Badge>
                  )}

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      onClick={() => handleOpenEditModal(task)}
                      title="Editar Tarefa"
                      className="nexoos-icon-button"
                    >
                      <Edit2 size={15} />
                    </button>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      title="Excluir Tarefa"
                      className="nexoos-icon-button" data-danger
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </SolidCard>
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
            <SelectField label="Prioridade" value={formData.priority}
              onChange={(value) => setFormData({ ...formData, priority: value as Priority })}
              options={[
                { value: 'LOW', label: 'Baixa' },
                { value: 'MEDIUM', label: 'Média' },
                { value: 'HIGH', label: 'Alta' },
                { value: 'URGENT', label: 'Urgente' },
              ]} />

            {/* Status */}
            <SelectField label="Status" value={formData.status}
              onChange={(value) => setFormData({ ...formData, status: value as TaskStatus })}
              options={[
                { value: 'PENDING', label: 'Pendente' },
                { value: 'IN_PROGRESS', label: 'Em Progresso' },
                { value: 'COMPLETED', label: 'Concluída' },
                { value: 'CANCELLED', label: 'Cancelada' },
              ]} />
          </div>

          {/* Data de Vencimento */}
          <DateField label="Data de vencimento" value={formData.dueDate || ''}
            onChange={(dueDate) => setFormData({ ...formData, dueDate })} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {/* Projeto Vinculado */}
            <SelectField label="Projeto Vinculado" value={String(formData.projectId || '')}
              onChange={(value) => setFormData({ ...formData, projectId: value ? Number(value) : null, })}
              options={[
                { value: '', label: 'Nenhum' },
                ...projects.map((p) => ({ value: String(p.id), label: p.name })),
              ]} />

            {/* Meta Vinculada */}
            <SelectField label="Objetivo Vinculado" value={String(formData.goalId || '')}
              onChange={(value) => setFormData({ ...formData, goalId: value ? Number(value) : null, })}
              options={[
                { value: '', label: 'Nenhum' },
                ...goals.map((g) => ({ value: String(g.id), label: g.title })),
              ]} />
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
