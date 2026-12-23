import { hasSoftwareGraphics } from './graphics';
import { readPreference, savePreference } from './preferences';

const intensityKey = 'nexoos:field-intensity';
const motionKey = 'nexoos:field-motion';

export interface Appearance {
  /** Força das correntes ao fundo, de 0 (desligadas) a 100. */
  intensity: number;
  motion: boolean;
}

function readAppearance(): Appearance {
  const saved = readPreference(intensityKey);
  const intensity = saved === null ? NaN : Number(saved);
  return {
    intensity: Number.isFinite(intensity) ? Math.min(100, Math.max(0, intensity)) : 60,
    motion: readPreference(motionKey) !== 'off',
  };
}

function apply({ intensity, motion }: Appearance) {
  const root = document.documentElement;
  root.style.setProperty('--field-intensity', String(intensity / 100));
  root.dataset.fieldMotion = motion && !hasSoftwareGraphics() ? 'on' : 'off';
}

/** Aplica e guarda neste computador (a conta conectada também guarda no servidor). */
export function applyAppearance(appearance: Appearance) {
  apply(appearance);
  savePreference(intensityKey, String(appearance.intensity));
  savePreference(motionKey, appearance.motion ? 'on' : 'off');
}

/** Aplica as escolhas salvas antes da primeira pintura. */
export function restoreAppearance() { apply(readAppearance()); }
