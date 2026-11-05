import { useOpenRecord } from '../../lib/useOpenRecord';
import { localDate } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import {
  FolderGit2,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Edit2,
  AlertCircle,
  GitBranch,
  Terminal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { projectsApi } from '../../lib/api';
import { Project, ProjectRequest, ProjectStatus, Priority } from '../../types/lifeos';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const ProjectsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedProjectId, setExpandedProjectId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [formData, setFormData] = useState<ProjectRequest>({
    name: '',
    description: '',
    category: 'DEV',
    status: 'ACTIVE',
    priority: 'MEDIUM',
    startDate: '',
    targetDate: '',
    repositoryUrl: '',
    localPath: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Milestone State
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const data = await projectsApi.list(params);
      setProjects(data);
    } catch (err: any) {
      console.error('Falha ao carregar projetos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [statusFilter]);

  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      category: 'DEV',
      status: 'ACTIVE',
      priority: 'MEDIUM',
      startDate: localDate(),
      targetDate: '',
      repositoryUrl: '',
      localPath: '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (project: Project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      description: project.description || '',
      category: project.category || 'DEV',
      status: project.status,
      priority: project.priority,
      startDate: project.startDate || '',
      targetDate: project.targetDate || '',
      repositoryUrl: project.repositoryUrl || '',
      localPath: project.localPath || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('O nome do projeto é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const payload: ProjectRequest = {
        ...formData,
        startDate: formData.startDate || null,
        targetDate: formData.targetDate || null,
        repositoryUrl: formData.repositoryUrl || null,
        localPath: formData.localPath || null,
      };

      if (editingProject) {
        await projectsApi.update(editingProject.id, payload);
      } else {
        await projectsApi.create(payload);
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar projeto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (window.confirm('Tem certeza que deseja excluir este projeto?')) {
      try {
        await projectsApi.delete(id);
        fetchProjects();
      } catch (err: any) {
        console.error('Falha ao excluir projeto:', err);
      }
    }
  };

  const handleAddMilestone = async (projectId: number) => {
    if (!newMilestoneTitle.trim()) return;
    try {
      await projectsApi.addMilestone(projectId, {
        title: newMilestoneTitle.trim(),
        dueDate: newMilestoneDate || undefined,
      });
      setNewMilestoneTitle('');
      setNewMilestoneDate('');
      fetchProjects();
    } catch (err: any) {
      console.error('Falha ao adicionar marco:', err);
    }
  };

  const handleToggleMilestone = async (projectId: number, milestoneId: number) => {
    try {
      await projectsApi.toggleMilestone(projectId, milestoneId);
      fetchProjects();
    } catch (err: any) {
      console.error('Falha ao alternar marco:', err);
    }
  };

  const handleDeleteMilestone = async (projectId: number, milestoneId: number) => {
    try {
      await projectsApi.deleteMilestone(projectId, milestoneId);
      fetchProjects();
    } catch (err: any) {
      console.error('Falha ao excluir marco:', err);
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

  const getStatusBadgeVariant = (status: ProjectStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'positive';
      case 'COMPLETED':
        return 'info';
      case 'PLANNING':
        return 'warning';
      case 'ON_HOLD':
      case 'ARCHIVED':
      default:
        return 'neutral';
    }
  };

  useOpenRecord(selectedId, isLoading, projectsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Projetos & Iniciativas
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Visão arquitetada de entregáveis com marcos calculados e rastreabilidade técnica.
          </span>
        </div>

        <Button variant="primary" onClick={handleOpenCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Novo Projeto
        </Button>
      </div>

      {/* Filtros */}
      <Card variant="raised" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>Status:</span>
          {['ALL', 'ACTIVE', 'PLANNING', 'ON_HOLD', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                backgroundColor: statusFilter === st ? 'var(--raised)' : 'transparent',
                color: statusFilter === st ? 'var(--accent)' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 10px',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {st === 'ALL' ? 'Todos' : st}
            </button>
          ))}
        </div>
      </Card>

      {/* Grid de Projetos */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Carregando projetos...
        </div>
      ) : projects.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '50px 20px' }}>
          <FolderGit2 size={36} color="var(--accent)" style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 6px 0', color: 'var(--text)' }}>Nenhum projeto cadastrado</h3>
          <p style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
            Crie seu primeiro projeto para estruturar metas, tarefas e entregas organizadas.
          </p>
          <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
            <Plus size={14} style={{ marginRight: '6px' }} /> Criar Projeto
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {projects.map((proj) => {
            const isExpanded = expandedProjectId === proj.id;
            return (
              <Card key={proj.id} variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--text)' }}>
                        {proj.name}
                      </h3>
                      <Badge variant={getStatusBadgeVariant(proj.status)}>{proj.status}</Badge>
                      <Badge variant={getPriorityBadgeVariant(proj.priority)}>{proj.priority}</Badge>
                      <Badge variant="neutral">{proj.category}</Badge>
                    </div>

                    {proj.description && (
                      <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                        {proj.description}
                      </p>
                    )}

                    {/* Caminhos técnicos */}
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {proj.repositoryUrl && (
                        <span style={{ fontSize: '11px', color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <GitBranch size={12} /> {proj.repositoryUrl}
                        </span>
                      )}
                      {proj.localPath && (
                        <span style={{ fontSize: '11px', color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Terminal size={12} /> {proj.localPath}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ações */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      onClick={() => handleOpenEditModal(proj)}
                      title="Editar Projeto"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteProject(proj.id)}
                      title="Excluir Projeto"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      onClick={() => setExpandedProjectId(isExpanded ? null : proj.id)}
                      title={isExpanded ? 'Recolher Marcos' : 'Expandir Marcos'}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent)',
                        cursor: 'pointer',
                        padding: '6px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {/* Barra de Progresso Real */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                    <span>Progresso dos Marcos</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{proj.progressPercent}%</span>
                  </div>
                  <div
                    style={{
                      height: '6px',
                      width: '100%',
                      backgroundColor: 'var(--nested)',
                      borderRadius: '3px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${proj.progressPercent}%`,
                        backgroundColor: 'var(--accent)',
                        borderRadius: '3px',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-faint)' }}>
                    <span>{proj.completedMilestones} de {proj.totalMilestones} marcos concluídos</span>
                    <span>{proj.taskCount} tarefas associadas</span>
                  </div>
                </div>

                {/* Seção Expansível de Marcos (Milestones) */}
                {isExpanded && (
                  <div
                    style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                      Marcos de Entrega
                    </span>

                    {/* Lista de Marcos */}
                    {proj.milestones.length === 0 ? (
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-faint)' }}>
                        Nenhum marco cadastrado. Adicione abaixo para calcular o progresso da iniciativa.
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {proj.milestones.map((m) => (
                          <div
                            key={m.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 12px',
                              backgroundColor: 'var(--nested)',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <button
                                onClick={() => handleToggleMilestone(proj.id, m.id)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
                              >
                                {m.completed ? (
                                  <CheckCircle2 size={16} color="var(--positive)" />
                                ) : (
                                  <Circle size={16} color="var(--text-muted)" />
                                )}
                              </button>
                              <span
                                style={{
                                  fontSize: 'var(--fs-sm)',
                                  color: m.completed ? 'var(--text-muted)' : 'var(--text)',
                                  textDecoration: m.completed ? 'line-through' : 'none',
                                }}
                              >
                                {m.title}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {m.dueDate && <Badge variant="neutral">{m.dueDate}</Badge>}
                              <button
                                onClick={() => handleDeleteMilestone(proj.id, m.id)}
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-faint)', cursor: 'pointer', padding: '2px' }}
                                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
                                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-faint)')}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Formulário de Adicionar Marco Rápido */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                      <Input
                        placeholder="Título do novo marco..."
                        value={newMilestoneTitle}
                        onChange={(e) => setNewMilestoneTitle(e.target.value)}
                        style={{ flex: 2 }}
                      />
                      <input
                        type="date"
                        value={newMilestoneDate}
                        onChange={(e) => setNewMilestoneDate(e.target.value)}
                        style={{
                          backgroundColor: 'var(--nested)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--text)',
                          padding: '7px 10px',
                          fontSize: 'var(--fs-xs)',
                          flex: 1,
                        }}
                      />
                      <Button variant="secondary" size="sm" onClick={() => handleAddMilestone(proj.id)}>
                        <Plus size={14} style={{ marginRight: '4px' }} /> Adicionar Marco
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal de Criação / Edição de Projeto */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProject ? 'Editar Projeto' : 'Novo Projeto'}
        description="Defina metas, prazos e identificadores do seu projeto."
      >
        <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
            label="Nome do Projeto *"
            placeholder="Ex: NexoOS - Sistema Operacional Pessoal"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            autoFocus
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Descrição
            </label>
            <textarea
              rows={3}
              placeholder="Objetivos e escopo do projeto..."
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
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Categoria
              </label>
              <Input
                placeholder="Ex: DEV, PESSOAL"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="ACTIVE">Ativo</option>
                <option value="PLANNING">Planejamento</option>
                <option value="ON_HOLD">Em Pausa</option>
                <option value="COMPLETED">Concluído</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </div>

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
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <Input
              label="URL do Repositório Git"
              placeholder="https://github.com/..."
              value={formData.repositoryUrl || ''}
              onChange={(e) => setFormData({ ...formData, repositoryUrl: e.target.value })}
            />
            <Input
              label="Diretório Local"
              placeholder="c:\PROJETOS\..."
              value={formData.localPath || ''}
              onChange={(e) => setFormData({ ...formData, localPath: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingProject ? 'Atualizar Projeto' : 'Criar Projeto'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
