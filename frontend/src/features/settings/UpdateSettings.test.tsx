import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '../../components/feedback/ConfirmProvider';
import { ToastProvider } from '../../components/feedback/ToastProvider';
import { UpdateNotice } from '../../components/feedback/UpdateNotice';
import type { UpdateState } from '../../lib/updates';
import { DataSettings } from './DataSettings';
import { UpdateSettings } from './UpdateSettings';

const start: UpdateState = { supported: true, version: '1.1.0', automatic: true, phase: 'idle' };
let notify: (state: UpdateState) => void;
const updates = { state: vi.fn(), check: vi.fn(), setAutomatic: vi.fn(), install: vi.fn(), onChange: vi.fn() };
const show = async (ui: React.ReactNode) => { render(<ToastProvider><ConfirmProvider>{ui}</ConfirmProvider></ToastProvider>); await act(async () => {}); };

beforeEach(() => {
  const listeners = new Set<(state: UpdateState) => void>();
  notify = state => act(() => listeners.forEach(listener => listener(state)));
  updates.state.mockResolvedValue(start);
  updates.install.mockResolvedValue(undefined);
  updates.onChange.mockImplementation(listener => { listeners.add(listener); return () => listeners.delete(listener); });
  window.nexoDesktop = { exportBackup: vi.fn(), restoreBackup: vi.fn(), openDataFolder: vi.fn(), updates };
});
afterEach(() => { delete window.nexoDesktop; vi.clearAllMocks(); });

describe('Atualizações do aplicativo Windows', () => {
  it('mostra a versão, procura quando pedido e permite desligar a verificação', async () => {
    await show(<UpdateSettings />);
    expect(screen.getByText('1.1.0')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Procurar atualizações' }));
    expect(updates.check).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('switch', { name: 'Procurar atualizações ao abrir' }));
    await waitFor(() => expect(updates.setAutomatic).toHaveBeenCalledWith(false));
  });

  it('só instala depois da confirmação', async () => {
    await show(<UpdateSettings />);
    notify({ ...start, phase: 'ready', next: '1.2.0' });
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar e atualizar' }));
    expect(await screen.findByText('Reiniciar para atualizar?')).toBeInTheDocument();
    expect(updates.install).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }));
    await waitFor(() => expect(updates.install).toHaveBeenCalledOnce());
  });

  it('mostra o progresso e o motivo de uma falha', async () => {
    await show(<UpdateSettings />);
    notify({ ...start, phase: 'downloading', next: '1.2.0', percent: 40 });
    expect(screen.getByText(/Baixando a versão 1\.2\.0/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '40');
    expect(screen.getByRole('button', { name: 'Procurar atualizações' })).toBeDisabled();
    notify({ ...start, phase: 'error', message: 'Sem conexão com o GitHub.' });
    expect(screen.getByText('Sem conexão com o GitHub.')).toBeInTheDocument();
  });

  it('na versão da Store, deixa as atualizações com ela e avisa que desinstalar apaga os dados', async () => {
    updates.state.mockResolvedValue({ ...start, supported: false, store: true });
    await show(<><UpdateSettings /><DataSettings /></>);
    expect(screen.getByText('A Microsoft Store atualiza o NexoOS.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Procurar atualizações' })).not.toBeInTheDocument();
    expect(screen.getByText(/Desinstalar o NexoOS apaga/)).toBeInTheDocument();
  });

  it('avisa quando a versão nova está pronta', async () => {
    await show(<UpdateNotice />);
    notify({ ...start, phase: 'ready', next: '1.2.0' });
    expect((await screen.findAllByText('A versão 1.2.0 do NexoOS está pronta.')).length).toBeGreaterThan(0);
  });
});
