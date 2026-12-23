import { useMemo } from 'react';
import { useToast } from '../components/feedback/ToastProvider';
import type { UpdateBridge } from './updates';

type FileResult = { file?: string; canceled?: boolean };
interface NexoDesktop {
  exportBackup: () => Promise<FileResult>;
  restoreBackup: () => Promise<FileResult>;
  openDataFolder: () => Promise<string>;
  updates?: UpdateBridge;
}
declare global { interface Window { nexoDesktop?: NexoDesktop } }

/** Ações do aplicativo Windows. Retorna null quando a interface roda no navegador. */
export function useDesktopActions() {
  const toast = useToast();
  const bridge = window.nexoDesktop;
  return useMemo(() => {
    if (!bridge) return null;
    const run = async (action: () => Promise<FileResult>, success: string, failure: string) => {
      try {
        const result = await action();
        if (result.file) toast.success(`${success} ${result.file}`);
      } catch (error) {
        const detail = error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : '';
        toast.error(`${failure} ${detail}`.trim(), { duration: 12000 });
      }
    };
    return {
      exportBackup: () => void run(bridge.exportBackup, 'Backup salvo em', 'O backup não foi salvo.'),
      restoreBackup: () => void run(bridge.restoreBackup, 'Dados restaurados de', 'O backup não foi restaurado.'),
      openDataFolder: () => void bridge.openDataFolder(),
    };
    // As funções de toast são recriadas a cada aviso, mas mantêm o mesmo comportamento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridge]);
}
