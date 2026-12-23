import { formatDay } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import { useConfirm } from '../../components/feedback/ConfirmProvider';
import { useToast } from '../../components/feedback/ToastProvider';
import { useOpenRecord } from '../../lib/useOpenRecord';
import {
  GraduationCap,
  Plus,
  ExternalLink,
  Calendar,
  FileText,
  Trash2,
  Edit2,
  AlertCircle,
  PlusCircle,
} from 'lucide-react';
import { studyTracksApi, notesApi } from '../../lib/api';
import { StudyTrack, StudyTrackRequest, StudyTrackStatus, StudyTrackStepRequest } from '../../types/devpilot';
import { Note } from '../../types/notes';
import { SolidCard } from '../../components/glass/SolidCard';
import { Badge } from '../../components/ui/Badge';
import { SearchField } from '../../components/ui/SearchField';
import { GlassTabs } from '../../components/liquid-glass/glass-tabs';
import { Checkbox } from '../../components/liquid-glass/controls/Checkbox';
import { DateField } from '../../components/ui/DateField';
import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from '../../components/liquid-glass/glass-accordion';
import './StudyTracksView.css';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { dialogOptics, Modal } from '../../components/ui/Modal';
import { PageAction } from '../../components/ui/PageAction';
import { SelectField } from '../../components/ui/SelectField';

export const StudyTracksView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const confirm = useConfirm();
  const toast = useToast();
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
    if (await confirm({ title: 'Tem certeza de que deseja remover esta etapa da trilha?', variant: 'danger' })) {
      try {
        const updated = await studyTracksApi.deleteStep(trackId, stepId);
        setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
        toast.success('Etapa removida.');
      } catch (err: any) {
        toast.error('Falha ao remover etapa.');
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
    if (await confirm({ title: 'Excluir esta trilha de estudo?', description: 'Todas as etapas e o progresso registrado serão apagados. Não dá para desfazer.', variant: 'danger', slideLabel: 'Deslize para excluir' })) {
      try {
        await studyTracksApi.delete(id);
        fetchTracks();
        toast.success('Trilha excluída.');
      } catch (err: any) {
        toast.error('Falha ao excluir trilha.');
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
          <div style={{ flex: 1, maxWidth: '340px' }}>
            <SearchField label="Buscar trilhas" placeholder="Buscar trilhas por nome, tecnologia, tópicos..." value={searchQuery} onChange={setSearchQuery} />
          </div>

          <GlassTabs aria-label="Filtrar trilhas por status" size="sm" className="nexoos-tabs" value={statusFilter} onValueChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'Todas' },
              { value: 'IN_PROGRESS', label: 'Em andamento' },
              { value: 'COMPLETED', label: 'Concluídas' },
              { value: 'PLANNED', label: 'Planejadas' },
            ]} />
        </div>

        <PageAction icon={<Plus size={17} />} onClick={handleOpenCreateTrack}>Nova Trilha de Estudo</PageAction>
      </div>

      {/* Tracks List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando trilhas de estudo...
        </div>
      ) : tracks.length === 0 ? (
        <SolidCard style={{ padding: '48px 24px', textAlign: 'center' }}>
          <GraduationCap size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhuma trilha de estudo cadastrada
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Crie roadmaps de aprendizado para novas tecnologias, linguagens e certificações com passos claros e progresso medido.
          </p>
          <Button variant="primary" onClick={handleOpenCreateTrack}><Plus size={16} /> Criar Primeira Trilha</Button>
        </SolidCard>
      ) : (
        <GlassAccordion variant="tiles" className="study-tracks" tint={0.82} optics={dialogOptics}
          value={expandedTrackId === null ? [] : [String(expandedTrackId)]}
          onValueChange={(open) => setExpandedTrackId(open.length ? Number(open[open.length - 1]) : null)}>
          {tracks.map((track) => (
            <GlassAccordionItem key={track.id} value={String(track.id)}>
              <GlassAccordionTrigger className="study-track-trigger">
                <span className="study-track-summary">
                  <span className="study-track-title">
                    {track.title}
                    {getStatusBadge(track.status)}
                    <Badge>{track.category}</Badge>
                  </span>
                  <span className="study-track-progress">
                    <span className="study-track-bar" data-done={track.status === 'COMPLETED'}>
                      <span style={{ transform: `scaleX(${track.progressPercentage / 100})` }} />
                    </span>
                    {track.completedSteps} de {track.totalSteps} etapas ({track.progressPercentage}%)
                  </span>
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent className="study-track-content">
                {track.description && <p>{track.description}</p>}
                {track.targetCompletionDate && (
                  <p className="study-track-date"><Calendar size={13} aria-hidden="true" /> Meta de conclusão: {formatDay(track.targetCompletionDate)}</p>
                )}
                {track.steps.length === 0 ? (
                  <p>Esta trilha ainda não tem etapas. Adicione a primeira para montar o roteiro.</p>
                ) : (
                  <ol className="study-track-steps">
                    {track.steps.map((step) => (
                      <li key={step.id} className="nexoos-check-record" data-done={step.completed}>
                        <div>
                          <Checkbox size="sm" shape="circle" color="#6082FF" checked={step.completed} label={step.title}
                            description={step.description || undefined} onChange={() => handleToggleStep(track.id, step.id)} />
                          {(step.resourceUrl || step.noteTitle) && (
                            <div className="study-track-links">
                              {step.resourceUrl && (
                                <a href={step.resourceUrl} target="_blank" rel="noreferrer"><ExternalLink size={12} aria-hidden="true" /> Material</a>
                              )}
                              {step.noteTitle && <span><FileText size={12} aria-hidden="true" /> {step.noteTitle}</span>}
                            </div>
                          )}
                        </div>
                        <button type="button" className="nexoos-icon-button" data-danger title="Remover etapa"
                          aria-label={`Remover etapa ${step.title}`} onClick={() => handleDeleteStep(track.id, step.id)}>
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
                <div className="study-track-actions">
                  <Button variant="secondary" size="sm" onClick={() => handleOpenAddStep(track.id)}><PlusCircle size={14} /> Adicionar etapa</Button>
                  <Button variant="ghost" size="sm" onClick={() => handleOpenEditTrack(track)}><Edit2 size={14} /> Editar trilha</Button>
                  <Button variant="danger" size="sm" onClick={() => handleDeleteTrack(track.id)}><Trash2 size={14} /> Excluir trilha</Button>
                </div>
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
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

            <SelectField label="Status da trilha" value={trackFormData.status ?? 'IN_PROGRESS'}
              onChange={(value) => setTrackFormData({ ...trackFormData, status: value as StudyTrackStatus })}
              options={[
                { value: 'IN_PROGRESS', label: 'Em andamento' },
                { value: 'PLANNED', label: 'Planejada' },
                { value: 'COMPLETED', label: 'Concluída' },
                { value: 'PAUSED', label: 'Pausada' },
              ]} />
          </div>

          <DateField label="Meta de conclusão" value={trackFormData.targetCompletionDate || ''}
            onChange={(targetCompletionDate) => setTrackFormData({ ...trackFormData, targetCompletionDate })} />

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

            <SelectField label="Vincular a Nota (Second Brain)" value={String(stepFormData.noteId || '')}
                onChange={(value) => setStepFormData({ ...stepFormData, noteId: value ? Number(value) : null })}
                options={[
                  { value: '', label: '(Nenhuma nota vinculada)' },
                  ...notes.map((n) => ({ value: String(n.id), label: n.title })),
                ]} />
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
