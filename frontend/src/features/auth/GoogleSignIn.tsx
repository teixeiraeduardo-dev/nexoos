import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, LoaderCircle } from 'lucide-react';
import { GlassBadge } from '../../components/liquid-glass/glass-badge';
import { GlassButton } from '../../components/liquid-glass/glass-button';
import { authApi } from '../../lib/api';
import type { GoogleSignIn as GoogleResult } from '../../types/auth';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

interface GoogleSignInProps {
  label: string;
  lastUsed: boolean;
  onDone: (result: GoogleResult) => void;
}

const pollInterval = 1500;

/**
 * Acesso pelo navegador do sistema, como o Google exige de aplicativos instalados. O servidor local
 * recebe o retorno; aqui só se pergunta se ele já chegou.
 */
export function GoogleSignIn({ label, lastUsed, onDone }: GoogleSignInProps) {
  const [address, setAddress] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  const start = async () => {
    setError(null);
    setOpening(true);
    // No navegador, a aba precisa nascer do clique; no app, o endereço abre no navegador padrão.
    const tab = window.nexoDesktop ? null : window.open('', '_blank');
    try {
      const url = await authApi.startGoogle();
      if (tab) { tab.opener = null; tab.location.href = url; } else window.open(url, '_blank', 'noopener');
      setAddress(url);
    } catch (failure) {
      tab?.close();
      setError((failure as { message?: string }).message ?? 'Não foi possível abrir o acesso com o Google.');
    } finally {
      setOpening(false);
    }
  };

  const stop = useCallback((message: string | null) => { setAddress(null); setError(message); }, []);

  useEffect(() => {
    if (!address) return;
    let active = true;
    let timer = 0;
    const ask = async () => {
      try {
        const result = await authApi.completeGoogle();
        if (!active) return;
        if (result.state === 'DONE' && result.user) return done.current(result);
        if (result.state === 'FAILED') return stop(result.message ?? 'O acesso com o Google não foi concluído.');
      } catch (failure) {
        if (active) stop((failure as { message?: string }).message ?? 'O acesso com o Google não foi concluído.');
        return;
      }
      timer = window.setTimeout(ask, pollInterval);
    };
    timer = window.setTimeout(ask, pollInterval);
    return () => { active = false; window.clearTimeout(timer); };
  }, [address, stop]);

  if (address) {
    return (
      <div className="auth-waiting" role="status">
        <LoaderCircle size={20} className="auth-spinner" aria-hidden="true" />
        <div>
          <strong>Continue no navegador</strong>
          <p>Escolha sua conta Google na página que abriu. Esta tela avança sozinha.</p>
          <div className="auth-links">
            <a href={address} target="_blank" rel="noreferrer">Abrir de novo</a>
            <button type="button" onClick={() => stop(null)}>Cancelar</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-google">
      <GlassButton type="button" size="lg" material="clear" tint={0.5} className="w-full!" icon={<GoogleIcon />} iconPosition="start"
        disabled={opening} onClick={start}>
        {opening ? 'Abrindo o Google' : label}
      </GlassButton>
      {lastUsed && <GlassBadge speed={0.2} className="auth-last w-24 bg-[#51DFB3] text-slate-950">Recente</GlassBadge>}
      {error && <div className="auth-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{error}</span></div>}
    </div>
  );
}
