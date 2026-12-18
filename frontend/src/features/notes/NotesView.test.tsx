import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderView } from '../../test/render';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotesView } from './NotesView';

// Mock das APIs
vi.mock('../../lib/api', () => ({
  notesApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 1,
        title: 'Guia de Arquitetura Limpa',
        content: '# Introdução\n\nTexto sobre **Clean Architecture** e *Domain-Driven Design*.',
        isFavorite: true,
        isArchived: false,
        tags: ['arquitetura', 'java'],
        relations: [
          { id: 10, targetType: 'PROJECT', targetId: 1, targetTitle: 'NexoOS Core' },
        ],
        createdAt: '2026-10-27T10:00:00Z',
        updatedAt: '2026-10-27T10:00:00Z',
      },
    ]),
    getTags: vi.fn().mockResolvedValue(['arquitetura', 'java', 'seguranca']),
    create: vi.fn(),
    update: vi.fn(),
    toggleFavorite: vi.fn(),
    toggleArchive: vi.fn(),
    delete: vi.fn(),
    downloadMarkdown: vi.fn(),
  },
  tasksApi: {
    list: vi.fn().mockResolvedValue([]),
  },
  projectsApi: {
    list: vi.fn().mockResolvedValue([{ id: 1, name: 'NexoOS Core' }]),
  },
  goalsApi: {
    list: vi.fn().mockResolvedValue([]),
  },
}));

describe('NotesView (Second Brain)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve carregar a lista de notas e exibir o preview markdown seguro com tags', async () => {
    renderView(<NotesView />);

    await waitFor(() => {
      expect(screen.getAllByText('Guia de Arquitetura Limpa')[0]).toBeInTheDocument();
    });

    // Preview do Markdown renderizado e sanitizado
    expect(screen.getByRole('heading', { name: 'Introdução' })).toBeInTheDocument();
    expect(screen.getAllByText(/clean architecture/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText('#arquitetura')[0]).toBeInTheDocument();
    expect(screen.getAllByText('#java')[0]).toBeInTheDocument();
    expect(screen.getByText('NexoOS Core')).toBeInTheDocument();
  });

  it('deve permitir alternar para o modo de edição ao clicar no botão Editar', async () => {
    renderView(<NotesView />);

    await waitFor(() => {
      expect(screen.getAllByText('Guia de Arquitetura Limpa')[0]).toBeInTheDocument();
    });

    const editBtn = screen.getByRole('button', { name: /editar/i });
    fireEvent.click(editBtn);

    expect(screen.getByPlaceholderText(/título da nota/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/escreva em markdown/i)).toBeInTheDocument();
  });

  it('deve permitir iniciar criação de nova nota ao clicar em Nova Nota', async () => {
    renderView(<NotesView />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /nova nota/i })).toBeInTheDocument();
    });

    const newNoteBtn = screen.getByRole('button', { name: /nova nota/i });
    fireEvent.click(newNoteBtn);

    const titleInput = screen.getByPlaceholderText(/título da nota/i);
    expect(titleInput).toHaveValue('');
    expect(screen.getByRole('button', { name: /salvar nota/i })).toBeInTheDocument();
  });
});
