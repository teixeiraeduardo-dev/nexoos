import { useRef, useState, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { GlassActionButton } from '../../components/liquid-glass/glass-action-button';
import { readFailure, type FieldErrors } from './validation';

/** A onda que leva do acesso ao app usa as cores dos três módulos. */
const sweepColors = ['#AE68FF', '#6082FF', '#51DFB3', '#F7F9FF'];

interface AuthFormProps<T> {
  submitLabel: string;
  pendingLabel: string;
  successLabel: string;
  fallbackError: string;
  /** Campos que o servidor pode recusar e que têm lugar próprio no formulário. */
  fields?: string[];
  /** Erros encontrados antes do envio. `form` é a mensagem geral. */
  validate: () => FieldErrors;
  submit: () => Promise<T>;
  /** O envio abre o app: a tela muda atrás de uma onda. Sem isso, `onDone` corre logo após o sucesso. */
  opensApp?: boolean;
  onDone: (result: T) => void;
  children: (errors: FieldErrors) => ReactNode;
}

/** Formulário de acesso: valida, envia uma única vez e mostra carregamento, erro e sucesso no próprio botão. */
export function AuthForm<T>({
  submitLabel, pendingLabel, successLabel, fallbackError, fields = [], validate, submit, opensApp, onDone, children,
}: AuthFormProps<T>) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const result = useRef<T | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);

  const run = async () => {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      window.requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('input[aria-invalid="true"]')?.focus());
      throw new Error('Dados incompletos');
    }
    try {
      result.current = await submit();
    } catch (failure) {
      const { fields: refused, general } = readFailure(failure, fields, fallbackError);
      setErrors(general ? { ...refused, form: general } : refused);
      throw failure;
    }
    if (!opensApp) window.setTimeout(() => onDone(result.current as T), 700);
  };

  // Com dados incompletos a onda não é preparada: o erro aparece na hora.
  const ready = opensApp && !Object.keys(validate()).length;

  return (
    <form ref={form} className="auth-form" noValidate onSubmit={event => event.preventDefault()}>
      {errors.form && (
        <div className="auth-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{errors.form}</span></div>
      )}
      {children(errors)}
      <GlassActionButton type="submit" size="lg" material="tinted" className="auth-submit"
        pendingLabel={pendingLabel} successLabel={successLabel} onAction={run}
        sweep={ready ? { change: () => onDone(result.current as T), colors: sweepColors } : undefined}>
        {submitLabel}
      </GlassActionButton>
    </form>
  );
}
