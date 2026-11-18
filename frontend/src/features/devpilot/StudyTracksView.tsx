import React, { useEffect, useState } from 'react';
import { useOpenRecord } from '../../lib/useOpenRecord';
import {
  GraduationCap,
  Plus,
  CheckCircle2,
  Circle,
  ExternalLink,
  Calendar,
  FileText,
  Trash2,
  Edit2,
  Search,
  AlertCircle,
  PlusCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { studyTracksApi, notesApi } from '../../lib/api';
import { StudyTrack, StudyTrackRequest, StudyTrackStatus, StudyTrackStepRequest } from '../../types/devpilot';
import { Note } from '../../types/notes';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const StudyTracksView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [tracks, setTracks] = useState<StudyTrack[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTrackId, setExpandedTrackId] = useState<number | null>(null);

  // Track Modal State
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<StudyTrack | null>(null);
  const [trackFormData, setTrackFormData] = useState<StudyTrackRequest>({
    title: '',
    description: '',
    category: 'Backend',
    targetCompletionDate: '',
    status: 'IN_PROGRESS',
    steps: [],
  });

  // Step Modal State
  const [isStepModalOpen, setIsStepModalOpen] = useState(false);
  const [currentTrackId, setCurrentTrackId] = useState<number | null>(null);
  const [stepFormData, setStepFormData] = useState<StudyTrackStepRequest>({
    title: '',
    description: '',
    resourceUrl: '',
    noteId: null,
    completed: false,
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTracks = async () => {
    try {
      setIsLoading(true);
      const stParam = statusFilter !== 'ALL' ? (statusFilter as StudyTrackStatus) : undefined;
      const data = await studyTracksApi.list(stParam, undefined, searchQuery || undefined);
      setTracks(data);
      if (data.length > 0 && expandedTrackId === null) {
        setExpandedTrackId(data[0].id);
      }
    } catch (err) {
      console.error('Falha ao carregar trilhas de estudo:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNotes = async () => {
    try {
      const data = await notesApi.list();
      setNotes(data);
    } catch (err) {
      console.error('Falha ao carregar notas para associação:', err);
    }
  };

  useEffect(() => {
    fetchTracks();
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleToggleStep = async (trackId: number, stepId: number) => {
    try {
      const updated = await studyTracksApi.toggleStep(trackId, stepId);
      setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
    } catch (err) {
      console.error('Falha ao alternar etapa:', err);
    }
  };

  const handleDeleteStep = async (trackId: number, stepId: number) => {
    if (window.confirm('Tem certeza de que deseja remover esta etapa da trilha?')) {
      try {
        const updated = await studyTracksApi.deleteStep(trackId, stepId);
        setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
      } catch (err: any) {
        alert(err.message || 'Falha ao remover etapa.');
      }
    }
  };

  const handleOpenCreateTrack = () => {
    setEditingTrack(null);
    setTrackFormData({
      title: '',
      description: '',
      category: 'Backend',
      targetCompletionDate: '',
      status: 'IN_PROGRESS',
      steps: [],
    });
    setFormError(null);
    setIsTrackModalOpen(true);
  };

  const handleOpenEditTrack = (t: StudyTrack) => {
    setEditingTrack(t);
    setTrackFormData({
      title: t.title,
      description: t.description || '',
      category: t.category,
      targetCompletionDate: t.targetCompletionDate || '',
      status: t.status,
    });
    setFormError(null);
    setIsTrackModalOpen(true);
  };

  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackFormData.title.trim()) {
      setFormError('O título da trilha é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingTrack) {
        await studyTracksApi.update(editingTrack.id, trackFormData);
      } else {
        await studyTracksApi.create(trackFormData);
      }
      setIsTrackModalOpen(false);
      fetchTracks();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar trilha de estudo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTrack = async (id: number) => {
    if (window.confirm('Tem certeza de que deseja excluir esta trilha de estudo e todas as suas etapas?')) {
      try {
        await studyTracksApi.delete(id);
        fetchTracks();
      } catch (err: any) {
        alert(err.message || 'Falha ao excluir trilha.');
      }
    }
  };

  const handleOpenAddStep = (trackId: number) => {
    setCurrentTrackId(trackId);
    setStepFormData({
      title: '',
      description: '',
      resourceUrl: '',
      noteId: null,
      completed: false,
    });
    setFormError(null);
    setIsStepModalOpen(true);
  };

  const handleSaveStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTrackId) return;
    if (!stepFormData.title.trim()) {
      setFormError('O título da etapa é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const updated = await studyTracksApi.addStep(currentTrackId, stepFormData);
      setTracks((prev) => prev.map((t) => (t.id === currentTrackId ? updated : t)));
      setIsStepModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Erro ao adicionar etapa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: StudyTrackStatus) => {
    switch (status) {
      case 'IN_PROGRESS':
        return <Badge variant="accent">Em Andamento</Badge>;
      case 'COMPLETED':
        return <Badge variant="positive">Concluída</Badge>;
      case 'PLANNED':
        return <Badge variant="neutral">Planejada</Badge>;
      case 'PAUSED':
        return <Badge variant="warning">Pausada</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  useOpenRecord(selectedId, isLoading, studyTracksApi.getById, track => {
    setExpandedTrackId(track.id);
    handleOpenEditTrack(track);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Control Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div className="filter-controls" style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1, minWidth: '320px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '340px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <Input
              type="text"
              placeholder="Buscar trilhas por nome, tecnologia, tópicos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['ALL', 'IN_PROGRESS', 'COMPLETED', 'PLANNED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: statusFilter === st ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: statusFilter === st ? 'var(--accent-dim)' : 'var(--surface)',
                  color: statusFilter === st ? 'var(--accent-text)' : 'var(--text-muted)',
                  fontSize: 'var(--fs-xs)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  transition: 'all 0.15s ease',
                }}
              >
                {st === 'ALL' ? 'Todas' : st === 'IN_PROGRESS' ? 'Em Andamento' : st === 'COMPLETED' ? 'Concluídas' : 'Planejadas'}
              </button>
            ))}
          </div>
        </div>

        <Button variant="primary" onClick={handleOpenCreateTrack}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Nova Trilha de Estudo
        </Button>
      </div>

      {/* Tracks List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando trilhas de estudo...
        </div>
      ) : tracks.length === 0 ? (
        <Card style={{ padding: '48px 24px', textAlign: 'center', backgroundColor: 'var(--surface)' }}>
          <GraduationCap size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhuma trilha de estudo cadastrada
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Crie roadmaps de aprendizado para novas tecnologias, linguagens e certificações com passos claros e progresso medido.
          </p>
          <Button variant="primary" onClick={handleOpenCreateTrack}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Criar Primeira Trilha
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {tracks.map((track) => {
            const isExpanded = expandedTrackId === track.id;

            return (
              <Card
                key={track.id}
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  borderLeft: track.status === 'COMPLETED' ? '3px solid #22c55e' : '3px solid var(--accent)',
                }}
              >
                {/* Track Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                        {track.title}
                      </h4>
                      {getStatusBadge(track.status)}
                      <span
                        style={{
                          fontSize: '11px',
                          backgroundColor: 'var(--ground)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {track.category}
                      </span>
                    </div>

                    {track.description && (
                      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', margin: 0, lineHeight: '1.45' }}>
                        {track.description}
                      </p>
                    )}

                    {track.targetCompletionDate && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={12} /> Meta de Conclusão: {track.targetCompletionDate}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedTrackId(isExpanded ? null : track.id)}
                      title="Expandir/recolher passos da trilha"
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenEditTrack(track)} title="Editar trilha">
                      <Edit2 size={14} />
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleDeleteTrack(track.id)} title="Excluir trilha">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {/* Progress Bar & Counters */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Progresso: <strong>{track.completedSteps}</strong> de <strong>{track.totalSteps}</strong> etapas concluídas
                    </span>
                    <span style={{ color: 'var(--accent-text)', fontWeight: 700 }}>{track.progressPercentage}%</span>
                  </div>
                  <div
                    style={{
                      height: '6px',
                      backgroundColor: 'var(--ground)',
                      borderRadius: 'var(--radius-full)',
                      overflow: 'hidden',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${track.progressPercentage}%`,
                        backgroundColor: track.status === 'COMPLETED' ? '#22c55e' : 'var(--accent)',
                        borderRadius: 'var(--radius-full)',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Steps Section (Expanded) */}
                {isExpanded && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--text)', textTransform: 'uppercase' }}>
                        Etapas de Estudo & Prática
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => handleOpenAddStep(track.id)}>
                        <PlusCircle size={14} style={{ marginRight: '4px' }} /> Adicionar Etapa
                      </Button>
                    </div>

                    {track.steps.length === 0 ? (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontStyle: 'italic', padding: '12px 0' }}>
                        Nenhuma etapa cadastrada ainda nesta trilha. Clique em "Adicionar Etapa" para definir o roteiro.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {track.steps.map((st, idx) => (
                          <div
                            key={st.id}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              justifyContent: 'space-between',
                              gap: '12px',
                              padding: '10px 14px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: st.completed ? 'rgba(34, 197, 94, 0.04)' : 'var(--ground)',
                              border: '1px solid',
                              borderColor: st.completed ? 'rgba(34, 197, 94, 0.2)' : 'var(--border)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
                              <button
                                onClick={() => handleToggleStep(track.id, st.id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  padding: 0,
                                  color: st.completed ? '#22c55e' : 'var(--text-muted)',
                                  marginTop: '2px',
                                }}
                                title="Alternar conclusão da etapa"
                              >
                                {st.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                              </button>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span
                                  style={{
                                    fontSize: 'var(--fs-xs)',
                                    fontWeight: 600,
                                    color: st.completed ? 'var(--text-muted)' : 'var(--text)',
                                    textDecoration: st.completed ? 'line-through' : 'none',
                                  }}
                                >
                                  {idx + 1}. {st.title}
                                </span>

                                {st.description && (
                                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                                    {st.description}
                                  </span>
                                )}

                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '4px' }}>
                                  {st.resourceUrl && (
                                    <a
                                      href={st.resourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        fontSize: '11px',
                                        color: '#38bdf8',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        textDecoration: 'none',
                                      }}
                                    >
                                      <ExternalLink size={11} /> Material / Docs
                                    </a>
                                  )}

                                  {st.noteTitle && (
                                    <span
                                      style={{
                                        fontSize: '11px',
                                        color: 'var(--accent-text)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                      }}
                                    >
                                      <FileText size={11} /> Nota: {st.noteTitle}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteStep(track.id, st.id)}
                              title="Remover etapa"
                              style={{ padding: '4px 6px' }}
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Criar/Editar Trilha */}
      <Modal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
        title={editingTrack ? 'Editar Trilha de Estudo' : 'Nova Trilha de Estudo'}
      >
        <form onSubmit={handleSaveTrack} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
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
              Título da Trilha *
            </label>
            <Input
              type="text"
              required
              placeholder="ex: Rust para CLI Tools, Spring Security Avançado, Docker & K8s..."
              value={trackFormData.title}
              onChange={(e) => setTrackFormData({ ...trackFormData, title: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Descrição & Objetivos de Aprendizado
            </label>
            <textarea
              rows={3}
              placeholder="O que você dominará ao concluir esta trilha técnica..."
              value={trackFormData.description}
              onChange={(e) => setTrackFormData({ ...trackFormData, description: e.target.value })}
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Categoria
              </label>
              <Input
                type="text"
                placeholder="Backend, Frontend, DevOps, Arquitetura..."
                value={trackFormData.category}
                onChange={(e) => setTrackFormData({ ...trackFormData, category: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Meta de Conclusão (Opcional)
              </label>
              <Input
                type="date"
                value={trackFormData.targetCompletionDate}
                onChange={(e) => setTrackFormData({ ...trackFormData, targetCompletionDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Status da Trilha
            </label>
            <select
              value={trackFormData.status}
              onChange={(e) => setTrackFormData({ ...trackFormData, status: e.target.value as StudyTrackStatus })}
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
              <option value="IN_PROGRESS">IN_PROGRESS (Em Andamento)</option>
              <option value="PLANNED">PLANNED (Planejada)</option>
              <option value="COMPLETED">COMPLETED (Concluída)</option>
              <option value="PAUSED">PAUSED (Pausada)</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsTrackModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingTrack ? 'Salvar Alterações' : 'Criar Trilha'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Adicionar Etapa */}
      <Modal
        isOpen={isStepModalOpen}
        onClose={() => setIsStepModalOpen(false)}
        title="Nova Etapa de Aprendizado"
      >
        <form onSubmit={handleSaveStep} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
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
              Título da Etapa *
            </label>
            <Input
              type="text"
              required
              placeholder="ex: Ler documentação oficial sobre Ownership, Construir mini CLI..."
              value={stepFormData.title}
              onChange={(e) => setStepFormData({ ...stepFormData, title: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Descrição / Exercício Prático
            </label>
            <textarea
              rows={3}
              placeholder="Critérios de conclusão desta etapa ou resumo do exercício..."
              value={stepFormData.description}
              onChange={(e) => setStepFormData({ ...stepFormData, description: e.target.value })}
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                URL de Referência / Artigo
              </label>
              <Input
                type="url"
                placeholder="https://..."
                value={stepFormData.resourceUrl}
                onChange={(e) => setStepFormData({ ...stepFormData, resourceUrl: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Vincular a Nota (Second Brain)
              </label>
              <select
                value={stepFormData.noteId || ''}
                onChange={(e) => setStepFormData({ ...stepFormData, noteId: e.target.value ? Number(e.target.value) : null })}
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
                <option value="">(Nenhuma nota vinculada)</option>
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsStepModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Adicionar Etapa'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
