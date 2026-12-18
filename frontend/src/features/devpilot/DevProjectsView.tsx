import { useOpenRecord } from '../../lib/useOpenRecord';
import React, { useEffect, useState } from 'react';
import { useConfirm } from '../../components/feedback/ConfirmProvider';
import { useToast } from '../../components/feedback/ToastProvider';
import {
  Terminal,
  Plus,
  GitBranch,
  FolderCode,
  ExternalLink,
  Edit2,
  Trash2,
  Search,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';
import { devProjectsApi, projectsApi } from '../../lib/api';
import { DevProject, DevProjectRequest, DevProjectStatus } from '../../types/devpilot';
import { Project } from '../../types/lifeos';
import { SolidCard } from '../../components/glass/SolidCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import './DevProjectsView.css';

const projectFilters = [
  { id: 'ALL', label: 'Todos' },
  { id: 'ACTIVE', label: 'Ativos' },
  { id: 'PAUSED', label: 'Pausados' },
  { id: 'COMPLETED', label: 'Concluídos' },
] as const;

const projectStatuses: Record<DevProjectStatus, string> = {
  ACTIVE: 'Ativo', PAUSED: 'Pausado', COMPLETED: 'Concluído', ARCHIVED: 'Arquivado',
};

export const DevProjectsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const confirm = useConfirm();
  const toast = useToast();
  const [projects, setProjects] = useState<DevProject[]>([]);
  const [lifeOsProjects, setLifeOsProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
      setLoadError(null);
      const statusParam = statusFilter !== 'ALL' ? (statusFilter as DevProjectStatus) : undefined;
      const data = await devProjectsApi.list(statusParam, searchQuery || undefined);
      setProjects(data);
    } catch (err: any) {
      console.error('Falha ao buscar projetos de desenvolvimento:', err);
      setLoadError(err?.message || 'Os projetos estão indisponíveis no momento.');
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
    if (await confirm({ title: 'Tem certeza de que deseja excluir este projeto de desenvolvimento? As sessões associadas serão removidas.', variant: 'danger' })) {
      try {
        await devProjectsApi.delete(id);
        fetchProjects();
        toast.success('Projeto excluído.');
      } catch (err: any) {
        toast.error('Falha ao excluir projeto.');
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
    <div className="dev-projects">
      {!isLoading && !loadError && (
        <SolidCard noPadding className="dev-projects-summary">
          <dl aria-label="Resumo dos projetos exibidos">
            <div>
              <dt>Projetos Ativos</dt>
              <dd>{projects.filter(project => project.status === 'ACTIVE').length}</dd>
            </div>
            <div>
              <dt>Sessões de Dev</dt>
              <dd>{totalSessions}</dd>
            </div>
            <div>
              <dt>Snippets Vinculados</dt>
              <dd>{totalSnippets}</dd>
            </div>
          </dl>
        </SolidCard>
      )}

      <SolidCard noPadding className="dev-projects-registry">
        <section aria-label="Lista de projetos de código">
          <div className="dev-projects-controls">
            <div className="dev-projects-filters" role="group" aria-label="Filtrar por status">
              {projectFilters.map(({ id, label }) => (
                <Button glass type="button" variant="ghost" size="sm" key={id}
                  aria-pressed={statusFilter === id} onClick={() => setStatusFilter(id)}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="dev-projects-tools">
              <div className="dev-projects-search" role="search" aria-label="Buscar projetos de código">
                <Search size={16} aria-hidden="true" />
                <Input type="search" aria-label="Buscar por nome, stack ou tecnologia"
                  placeholder="Buscar por nome, stack ou tecnologia..."
                  value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
              </div>
              <Button type="button" onClick={handleOpenCreateModal}>
                <Plus size={16} aria-hidden="true" /> Novo Projeto Dev
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="dev-projects-state" role="status">
              <LoaderCircle size={20} className="dev-projects-loader" aria-hidden="true" />
              <h3>Carregando projetos de desenvolvimento...</h3>
              <div className="dev-projects-skeleton" aria-hidden="true"><span /><span /><span /></div>
            </div>
          ) : loadError ? (
            <div className="dev-projects-state">
              <div className="dev-projects-state-error" role="alert">
                <AlertCircle size={20} aria-hidden="true" />
                <h3>Não foi possível carregar os projetos</h3>
                <p>{loadError}</p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={fetchProjects}>Tentar novamente</Button>
            </div>
          ) : projects.length === 0 ? (
            <div className="dev-projects-state">
              <FolderCode size={22} aria-hidden="true" />
              <h3>Nenhum projeto de código encontrado</h3>
              <p>{searchQuery || statusFilter !== 'ALL'
                ? 'Experimente outro termo ou status para encontrar um projeto.'
                : 'Cadastre um projeto para reunir seu repositório, sessões, snippets e erros.'}</p>
            </div>
          ) : (
            <ul className="dev-projects-list">
              {projects.map(project => (
                <li key={project.id}>
                  <article className="dev-projects-row">
                    <div className="dev-projects-identity">
                      <div className="dev-projects-title">
                        <h3>{project.name}</h3>
                        <Badge variant={getStatusBadgeVariant(project.status)}>{projectStatuses[project.status] ?? project.status}</Badge>
                      </div>
                      {project.description && <p>{project.description}</p>}
                      {(project.languages || project.stack) && (
                        <div className="dev-projects-stack">
                          {project.languages?.split(',').map((language, index) => (
                            <Badge className="font-mono" key={index}>{language.trim()}</Badge>
                          ))}
                          {project.stack && <Badge>{project.stack}</Badge>}
                        </div>
                      )}
                      {(project.githubRepo || project.localPath || project.projectName) && (
                        <div className="dev-projects-links">
                          {project.githubRepo && (
                            <a href={project.githubRepo} target="_blank" rel="noreferrer">
                              <GitBranch size={14} aria-hidden="true" />
                              <span>{project.githubRepo.replace(/^https?:\/\//, '')}</span>
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                          {project.localPath && (
                            <span><Terminal size={14} aria-hidden="true" /><code>{project.localPath}</code></span>
                          )}
                          {project.projectName && <span>Projeto LifeOS: {project.projectName}</span>}
                        </div>
                      )}
                    </div>
                    <dl className="dev-projects-activity" aria-label="Atividade do projeto">
                      <div><dt>Sessões</dt><dd>{project.sessionsCount || 0}</dd></div>
                      <div><dt>Snippets</dt><dd>{project.snippetsCount || 0}</dd></div>
                      <div><dt>Erros</dt><dd>{project.errorsCount || 0}</dd></div>
                    </dl>
                    <div className="dev-projects-actions">
                      <Button type="button" variant="ghost" size="sm" onClick={() => handleOpenEditModal(project)}
                        title="Editar projeto" aria-label={`Editar projeto ${project.name}`}>
                        <Edit2 size={15} aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" className="dev-projects-remove"
                        onClick={() => handleDelete(project.id)} title="Excluir projeto"
                        aria-label={`Excluir projeto ${project.name}`}>
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
      </SolidCard>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
        title={editingProject ? 'Editar Projeto de Código' : 'Novo Projeto de Código'}>
        <form onSubmit={handleSave} className="dev-projects-form">
          {formError && (
            <div className="dev-projects-form-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" /> {formError}
            </div>
          )}
          <Input label="Nome do Projeto *" required placeholder="ex: NexoOS, AuthMicroservice, LandingPage..."
            value={formData.name} onChange={event => setFormData({ ...formData, name: event.target.value })} />
          <label className="dev-projects-field">
            Descrição do Software
            <textarea rows={3} placeholder="Objetivo do software, módulos e escopo técnico..."
              value={formData.description} onChange={event => setFormData({ ...formData, description: event.target.value })} />
          </label>
          <div className="dev-projects-form-fields">
            <Input label="Linguagens Principais" placeholder="ex: TypeScript, Java, Rust"
              value={formData.languages} onChange={event => setFormData({ ...formData, languages: event.target.value })} />
            <Input label="Stack / Frameworks" placeholder="ex: React, Spring Boot, Postgres"
              value={formData.stack} onChange={event => setFormData({ ...formData, stack: event.target.value })} />
            <Input label="Repositório GitHub" type="url" placeholder="https://github.com/..."
              value={formData.githubRepo} onChange={event => setFormData({ ...formData, githubRepo: event.target.value })} />
            <Input label="Caminho Local (Workspace)" placeholder="C:/PROJETOS/..."
              value={formData.localPath} onChange={event => setFormData({ ...formData, localPath: event.target.value })} />
            <label className="dev-projects-field">
              Status
              <select value={formData.status}
                onChange={event => setFormData({ ...formData, status: event.target.value as DevProjectStatus })}>
                <option value="ACTIVE">Ativo</option>
                <option value="PAUSED">Pausado</option>
                <option value="COMPLETED">Concluído</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </label>
            <label className="dev-projects-field">
              Vincular a Projeto LifeOS
              <select value={formData.projectId || ''}
                onChange={event => setFormData({ ...formData, projectId: event.target.value ? Number(event.target.value) : null })}>
                <option value="">(Nenhum vínculo)</option>
                {lifeOsProjects.map(project => (
                  <option key={project.id} value={project.id}>{project.name} ({project.category})</option>
                ))}
              </select>
            </label>
          </div>
          <div className="dev-projects-form-actions">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button type="submit" isLoading={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingProject ? 'Salvar Alterações' : 'Criar Projeto'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
