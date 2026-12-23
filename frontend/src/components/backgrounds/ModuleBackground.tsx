import { useEffect, useState } from 'react';
import { useFieldIntensity, useFieldMotion } from '../../lib/useFieldAppearance';
import { brand } from '../ui/Logo';
import { Matrix } from '../ui/matrix';
import { VoxelArc } from './VoxelArc';
import './backgrounds.css';

export type ModuleId = 'life' | 'brain' | 'dev';

/**
 * Fundo de cada módulo: Voxel Arc no LifeOS (verde) e no Second Brain (roxo), Matrix no DevPilot.
 * Só o fundo ativo é desenhado; o anterior continua montado durante a troca e depois é desmontado.
 */
export function ModuleBackground({ module }: { module: ModuleId }) {
  const [mounted, setMounted] = useState<ModuleId[]>([module]);
  const moving = useFieldMotion();
  const intensity = useFieldIntensity();

  useEffect(() => {
    setMounted(current => (current.includes(module) ? current : [...current, module]));
    const timer = window.setTimeout(() => setMounted([module]), 800);
    return () => window.clearTimeout(timer);
  }, [module]);

  return (
    <div className="module-bg" aria-hidden="true">
      {mounted.includes('life') && (
        <div className="bg-slot" data-active={module === 'life'}><VoxelArc color={brand.life} deepColor="#0d2a2a" glowColor="#7ff0cc"
          backgroundColor={brand.dark} waveHeight={0.9} curvature={1} speed={0.8} /></div>
      )}
      {mounted.includes('brain') && (
        <div className="bg-slot" data-active={module === 'brain'}><VoxelArc color={brand.brain} deepColor="#1d1236" glowColor="#c99bff"
          backgroundColor={brand.dark} waveHeight={0.75} curvature={1.15} speed={0.6} horizon={0.58} /></div>
      )}
      {mounted.includes('dev') && (
        <div className="bg-slot" data-bright data-active={module === 'dev'}><Matrix className="h-full" color="#3f0469" glow={0.8} glyphs="01"
          headColor="#f0f9ff" shuffle={0.8} size={14} trail={0.7} intensity={intensity / 0.6} paused={!moving} /></div>
      )}
    </div>
  );
}
