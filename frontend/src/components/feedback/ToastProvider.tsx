import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { toast } from '@ui-sdk/react/toast';
import { GlassToaster } from '../liquid-glass/glass-toast';
import './feedback.css';

type ToastKind = 'success' | 'error' | 'info' | 'warning';
export interface ToastAction { label: string; onClick: () => void }
export interface ToastOptions { action?: ToastAction; duration?: number }
type Text<T> = string | ((value: T) => string);
export interface ToastApi {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
  promise: <T>(promise: Promise<T>, messages: { loading: string; success: Text<T>; error: Text<unknown> }) => Promise<T>;
}

const publish = (kind: ToastKind) => (message: string, { action, duration }: ToastOptions = {}) => {
  // A conta pode desligar os avisos de confirmação; erros e alertas sempre aparecem.
  if ((kind === 'success' || kind === 'info') && !action && document.documentElement.dataset.toasts === 'off') return;
  toast[kind](message, {
    duration: duration ?? (kind === 'error' ? 6000 : 4000),
    action: action && { label: action.label, onAction: action.onClick },
  });
};

const api: ToastApi = {
  success: publish('success'),
  error: publish('error'),
  info: publish('info'),
  warning: publish('warning'),
  promise: async (promise, messages) => {
    const id = toast.loading(messages.loading);
    try {
      const value = await promise;
      toast.success(typeof messages.success === 'function' ? messages.success(value) : messages.success, { id, duration: 4000 });
      return value;
    } catch (error) {
      toast.error(typeof messages.error === 'function' ? messages.error(error) : messages.error, { id, duration: 6000 });
      throw error;
    }
  },
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const report = (event: Event) => {
      const message = (event as CustomEvent<unknown>).detail;
      api.error(typeof message === 'string' ? message : 'Não foi possível concluir a operação. Tente novamente.', {
        action: { label: 'Recarregar tela', onClick: () => window.dispatchEvent(new Event('nexoos:retry')) },
      });
    };
    window.addEventListener('nexoos:error', report);
    return () => window.removeEventListener('nexoos:error', report);
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <GlassToaster side="bottom" align="end" gather={false} aria-label="Notificações"
        title="Notificações" labels={{ less: 'Mostrar menos', clear: 'Limpar tudo' }} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast deve ser usado dentro de ToastProvider.');
  return value;
}
