import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContent } from './App';
import { useAuth } from './context/AuthContext';

vi.mock('./context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('./features/auth/AuthFlow', () => ({ AuthFlow: ({ covered }: { covered?: boolean }) => <main data-covered={covered}>Acesso</main> }));

const refresh = vi.fn();
const auth = (state: Partial<ReturnType<typeof useAuth>>) => vi.mocked(useAuth)
  .mockReturnValue({ user: null, isLoading: false, connectionError: null, refresh, ...state } as ReturnType<typeof useAuth>);
/** Avança o relógio e deixa o React agendar o passo seguinte da abertura. */
const pass = (ms: number) => [ms, 0].forEach(step => act(() => { vi.advanceTimersByTime(step); }));
const loader = () => document.querySelector('.preloader');

describe('Abertura do app', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList);
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('monta a tela atrás do carregamento só com as palavras assentadas, sem reiniciá-lo', () => {
    auth({ isLoading: true });
    const { rerender } = render(<AppContent />);
    const first = loader();
    expect(first).toBeInTheDocument();
    auth({});
    rerender(<AppContent />);
    pass(2000);
    expect(screen.queryByText('Acesso')).not.toBeInTheDocument();
    pass(200);
    expect(screen.getByText('Acesso')).toHaveAttribute('data-covered', 'true');
    expect(loader()).toBe(first);
    pass(420);
    expect(screen.getByText('Acesso')).toHaveAttribute('data-covered', 'false');
    pass(620);
    expect(loader()).not.toBeInTheDocument();
  });

  it('sem conexão, mostra o erro na hora e volta a carregar na nova tentativa', () => {
    auth({ connectionError: 'Servidor fora do ar.' });
    const { rerender } = render(<AppContent />);
    expect(screen.getByRole('alert')).toHaveTextContent('Servidor fora do ar.');
    expect(loader()).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refresh).toHaveBeenCalledOnce();
    auth({ isLoading: true });
    rerender(<AppContent />);
    expect(screen.getByRole('status', { name: 'Carregando a sua experiência' })).toBeInTheDocument();
  });
});
