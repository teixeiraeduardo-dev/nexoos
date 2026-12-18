import { GlassPanel } from '../../components/glass/GlassPanel';
import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState, useMemo } from 'react';
import { useConfirm } from '../../components/feedback/ConfirmProvider';
import { useToast } from '../../components/feedback/ToastProvider';
import { SkeletonList, useDelayedLoading } from '../../components/feedback/Skeleton';
import {
  FileText,
  Plus,
  Search,
  Star,
  Archive,
  Trash2,
  Download,
  Edit3,
  Eye,
  ChevronRight,
  Link as LinkIcon,
  X,
  AlertCircle,
  Save,
  CheckSquare,
  FolderGit2,
  Target,
} from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { notesApi, tasksApi, projectsApi, goalsApi } from '../../lib/api';
import { Note, NoteRequest, RelationTargetType } from '../../types/notes';
import { Task, Project, Goal } from '../../types/lifeos';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { SolidCard } from '../../components/glass/SolidCard';
import './NotesView.css';

type ViewFilter = 'ALL' | 'FAVORITES' | 'ARCHIVED';

const noteFilters = [
  { id: 'ALL', label: 'Todas', icon: FileText },
  { id: 'FAVORITES', label: 'Favoritas', icon: Star },
  { id: 'ARCHIVED', label: 'Arquivadas', icon: Archive },
] as const;

const relationIcons = { TASK: CheckSquare, PROJECT: FolderGit2, GOAL: Target };

export const NotesView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const confirm = useConfirm();
  const toast = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ViewFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const showSkeleton = useDelayedLoading(isLoading);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Editor / Mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');
  const [editorTags, setEditorTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [selectedRelations, setSelectedRelations] = useState<
    Array<{ targetType: RelationTargetType; targetId: number; targetTitle?: string }>
  >([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdTaskNotice, setCreatedTaskNotice] = useState<string | null>(null);

  // Relational options for linking notes to LifeOS
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [relationTargetType, setRelationTargetType] = useState<RelationTargetType>('PROJECT');
  const [relationTargetId, setRelationTargetId] = useState<string>('');

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  const fetchNotes = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const params: any = {};
      if (activeFilter === 'ARCHIVED') {
        params.isArchived = true;
      } else {
        params.isArchived = false;
        if (activeFilter === 'FAVORITES') params.isFavorite = true;
      }

      if (selectedTag) params.tag = selectedTag;
      if (searchQuery.trim()) params.query = searchQuery.trim();

      const [loadedNotes, tagsList, loadedTasks, loadedProjects, loadedGoals] = await Promise.all([
        notesApi.list(params),
        notesApi.getTags(),
        tasksApi.list(),
        projectsApi.list(),
        goalsApi.list(),
      ]);

      setNotes(loadedNotes);
      setAvailableTags(tagsList);
      setTasks(loadedTasks);
      setProjects(loadedProjects);
      setGoals(loadedGoals);

      // Auto-select first note if none selected or selection missing
      if (loadedNotes.length > 0) {
        if (!selectedNoteId || !loadedNotes.some((n) => n.id === selectedNoteId)) {
          selectNote(loadedNotes[0]);
        }
      } else {
        setSelectedNoteId(null);
      }
    } catch (err: any) {
      console.error('Falha ao carregar notas:', err);
      setLoadError(err?.message || 'A biblioteca está indisponível no momento.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [activeFilter, selectedTag]);

  const selectNote = (note: Note) => {
    setSelectedNoteId(note.id);
    setEditorTitle(note.title);
    setEditorContent(note.content || '');
    setEditorTags(note.tags || []);
    setSelectedRelations(
      note.relations.map((r) => ({
        targetType: r.targetType,
        targetId: r.targetId,
        targetTitle: r.targetTitle,
      }))
    );
    setIsEditing(false);
    setErrorMessage(null);
  };

  const handleStartCreate = () => {
    setSelectedNoteId(null);
    setEditorTitle('');
    setEditorContent('');
    setEditorTags(selectedTag ? [selectedTag] : []);
    setSelectedRelations([]);
    setIsEditing(true);
    setErrorMessage(null);
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
      if (!editorTags.includes(clean)) {
        setEditorTags([...editorTags, clean]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditorTags(editorTags.filter((t) => t !== tagToRemove));
  };

  const handleAddRelation = () => {
    if (!relationTargetId) return;
    const targetIdNum = Number(relationTargetId);
    let title = '';

    if (relationTargetType === 'TASK') {
      const t = tasks.find((item) => item.id === targetIdNum);
      title = t?.title || `Tarefa #${targetIdNum}`;
    } else if (relationTargetType === 'PROJECT') {
      const p = projects.find((item) => item.id === targetIdNum);
      title = p?.name || `Projeto #${targetIdNum}`;
    } else if (relationTargetType === 'GOAL') {
      const g = goals.find((item) => item.id === targetIdNum);
      title = g?.title || `Objetivo #${targetIdNum}`;
    }

    const exists = selectedRelations.some(
      (r) => r.targetType === relationTargetType && r.targetId === targetIdNum
    );

    if (!exists) {
      setSelectedRelations([
        ...selectedRelations,
        { targetType: relationTargetType, targetId: targetIdNum, targetTitle: title },
      ]);
    }
    setRelationTargetId('');
  };

  const handleRemoveRelation = (type: RelationTargetType, id: number) => {
    setSelectedRelations(
      selectedRelations.filter((r) => !(r.targetType === type && r.targetId === id))
    );
  };

  const handleSaveNote = async () => {
    if (!editorTitle.trim()) {
      setErrorMessage('O título da nota é obrigatório.');
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage(null);

      const payload: NoteRequest = {
        title: editorTitle.trim(),
        content: editorContent,
        tags: editorTags,
        relations: selectedRelations.map((r) => ({
          targetType: r.targetType,
          targetId: r.targetId,
        })),
      };

      let saved: Note;
      if (selectedNoteId) {
        saved = await notesApi.update(selectedNoteId, payload);
      } else {
        saved = await notesApi.create(payload);
      }

      await fetchNotes();
      selectNote(saved);
      toast.success('Nota salva.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao salvar nota.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!selectedNoteId) return;
    try {
      const updated = await notesApi.toggleFavorite(selectedNoteId);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err: any) {
      console.error('Falha ao alternar favorito:', err);
    }
  };

  const handleToggleArchive = async () => {
    if (!selectedNoteId) return;
    try {
      await notesApi.toggleArchive(selectedNoteId);
      fetchNotes();
    } catch (err: any) {
      console.error('Falha ao alternar arquivamento:', err);
    }
  };

  const handleDeleteNote = async () => {
    if (!selectedNoteId) return;
    if (await confirm({ title: 'Tem certeza que deseja excluir esta nota permanentemente?', variant: 'danger' })) {
      try {
        await notesApi.delete(selectedNoteId);
        setSelectedNoteId(null);
        fetchNotes();
        toast.success('Nota excluída.');
      } catch (err: any) {
        console.error('Falha ao excluir nota:', err);
      }
    }
  };

  const handleCreateTaskFromNote = async () => {
    if (!selectedNoteId || !selectedNote) return;
    try {
      const task = await notesApi.createTask(selectedNoteId, {
        title: `Ação: ${selectedNote.title}`,
      });
      setCreatedTaskNotice(`Tarefa criada com sucesso: "${task.title}"`);
      setTimeout(() => setCreatedTaskNotice(null), 4000);
      await fetchNotes();
    } catch (err: any) {
      toast.error('Falha ao criar tarefa a partir da nota.');
    }
  };

  const handleExportMarkdown = async () => {
    if (!selectedNote) return;
    try {
      const filename = `${selectedNote.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()}.md`;
      await notesApi.downloadMarkdown(selectedNote.id, filename);
    } catch (err: any) {
      console.error('Falha ao exportar Markdown:', err);
    }
  };

  // Safe Markdown Preview rendered with marked and sanitized with DOMPurify
  const renderedHtml = useMemo(() => {
    if (!selectedNote && !editorContent) return '';
    const rawMarkdown = isEditing ? editorContent : selectedNote?.content || '';
    const dirty = marked.parse(rawMarkdown, { async: false }) as string;
    return DOMPurify.sanitize(dirty);
  }, [isEditing, editorContent, selectedNote]);

  useOpenRecord(selectedId, isLoading, notesApi.getById, selectNote);

  return (
    <div className="second-brain">
      <SolidCard noPadding className="second-brain-library">
        <section aria-labelledby="second-brain-library" className="second-brain-library-content">
          <header className="second-brain-library-header">
            <h2 id="second-brain-library">Biblioteca</h2>
            <Button type="button" size="sm" onClick={handleStartCreate}>
              <Plus size={15} aria-hidden="true" /> Nova Nota
            </Button>
          </header>

          <form role="search" aria-label="Buscar notas" className="second-brain-search" onSubmit={(event) => {
            event.preventDefault();
            fetchNotes();
          }}>
            <Input aria-label="Buscar em títulos e notas" type="search" placeholder="Buscar em títulos e notas..."
              value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            <Button glass type="submit" variant="secondary" size="sm" aria-label="Buscar notas">
              <Search size={16} aria-hidden="true" />
            </Button>
          </form>

          <div className="second-brain-filters" role="group" aria-label="Filtrar notas">
            {noteFilters.map(({ id, label, icon: Icon }) => (
              <Button glass type="button" variant="ghost" size="sm" key={id}
                aria-label={id === 'ALL' ? 'Todas as Notas' : undefined}
                aria-pressed={activeFilter === id && !selectedTag}
                onClick={() => { setActiveFilter(id); setSelectedTag(null); }}>
                <Icon size={14} aria-hidden="true" /> {label}
              </Button>
            ))}
          </div>

          <details className="second-brain-tags">
            <summary><ChevronRight size={14} aria-hidden="true" /> Tags ({availableTags.length})
              {selectedTag && <Badge variant="accent">#{selectedTag}</Badge>}
            </summary>
            <div className="second-brain-chips">
              {availableTags.length === 0 && <p>Nenhuma tag cadastrada ainda.</p>}
              {availableTags.map(tag => (
                <Button glass={availableTags.length <= 8 || selectedTag === tag} type="button" variant="ghost" size="sm" key={tag} aria-pressed={selectedTag === tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}>
                  #{tag}
                </Button>
              ))}
            </div>
          </details>

          <div className="second-brain-note-list">
            {isLoading ? showSkeleton ? (
              <SkeletonList rows={6} />
            ) : null : loadError ? (
              <div className="second-brain-list-state">
                <div className="second-brain-load-error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <strong>Não foi possível carregar as notas.</strong>
                  <p>{loadError}</p>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={fetchNotes}>Tentar novamente</Button>
              </div>
            ) : notes.length === 0 ? (
              <div className="second-brain-list-state">
                <FileText size={19} aria-hidden="true" />
                <strong>Nenhuma nota encontrada.</strong>
                <p>{searchQuery.trim() || selectedTag ? 'Tente outra busca ou escolha um filtro diferente.' :
                  'As notas deste filtro aparecerão aqui.'}</p>
              </div>
            ) : (
              <ul>
                {notes.map(note => (
                  <li key={note.id}>
                    <button type="button" className="second-brain-note"
                      aria-current={note.id === selectedNoteId && !isEditing ? 'true' : undefined}
                      onClick={() => selectNote(note)}>
                      <span className="second-brain-note-title">
                        <strong>{note.title}</strong>
                        {note.isFavorite && <Star size={13} aria-label="Favorita" role="img" />}
                      </span>
                      <span className="second-brain-note-snippet">
                        {note.content ? note.content.replace(/[#*`_]/g, '') : 'Sem conteúdo'}
                      </span>
                      <span className="second-brain-note-meta">
                        <span className="second-brain-chips">
                          {note.tags.slice(0, 2).map(tag => <Badge key={tag}>#{tag}</Badge>)}
                        </span>
                        <time dateTime={note.updatedAt}>{new Date(note.updatedAt).toLocaleDateString('pt-BR')}</time>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </SolidCard>

      <SolidCard noPadding className="second-brain-reader">
        <section aria-label="Leitor e editor de notas" className="second-brain-reader-content">
          {(selectedNote || isEditing) && (
            <header className="second-brain-toolbar">
              <div className="second-brain-modes" role="group" aria-label="Modo da nota">
                <Button type="button" variant="ghost" size="sm" aria-pressed={!isEditing}
                  onClick={() => setIsEditing(false)}>
                  <Eye size={15} aria-hidden="true" /> Visualizar
                </Button>
                <Button type="button" variant="ghost" size="sm" aria-pressed={isEditing}
                  onClick={() => setIsEditing(true)}>
                  <Edit3 size={15} aria-hidden="true" /> Editar
                </Button>
              </div>
              <div className="second-brain-note-actions">
                {selectedNoteId && (
                  <>
                    <Button type="button" variant="ghost" size="sm" title="Alternar Favorito" aria-label="Alternar Favorito"
                      aria-pressed={selectedNote?.isFavorite} onClick={handleToggleFavorite}>
                      <Star size={16} fill={selectedNote?.isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={handleToggleArchive}
                      title={selectedNote?.isArchived ? 'Desarquivar Nota' : 'Arquivar Nota'}
                      aria-label={selectedNote?.isArchived ? 'Desarquivar Nota' : 'Arquivar Nota'}>
                      <Archive size={16} aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={handleExportMarkdown}
                      title="Exportar Markdown (.md)" aria-label="Exportar Markdown (.md)">
                      <Download size={16} aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={handleDeleteNote}
                      title="Excluir Nota" aria-label="Excluir Nota">
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={handleCreateTaskFromNote}
                      title="Criar Tarefa no LifeOS a partir desta Nota">
                      <CheckSquare size={14} aria-hidden="true" /> Criar Tarefa
                    </Button>
                  </>
                )}
                {isEditing && (
                  <Button type="button" size="sm" onClick={handleSaveNote} isLoading={isSaving}>
                    {!isSaving && <Save size={14} aria-hidden="true" />}
                    {isSaving ? 'Salvando...' : 'Salvar Nota'}
                  </Button>
                )}
              </div>
            </header>
          )}

          {createdTaskNotice && (
            <GlassPanel className="glass-toast second-brain-notice" role="status">
              <CheckSquare size={15} aria-hidden="true" /> {createdTaskNotice}
            </GlassPanel>
          )}
          {errorMessage && (
            <div className="second-brain-notice second-brain-notice-error" role="alert">
              <AlertCircle size={15} aria-hidden="true" /> {errorMessage}
            </div>
          )}

          {!selectedNote && !isEditing ? (
            <div className="second-brain-reader-state">
              <FileText size={26} aria-hidden="true" />
              <h2>{isLoading ? 'Preparando a biblioteca' : 'Nenhuma nota selecionada'}</h2>
              <p>{isLoading ? 'As notas serão exibidas assim que carregarem.' : 'Selecione uma nota na biblioteca ou crie uma nova.'}</p>
            </div>
          ) : isEditing ? (
            <div className="second-brain-scroll">
              <div className="second-brain-editor">
                <Input label="Título" placeholder="Título da Nota..." value={editorTitle}
                  onChange={(event) => setEditorTitle(event.target.value)} />
                <label className="second-brain-content-label">
                  Conteúdo em Markdown
                  <textarea placeholder="Escreva em Markdown..." value={editorContent}
                    onChange={(event) => setEditorContent(event.target.value)} />
                </label>
                <div className="second-brain-editor-details">
                  <div className="second-brain-tag-editor">
                    <Input label="Tags" placeholder="Adicionar tag (Enter)..." value={tagInput}
                      onChange={(event) => setTagInput(event.target.value)} onKeyDown={handleAddTag} />
                    {editorTags.length > 0 && (
                      <div className="second-brain-chips">
                        {editorTags.map(tag => (
                          <Badge key={tag} variant="accent">
                            #{tag}
                            <button type="button" aria-label={`Remover tag ${tag}`} onClick={() => handleRemoveTag(tag)}>
                              <X size={13} aria-hidden="true" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="second-brain-relations">
                    <h3>Vincular a tarefa, projeto ou objetivo</h3>
                    <div className="second-brain-relations-controls">
                      <select aria-label="Tipo de vínculo" value={relationTargetType} onChange={(event) => {
                        setRelationTargetType(event.target.value as RelationTargetType);
                        setRelationTargetId('');
                      }}>
                        <option value="PROJECT">Projeto</option>
                        <option value="TASK">Tarefa</option>
                        <option value="GOAL">Objetivo</option>
                      </select>
                      <select aria-label="Item para vincular" value={relationTargetId}
                        onChange={(event) => setRelationTargetId(event.target.value)}>
                        <option value="">Selecione o item para vincular...</option>
                        {relationTargetType === 'PROJECT' && projects.map(project =>
                          <option key={project.id} value={project.id}>{project.name}</option>)}
                        {relationTargetType === 'TASK' && tasks.map(task =>
                          <option key={task.id} value={task.id}>{task.title}</option>)}
                        {relationTargetType === 'GOAL' && goals.map(goal =>
                          <option key={goal.id} value={goal.id}>{goal.title}</option>)}
                      </select>
                      <Button type="button" variant="secondary" size="sm" onClick={handleAddRelation} disabled={!relationTargetId}>
                        <LinkIcon size={14} aria-hidden="true" /> Vincular
                      </Button>
                    </div>
                    {selectedRelations.length > 0 && (
                      <div className="second-brain-chips">
                        {selectedRelations.map(relation => {
                          const Icon = relationIcons[relation.targetType];
                          const title = relation.targetTitle || `${relation.targetType} #${relation.targetId}`;
                          return (
                            <Badge key={`${relation.targetType}-${relation.targetId}`}>
                              <Icon size={13} aria-hidden="true" /> {title}
                              <button type="button" aria-label={`Remover vínculo com ${title}`}
                                onClick={() => handleRemoveRelation(relation.targetType, relation.targetId)}>
                                <X size={13} aria-hidden="true" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : selectedNote && (
            <div className="second-brain-scroll">
              <article className="second-brain-document">
                <header>
                  <h2>{selectedNote.title}</h2>
                  <time dateTime={selectedNote.updatedAt}>
                    Atualizada em {new Date(selectedNote.updatedAt).toLocaleString('pt-BR')}
                  </time>
                  {(selectedNote.tags.length > 0 || selectedNote.relations.length > 0) && (
                    <div className="second-brain-chips">
                      {selectedNote.tags.map(tag => <Badge key={tag} variant="accent">#{tag}</Badge>)}
                      {selectedNote.relations.map(relation => {
                        const Icon = relationIcons[relation.targetType];
                        return (
                          <Badge key={`${relation.targetType}-${relation.targetId}`}>
                            <Icon size={13} aria-hidden="true" />
                            {relation.targetTitle || `${relation.targetType} #${relation.targetId}`}
                          </Badge>
                        );
                      })}
                    </div>
                  )}
                </header>
                {renderedHtml ? (
                  <div className="nexoos-markdown-body" dangerouslySetInnerHTML={{ __html: renderedHtml }} />
                ) : <p className="second-brain-no-content">Esta nota ainda não tem conteúdo.</p>}
              </article>
            </div>
          )}
        </section>
      </SolidCard>
    </div>
  );
};
