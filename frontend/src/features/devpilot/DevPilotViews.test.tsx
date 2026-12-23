import { screen, waitFor } from '@testing-library/react';
import { renderView } from '../../test/render';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DevProjectsView } from './DevProjectsView';
import { DevDiaryView } from './DevDiaryView';
import { SnippetsView } from './SnippetsView';
import { ErrorSolutionsView } from './ErrorSolutionsView';
import { StudyTracksView } from './StudyTracksView';

// Mock das APIs do DevPilot e relacionadas
vi.mock('../../lib/api', () => ({
  devProjectsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        name: 'NexoOS Core',
        description: 'Plataforma pessoal de produtividade e desenvolvimento',
        languages: 'Java, TypeScript',
        stack: 'Spring Boot 3, React 19, PostgreSQL',
        githubRepo: 'https://github.com/user/nexoos',
        localPath: 'C:/PROJETOS/NexoOS',
        status: 'ACTIVE',
        sessionsCount: 3,
        snippetsCount: 5,
        errorsCount: 2,
        createdAt: '2026-10-27T10:00:00Z',
        updatedAt: '2026-10-27T10:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  devSessionsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        devProjectId: 1,
        devProjectName: 'NexoOS Core',
        sessionDate: '2026-11-03',
        durationMinutes: 90,
        activitySummary: 'Construção da arquitetura e das views do DevPilot',
        challenges: 'Mapeamento JPA e tipos TypeScript sincronizados',
        nextSteps: 'Finalizar testes integrados e validações',
        createdAt: '2026-11-03T14:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  snippetsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        title: 'Spring Security Session Config',
        description: 'Configuração de cookie de sessão HttpOnly com proteção CSRF',
        language: 'java',
        codeContent: 'http.sessionManagement(s -> s.sessionCreationPolicy(ALWAYS));',
        tags: 'spring, security, sessions',
        devProjectId: 1,
        devProjectName: 'NexoOS Core',
        createdAt: '2026-11-03T10:00:00Z',
        updatedAt: '2026-11-03T10:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  errorSolutionsApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        errorTitle: 'PSQLException: relation does not exist',
        errorMessage: 'ERROR: relation dev_projects does not exist',
        stackTrace: 'org.postgresql.util.PSQLException...',
        language: 'sql',
        technology: 'PostgreSQL',
        rootCause: 'Migração V4 não foi executada antes da inicialização',
        solution: 'Executar flyway migrate ou reiniciar o serviço Spring',
        isVerified: true,
        devProjectId: 1,
        devProjectName: 'NexoOS Core',
        createdAt: '2026-11-03T11:00:00Z',
        updatedAt: '2026-11-03T11:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    toggleVerified: vi.fn(),
    delete: vi.fn(),
  },
  studyTracksApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        title: 'Trilha Rust para Ferramentas de Linha de Comando',
        description: 'Domínio de Ownership, CLI parsing e distribuição estática',
        category: 'Sistemas',
        targetCompletionDate: '2026-12-31',
        status: 'IN_PROGRESS',
        totalSteps: 2,
        completedSteps: 1,
        progressPercentage: 50.0,
        steps: [
          {
            id: 101,
            studyTrackId: 1,
            stepOrder: 1,
            title: 'Ownership e Borrowing',
            description: 'Capítulo 4 do Rust Book',
            resourceUrl: 'https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html',
            completed: true,
            createdAt: '2026-11-03T09:00:00Z',
          },
          {
            id: 102,
            studyTrackId: 1,
            stepOrder: 2,
            title: 'CLI com Clap crate',
            description: 'Construir primeiro executável cli',
            resourceUrl: 'https://docs.rs/clap',
            completed: false,
            createdAt: '2026-11-03T09:00:00Z',
          },
        ],
        createdAt: '2026-11-03T09:00:00Z',
        updatedAt: '2026-11-03T09:00:00Z',
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    toggleStep: vi.fn(),
    deleteStep: vi.fn(),
    delete: vi.fn(),
  },
  projectsApi: {
    list: vi.fn().mockResolvedValue([]),
  },
  notesApi: {
    list: vi.fn().mockResolvedValue([]),
  },
}));

describe('DevPilot Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('DevProjectsView: deve renderizar cards de projetos de código com stack e contadores', async () => {
    renderView(<DevProjectsView />);

    await waitFor(() => {
      expect(screen.getByText('NexoOS Core')).toBeInTheDocument();
      expect(screen.getByText('Spring Boot 3, React 19, PostgreSQL')).toBeInTheDocument();
      expect(screen.getByText('Projetos Ativos')).toBeInTheDocument();
    });
  });

  it('DevDiaryView: deve renderizar sessões de desenvolvimento com duração e resumo', async () => {
    renderView(<DevDiaryView />);

    await waitFor(() => {
      expect(screen.getByText('Construção da arquitetura e das views do DevPilot')).toBeInTheDocument();
      expect(screen.getByText(/90 min/i)).toBeInTheDocument();
      expect(screen.getByText('Horas Codando')).toBeInTheDocument();
    });
  });

  it('SnippetsView: deve renderizar código, badge de linguagem e botão de cópia', async () => {
    renderView(<SnippetsView />);

    await waitFor(() => {
      expect(screen.getByText('Spring Security Session Config')).toBeInTheDocument();
      expect(screen.getByText('http.sessionManagement(s -> s.sessionCreationPolicy(ALWAYS));')).toBeInTheDocument();
      expect(screen.getByText('Copiar')).toBeInTheDocument();
    });
  });

  it('ErrorSolutionsView: deve exibir erros documentados com causa raiz e solução verificada', async () => {
    renderView(<ErrorSolutionsView />);

    await waitFor(() => {
      expect(screen.getByText('PSQLException: relation does not exist')).toBeInTheDocument();
      expect(screen.getByText('Solução Verificada')).toBeInTheDocument();
      expect(screen.getByText('Migração V4 não foi executada antes da inicialização')).toBeInTheDocument();
    });
  });

  it('StudyTracksView: deve exibir trilha técnica, barra de progresso e passos interativos', async () => {
    renderView(<StudyTracksView />);

    await waitFor(() => {
      expect(screen.getByText('Trilha Rust para Ferramentas de Linha de Comando')).toBeInTheDocument();
      expect(screen.getByText(/etapas \(50%\)/)).toBeInTheDocument();
      expect(screen.getByText(/Ownership e Borrowing/i)).toBeInTheDocument();
    });
  });
});
