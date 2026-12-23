import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from './Button';

describe('Button Component', () => {
  it('deve renderizar com texto e variante padrão', () => {
    render(<Button>Confirmar</Button>);
    const button = screen.getByRole('button', { name: /confirmar/i });
    expect(button).toBeInTheDocument();
  });

  it('deve disparar evento de clique quando habilitado', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Ação</Button>);
    const button = screen.getByRole('button', { name: /ação/i });
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('deve desabilitar e não disparar clique quando em estado isLoading', () => {
    const handleClick = vi.fn();
    render(<Button isLoading onClick={handleClick}>Salvando</Button>);
    const button = screen.getByRole('button', { name: /salvando/i });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
