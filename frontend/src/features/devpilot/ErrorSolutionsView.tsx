import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import {
  Bug,
  Plus,
  AlertTriangle,
  Search,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { errorSolutionsApi, devProjectsApi } from '../../lib/api';
import { ErrorSolution, ErrorSolutionRequest, DevProject } from '../../types/devpilot';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const ErrorSolutionsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [errors, setErrors] = useState<ErrorSolution[]>([]);
  const [projects, setProjects] = useState<DevProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [verifiedFilter, setVerifiedFilter] = useState<string>('ALL');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingError, setEditingError] = useState<ErrorSolution | null>(null);
  const [formData, setFormData] = useState<ErrorSolutionRequest>({
    errorTitle: '',
    errorMessage: '',
    stackTrace: '',
    language: '',
    technology: '',
    rootCause: '',
    solution: '',
    isVerified: true,
    devProjectId: null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchErrors = async () => {
    try {
      setIsLoading(true);
      const isVerifiedParam =
        verifiedFilter === 'VERIFIED' ? true : verifiedFilter === 'UNVERIFIED' ? false : undefined;
      const data = await errorSolutionsApi.list(
        undefined,
        undefined,
        isVerifiedParam,
        selectedProjectId || undefined,
        searchQuery || undefined
      );
      setErrors(data);
    } catch (err) {
      console.error('Falha ao carregar erros e soluções:', err);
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
    fetchErrors();
  }, [verifiedFilter, selectedProjectId, searchQuery]);

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleToggleVerified = async (id: number) => {
    try {
      await errorSolutionsApi.toggleVerified(id);
      fetchErrors();
    } catch (err) {
      console.error('Falha ao alternar verificação:', err);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingError(null);
    setFormData({
      errorTitle: '',
      errorMessage: '',
      stackTrace: '',
      language: '',
      technology: '',
      rootCause: '',
      solution: '',
      isVerified: true,
      devProjectId: null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (e: ErrorSolution) => {
    setEditingError(e);
    setFormData({
      errorTitle: e.errorTitle,
      errorMessage: e.errorMessage || '',
      stackTrace: e.stackTrace || '',
      language: e.language || '',
      technology: e.technology || '',
      rootCause: e.rootCause,
      solution: e.solution,
      isVerified: e.isVerified,
      devProjectId: e.devProjectId || null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.errorTitle.trim()) {
      setFormError('O título do erro é obrigatório.');
      return;
    }
    if (!formData.rootCause.trim()) {
      setFormError('A causa raiz do erro é obrigatória.');
      return;
    }
    if (!formData.solution.trim()) {
      setFormError('A solução resolvida é obrigatória.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingError) {
        await errorSolutionsApi.update(editingError.id, formData);
      } else {
        await errorSolutionsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchErrors();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar registro de erro.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Tem certeza de que deseja excluir este registro de erro e solução?')) {
      try {
        await errorSolutionsApi.delete(id);
        fetchErrors();
      } catch (err: any) {
        alert(err.message || 'Falha ao excluir registro.');
      }
    }
  };

  useOpenRecord(selectedId, isLoading, errorSolutionsApi.getById, handleOpenEditModal);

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
              placeholder="Buscar em erros, mensagens, causas e soluções..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['ALL', 'VERIFIED', 'UNVERIFIED'].map((f) => (
              <button
                key={f}
                onClick={() => setVerifiedFilter(f)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: verifiedFilter === f ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: verifiedFilter === f ? 'var(--accent-dim)' : 'var(--surface)',
                  color: verifiedFilter === f ? 'var(--accent-text)' : 'var(--text-muted)',
                  fontSize: 'var(--fs-xs)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  transition: 'all 0.15s ease',
                }}
              >
                {f === 'ALL' ? 'Todos' : f === 'VERIFIED' ? 'Verificados' : 'Não Verificados'}
              </button>
            ))}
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
          <Plus size={16} style={{ marginRight: '6px' }} /> Novo Erro & Solução
        </Button>
      </div>

      {/* Errors & Solutions List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando base de erros e soluções...
        </div>
      ) : errors.length === 0 ? (
        <Card style={{ padding: '48px 24px', textAlign: 'center', backgroundColor: 'var(--surface)' }}>
          <Bug size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhum registro de erro documentado
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Transforme bugs e dores de cabeça do passado em conhecimento acumulado. Documente a causa raiz e a solução testada.
          </p>
          <Button variant="primary" onClick={handleOpenCreateModal}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Cadastrar Primeiro Erro
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {errors.map((errItem) => {
            const isExpanded = expandedId === errItem.id;

            return (
              <Card
                key={errItem.id}
                style={{
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  borderLeft: errItem.isVerified ? '3px solid var(--accent)' : '3px solid #f59e0b',
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                        {errItem.errorTitle}
                      </h4>

                      <button
                        onClick={() => handleToggleVerified(errItem.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: errItem.isVerified ? 'var(--accent-dim)' : 'rgba(234, 179, 8, 0.1)',
                          color: errItem.isVerified ? 'var(--accent-text)' : '#eab308',
                          border: '1px solid',
                          borderColor: errItem.isVerified ? 'var(--accent)' : '#eab308',
                          fontSize: '11px',
                          cursor: 'pointer',
                          fontWeight: 600,
                        }}
                        title="Clique para alternar status de verificação"
                      >
                        {errItem.isVerified ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
                        {errItem.isVerified ? 'Solução Verificada' : 'Em Avaliação'}
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                      {errItem.technology && (
                        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{errItem.technology}</span>
                      )}
                      {errItem.language && (
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-text)' }}>[{errItem.language}]</span>
                      )}
                      {errItem.devProjectName && (
                        <span>
                          Projeto: <strong>{errItem.devProjectName}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : errItem.id)}
                      title="Expandir/recolher detalhes"
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(errItem)} title="Editar erro">
                      <Edit2 size={14} />
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(errItem.id)} title="Excluir erro">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {/* Error Message snippet preview */}
                {errItem.errorMessage && (
                  <div
                    style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px 12px',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                      color: '#f87171',
                      overflowX: 'auto',
                    }}
                  >
                    {errItem.errorMessage}
                  </div>
                )}

                {/* Root Cause & Solution */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  <div style={{ backgroundColor: 'var(--surface)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase' }}>
                      Causa Raiz Identificada
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', whiteSpace: 'pre-wrap', lineHeight: '1.45' }}>
                      {errItem.rootCause}
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--nested)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--accent-text)', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase' }}>
                      Solução Aplicada & Comprovada
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', whiteSpace: 'pre-wrap', lineHeight: '1.45' }}>
                      {errItem.solution}
                    </div>
                  </div>
                </div>

                {/* Stack Trace (when expanded) */}
                {isExpanded && errItem.stackTrace && (
                  <div style={{ marginTop: '6px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>
                      Stack Trace Completo:
                    </div>
                    <pre
                      style={{
                        backgroundColor: 'var(--ground)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '12px',
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--text-muted)',
                        overflowX: 'auto',
                        maxHeight: '260px',
                        whiteSpace: 'pre',
                      }}
                    >
                      {errItem.stackTrace}
                    </pre>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Criar/Editar Erro */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingError ? 'Editar Registro de Erro' : 'Novo Registro de Erro & Solução'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
              Título do Erro / Falha *
            </label>
            <Input
              type="text"
              required
              placeholder="ex: PSQLException relation does not exist, CORS origin blocked..."
              value={formData.errorTitle}
              onChange={(e) => setFormData({ ...formData, errorTitle: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Tecnologia / Framework
              </label>
              <Input
                type="text"
                placeholder="PostgreSQL, Flyway, Spring Boot, Vite, Docker"
                value={formData.technology}
                onChange={(e) => setFormData({ ...formData, technology: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Linguagem
              </label>
              <Input
                type="text"
                placeholder="java, typescript, sql, rust..."
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Mensagem de Erro Exata
            </label>
            <Input
              type="text"
              placeholder="A string ou cabeçalho retornado no console/log"
              value={formData.errorMessage}
              onChange={(e) => setFormData({ ...formData, errorMessage: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Causa Raiz Identificada *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Por que esse erro aconteceu? Qual foi a inconsistência ou omissão?"
              value={formData.rootCause}
              onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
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
              Solução Comprovada *
            </label>
            <textarea
              rows={4}
              required
              placeholder="Passos precisos para resolver e impedir nova ocorrência..."
              value={formData.solution}
              onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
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
              Stack Trace (Opcional)
            </label>
            <textarea
              rows={4}
              placeholder="Cole o rastreamento de pilha completo para pesquisa rápida no futuro..."
              value={formData.stackTrace}
              onChange={(e) => setFormData({ ...formData, stackTrace: e.target.value })}
              style={{
                width: '100%',
                backgroundColor: 'var(--ground)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 12px',
                color: 'var(--text-muted)',
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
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
                <option value="">(Global / Geral)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '22px' }}>
              <input
                type="checkbox"
                id="isVerifiedCheckbox"
                checked={formData.isVerified}
                onChange={(e) => setFormData({ ...formData, isVerified: e.target.checked })}
                style={{ width: '16px', height: '16px', accentColor: 'var(--accent)' }}
              />
              <label htmlFor="isVerifiedCheckbox" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', cursor: 'pointer' }}>
                Solução testada e verificada
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingError ? 'Salvar Alterações' : 'Salvar Erro & Solução'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
