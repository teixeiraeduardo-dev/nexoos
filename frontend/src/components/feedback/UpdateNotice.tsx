import { useEffect, useRef } from 'react';
import { useUpdates } from '../../lib/updates';
import { useToast } from './ToastProvider';

/** Avisa uma vez, por versão, que a atualização terminou de baixar. Depois, ela continua em Configurações › Atualizações. */
export function UpdateNotice() {
  const { state, install } = useUpdates();
  const toast = useToast();
  const announced = useRef<string>(undefined);
  const { phase, next, message } = state ?? {};
  useEffect(() => {
    if (phase !== 'ready' || !next || announced.current === next) return;
    announced.current = next;
    if (message) toast.error(message, { duration: 12000 });
    else toast.info(`A versão ${next} do NexoOS está pronta.`, { duration: 20000, action: { label: 'Atualizar', onClick: () => void install() } });
  }, [phase, next, message, toast, install]);
  return null;
}
