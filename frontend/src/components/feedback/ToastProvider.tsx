import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { GlassPanel } from '../glass/GlassPanel';
import './feedback.css';

type ToastKind = 'success' | 'error' | 'info' | 'warning';
export interface ToastAction { label: string; onClick: () => void }
export interface ToastOptions { action?: ToastAction; duration?: number }
interface ToastItem { id: number; kind: ToastKind; message: string; action?: ToastAction; duration: number; module: string }
export interface ToastApi {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
  promise: <T>(promise: Promise<T>, messages: { loading: string; success: string | ((value: T) => string); error: string | ((error: unknown) => string) }) => Promise<T>;
}
const ToastContext = createContext<ToastApi | null>(null);
const icons = { success: CheckCircle2, error: AlertCircle, info: Info, warning: TriangleAlert };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());
  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id)); timers.current.delete(id);
    setItems(current => current.filter(item => item.id !== id));
  }, []);
  const publish = useCallback((kind: ToastKind, message: string, options: ToastOptions = {}, id = ++nextId.current) => {
    const duration = options.duration ?? (kind === 'error' ? 6000 : 4000);
    const module = document.querySelector<HTMLElement>('.deck')?.dataset.module ?? 'life';
    setItems(current => [...current.filter(item => item.id !== id), { id, kind, message, action: options.action, duration, module }].slice(-4));
    window.clearTimeout(timers.current.get(id));
    if (duration > 0) timers.current.set(id, window.setTimeout(() => dismiss(id), duration));
  }, [dismiss]);
  const api: ToastApi = {
    success: (message, options) => publish('success', message, options),
    error: (message, options) => publish('error', message, options),
    info: (message, options) => publish('info', message, options),
    warning: (message, options) => publish('warning', message, options),
    promise: async <T,>(promise: Promise<T>, messages: { loading: string; success: string | ((value: T) => string); error: string | ((error: unknown) => string) }) => {
      const id = ++nextId.current; publish('info', messages.loading, { duration: 0 }, id);
      try { const value = await promise; publish('success', typeof messages.success === 'function' ? messages.success(value) : messages.success, {}, id); return value; }
      catch (error) { publish('error', typeof messages.error === 'function' ? messages.error(error) : messages.error, {}, id); throw error; }
    },
  };
  useEffect(() => {
    const report = (event: Event) => {
      const message = (event as CustomEvent<unknown>).detail;
      publish('error', typeof message === 'string' ? message : 'Não foi possível concluir a operação. Tente novamente.', {
        action: { label: 'Recarregar tela', onClick: () => window.dispatchEvent(new Event('nexoos:retry')) },
      });
    };
    window.addEventListener('nexoos:error', report);
    return () => { window.removeEventListener('nexoos:error', report); timers.current.forEach(window.clearTimeout); };
  }, [publish]);
  return <ToastContext.Provider value={api}>{children}<div className="feedback-toasts" aria-label="Notificações">
    {items.map(item => { const Icon = icons[item.kind]; return <GlassPanel key={item.id} className="feedback-toast" data-module={item.module} data-kind={item.kind}
      role={item.kind === 'error' ? 'alert' : 'status'} aria-live={item.kind === 'error' ? 'assertive' : 'polite'}
      onPointerEnter={() => window.clearTimeout(timers.current.get(item.id))}
      onPointerLeave={() => { if (item.duration) timers.current.set(item.id, window.setTimeout(() => dismiss(item.id), item.duration)); }}>
      <Icon size={18} aria-hidden="true" /><p>{item.message}</p>{item.action && <button type="button" className="feedback-toast-action" onClick={() => { item.action?.onClick(); dismiss(item.id); }}>{item.action.label}</button>}
      <button type="button" className="feedback-toast-close" aria-label="Fechar notificação" onClick={() => dismiss(item.id)}><X size={16} /></button>
    </GlassPanel>; })}
  </div></ToastContext.Provider>;
}
export function useToast(): ToastApi { const value = useContext(ToastContext); if (!value) throw new Error('useToast deve ser usado dentro de ToastProvider.'); return value; }
