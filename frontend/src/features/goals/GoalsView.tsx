import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import {
  Target,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Edit2,
  Calendar,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  CheckSquare,
} from 'lucide-react';
import { goalsApi } from '../../lib/api';
import { Goal, GoalRequest, GoalHorizon, GoalStatus } from '../../types/lifeos';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const GoalsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [horizonFilter, setHorizonFilter] = useState<string>('ALL');
  const [expandedGoalId, setExpandedGoalId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [formData, setFormData] = useState<GoalRequest>({
    title: '',
    description: '',
    horizon: 'MEDIUM_TERM',
    status: 'IN_PROGRESS',
    targetDate: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Milestone inline state
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');

  const fetchGoals = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (horizonFilter !== 'ALL') params.horizon = horizonFilter;
      const data = await goalsApi.list(params);
      setGoals(data);
    } catch (err: any) {
      console.error('Falha ao carregar objetivos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, [horizonFilter]);

  const handleOpenCreateModal = () => {
    setEditingGoal(null);
    setFormData({
      title: '',
      description: '',
      horizon: 'MEDIUM_TERM',
      status: 'IN_PROGRESS',
      targetDate: '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || '',
      horizon: goal.horizon,
      status: goal.status,
      targetDate: goal.targetDate || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('O título do objetivo é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const payload: GoalRequest = {
        ...formData,
        targetDate: formData.targetDate || null,
      };

      if (editingGoal) {
        await goalsApi.update(editingGoal.id, payload);
      } else {
        await goalsApi.create(payload);
      }
      setIsModalOpen(false);
      fetchGoals();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar objetivo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGoal = async (id: number) => {
    if (window.confirm('Tem certeza que deseja excluir este objetivo?')) {
      try {
        await goalsApi.delete(id);
        fetchGoals();
      } catch (err: any) {
        console.error('Falha ao excluir objetivo:', err);
      }
    }
  };

  const handleAddMilestone = async (goalId: number) => {
    if (!newMilestoneTitle.trim()) return;
    try {
      await goalsApi.addMilestone(goalId, {
        title: newMilestoneTitle.trim(),
        dueDate: newMilestoneDate || undefined,
      });
      setNewMilestoneTitle('');
      setNewMilestoneDate('');
      fetchGoals();
    } catch (err: any) {
      console.error('Falha ao adicionar marco:', err);
    }
  };

  const handleToggleMilestone = async (goalId: number, milestoneId: number) => {
    try {
      await goalsApi.toggleMilestone(goalId, milestoneId);
      fetchGoals();
    } catch (err: any) {
      console.error('Falha ao alternar marco:', err);
    }
  };

  const handleDeleteMilestone = async (goalId: number, milestoneId: number) => {
    try {
      await goalsApi.deleteMilestone(goalId, milestoneId);
      fetchGoals();
    } catch (err: any) {
      console.error('Falha ao excluir marco:', err);
    }
  };

  const getHorizonLabel = (h: GoalHorizon) => {
    switch (h) {
      case 'SHORT_TERM':
        return 'Curto Prazo';
      case 'MEDIUM_TERM':
        return 'Médio Prazo';
      case 'LONG_TERM':
        return 'Longo Prazo';
    }
  };

  const getStatusBadgeVariant = (s: GoalStatus) => {
    switch (s) {
      case 'ACHIEVED':
        return 'positive';
      case 'IN_PROGRESS':
        return 'accent';
      case 'PAUSED':
        return 'warning';
      case 'NOT_STARTED':
      default:
        return 'neutral';
    }
  };

  useOpenRecord(selectedId, isLoading, goalsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Objetivos & Metas
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Horizonte de metas de curto, médio e longo prazo com desdobramento em marcos.
          </span>
        </div>

        <Button variant="primary" onClick={handleOpenCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Novo Objetivo
        </Button>
      </div>

      {/* Abas de Horizonte */}
      <Card variant="raised" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>Horizonte:</span>
        {[
          { id: 'ALL', label: 'Todos os Horizontes' },
          { id: 'SHORT_TERM', label: 'Curto Prazo (0-6m)' },
          { id: 'MEDIUM_TERM', label: 'Médio Prazo (6-18m)' },
          { id: 'LONG_TERM', label: 'Longo Prazo (2a+)' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setHorizonFilter(item.id)}
            style={{
              backgroundColor: horizonFilter === item.id ? 'var(--raised)' : 'transparent',
              color: horizonFilter === item.id ? 'var(--accent)' : 'var(--text-muted)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 10px',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {item.label}
          </button>
        ))}
      </Card>

      {/* Grid de Objetivos */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Carregando objetivos...
        </div>
      ) : goals.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '50px 20px' }}>
          <Target size={36} color="var(--accent)" style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 6px 0', color: 'var(--text)' }}>Nenhum objetivo cadastrado</h3>
          <p style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
            Defina seus objetivos estratégicos de carreira, projetos e evolução pessoal.
          </p>
          <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
            <Plus size={14} style={{ marginRight: '6px' }} /> Criar Objetivo
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {goals.map((goal) => {
            const isExpanded = expandedGoalId === goal.id;
            return (
              <Card key={goal.id} variant="raised" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--text)' }}>
                        {goal.title}
                      </h3>
                      <Badge variant={getStatusBadgeVariant(goal.status)}>{goal.status}</Badge>
                      <Badge variant="neutral">{getHorizonLabel(goal.horizon)}</Badge>
                      {goal.targetDate && (
                        <Badge variant="neutral" style={{ display: 'flex', gap: '4px' }}>
                          <Calendar size={11} /> Meta: {goal.targetDate}
                        </Badge>
                      )}
                    </div>

                    {goal.description && (
                      <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                        {goal.description}
                      </p>
                    )}
                  </div>

                  {/* Ações */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      onClick={() => handleOpenEditModal(goal)}
                      title="Editar Objetivo"
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteGoal(goal.id)}
                      title="Excluir Objetivo"
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
                      title={isExpanded ? 'Recolher Marcos' : 'Expandir Marcos'}
                      style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '6px', display: 'flex' }}
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {/* Barra de Progresso Real */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                    <span>Progresso dos Marcos</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{goal.progressPercent}%</span>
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
                        width: `${goal.progressPercent}%`,
                        backgroundColor: 'var(--accent)',
                        borderRadius: '3px',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-faint)' }}>
                    <span>{goal.completedMilestones} de {goal.totalMilestones} marcos alcançados</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckSquare size={11} /> {goal.linkedTaskCount} tarefas vinculadas
                    </span>
                  </div>
                </div>

                {/* Seção Expansível de Marcos */}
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
                      Etapas & Marcos do Objetivo
                    </span>

                    {goal.milestones.length === 0 ? (
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-faint)' }}>
                        Nenhum marco cadastrado ainda.
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {goal.milestones.map((m) => (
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
                                onClick={() => handleToggleMilestone(goal.id, m.id)}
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
                                onClick={() => handleDeleteMilestone(goal.id, m.id)}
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

                    {/* Adicionar marco rápido */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                      <Input
                        placeholder="Título do marco do objetivo..."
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
                      <Button variant="secondary" size="sm" onClick={() => handleAddMilestone(goal.id)}>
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

      {/* Modal Criar/Editar Objetivo */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingGoal ? 'Editar Objetivo' : 'Novo Objetivo'}
        description="Defina metas com clareza e horizonte temporal."
      >
        <form onSubmit={handleSaveGoal} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
            label="Título do Objetivo *"
            placeholder="Ex: Obter Certificação Cloud Architect"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
            autoFocus
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Descrição / Motivação
            </label>
            <textarea
              rows={3}
              placeholder="Por que este objetivo é relevante e qual o critério de sucesso?"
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Horizonte
              </label>
              <select
                value={formData.horizon}
                onChange={(e) => setFormData({ ...formData, horizon: e.target.value as GoalHorizon })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="SHORT_TERM">Curto Prazo</option>
                <option value="MEDIUM_TERM">Médio Prazo</option>
                <option value="LONG_TERM">Longo Prazo</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as GoalStatus })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="NOT_STARTED">Não Iniciado</option>
                <option value="IN_PROGRESS">Em Andamento</option>
                <option value="ACHIEVED">Alcançado</option>
                <option value="PAUSED">Pausado</option>
              </select>
            </div>
          </div>

          <Input
            label="Data Alvo"
            type="date"
            value={formData.targetDate || ''}
            onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingGoal ? 'Atualizar Objetivo' : 'Criar Objetivo'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
