import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Checkbox } from '../../components/liquid-glass/controls/Checkbox';
import { GlassButton } from '../../components/liquid-glass/glass-button';
import { useToast } from '../../components/feedback/ToastProvider';

/** Mostra o código uma única vez e pede a confirmação de que foi guardado. */
export function RecoveryCode({ code, kept, onKeptChange }: { code: string; kept: boolean; onKeptChange: (kept: boolean) => void }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      toast.error('Não foi possível copiar. Selecione o código e copie com Ctrl + C.');
    }
  };
  return (
    <div className="recovery-code">
      <output aria-label="Código de recuperação">{code}</output>
      <GlassButton type="button" size="sm" material="clear" onClick={copy}
        icon={copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} iconPosition="start">
        {copied ? 'Copiado' : 'Copiar código'}
      </GlassButton>
      <Checkbox size="sm" color="#51DFB3" label="Guardei este código em um lugar seguro" checked={kept} onChange={onKeptChange} />
    </div>
  );
}
