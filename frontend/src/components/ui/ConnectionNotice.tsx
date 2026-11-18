import { GlassPanel } from '../glass/GlassPanel';
import { useEffect, useState } from 'react';
import { Button } from './Button';

export function ConnectionNotice() {
  const [message, setMessage] = useState<string>();
  useEffect(() => {
    const report = (event: Event) => setMessage((event as CustomEvent<string>).detail);
    window.addEventListener('nexoos:error', report);
    return () => window.removeEventListener('nexoos:error', report);
  }, []);
  if (!message) return null;
  return <GlassPanel role="alert" className="glass-toast connection-notice">
    <span>{message}</span>
    <Button variant="secondary" size="sm" onClick={() => {
      setMessage(undefined);
      window.dispatchEvent(new Event('nexoos:retry'));
    }}>Recarregar tela</Button>
    <Button variant="ghost" size="sm" onClick={() => setMessage(undefined)}>Fechar aviso</Button>
  </GlassPanel>;
}
