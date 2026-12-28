import { useCallback, useEffect, useState } from 'react';
import { useConfirm } from '../components/feedback/ConfirmProvider';
import { useToast } from '../components/feedback/ToastProvider';

export interface UpdateState {
  supported: boolean;
  /** Instalado pela Microsoft Store, que cuida das atualizações. */
  store?: boolean;
  version: string;
  automatic: boolean;
  phase: 'idle' | 'checking' | 'current' | 'downloading' | 'ready' | 'installing' | 'error';
  /** Versão encontrada, quando há uma mais nova. */
  next?: string;
  percent?: number;
  message?: string;
}
export interface UpdateBridge {
  state: () => Promise<UpdateState>;
  check: () => Promise<UpdateState>;
  setAutomatic: (on: boolean) => Promise<UpdateState>;
  install: () => Promise<void>;
  onChange: (listener: (state: UpdateState) => void) => () => void;
}

export const releasesUrl = 'https://github.com/teixeiraeduardo-dev/nexoos/releases';

/** Atualizações do aplicativo Windows. `state` fica vazio no navegador e em versões sem esse recurso. */
export function useUpdates() {
  const bridge = window.nexoDesktop?.updates;
  const confirm = useConfirm();
  const toast = useToast();
  const [state, setState] = useState<UpdateState>();

  useEffect(() => {
    if (!bridge) return;
    let live = true;
    const stop = bridge.onChange(setState);
    bridge.state().then(current => { if (live) setState(previous => previous ?? current); }).catch(() => {});
    return () => { live = false; stop(); };
  }, [bridge]);

  const install = useCallback(async () => {
    if (!bridge) return;
    const accepted = await confirm({
      title: 'Reiniciar para atualizar?',
      description: 'Salve o que estiver editando. O NexoOS guarda um backup, fecha, instala a versão nova e abre de novo. Isso leva cerca de um minuto, e o Windows pode pedir permissão.',
      confirmLabel: 'Atualizar agora',
      cancelLabel: 'Depois',
    });
    if (!accepted) return;
    try {
      await bridge.install();
    } catch (error) {
      const detail = error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : '';
      toast.error(detail || 'A atualização não pôde ser instalada.', { duration: 12000 });
    }
  }, [bridge, confirm, toast]);

  return { bridge, state, install };
}
