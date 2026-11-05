import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import {
  Code2,
  Plus,
  Copy,
  Check,
  Search,
  Trash2,
  Edit2,
  AlertCircle,
  Tag,
} from 'lucide-react';
import { snippetsApi, devProjectsApi } from '../../lib/api';
import { Snippet, SnippetRequest, DevProject } from '../../types/devpilot';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const SnippetsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [projects, setProjects] = useState<DevProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [languageFilter, setLanguageFilter] = useState<string>('ALL');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null);
  const [formData, setFormData] = useState<SnippetRequest>({
    title: '',
    description: '',
    language: 'typescript',
    codeContent: '',
    tags: '',
    devProjectId: null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableLanguages = [
    'typescript',
    'javascript',
    'java',
    'sql',
    'bash',
    'python',
    'rust',
    'go',
    'json',
    'dockerfile',
  ];

  const fetchSnippets = async () => {
    try {
      setIsLoading(true);
      const langParam = languageFilter !== 'ALL' ? languageFilter : undefined;
      const data = await snippetsApi.list(langParam, selectedProjectId || undefined, searchQuery || undefined);
      setSnippets(data);
    } catch (err) {
      console.error('Falha ao carregar snippets:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const data = await devProjectsApi.list();
      setProjects(data);
    } catch (err) {
      console.error('Falha ao carregar projetos:', err);
    }
  };

  useEffect(() => {
    fetchSnippets();
  }, [languageFilter, selectedProjectId, searchQuery]);

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCopyCode = async (id: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Falha ao copiar snippet:', err);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingSnippet(null);
    setFormData({
      title: '',
      description: '',
      language: 'typescript',
      codeContent: '',
      tags: '',
      devProjectId: null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (s: Snippet) => {
    setEditingSnippet(s);
    setFormData({
      title: s.title,
      description: s.description || '',
      language: s.language,
      codeContent: s.codeContent,
      tags: s.tags || '',
      devProjectId: s.devProjectId || null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('O título do snippet é obrigatório.');
      return;
    }
    if (!formData.codeContent.trim()) {
      setFormError('O código do snippet não pode ser vazio.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingSnippet) {
        await snippetsApi.update(editingSnippet.id, formData);
      } else {
        await snippetsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchSnippets();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar snippet.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Tem certeza de que deseja excluir este snippet?')) {
      try {
        await snippetsApi.delete(id);
        fetchSnippets();
      } catch (err: any) {
        alert(err.message || 'Falha ao excluir snippet.');
      }
    }
  };

  useOpenRecord(selectedId, isLoading, snippetsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Search & Actions Bar */}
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
              placeholder="Buscar em títulos, código, tags..."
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
              minWidth: '160px',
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

        <Button variant="primary" onClick={handleOpenCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Novo Snippet
        </Button>
      </div>

      {/* Language Filter Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginRight: '6px' }}>Linguagem:</span>
        <button
          onClick={() => setLanguageFilter('ALL')}
          style={{
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid',
            borderColor: languageFilter === 'ALL' ? 'var(--accent)' : 'var(--border)',
            backgroundColor: languageFilter === 'ALL' ? 'rgba(217, 249, 157, 0.08)' : 'var(--surface)',
            color: languageFilter === 'ALL' ? 'var(--accent)' : 'var(--text-muted)',
            fontSize: '11px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Todas
        </button>
        {availableLanguages.map((lang) => (
          <button
            key={lang}
            onClick={() => setLanguageFilter(lang)}
            style={{
              padding: '4px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: languageFilter === lang ? 'var(--accent)' : 'var(--border)',
              backgroundColor: languageFilter === lang ? 'rgba(217, 249, 157, 0.08)' : 'var(--surface)',
              color: languageFilter === lang ? 'var(--accent)' : 'var(--text-muted)',
              fontSize: '11px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {lang}
          </button>
        ))}
      </div>

      {/* Snippets Grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando snippets...
        </div>
      ) : snippets.length === 0 ? (
        <Card style={{ padding: '48px 24px', textAlign: 'center', backgroundColor: 'var(--surface)' }}>
          <Code2 size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhum snippet encontrado
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Guarde trechos de código recorrentes, scripts de terminal, queries SQL úteis e padrões de arquitetura.
          </p>
          <Button variant="primary" onClick={handleOpenCreateModal}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Criar Primeiro Snippet
          </Button>
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))',
            gap: '16px',
          }}
        >
          {snippets.map((snip) => (
            <Card
              key={snip.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '16px',
                gap: '12px',
                backgroundColor: 'var(--surface)',
              }}
            >
              <div>
                {/* Header: Title, Lang Badge, Copy & Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                  <div>
                    <h4 style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)', margin: '0 0 4px 0' }}>
                      {snip.title}
                    </h4>
                    {snip.devProjectName && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Projeto: <strong style={{ color: 'var(--text-secondary)' }}>{snip.devProjectName}</strong>
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--ground)',
                        border: '1px solid var(--border)',
                        color: 'var(--accent)',
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        fontWeight: 700,
                      }}
                    >
                      {snip.language}
                    </span>

                    <button
                      onClick={() => handleCopyCode(snip.id, snip.codeContent)}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: copiedId === snip.id ? 'var(--accent)' : 'var(--surface-elevated)',
                        color: copiedId === snip.id ? 'var(--accent-ink)' : 'var(--text)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        fontSize: '11px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontWeight: 600,
                        transition: 'all 0.15s ease',
                      }}
                      title="Copiar código para área de transferência"
                    >
                      {copiedId === snip.id ? <Check size={12} /> : <Copy size={12} />}
                      {copiedId === snip.id ? 'Copiado!' : 'Copiar'}
                    </button>

                    <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(snip)} title="Editar snippet">
                      <Edit2 size={13} />
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(snip.id)} title="Excluir snippet">
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>

                {snip.description && (
                  <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '8px', lineHeight: '1.4' }}>
                    {snip.description}
                  </p>
                )}

                {/* Code Window */}
                <div
                  style={{
                    backgroundColor: 'var(--ground)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px',
                    fontFamily: 'Consolas, Monaco, monospace',
                    fontSize: '12px',
                    color: 'var(--text)',
                    overflowX: 'auto',
                    maxHeight: '220px',
                    lineHeight: '1.5',
                    whiteSpace: 'pre',
                  }}
                >
                  <code>{snip.codeContent}</code>
                </div>
              </div>

              {/* Tags Footer */}
              {snip.tags && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                  <Tag size={12} style={{ color: 'var(--text-muted)' }} />
                  {snip.tags.split(',').map((t, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '10px',
                        color: 'var(--text-muted)',
                        backgroundColor: 'var(--ground)',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      #{t.trim()}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Modal Criar/Editar Snippet */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSnippet ? 'Editar Snippet' : 'Novo Snippet de Código'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid var(--danger)',
                color: 'var(--danger)',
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
              Título do Snippet *
            </label>
            <Input
              type="text"
              required
              placeholder="ex: Configuração CORS Spring Boot, Script Docker Compose..."
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Linguagem / Formato *
              </label>
              <Input
                type="text"
                required
                placeholder="typescript, java, sql, bash, etc."
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value.toLowerCase() })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Vincular a Projeto Dev (Opcional)
              </label>
              <select
                value={formData.devProjectId || ''}
                onChange={(e) => setFormData({ ...formData, devProjectId: e.target.value ? Number(e.target.value) : null })}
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
                <option value="">(Global / Nenhum projeto)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Código / Comando *
            </label>
            <textarea
              rows={8}
              required
              placeholder="Cole o código-fonte, snippet ou script aqui..."
              value={formData.codeContent}
              onChange={(e) => setFormData({ ...formData, codeContent: e.target.value })}
              style={{
                width: '100%',
                backgroundColor: 'var(--ground)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 12px',
                color: 'var(--text)',
                fontSize: '12px',
                fontFamily: 'Consolas, Monaco, monospace',
                resize: 'vertical',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Descrição / Contexto de Uso
            </label>
            <Input
              type="text"
              placeholder="Explique quando usar este snippet..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Tags (separadas por vírgula)
            </label>
            <Input
              type="text"
              placeholder="ex: spring, security, cors, devops"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingSnippet ? 'Salvar Alterações' : 'Salvar Snippet'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
