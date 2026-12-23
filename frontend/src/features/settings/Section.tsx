import { useState, type ReactNode } from 'react';
import { useToast } from '../../components/feedback/ToastProvider';

/** Bloco de uma aba: título, explicação curta e os controles. */
export function Section({ title, description, children, tone }: { title: string; description?: ReactNode; children: ReactNode; tone?: 'danger' }) {
  return (
    <section className="settings-section" data-tone={tone}>
      <header>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className="settings-section-body">{children}</div>
    </section>
  );
}

export function errorMessage(failure: unknown, fallback: string) {
  const error = failure as { message?: string; validationErrors?: Record<string, string> } | undefined;
  return Object.values(error?.validationErrors ?? {})[0] ?? error?.message ?? fallback;
}

/** Executa uma ação da tela com estado de envio, erro no lugar e aviso de sucesso. */
export function useAction() {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const run = async <T,>(action: () => Promise<T>, success?: string, fallback = 'Não foi possível salvar. Tente novamente.'): Promise<{ ok: boolean; value?: T }> => {
    setPending(true);
    setError(undefined);
    try {
      const result = await action();
      if (success) toast.success(success);
      return { ok: true, value: result };
    } catch (failure) {
      setError(errorMessage(failure, fallback));
      return { ok: false };
    } finally {
      setPending(false);
    }
  };
  return { pending, error, setError, run };
}

export function FormError({ message }: { message?: string }) {
  return message ? <p className="settings-error" role="alert">{message}</p> : null;
}
