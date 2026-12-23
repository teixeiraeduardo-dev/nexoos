import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readLoaderStyle, saveLoaderStyle } from '../../lib/loaderStyle';
import { loaderText } from './LoaderPhrase';
import { Preloader } from './Preloader';

const motion = (reduced: boolean) => vi.spyOn(window, 'matchMedia')
  .mockImplementation(query => ({ matches: reduced && query.includes('reduce') }) as MediaQueryList);
/** Avança o relógio e deixa o React agendar o passo seguinte da abertura. */
const pass = (ms: number) => [ms, 0].forEach(step => act(() => { vi.advanceTimersByTime(step); }));
const listeners = () => ({ onSettled: vi.fn(), onLeaving: vi.fn(), onExited: vi.fn() });

describe('Tela de carregamento', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    motion(false);
  });
  afterEach(() => { delete window.nexoDesktop; vi.useRealTimers(); vi.restoreAllMocks(); });

  it('mostra a frase, as palavras na ordem e o aviso', () => {
    const { container } = render(<Preloader />);
    expect(screen.getByRole('status', { name: 'Carregando a sua experiência' })).toBeInTheDocument();
    expect(screen.getByText('Construa qualquer coisa com praticidade, organização, velocidade e NexoOS.')).toBeInTheDocument();
    expect([...container.querySelectorAll('.loader-phrase-words > span')].map(word => word.textContent))
      .toEqual(['praticidade', 'organização', 'velocidade', 'NexoOS']);
    expect(container.querySelector('.loader-phrase-note')).toHaveTextContent('Carregando a sua experiência');
  });

  it('com o app já pronto, completa a volta das palavras antes de sair', () => {
    const on = listeners();
    render(<Preloader done {...on} />);
    pass(2149);
    expect(on.onSettled).not.toHaveBeenCalled();
    pass(450);
    expect(on.onSettled).toHaveBeenCalledOnce();
    expect(on.onLeaving).not.toHaveBeenCalled();
    pass(2);
    expect(on.onLeaving).toHaveBeenCalledOnce();
    expect(on.onExited).not.toHaveBeenCalled();
    pass(620);
    expect(on.onExited).toHaveBeenCalledOnce();
  });

  it('espera um servidor lento e sai assim que ele responde', () => {
    const on = listeners();
    const { rerender } = render(<Preloader {...on} />);
    pass(9000);
    expect(on.onLeaving).not.toHaveBeenCalled();
    rerender(<Preloader done {...on} />);
    pass(1);
    expect(on.onLeaving).toHaveBeenCalledOnce();
  });

  it('no aplicativo Windows, continua na última palavra e sai mais cedo', () => {
    window.nexoDesktop = { exportBackup: vi.fn(), restoreBackup: vi.fn(), openDataFolder: vi.fn() };
    const on = listeners();
    const { container } = render(<Preloader done {...on} />);
    expect(container.querySelector('.loader-phrase')).toHaveAttribute('data-continued', 'true');
    pass(350);
    expect(on.onSettled).toHaveBeenCalledOnce();
    pass(751);
    expect(on.onLeaving).toHaveBeenCalledOnce();
  });

  it('com movimento reduzido, não espera a volta nem esmaece', () => {
    motion(true);
    const on = listeners();
    render(<Preloader done {...on} />);
    pass(1);
    expect(on.onSettled).toHaveBeenCalledOnce();
    pass(1100);
    expect(on.onExited).toHaveBeenCalledOnce();
  });

  it('é o estilo padrão, mesmo com uma escolha feita entre os estilos antigos', () => {
    localStorage.setItem('nexoos:loader', 'bars');
    expect(readLoaderStyle()).toBe('words');
    saveLoaderStyle('orbit');
    expect(readLoaderStyle()).toBe('orbit');
  });

  it('a janela de abertura do Windows usa os mesmos textos e estilos', () => {
    const desktop = (file: string) => readFileSync(resolve('../desktop/src', file), 'utf8').replace(/\r\n/g, '\n');
    expect(desktop('loader-phrase.css')).toBe(readFileSync(resolve('src/components/effects/loader-phrase.css'), 'utf8').replace(/\r\n/g, '\n'));
    const splash = new DOMParser().parseFromString(desktop('splash.html'), 'text/html');
    const { container } = render(<Preloader />);
    const letters = (root: ParentNode, part: string) => root.querySelector(part)?.textContent?.replace(/\s+/g, '');
    for (const part of ['.loader-phrase-text', '.loader-phrase-note']) expect(letters(splash, part)).toBe(letters(container, part));
    expect([...splash.querySelectorAll('.loader-phrase-words > span')].map(word => word.textContent)).toEqual([...loaderText.words]);
  });
});
