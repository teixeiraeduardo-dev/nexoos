import { useOpenRecord } from '../../lib/useOpenRecord';
import { formatDay, localDate } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import { useConfirm } from '../../components/feedback/ConfirmProvider';
import { useToast } from '../../components/feedback/ToastProvider';
import {
  BookOpen,
  Plus,
  Clock,
  Calendar,
  Search,
  Trash2,
  Edit2,
  AlertCircle,
  ArrowRightCircle,
} from 'lucide-react';
import { devSessionsApi, devProjectsApi } from '../../lib/api';
import { DevSession, DevSessionRequest, DevProject } from '../../types/devpilot';
import { SolidCard } from '../../components/glass/SolidCard';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const DevDiaryView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const confirm = useConfirm();
  const toast = useToast();
  const [sessions, setSessions] = useState<DevSession[]>([]);
  const [projects, setProjects] = useState<DevProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<DevSession | null>(null);
  const [formData, setFormData] = useState<DevSessionRequest>({
    devProjectId: 0,
    sessionDate: localDate(),
    durationMinutes: 60,
    activitySummary: '',
    challenges: '',
    nextSteps: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSessions = async () => {
    try {
      setIsLoading(true);
      const data = await devSessionsApi.list(selectedProjectId || undefined, searchQuery || undefined);
      setSessions(data);
    } catch (err) {
      console.error('Falha ao carregar sessões de desenvolvimento:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const data = await devProjectsApi.list();
      setProjects(data);
      if (data.length > 0 && formData.devProjectId === 0) {
        setFormData((prev) => ({ ...prev, devProjectId: data[0].id }));
      }
    } catch (err) {
      console.error('Falha ao carregar projetos para diário:', err);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, [selectedProjectId, searchQuery]);

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingSession(null);
    setFormData({
      devProjectId: projects.length > 0 ? projects[0].id : 0,
      sessionDate: localDate(),
      durationMinutes: 60,
      activitySummary: '',
      challenges: '',
      nextSteps: '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (s: DevSession) => {
    setEditingSession(s);
    setFormData({
      devProjectId: s.devProjectId,
      sessionDate: s.sessionDate,
      durationMinutes: s.durationMinutes,
      activitySummary: s.activitySummary,
      challenges: s.challenges || '',
      nextSteps: s.nextSteps || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.devProjectId) {
      setFormError('Selecione o projeto de desenvolvimento.');
      return;
    }
    if (!formData.activitySummary.trim()) {
      setFormError('O resumo das atividades é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingSession) {
        await devSessionsApi.update(editingSession.id, formData);
      } else {
        await devSessionsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchSessions();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao registrar sessão no diário.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (await confirm({ title: 'Tem certeza de que deseja excluir esta sessão do diário?', variant: 'danger' })) {
      try {
        await devSessionsApi.delete(id);
        fetchSessions();
        toast.success('Sessão excluída.');
      } catch (err: any) {
        toast.error('Falha ao excluir sessão.');
      }
    }
  };

  const totalMinutes = sessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  useOpenRecord(selectedId, isLoading, devSessionsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner / Metrics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}
      >
        <SolidCard style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-dim)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Horas Codando</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'var(--text)' }}>
              {totalHours}h
            </div>
          </div>
        </SolidCard>

        <SolidCard style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--info-dim)',
              color: 'var(--info)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BookOpen size={20} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Entradas no Diário</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'var(--text)' }}>
              {sessions.length}
            </div>
          </div>
        </SolidCard>
      </div>

      {/* Control Bar: Search, Project Filter & Add Action */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1, minWidth: '300px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                zIndex: 1,
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <Input
              type="search"
              placeholder="Buscar em atividades, desafios, soluções..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <select
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value ? Number(e.target.value) : null)}
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 12px',
              color: 'var(--text)',
              fontSize: 'var(--fs-xs)',
              minWidth: '180px',
            }}
          >
            <option value="">Todos os Projetos</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <Button variant="primary" onClick={handleOpenCreateModal} disabled={projects.length === 0}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Registrar Sessão Dev
        </Button>
      </div>

      {/* Warning if no projects exist */}
      {projects.length === 0 && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--warning-dim)',
            border: '1px solid var(--warning)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--warning)',
            fontSize: 'var(--fs-xs)',
          }}
        >
          Para registrar sessões de codificação no diário, crie primeiro pelo menos um Projeto de Código na aba anterior.
        </div>
      )}

      {/* Sessions Timeline List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando entradas do diário...
        </div>
      ) : sessions.length === 0 ? (
        <SolidCard style={{ padding: '48px 24px', textAlign: 'center' }}>
          <BookOpen size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhuma sessão registrada no diário
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Documente seu progresso diário de programação, decisões arquiteturais, desafios resolvidos e próximos passos.
          </p>
          <Button variant="primary" onClick={handleOpenCreateModal} disabled={projects.length === 0}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Registrar Primeira Sessão
          </Button>
        </SolidCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {sessions.map((s) => (
            <SolidCard
              key={s.id}
              style={{
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      color: 'var(--accent-text)',
                      backgroundColor: 'var(--accent-dim)',
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    {s.devProjectName}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Calendar size={13} /> {formatDay(s.sessionDate)}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Clock size={13} /> {s.durationMinutes} min
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(s)} title="Editar sessão">
                    <Edit2 size={14} />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(s.id)} title="Excluir sessão">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>

              {/* Activity Summary */}
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text)', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                {s.activitySummary}
              </div>

              {/* Challenges & Next Steps */}
              {(s.challenges || s.nextSteps) && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '12px',
                    marginTop: '4px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  {s.challenges && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <AlertCircle size={15} style={{ color: 'var(--warning)', flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>Desafios Encontrados</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{s.challenges}</div>
                      </div>
                    </div>
                  )}

                  {s.nextSteps && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <ArrowRightCircle size={15} style={{ color: 'var(--info)', flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>Próximos Passos</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{s.nextSteps}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </SolidCard>
          ))}
        </div>
      )}

      {/* Modal Registrar/Editar Sessão */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSession ? 'Editar Sessão do Diário' : 'Nova Sessão no Diário Dev'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--negative-dim)',
                border: '1px solid var(--negative)',
                color: 'var(--negative)',
                fontSize: 'var(--fs-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} />
              {formError}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Projeto de Desenvolvimento *
            </label>
            <select
              value={formData.devProjectId}
              onChange={(e) => setFormData({ ...formData, devProjectId: Number(e.target.value) })}
              required
              style={{
                width: '100%',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                color: 'var(--text)',
                fontSize: 'var(--fs-sm)',
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Data da Sessão *
              </label>
              <Input
                type="date"
                required
                value={formData.sessionDate}
                onChange={(e) => setFormData({ ...formData, sessionDate: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Duração (minutos) *
              </label>
              <Input
                type="number"
                min="5"
                step="5"
                required
                value={formData.durationMinutes}
                onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Resumo das Atividades Desenvolvidas *
            </label>
            <textarea
              rows={4}
              required
              placeholder="O que você desenvolveu, corrigiu ou arquitetou nesta sessão de código..."
              value={formData.activitySummary}
              onChange={(e) => setFormData({ ...formData, activitySummary: e.target.value })}
              style={{
                width: '100%',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                color: 'var(--text)',
                fontSize: 'var(--fs-sm)',
                resize: 'vertical',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Desafios / Bloqueios Encontrados
            </label>
            <textarea
              rows={2}
              placeholder="Erros difíceis, dependências que falharam, decisões de design pendentes..."
              value={formData.challenges}
              onChange={(e) => setFormData({ ...formData, challenges: e.target.value })}
              style={{
                width: '100%',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                color: 'var(--text)',
                fontSize: 'var(--fs-sm)',
                resize: 'vertical',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Próximos Passos
            </label>
            <textarea
              rows={2}
              placeholder="O que retomar na próxima sessão..."
              value={formData.nextSteps}
              onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
              style={{
                width: '100%',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                color: 'var(--text)',
                fontSize: 'var(--fs-sm)',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingSession ? 'Salvar Alterações' : 'Salvar Entrada'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
