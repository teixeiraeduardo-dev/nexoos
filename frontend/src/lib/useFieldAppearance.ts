import { useSyncExternalStore } from 'react';

/* Leem o que `lib/appearance` escreve no <html>, que vale também na entrada, antes de qualquer conta. */
const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ['style', 'data-field-motion'] });
  return () => observer.disconnect();
};
const isMoving = () => document.documentElement.dataset.fieldMotion !== 'off';
const intensity = () => Number(document.documentElement.style.getPropertyValue('--field-intensity') || 0.6);

/** Falso quando o movimento dos fundos está desligado em Aparência. */
export const useFieldMotion = () => useSyncExternalStore(subscribe, isMoving);
/** Força dos fundos escolhida em Aparência, de 0 a 1. O padrão é 0,6. */
export const useFieldIntensity = () => useSyncExternalStore(subscribe, intensity);
