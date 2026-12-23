import { useEffect, useRef, useState } from 'react';
import { Logo, LogoSymbol } from '../ui/Logo';
import { LoaderPhrase, loaderText } from './LoaderPhrase';
import './preloader.css';

export const preloaderStyles = ['words', 'assemble', 'counter', 'bars', 'orbit', 'curtain'] as const;
export type PreloaderStyle = typeof preloaderStyles[number];

export const preloaderLabels: Record<PreloaderStyle, string> = {
  words: 'Palavra que gira',
  assemble: 'Montagem do N',
  counter: 'Contador',
  bars: 'Barras',
  orbit: 'Órbita',
  curtain: 'Cortina',
};

/**
 * Tempos da abertura, em ms desde que ela aparece. `settled`: a última palavra assentou.
 * `least`: mínimo na tela, mesmo com o app já pronto.
 */
const timing = {
  words: { settled: 2150, least: 2600 },
  /** No aplicativo Windows, a janela de abertura já girou as outras palavras. */
  lastWord: { settled: 350, least: 1100 },
  /** Movimento reduzido: a frase aparece pronta. */
  still: { settled: 0, least: 1100 },
  /** Os desenhos ficam o bastante para não piscar. */
  drawing: { settled: 0, least: 900 },
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface PreloaderProps {
  variant?: PreloaderStyle;
  /** O app está pronto. O carregamento cumpre o tempo mínimo, completa a animação, sai de cena e chama `onExited`. */
  done?: boolean;
  /** Chamado quando as palavras assentam: antes disso, montar uma tela pesada travaria o giro. */
  onSettled?: () => void;
  /** Chamado quando o carregamento começa a sair e o app aparece atrás dele. */
  onLeaving?: () => void;
  onExited?: () => void;
  label?: string;
  /** Mostra só o desenho, sem ocupar a tela (pré-visualização nas preferências). */
  preview?: boolean;
}

/**
 * Tela de carregamento. O padrão é a frase com a palavra que gira; os outros cinco estilos usam o N da marca
 * e as cores dos módulos. `data-glass-skip` impede que o vidro dos campos atrás dela a reflita.
 */
export function Preloader({ variant = 'words', done = false, onSettled, onLeaving, onExited, label = loaderText.note, preview = false }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [shownAt] = useState(() => performance.now());
  const listeners = useRef({ onSettled, onLeaving, onExited });
  listeners.current = { onSettled, onLeaving, onExited };
  const words = variant === 'words';
  const continued = !preview && Boolean(window.nexoDesktop);
  const [{ settled, least }] = useState(() => (!words ? timing.drawing : reducedMotion() ? timing.still : continued ? timing.lastWord : timing.words));

  useEffect(() => {
    if (preview) return;
    const timer = window.setTimeout(() => listeners.current.onSettled?.(), Math.max(0, shownAt + settled - performance.now()));
    return () => window.clearTimeout(timer);
  }, [preview, settled, shownAt]);

  useEffect(() => {
    if (!done || preview) return;
    const timer = window.setTimeout(() => setReady(true), Math.max(0, shownAt + least - performance.now()));
    return () => window.clearTimeout(timer);
  }, [done, preview, least, shownAt]);

  // Progresso estimado: avança rápido no começo, desacelera e só chega a 100 quando termina de verdade.
  useEffect(() => {
    if (variant !== 'counter') return;
    if (ready) { setProgress(100); return; }
    const timer = window.setInterval(() => setProgress(value => value + Math.max(0.4, (92 - value) * 0.06)), 60);
    return () => window.clearInterval(timer);
  }, [ready, variant]);

  useEffect(() => {
    if (!ready) return;
    const still = reducedMotion();
    // Os desenhos ainda completam a animação antes de sair.
    const hold = still || words ? 0 : 280;
    const out = window.setTimeout(() => { setLeaving(true); listeners.current.onLeaving?.(); }, hold);
    const end = window.setTimeout(() => listeners.current.onExited?.(), still ? 0 : hold + 620);
    return () => { window.clearTimeout(out); window.clearTimeout(end); };
  }, [ready, words]);

  const value = Math.min(100, Math.round(progress));
  return (
    <div className="preloader" data-variant={variant} data-leaving={leaving} data-preview={preview} data-glass-skip=""
      role={preview ? undefined : 'status'} aria-live="polite" aria-label={preview ? undefined : label} aria-hidden={preview || undefined}>
      {words && <LoaderPhrase continued={continued} />}
      {variant === 'curtain' && <><span className="preloader-curtain" data-side="top" /><span className="preloader-curtain" data-side="bottom" /></>}
      {!words && <div className="preloader-stage" aria-hidden="true">
        {variant === 'assemble' && (
          <svg className="preloader-mark" viewBox="-14 -14 368 292"><LogoSymbol /></svg>
        )}
        {variant === 'counter' && (
          <div className="preloader-counter">
            <Logo variant="compact" width={44} height={44} decorative />
            <output>{value}<small>%</small></output>
            <span className="preloader-track"><span style={{ transform: `scaleX(${value / 100})` }} /></span>
          </div>
        )}
        {variant === 'bars' && (
          <div className="preloader-bars">
            <span data-part="life" /><span data-part="dev" /><span data-part="brain" />
          </div>
        )}
        {variant === 'orbit' && (
          <div className="preloader-orbit">
            <Logo variant="compact" width={56} height={56} decorative />
            <span data-part="life" /><span data-part="dev" /><span data-part="brain" />
          </div>
        )}
        {variant === 'curtain' && (
          <svg className="preloader-mark preloader-mark-curtain" viewBox="-14 -14 368 292"><LogoSymbol /></svg>
        )}
      </div>}
      {!preview && !words && <p className="preloader-label">{label}</p>}
    </div>
  );
}
