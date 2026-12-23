import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GlobalSearchModal } from '../../components/layout/GlobalSearchModal';

vi.mock('../../lib/api', () => ({
  searchApi: {
    global: vi.fn().mockResolvedValue({
      query: 'nexoos',
      totalHits: 2,
      groups: {
        TASK: [
          {
            type: 'TASK',
            id: 1,
            title: 'Testar endpoint de pesquisa',
            snippet: 'Verificar retorno agrupado',
            targetTab: 'tasks',
            metadata: { status: 'PENDING' },
          },
        ],
        NOTE: [
          {
            type: 'NOTE',
            id: 2,
            title: 'Guia NexoOS Core',
            snippet: 'Manual de uso da arquitetura',
            targetTab: 'notes',
            metadata: { isFavorite: 'true' },
          },
        ],
      },
      allResults: [
        {
          type: 'TASK',
          id: 1,
          title: 'Testar endpoint de pesquisa',
          snippet: 'Verificar retorno agrupado',
          targetTab: 'tasks',
          metadata: { status: 'PENDING' },
        },
        {
          type: 'NOTE',
          id: 2,
          title: 'Guia NexoOS Core',
          snippet: 'Manual de uso da arquitetura',
          targetTab: 'notes',
          metadata: { isFavorite: 'true' },
        },
      ],
    }),
  },
}));

describe('GlobalSearchModal (Pesquisa Global & Integração)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve realizar busca global e exibir cada item com seu tipo', async () => {
    const handleNavigate = vi.fn();
    const handleClose = vi.fn();

    render(
      <GlobalSearchModal isOpen={true} onClose={handleClose} onNavigate={handleNavigate} />
    );

    const input = screen.getByPlaceholderText(/Pesquisar em tarefas, notas, projetos/i);
    fireEvent.change(input, { target: { value: 'nexoos' } });

    await waitFor(() => {
      expect(screen.getByText('Testar endpoint de pesquisa')).toBeInTheDocument();
      expect(screen.getByText('Guia NexoOS Core')).toBeInTheDocument();
      expect(screen.getByText('Tarefas · Verificar retorno agrupado')).toBeInTheDocument();
      expect(screen.getByText('Notas & Conhecimento · Manual de uso da arquitetura')).toBeInTheDocument();
    });

    // Clicar em um resultado navega diretamente para a aba correspondente
    fireEvent.click(screen.getByText('Guia NexoOS Core'));
    expect(handleNavigate).toHaveBeenCalledWith('notes', 2);
    expect(handleClose).toHaveBeenCalled();
  });
});

