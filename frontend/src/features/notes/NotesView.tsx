import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState, useMemo } from 'react';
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
  Tag as TagIcon,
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

type ViewFilter = 'ALL' | 'FAVORITES' | 'ARCHIVED';

export const NotesView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ViewFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
    if (window.confirm('Tem certeza que deseja excluir esta nota permanentemente?')) {
      try {
        await notesApi.delete(selectedNoteId);
        setSelectedNoteId(null);
        fetchNotes();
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
      alert(err.message || 'Falha ao criar tarefa a partir da nota.');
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
    <div className="notes-workspace"
      style={{
        display: 'flex',
        height: 'calc(100vh - var(--header-height) - 48px)',
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}
    >
      {/* 1. Painel Esquerdo: Filtros, Tags e Ação de Criação */}
      <aside
        style={{
          width: '230px',
          borderRight: '1px solid var(--border)',
          backgroundColor: 'var(--ground)',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px 12px',
          gap: '14px',
          flexShrink: 0,
        }}
      >
        <Button variant="primary" size="sm" onClick={handleStartCreate} style={{ width: '100%' }}>
          <Plus size={15} style={{ marginRight: '6px' }} /> Nova Nota
        </Button>

        {/* Filtros Principais */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {[
            { id: 'ALL' as ViewFilter, label: 'Todas as Notas', icon: <FileText size={15} /> },
            { id: 'FAVORITES' as ViewFilter, label: 'Favoritas', icon: <Star size={15} /> },
            { id: 'ARCHIVED' as ViewFilter, label: 'Arquivadas', icon: <Archive size={15} /> },
          ].map((item) => {
            const isActive = activeFilter === item.id && !selectedTag;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveFilter(item.id);
                  setSelectedTag(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isActive ? 'var(--raised)' : 'transparent',
                  color: isActive ? 'var(--accent-text)' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: isActive ? 600 : 400,
                  textAlign: 'left',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ height: '1px', backgroundColor: 'var(--rule)', margin: '4px 0' }} />

        {/* Nuvem / Lista de Tags */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflowY: 'auto' }}>
          <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-faint)', fontWeight: 700, paddingLeft: '6px' }}>
            Tags ({availableTags.length})
          </span>

          {availableTags.length === 0 ? (
            <span style={{ fontSize: '11px', color: 'var(--text-faint)', paddingLeft: '6px' }}>
              Nenhuma tag cadastrada ainda.
            </span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {availableTags.map((tag) => {
                const isTagActive = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(isTagActive ? null : tag)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 8px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: isTagActive ? 'var(--raised)' : 'transparent',
                      color: isTagActive ? 'var(--accent-text)' : 'var(--text-muted)',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 'var(--fs-xs)',
                      textAlign: 'left',
                    }}
                  >
                    <TagIcon size={12} />
                    <span>#{tag}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* 2. Painel Central: Lista de Notas e Busca */}
      <div
        style={{
          width: '320px',
          borderRight: '1px solid var(--border)',
          backgroundColor: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {/* Barra de Busca de Notas */}
        <div style={{ padding: '12px', borderBottom: '1px solid var(--border)' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchNotes();
            }}
            style={{ display: 'flex', gap: '6px' }}
          >
            <Input
              placeholder="Buscar em títulos e notas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: 'var(--fs-xs)', height: '34px' }}
            />
            <Button type="submit" variant="secondary" size="sm" style={{ padding: '0 8px' }}>
              <Search size={14} />
            </Button>
          </form>
        </div>

        {/* Lista Scrollável de Notas */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: 'var(--fs-xs)' }}>
              Carregando notas...
            </div>
          ) : notes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
              <FileText size={28} color="var(--accent)" style={{ marginBottom: '8px' }} />
              <p style={{ margin: 0, fontSize: 'var(--fs-xs)' }}>Nenhuma nota encontrada.</p>
            </div>
          ) : (
            notes.map((note) => {
              const isSelected = note.id === selectedNoteId && !isEditing;
              return (
                <div
                  key={note.id}
                  onClick={() => selectNote(note)}
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--rule)',
                    backgroundColor: isSelected ? 'var(--raised)' : 'transparent',
                    cursor: 'pointer',
                    borderLeft: isSelected ? '3px solid var(--accent)' : '3px solid transparent',
                    transition: 'all var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--nested)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span
                      style={{
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 600,
                        color: 'var(--text)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '220px',
                      }}
                    >
                      {note.title}
                    </span>
                    {note.isFavorite && <Star size={13} fill="var(--accent)" color="var(--accent)" />}
                  </div>

                  <p
                    style={{
                      margin: '0 0 6px 0',
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: 1.4,
                    }}
                  >
                    {note.content ? note.content.replace(/[#*`_]/g, '') : 'Sem conteúdo'}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {note.tags.slice(0, 2).map((t) => (
                        <span
                          key={t}
                          style={{
                            fontSize: '9px',
                            backgroundColor: 'var(--nested)',
                            color: 'var(--text-faint)',
                            padding: '1px 5px',
                            borderRadius: 'var(--radius-xs)',
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                    <span style={{ fontSize: '10px', color: 'var(--text-faint)' }}>
                      {new Date(note.updatedAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. Painel Direito: Leitor e Editor de Conhecimento */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--ground)', minWidth: 0 }}>
        {/* Barra Superior de Ações da Nota */}
        <header
          style={{
            height: '48px',
            borderBottom: '1px solid var(--border)',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--surface)',
            flexShrink: 0,
          }}
        >
          {/* Alternância Leitura / Edição */}
          <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--nested)', padding: '2px', borderRadius: 'var(--radius-sm)' }}>
            <button
              onClick={() => setIsEditing(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                border: 'none',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: !isEditing ? 'var(--raised)' : 'transparent',
                color: !isEditing ? 'var(--accent-text)' : 'var(--text-muted)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Eye size={13} /> Visualizar
            </button>
            <button
              onClick={() => setIsEditing(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                border: 'none',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: isEditing ? 'var(--raised)' : 'transparent',
                color: isEditing ? 'var(--accent-text)' : 'var(--text-muted)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Edit3 size={13} /> Editar
            </button>
          </div>

          {/* Botões de Ação do Topo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {selectedNoteId && (
              <>
                <button
                  onClick={handleToggleFavorite}
                  title="Alternar Favorito"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: selectedNote?.isFavorite ? 'var(--accent)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '6px',
                  }}
                >
                  <Star size={16} fill={selectedNote?.isFavorite ? 'var(--accent)' : 'none'} />
                </button>

                <button
                  onClick={handleToggleArchive}
                  title={selectedNote?.isArchived ? 'Desarquivar Nota' : 'Arquivar Nota'}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                >
                  <Archive size={16} />
                </button>

                <button
                  onClick={handleCreateTaskFromNote}
                  title="Criar Tarefa no LifeOS a partir desta Nota"
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--accent-text)',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    fontSize: '11px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontWeight: 600,
                  }}
                >
                  <CheckSquare size={13} />
                  Criar Tarefa
                </button>

                <button
                  onClick={handleExportMarkdown}
                  title="Exportar Markdown (.md)"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                >
                  <Download size={16} />
                </button>

                <button
                  onClick={handleDeleteNote}
                  title="Excluir Nota"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                >
                  <Trash2 size={16} />
                </button>
              </>
            )}

            {isEditing && (
              <Button variant="primary" size="sm" onClick={handleSaveNote} disabled={isSaving}>
                <Save size={14} style={{ marginRight: '6px' }} />
                {isSaving ? 'Salvando...' : 'Salvar Nota'}
              </Button>
            )}
          </div>
        </header>

        {createdTaskNotice && (
          <div
            style={{
              padding: '10px 16px',
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
              borderBottom: '1px solid rgba(34, 197, 94, 0.3)',
              color: '#22c55e',
              fontSize: 'var(--fs-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CheckSquare size={15} />
            {createdTaskNotice}
          </div>
        )}

        {errorMessage && (
          <div
            style={{
              padding: '10px 16px',
              backgroundColor: 'var(--negative-dim)',
              color: 'var(--negative)',
              fontSize: 'var(--fs-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={15} /> {errorMessage}
          </div>
        )}

        {/* Área de Visualização ou Edição */}
        {!selectedNote && !isEditing ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              gap: '12px',
              padding: '40px',
            }}
          >
            <FileText size={42} color="var(--accent)" />
            <h3 style={{ margin: 0, color: 'var(--text)' }}>Nenhuma nota selecionada</h3>
            <p style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
              Selecione uma nota existente ao lado ou crie uma nova para registrar seu conhecimento.
            </p>
            <Button variant="primary" size="sm" onClick={handleStartCreate}>
              <Plus size={14} style={{ marginRight: '6px' }} /> Criar Nota
            </Button>
          </div>
        ) : isEditing ? (
          /* MODO EDIÇÃO */
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <input
              type="text"
              placeholder="Título da Nota..."
              value={editorTitle}
              onChange={(e) => setEditorTitle(e.target.value)}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                borderBottom: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: 'var(--fs-2xl)',
                fontWeight: 700,
                outline: 'none',
                paddingBottom: '8px',
                width: '100%',
              }}
            />

            {/* Gerenciamento de Tags */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <TagIcon size={14} color="var(--text-muted)" />
              {editorTags.map((t) => (
                <span
                  key={t}
                  style={{
                    backgroundColor: 'var(--raised)',
                    border: '1px solid var(--border)',
                    color: 'var(--accent-text)',
                    fontSize: 'var(--fs-xs)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  #{t}
                  <button
                    onClick={() => handleRemoveTag(t)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}

              <input
                type="text"
                placeholder="Adicionar tag (Enter)..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'var(--text)',
                  fontSize: 'var(--fs-xs)',
                  outline: 'none',
                  minWidth: '120px',
                }}
              />
            </div>

            {/* Gerenciamento de Vínculos / Relações Polimórficas com LifeOS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: 'var(--nested)', padding: '12px 14px', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Vincular a Tarefa, Projeto ou Meta
              </span>

              {selectedRelations.length > 0 && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {selectedRelations.map((r) => (
                    <span
                      key={`${r.targetType}-${r.targetId}`}
                      style={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        color: 'var(--info)',
                        fontSize: 'var(--fs-xs)',
                        padding: '3px 8px',
                        borderRadius: 'var(--radius-xs)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      {r.targetType === 'TASK' && <CheckSquare size={12} />}
                      {r.targetType === 'PROJECT' && <FolderGit2 size={12} />}
                      {r.targetType === 'GOAL' && <Target size={12} />}
                      <span>{r.targetTitle || `${r.targetType} #${r.targetId}`}</span>
                      <button
                        onClick={() => handleRemoveRelation(r.targetType, r.targetId)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <select
                  value={relationTargetType}
                  onChange={(e) => {
                    setRelationTargetType(e.target.value as RelationTargetType);
                    setRelationTargetId('');
                  }}
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text)',
                    padding: '6px 10px',
                    fontSize: 'var(--fs-xs)',
                  }}
                >
                  <option value="PROJECT">Projeto</option>
                  <option value="TASK">Tarefa</option>
                  <option value="GOAL">Objetivo</option>
                </select>

                <select
                  value={relationTargetId}
                  onChange={(e) => setRelationTargetId(e.target.value)}
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text)',
                    padding: '6px 10px',
                    fontSize: 'var(--fs-xs)',
                    flex: 1,
                  }}
                >
                  <option value="">Selecione o item para vincular...</option>
                  {relationTargetType === 'PROJECT' &&
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  {relationTargetType === 'TASK' &&
                    tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  {relationTargetType === 'GOAL' &&
                    goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                </select>

                <Button variant="secondary" size="sm" onClick={handleAddRelation} disabled={!relationTargetId}>
                  <LinkIcon size={13} style={{ marginRight: '4px' }} /> Vincular
                </Button>
              </div>
            </div>

            {/* Textarea Markdown */}
            <textarea
              placeholder="Escreva em Markdown (# Títulos, - Listas, ```code, etc)..."
              value={editorContent}
              onChange={(e) => setEditorContent(e.target.value)}
              style={{
                flex: 1,
                minHeight: '350px',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text)',
                padding: '16px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'var(--font-mono)',
                lineHeight: 1.6,
                outline: 'none',
                resize: 'none',
              }}
            />
          </div>
        ) : (
          /* MODO VISUALIZAÇÃO / PREVIEW SEGURO COM HIGIENIZAÇÃO DOMPurify */
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '32px 40px',
              maxWidth: '900px',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            <h1
              style={{
                fontSize: 'var(--fs-3xl)',
                fontWeight: 800,
                color: 'var(--text)',
                margin: '0 0 12px 0',
                lineHeight: 1.2,
              }}
            >
              {selectedNote?.title}
            </h1>

            {/* Tags e Vínculos da Nota */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '24px' }}>
              {selectedNote?.tags.map((t) => (
                <span
                  key={t}
                  style={{
                    backgroundColor: 'var(--raised)',
                    border: '1px solid var(--border)',
                    color: 'var(--accent-text)',
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                  }}
                >
                  #{t}
                </span>
              ))}

              {selectedNote?.relations.map((r) => (
                <span
                  key={`${r.targetType}-${r.targetId}`}
                  style={{
                    backgroundColor: 'var(--info-dim)',
                    border: '1px solid var(--info-dim)',
                    color: 'var(--info)',
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-xs)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {r.targetType === 'TASK' && <CheckSquare size={11} />}
                  {r.targetType === 'PROJECT' && <FolderGit2 size={11} />}
                  {r.targetType === 'GOAL' && <Target size={11} />}
                  <span>{r.targetTitle || `${r.targetType} #${r.targetId}`}</span>
                </span>
              ))}

              <span style={{ fontSize: '11px', color: 'var(--text-faint)', marginLeft: 'auto' }}>
                Atualizada em {new Date(selectedNote?.updatedAt || '').toLocaleString('pt-BR')}
              </span>
            </div>

            <div style={{ height: '1px', backgroundColor: 'var(--border)', marginBottom: '24px' }} />

            {/* Conteúdo Renderizado e Sanitizado */}
            <div
              className="nexoos-markdown-body"
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
              style={{
                color: 'var(--text)',
                fontSize: 'var(--fs-base)',
                lineHeight: 1.7,
              }}
            />
          </div>
        )}
      </main>
    </div>
  );
};
