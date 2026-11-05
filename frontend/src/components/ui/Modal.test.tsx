import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal keyboard access', () => {
  it('focuses a field, traps tab, closes on Escape and returns focus', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const close = vi.fn();
    const { unmount } = render(<Modal isOpen onClose={close} title="Editar tarefa"><input aria-label="Título" /><button>Salvar</button></Modal>);
    expect(screen.getByRole('dialog', { name: 'Editar tarefa' })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveFocus();
    screen.getByRole('button', { name: 'Salvar' }).focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(screen.getByRole('button', { name: 'Salvar' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
    unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
