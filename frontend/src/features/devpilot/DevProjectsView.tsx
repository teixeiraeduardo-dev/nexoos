import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import {
  Terminal,
  Plus,
  GitBranch,
  FolderCode,
  ExternalLink,
  Edit2,
  Trash2,
  Search,
  BookOpen,
  Code2,
  Bug,
  AlertCircle,
} from 'lucide-react';
import { devProjectsApi, projectsApi } from '../../lib/api';
import { DevProject, DevProjectRequest, DevProjectStatus } from '../../types/devpilot';
import { Project } from '../../types/lifeos';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const DevProjectsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [projects, setProjects] = useState<DevProject[]>([]);
  const [lifeOsProjects, setLifeOsProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<DevProject | null>(null);
  const [formData, setFormData] = useState<DevProjectRequest>({
    name: '',
    description: '',
    languages: '',
    stack: '',
    githubRepo: '',
    localPath: '',
    status: 'ACTIVE',
    projectId: null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const statusParam = statusFilter !== 'ALL' ? (statusFilter as DevProjectStatus) : undefined;
      const data = await devProjectsApi.list(statusParam, searchQuery || undefined);
      setProjects(data);
    } catch (err: any) {
      console.error('Falha ao buscar projetos de desenvolvimento:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLifeOsProjects = async () => {
    try {
      const data = await projectsApi.list();
      setLifeOsProjects(data);
    } catch (err) {
      console.error('Falha ao buscar projetos LifeOS para associação:', err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchLifeOsProjects();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      languages: '',
      stack: '',
      githubRepo: '',
      localPath: '',
      status: 'ACTIVE',
      projectId: null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: DevProject) => {
    setEditingProject(p);
    setFormData({
      name: p.name,
      description: p.description || '',
      languages: p.languages || '',
      stack: p.stack || '',
      githubRepo: p.githubRepo || '',
      localPath: p.localPath || '',
      status: p.status,
      projectId: p.projectId || null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('O nome do projeto é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingProject) {
        await devProjectsApi.update(editingProject.id, formData);
      } else {
        await devProjectsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar projeto de desenvolvimento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Tem certeza de que deseja excluir este projeto de desenvolvimento? As sessões associadas serão removidas.')) {
      try {
        await devProjectsApi.delete(id);
        fetchProjects();
      } catch (err: any) {
        alert(err.message || 'Falha ao excluir projeto.');
      }
    }
  };

  const getStatusBadgeVariant = (status: DevProjectStatus): 'positive' | 'warning' | 'accent' | 'neutral' => {
    switch (status) {
      case 'ACTIVE':
        return 'accent';
      case 'PAUSED':
        return 'warning';
      case 'COMPLETED':
        return 'positive';
      case 'ARCHIVED':
      default:
        return 'neutral';
    }
  };

  const totalSessions = projects.reduce((acc, p) => acc + (p.sessionsCount || 0), 0);
  const totalSnippets = projects.reduce((acc, p) => acc + (p.snippetsCount || 0), 0);

  useOpenRecord(selectedId, isLoading, devProjectsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner / Metrics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
        }}
      >
        <Card style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'rgba(56, 189, 248, 0.1)',
              color: '#38bdf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Terminal size={20} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Projetos Ativos</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'var(--text)' }}>
              {projects.filter((p) => p.status === 'ACTIVE').length}
            </div>
          </div>
        </Card>

        <Card style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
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
            <BookOpen size={20} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Sessões de Dev</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'var(--text)' }}>
              {totalSessions}
            </div>
          </div>
        </Card>

        <Card style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'rgba(192, 132, 252, 0.1)',
              color: '#c084fc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Code2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Snippets Vinculados</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'var(--text)' }}>
              {totalSnippets}
            </div>
          </div>
        </Card>
      </div>

      {/* Control Bar: Search, Filters & New Project Action */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div className="filter-controls" style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1, minWidth: '280px' }}>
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
              placeholder="Buscar por nome, stack ou tecnologia..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['ALL', 'ACTIVE', 'PAUSED', 'COMPLETED'].map((st) => (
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
                {st === 'ALL' ? 'Todos' : st === 'ACTIVE' ? 'Ativos' : st === 'PAUSED' ? 'Pausados' : 'Concluídos'}
              </button>
            ))}
          </div>
        </div>

        <Button variant="primary" onClick={handleOpenCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} /> Novo Projeto Dev
        </Button>
      </div>

      {/* Project Cards List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          Carregando projetos de desenvolvimento...
        </div>
      ) : projects.length === 0 ? (
        <Card style={{ padding: '48px 24px', textAlign: 'center', backgroundColor: 'var(--surface)' }}>
          <FolderCode size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ color: 'var(--text)', fontSize: 'var(--fs-lg)', marginBottom: '8px' }}>
            Nenhum projeto de código encontrado
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Cadastre os softwares que você está desenvolvendo, acompanhe repositórios, diário de bordo e snippets.
          </p>
          <Button variant="primary" onClick={handleOpenCreateModal}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Criar Primeiro Projeto Dev
          </Button>
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '16px',
          }}
        >
          {projects.map((proj) => (
            <Card
              key={proj.id}
              style={{
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
                borderLeft: proj.status === 'ACTIVE' ? '3px solid var(--accent)' : '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                    {proj.name}
                  </h4>
                  <Badge variant={getStatusBadgeVariant(proj.status)}>{proj.status}</Badge>
                </div>

                {proj.description && (
                  <p
                    style={{
                      fontSize: 'var(--fs-xs)',
                      color: 'var(--text-muted)',
                      lineHeight: '1.45',
                      marginBottom: '12px',
                    }}
                  >
                    {proj.description}
                  </p>
                )}

                {/* Stack & Languages */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                  {proj.languages &&
                    proj.languages.split(',').map((l, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: '11px',
                          backgroundColor: 'var(--ground)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--accent-text)',
                          border: '1px solid var(--border)',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {l.trim()}
                      </span>
                    ))}
                  {proj.stack && (
                    <span
                      style={{
                        fontSize: '11px',
                        backgroundColor: 'var(--ground)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      {proj.stack}
                    </span>
                  )}
                </div>

                {/* Git Repo & Local Path */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {proj.githubRepo && (
                    <a
                      href={proj.githubRepo}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        color: '#38bdf8',
                        textDecoration: 'none',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <GitBranch size={13} /> {proj.githubRepo.replace(/^https?:\/\//, '')}
                      <ExternalLink size={10} />
                    </a>
                  )}
                  {proj.localPath && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Terminal size={13} /> {proj.localPath}
                    </span>
                  )}
                  {proj.projectName && (
                    <span style={{ marginTop: '2px', color: 'var(--text-muted)' }}>
                      Vinculado a: <strong>{proj.projectName}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Footer Stats & Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '12px',
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--text-muted)',
                }}
              >
                <div style={{ display: 'flex', gap: '12px' }}>
                  <span title="Sessões registradas no diário" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <BookOpen size={13} /> {proj.sessionsCount || 0}
                  </span>
                  <span title="Snippets cadastrados" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Code2 size={13} /> {proj.snippetsCount || 0}
                  </span>
                  <span title="Erros documentados" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Bug size={13} /> {proj.errorsCount || 0}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(proj)} title="Editar projeto">
                    <Edit2 size={14} />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(proj.id)} title="Excluir projeto">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Criar/Editar Projeto */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProject ? 'Editar Projeto de Código' : 'Novo Projeto de Código'}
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
              Nome do Projeto *
            </label>
            <Input
              type="text"
              required
              placeholder="ex: NexoOS, AuthMicroservice, LandingPage..."
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Descrição do Software
            </label>
            <textarea
              rows={3}
              placeholder="Objetivo do software, módulos e escopo técnico..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                Linguagens Principais
              </label>
              <Input
                type="text"
                placeholder="ex: TypeScript, Java, Rust"
                value={formData.languages}
                onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Stack / Frameworks
              </label>
              <Input
                type="text"
                placeholder="ex: React, Spring Boot, Postgres"
                value={formData.stack}
                onChange={(e) => setFormData({ ...formData, stack: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Repositório GitHub
              </label>
              <Input
                type="url"
                placeholder="https://github.com/..."
                value={formData.githubRepo}
                onChange={(e) => setFormData({ ...formData, githubRepo: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Caminho Local (Workspace)
              </label>
              <Input
                type="text"
                placeholder="C:/PROJETOS/..."
                value={formData.localPath}
                onChange={(e) => setFormData({ ...formData, localPath: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as DevProjectStatus })}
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
                <option value="ACTIVE">ACTIVE (Ativo)</option>
                <option value="PAUSED">PAUSED (Pausado)</option>
                <option value="COMPLETED">COMPLETED (Concluído)</option>
                <option value="ARCHIVED">ARCHIVED (Arquivado)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Vincular a Projeto LifeOS
              </label>
              <select
                value={formData.projectId || ''}
                onChange={(e) => setFormData({ ...formData, projectId: e.target.value ? Number(e.target.value) : null })}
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
                <option value="">(Nenhum vínculo)</option>
                {lifeOsProjects.map((lp) => (
                  <option key={lp.id} value={lp.id}>
                    {lp.name} ({lp.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingProject ? 'Salvar Alterações' : 'Criar Projeto'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
