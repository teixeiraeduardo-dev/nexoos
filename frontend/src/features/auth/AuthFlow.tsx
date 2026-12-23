import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, Plus, Upload, UserRound, X } from 'lucide-react';
import { GlassActionButton } from '../../components/liquid-glass/glass-action-button';
import { Checkbox } from '../../components/liquid-glass/controls/Checkbox';
import { GhostType, type GhostStep } from '../../components/effects/GhostType';
import { Avatar } from '../../components/ui/Avatar';
import { Fog } from '../../components/ui/fog';
import { Logo, brand } from '../../components/ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useDesktopActions } from '../../lib/desktop';
import { readPreference, savePreference } from '../../lib/preferences';
import { useFieldMotion } from '../../lib/useFieldAppearance';
import type { GoogleSignIn as GoogleResult, NewAccount, SavedAccount, User } from '../../types/auth';
import { AuthField } from './AuthField';
import { AuthForm } from './AuthForm';
import { clearAuthStep, peekAuthStep } from './authStep';
import { CodeInput } from './CodeInput';
import { GoogleSignIn } from './GoogleSignIn';
import { RecoveryCode } from './RecoveryCode';
import { isEmail, passwordErrors, type FieldErrors } from './validation';
import './auth.css';

type Step = 'accounts' | 'login' | 'signup' | 'forgot' | 'recover';
const lastProviderKey = 'nexoos:last-auth';
/** Névoa do fundo, da camada mais distante para a mais próxima. */
const fogColors = ['#8e79ba', '#622e87', '#2a063d'];

/** Título que se escreve sozinho acima da janela de acesso. Termina em "Sua vida, suas ideias e seu código no mesmo lugar." */
const headline: GhostStep[] = [
  { type: 'type', text: 'Sua vida, ' },
  { type: 'ghost', text: 'suas ideias', accept: true },
  { type: 'type', text: ' e seu ' },
  { type: 'ghost', text: 'trabalho', accept: false },
  { type: 'type', text: 'código' },
  { type: 'ghost', text: ' no mesmo lugar.', accept: true },
];

/**
 * Acesso, contas salvas, cadastro e redefinição de senha. Só chama `enter` depois que o servidor abriu a sessão.
 * `covered`: a tela de carregamento ainda está na frente, e o título espera para se escrever.
 */
export function AuthFlow({ covered = false }: { covered?: boolean }) {
  const { isConfigured, googleEnabled, mailEnabled, savedAccounts, enter } = useAuth();
  const [step, setStep] = useState<Step>(() => peekAuthStep() ?? (savedAccounts.length ? 'accounts' : isConfigured ? 'login' : 'signup'));
  const [created, setCreated] = useState<{ account: User; code: string; recovered: boolean }>();
  const [lastProvider] = useState(() => readPreference(lastProviderKey));
  const frame = useRef<HTMLDivElement>(null);
  const moving = useFieldMotion();

  useEffect(clearAuthStep, []);

  // Sem contas salvas (a última foi removida), a escolha de contas dá lugar ao login.
  useEffect(() => {
    if (step === 'accounts' && !savedAccounts.length) setStep('login');
  }, [step, savedAccounts.length]);

  const open = (account: User, provider: 'google' | 'email') => {
    // Registrado somente depois de uma autenticação concluída.
    savePreference(lastProviderKey, provider);
    enter(account);
  };
  const showCode = ({ recoveryCode, ...account }: NewAccount, recovered: boolean) =>
    setCreated({ account, code: recoveryCode, recovered });
  const finishGoogle = ({ user, recoveryCode }: GoogleResult) => {
    if (!user) return;
    if (!recoveryCode || mailEnabled) return open(user, 'google');
    savePreference(lastProviderKey, 'google');
    setCreated({ account: user, code: recoveryCode, recovered: false });
  };
  const google = (label: string) => googleEnabled && (
    <>
      <GoogleSignIn label={label} lastUsed={lastProvider === 'google'} onDone={finishGoogle} />
      <p className="auth-divider"><span>ou com e-mail</span></p>
    </>
  );

  let view: ReactNode;
  if (created) {
    view = <CodeStep {...created} onEnter={() => enter(created.account)} />;
  } else if (step === 'accounts') {
    view = <AccountsStep onDone={account => open(account, 'email')} onOther={() => setStep('login')} onSignup={() => setStep('signup')} />;
  } else if (step === 'forgot') {
    view = mailEnabled
      ? <ForgotStep onBack={() => setStep('login')} onRecoveryCode={() => setStep('recover')} onDone={account => open(account, 'email')} />
      : <RecoverStep onBack={() => setStep('login')} onDone={account => { savePreference(lastProviderKey, 'email'); showCode(account, true); }} />;
  } else if (step === 'recover') {
    view = <RecoverStep onBack={() => setStep('forgot')} onDone={account => { savePreference(lastProviderKey, 'email'); showCode(account, true); }} />;
  } else if (step === 'signup') {
    view = <SignupStep google={google('Criar conta com o Google')} onLogin={() => setStep(savedAccounts.length ? 'accounts' : 'login')}
      hasAccounts={isConfigured}
      onDone={account => {
        savePreference(lastProviderKey, 'email');
        // Com o e-mail configurado, a senha se recupera pelo código enviado; o código de recuperação fica nas configurações.
        if (mailEnabled) enter(account); else showCode(account, false);
      }} />;
  } else {
    view = <LoginStep google={google('Entrar com o Google')} onDone={account => open(account, 'email')}
      onAccounts={savedAccounts.length ? () => setStep('accounts') : undefined}
      onSignup={() => setStep('signup')} onRecover={() => setStep('forgot')} />;
  }

  return (
    <main className="auth" onPointerMove={event => spotlight(frame.current, event)}>
      <div className="auth-scene" aria-hidden="true">
        <Fog className="h-full" colors={fogColors} density={1.4} height={0.4} holes={0.15} layers={5} light={0.7} lightColor="#d678b1" paused={!moving} />
      </div>
      <div className="auth-center">
        <GhostType as="p" script={headline} waiting={covered} className="auth-headline" />
        <div className="auth-frame" ref={frame}>
          <span className="auth-frame-light" aria-hidden="true" />
          <Logo className="auth-logo" />
          <section className="auth-panel" key={created ? 'code' : step}>{view}</section>
        </div>
        <p className="auth-privacy">Suas contas e seus dados ficam neste computador.</p>
      </div>
    </main>
  );
}

/** Luz que segue o ponteiro sobre a janela de acesso (posição em variáveis CSS). */
function spotlight(frame: HTMLDivElement | null, event: React.PointerEvent) {
  if (!frame || event.pointerType !== 'mouse') return;
  const rect = frame.getBoundingClientRect();
  frame.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  frame.style.setProperty('--my', `${event.clientY - rect.top}px`);
  const inside = event.clientX >= rect.left - 80 && event.clientX <= rect.right + 80 && event.clientY >= rect.top - 80 && event.clientY <= rect.bottom + 80;
  frame.dataset.lit = String(inside);
}

function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="auth-heading"><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

function Remember({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="auth-remember">
      <Checkbox size="sm" color={brand.life} label="Lembrar esta conta neste computador" checked={checked} onChange={onChange} />
    </div>
  );
}

function AccountsStep({ onDone, onOther, onSignup }: { onDone: (account: User) => void; onOther: () => void; onSignup: () => void }) {
  const { savedAccounts, loginSaved, forgetSaved } = useAuth();
  const [busy, setBusy] = useState<number>();
  const [error, setError] = useState<string>();
  const choose = async (account: SavedAccount) => {
    setBusy(account.id);
    setError(undefined);
    try {
      onDone(await loginSaved(account.id));
    } catch (failure) {
      setError((failure as { message?: string })?.message ?? 'Não foi possível entrar. Use a senha.');
      setBusy(undefined);
    }
  };
  return (
    <>
      <Heading title="Escolha uma conta">Contas salvas neste computador entram sem senha.</Heading>
      {error && <div className="auth-error" role="alert"><span>{error}</span></div>}
      <ul className="auth-accounts" aria-label="Contas salvas">
        {savedAccounts.map(account => (
          <li key={account.id}>
            <button type="button" className="auth-account" onClick={() => void choose(account)} disabled={busy !== undefined}
              aria-label={`Entrar como ${account.displayName}`}>
              <Avatar name={account.displayName} src={account.avatar} seed={account.id} size={40} />
              <span className="auth-account-text">
                <strong>{account.displayName}</strong>
                <span>{account.username}</span>
              </span>
              {busy === account.id ? <span className="auth-account-busy">Entrando</span> : <ChevronRight size={18} aria-hidden="true" />}
            </button>
            <button type="button" className="auth-account-forget" aria-label={`Remover ${account.displayName} deste computador`}
              title="Remover deste computador" onClick={() => void forgetSaved(account.id)} disabled={busy !== undefined}>
              <X size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="auth-links">
        <button type="button" onClick={onOther}><UserRound size={15} aria-hidden="true" /> Entrar com outra conta</button>
        <button type="button" onClick={onSignup}><Plus size={15} aria-hidden="true" /> Criar nova conta</button>
      </div>
    </>
  );
}

function LoginStep({ google, onDone, onAccounts, onSignup, onRecover }: {
  google: ReactNode; onDone: (account: User) => void; onAccounts?: () => void; onSignup: () => void; onRecover: () => void;
}) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const validate = () => {
    const errors: FieldErrors = {};
    if (!username.trim()) errors.username = 'Informe seu e-mail.';
    if (!password) errors.password = 'Informe sua senha.';
    return errors;
  };
  return (
    <>
      {onAccounts && <button type="button" className="auth-back" onClick={onAccounts}><ArrowLeft size={16} aria-hidden="true" /> Contas salvas</button>}
      <Heading title="Entrar no NexoOS" />
      {google}
      <AuthForm submitLabel="Entrar" pendingLabel="Entrando" successLabel="Tudo certo" opensApp
        fallbackError="E-mail ou senha incorretos." fields={['username', 'password']} validate={validate}
        submit={() => login({ username: username.trim(), password, remember })} onDone={onDone}>
        {errors => (
          <>
            <AuthField label="E-mail ou usuário" name="username" value={username} onChange={setUsername} error={errors.username}
              autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
            <AuthField label="Senha" type="password" name="password" value={password} onChange={setPassword} error={errors.password}
              autoComplete="current-password" />
            <Remember checked={remember} onChange={setRemember} />
          </>
        )}
      </AuthForm>
      <div className="auth-links">
        <button type="button" onClick={onRecover}>Esqueci minha senha</button>
        <button type="button" onClick={onSignup}>Criar conta</button>
      </div>
    </>
  );
}

function SignupStep({ google, hasAccounts, onLogin, onDone }: {
  google: ReactNode; hasAccounts: boolean; onLogin: () => void; onDone: (account: NewAccount) => void;
}) {
  const { setup } = useAuth();
  const desktop = useDesktopActions();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [remember, setRemember] = useState(true);
  const validate = () => {
    const errors = passwordErrors(password, confirmation);
    if (displayName.trim().length < 2) errors.displayName = 'Dê um nome à conta, com pelo menos 2 letras.';
    if (!isEmail(email)) errors.username = 'Informe um e-mail válido, como nome@exemplo.com.';
    return errors;
  };
  return (
    <>
      <Heading title={hasAccounts ? 'Nova conta' : 'Criar sua conta'}>
        {hasAccounts ? 'Cada conta tem as próprias tarefas, notas e projetos.' : 'Tarefas, notas e código no mesmo lugar.'}
      </Heading>
      {google}
      <AuthForm submitLabel="Criar conta" pendingLabel="Criando conta" successLabel="Conta criada" opensApp
        fallbackError="Não foi possível criar a conta. Tente novamente." fields={['username', 'displayName', 'password']} validate={validate}
        submit={() => setup({ username: email.trim().toLowerCase(), displayName: displayName.trim(), password, remember })} onDone={onDone}>
        {errors => (
          <>
            <AuthField label="Nome da conta" name="name" value={displayName} onChange={setDisplayName} error={errors.displayName}
              hint="Seu nome ou um apelido, como Pessoal ou Trabalho." autoComplete="name" autoFocus />
            <AuthField label="E-mail" type="email" name="email" value={email} onChange={setEmail} error={errors.username}
              hint="Recebe o código para redefinir a senha." autoComplete="username" autoCapitalize="none" spellCheck={false} />
            <NewPasswordFields {...{ password, setPassword, confirmation, setConfirmation, errors }} />
            <Remember checked={remember} onChange={setRemember} />
          </>
        )}
      </AuthForm>
      <div className="auth-links">
        <button type="button" onClick={onLogin}>Já tenho uma conta</button>
        {/* Na primeira abertura, os dados podem vir de um backup de outro computador. */}
        {desktop && !hasAccounts && <button type="button" onClick={desktop.restoreBackup}><Upload size={15} aria-hidden="true" /> Restaurar um backup</button>}
      </div>
    </>
  );
}

function NewPasswordFields({ password, setPassword, confirmation, setConfirmation, errors }: {
  password: string; setPassword: (value: string) => void; confirmation: string; setConfirmation: (value: string) => void; errors: FieldErrors;
}) {
  return (
    <div className="auth-pair">
      <AuthField label="Senha" type="password" name="new-password" value={password} onChange={setPassword} error={errors.password}
        hint="Mínimo de 8 caracteres." autoComplete="new-password" />
      <AuthField label="Confirmar senha" type="password" name="confirm-password" value={confirmation} onChange={setConfirmation}
        error={errors.confirmation} autoComplete="new-password" />
    </div>
  );
}

/** Redefinição pelo e-mail: pede o código, confere os 5 dígitos e só então aceita a nova senha. */
function ForgotStep({ onBack, onRecoveryCode, onDone }: { onBack: () => void; onRecoveryCode: () => void; onDone: (account: User) => void }) {
  const { sendResetCode, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [remember, setRemember] = useState(true);
  const [wait, setWait] = useState(0);
  const [resendError, setResendError] = useState<string>();

  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(value => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const resend = async () => {
    setResendError(undefined);
    try {
      await sendResetCode(sentTo!);
      setWait(60);
      setCode('');
    } catch (failure) {
      setResendError((failure as { message?: string })?.message ?? 'Não foi possível reenviar o código.');
    }
  };

  if (!sentTo) {
    return (
      <>
        <button type="button" className="auth-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Voltar para o acesso</button>
        <Heading title="Redefinir a senha">Enviamos um código de 5 dígitos para o e-mail da conta.</Heading>
        <AuthForm key="email" submitLabel="Enviar código" pendingLabel="Enviando" successLabel="Código enviado"
          fallbackError="Não foi possível enviar o código. Tente novamente." fields={['email']}
          validate={(): FieldErrors => (isEmail(email) ? {} : { email: 'Informe o e-mail da conta.' })}
          submit={() => sendResetCode(email.trim().toLowerCase())}
          onDone={() => { setSentTo(email.trim().toLowerCase()); setWait(60); }}>
          {errors => (
            <AuthField label="E-mail da conta" type="email" name="email" value={email} onChange={setEmail} error={errors.email}
              autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
          )}
        </AuthForm>
        <div className="auth-links"><button type="button" onClick={onRecoveryCode}>Usar o código de recuperação</button></div>
      </>
    );
  }

  const validate = () => {
    const errors = passwordErrors(password, confirmation);
    if (code.length !== 5) errors.code = 'Digite os 5 dígitos do código.';
    return errors;
  };
  return (
    <>
      <button type="button" className="auth-back" onClick={() => setSentTo(undefined)}><ArrowLeft size={16} aria-hidden="true" /> Trocar e-mail</button>
      <Heading title="Confira seu e-mail">Se houver uma conta com <strong>{sentTo}</strong>, o código chegou. Ele vale por 15 minutos.</Heading>
      <AuthForm key={`code:${sentTo}`} submitLabel="Redefinir senha" pendingLabel="Conferindo" successLabel="Senha trocada" opensApp
        fallbackError="Não foi possível redefinir a senha." fields={['code', 'password']} validate={validate}
        submit={() => resetPassword({ email: sentTo, code, password, remember })} onDone={onDone}>
        {errors => (
          <>
            <CodeInput value={code} onChange={setCode} error={errors.code} autoFocus />
            <NewPasswordFields {...{ password, setPassword, confirmation, setConfirmation, errors }} />
            <Remember checked={remember} onChange={setRemember} />
          </>
        )}
      </AuthForm>
      {resendError && <div className="auth-error" role="alert"><span>{resendError}</span></div>}
      <div className="auth-links">
        <button type="button" onClick={() => void resend()} disabled={wait > 0}>
          {wait > 0 ? `Reenviar em ${wait} s` : 'Reenviar código'}
        </button>
        <button type="button" onClick={onRecoveryCode}>Usar o código de recuperação</button>
      </div>
    </>
  );
}

function RecoverStep({ onBack, onDone }: { onBack: () => void; onDone: (account: NewAccount) => void }) {
  const { recover } = useAuth();
  const [username, setUsername] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const validate = () => {
    const errors = passwordErrors(password, confirmation);
    if (!username.trim()) errors.username = 'Informe seu e-mail.';
    if (!recoveryCode.trim()) errors.recoveryCode = 'Informe o código de recuperação.';
    return errors;
  };
  return (
    <>
      <button type="button" className="auth-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Voltar</button>
      <Heading title="Criar uma nova senha">Use o código de recuperação que você guardou.</Heading>
      <AuthForm submitLabel="Trocar senha" pendingLabel="Trocando senha" successLabel="Senha trocada"
        fallbackError="Não foi possível trocar a senha. Tente novamente." fields={['username', 'recoveryCode', 'password']} validate={validate}
        submit={() => recover({ username: username.trim(), recoveryCode: recoveryCode.trim(), password })} onDone={onDone}>
        {errors => (
          <>
            <AuthField label="E-mail ou usuário" name="username" value={username} onChange={setUsername} error={errors.username}
              autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
            <AuthField label="Código de recuperação" name="recovery-code" value={recoveryCode} onChange={setRecoveryCode} error={errors.recoveryCode}
              placeholder="XXXXX-XXXXX-XXXXX-XXXXX" inputClassName="font-mono uppercase" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
            <NewPasswordFields {...{ password, setPassword, confirmation, setConfirmation, errors }} />
          </>
        )}
      </AuthForm>
    </>
  );
}

function CodeStep({ code, recovered, onEnter }: { code: string; recovered: boolean; onEnter: () => void }) {
  const [kept, setKept] = useState(false);
  return (
    <>
      <Heading title={recovered ? 'Senha trocada' : 'Conta criada'}>
        Guarde este código. Sem e-mail configurado, ele é o único jeito de voltar à conta se você esquecer a senha.
        {recovered && ' O código anterior deixou de valer.'}
      </Heading>
      <RecoveryCode code={code} kept={kept} onKeptChange={setKept} />
      <GlassActionButton size="lg" material="tinted" className="auth-submit" disabled={!kept}
        pendingLabel="Abrindo" successLabel="Tudo certo" onAction={() => {}} sweep={{ change: onEnter }}>
        Abrir o NexoOS
      </GlassActionButton>
    </>
  );
}
