import { useEffect, useRef, useState, type FormEventHandler, type ReactNode } from 'react';
import { AlertCircle, ArrowLeft, Mail, Upload } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';
import { useDesktopActions } from '../../lib/desktop';
import { readPreference, savePreference } from '../../lib/preferences';
import scene from './auth-scene.svg';
import './auth.css';

type Provider = 'apple' | 'google' | 'email';
const lastProviderKey = 'nexoos:last-auth';

/** Registrado somente depois de uma autenticação concluída. */
export const rememberProvider = (provider: Provider) => savePreference(lastProviderKey, provider);

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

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

/** Apple e Google exigem credenciais OAuth e um serviço de retorno que o NexoOS local não possui. */
const providers = [
  { id: 'apple', name: 'a Apple', icon: <AppleIcon />, available: false },
  { id: 'google', name: 'o Google', icon: <GoogleIcon />, available: false },
  { id: 'email', name: 'e-mail', icon: <Mail size={18} aria-hidden="true" />, available: true },
] as const;

interface AuthScreenProps {
  title: string;
  description: string;
  intro: string;
  error: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onBack: () => void;
  canRestore?: boolean;
  children: ReactNode;
}

export function AuthScreen({ title, description, intro, error, onSubmit, onBack, canRestore, children }: AuthScreenProps) {
  const [step, setStep] = useState<'choose' | 'email'>('choose');
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [lastProvider] = useState(() => readPreference(lastProviderKey));
  const desktop = useDesktopActions();
  const emailButton = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);

  useEffect(() => {
    if (step === 'choose' && returning.current) emailButton.current?.focus();
  }, [step]);

  const back = () => {
    returning.current = true;
    setStep('choose');
    onBack();
  };

  return (
    <main className="auth" data-step={step}>
      <div className="auth-scene" aria-hidden="true"><img src={scene} alt="" draggable={false} /></div>
      {step === 'choose' ? (
        <section className="auth-panel" key="choose">
          <header className="auth-brand">
            <Logo variant="compact" width={52} height={52} decorative />
            <h1>NexoOS</h1>
            <p>{intro}</p>
          </header>
          <div className="auth-providers">
            {providers.map(({ id, name, icon, available }) => {
              const note = !available ? 'Indisponível' : lastProvider === id ? 'Último acesso' : null;
              return (
                <Button key={id} ref={id === 'email' ? emailButton : undefined} type="button" size="lg" data-float
                  variant="secondary" className="auth-provider" data-provider={id} data-available={available}
                  aria-label={`Continuar com ${name}`} aria-describedby={note ? `auth-${id}-note` : undefined}
                  onClick={() => available ? setStep('email') : setUnavailable(name)}>
                  {icon}
                  <span>Continuar com {name}</span>
                  {note && <small id={`auth-${id}-note`}>{note}</small>}
                </Button>
              );
            })}
          </div>
          <p className="auth-note" role="status">
            {unavailable
              ? `O acesso com ${unavailable} não está configurado nesta instalação. Continue com e-mail.`
              : 'Sua conta e seus dados ficam neste computador.'}
          </p>
          {canRestore && desktop && (
            <button type="button" className="auth-link" onClick={desktop.restoreBackup}>
              <Upload size={15} aria-hidden="true" /> Restaurar um backup
            </button>
          )}
        </section>
      ) : (
        <section className="auth-panel auth-form-panel" key="email">
          <button type="button" className="auth-link auth-back" onClick={back}>
            <ArrowLeft size={16} aria-hidden="true" /> Outras opções
          </button>
          <header>
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          <form onSubmit={onSubmit} noValidate>
            {error && <div className="auth-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{error}</span></div>}
            {children}
          </form>
        </section>
      )}
    </main>
  );
}
