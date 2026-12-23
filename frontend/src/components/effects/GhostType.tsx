import { useEffect, useRef, useState, type ElementType } from 'react';
import './ghost-type.css';

/** Passos do roteiro: digitar, sugerir um trecho em cinza (aceito ou recusado) e pausar. */
export type GhostStep =
  | { type: 'type'; text: string }
  | { type: 'ghost'; text: string; accept: boolean }
  | { type: 'pause'; ms: number };

interface GhostTypeProps {
  script: GhostStep[];
  /** Milissegundos por caractere digitado. */
  speed?: number;
  as?: ElementType;
  className?: string;
  /** Segura o começo enquanto o título ainda não pode ser visto. */
  waiting?: boolean;
  /** Recomeça ao clicar no título. */
  replayOnClick?: boolean;
}

interface Frame { solid: string; ghost: string; accepted: string; rejecting: boolean }

/** Texto que o roteiro produz no fim: os trechos digitados e as sugestões aceitas. */
export function finalText(script: GhostStep[]) {
  return script.map(step => (step.type === 'type' || (step.type === 'ghost' && step.accept) ? step.text : '')).join('');
}

const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = window.setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { window.clearTimeout(timer); reject(new DOMException('aborted', 'AbortError')); }, { once: true });
});

/**
 * Título que se escreve sozinho com completações "fantasma", como um assistente de código:
 * a sugestão aparece em cinza, com a dica Tab, e é aceita ou recusada e reescrita.
 * Leitores de tela recebem só o texto final; com movimento reduzido, ele aparece pronto.
 */
export function GhostType({ script, speed = 46, as: Tag = 'h1', className = '', waiting = false, replayOnClick = true }: GhostTypeProps) {
  const done = finalText(script);
  const [frame, setFrame] = useState<Frame>({ solid: '', ghost: '', accepted: '', rejecting: false });
  const [finished, setFinished] = useState(false);
  const [run, setRun] = useState(0);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFrame({ solid: done, ghost: '', accepted: '', rejecting: false });
      setFinished(true);
      return;
    }
    if (waiting) return;
    const abort = new AbortController();
    controller.current = abort;
    const { signal } = abort;
    let solid = '';
    setFinished(false);
    const show = (change: Partial<Frame>) => setFrame(current => ({ ...current, ...change }));
    (async () => {
      show({ solid: '', ghost: '', accepted: '', rejecting: false });
      await wait(450, signal);
      for (const step of script) {
        if (step.type === 'pause') { await wait(step.ms, signal); continue; }
        if (step.type === 'type') {
          for (const char of step.text) {
            solid += char;
            show({ solid });
            // Pequena variação no ritmo, como alguém digitando.
            await wait(speed * (0.6 + Math.random() * 0.9) + (char === ' ' ? 30 : 0), signal);
          }
          continue;
        }
        show({ ghost: step.text });
        await wait(820, signal);
        if (step.accept) {
          show({ ghost: '', accepted: step.text });
          await wait(360, signal);
          solid += step.text;
          show({ solid, accepted: '' });
          await wait(260, signal);
        } else {
          show({ rejecting: true });
          await wait(320, signal);
          show({ ghost: '', rejecting: false });
          await wait(220, signal);
        }
      }
      setFinished(true);
    })().catch(error => { if ((error as DOMException)?.name !== 'AbortError') throw error; });
    return () => abort.abort();
  }, [script, speed, run, done, waiting]);

  return (
    <Tag className={`ghost-type ${className}`} data-finished={finished}
      onClick={replayOnClick && finished ? () => setRun(value => value + 1) : undefined}>
      <span className="sr-only">{done}</span>
      <span className="ghost-type-visual" aria-hidden="true">
        <span className="ghost-type-line">
          {frame.solid}
          {frame.accepted && <span className="ghost-type-accepted">{frame.accepted}</span>}
          <span className="ghost-type-caret" />
          {frame.ghost && (
            <span className="ghost-type-ghost" data-rejecting={frame.rejecting}>
              {frame.ghost}<kbd className="ghost-type-hint">Tab</kbd>
            </span>
          )}
        </span>
        {/* Reserva a largura final para o título não pular enquanto é escrito. */}
        <span className="ghost-type-reserve">{done}</span>
      </span>
    </Tag>
  );
}
