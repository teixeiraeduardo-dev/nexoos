import { SlidersHorizontal } from 'lucide-react';
import { RangeSlider } from '../liquid-glass/controls/RangeSlider';
import { Switch } from '../liquid-glass/controls/Switch';
import { GlassPopover, GlassPopoverContent, GlassPopoverTitle, GlassPopoverTrigger } from '../liquid-glass/glass-popover';
import { useAccountPreferences } from '../../lib/useAccountPreferences';
import { brand } from '../ui/Logo';

/** Ajustes do fundo. Valem na hora e ficam guardados na conta. */
export function AppearancePopover() {
  const [preferences, save] = useAccountPreferences();
  const { intensity, motion } = preferences.background;
  const update = (change: Partial<typeof preferences.background>) =>
    void save({ background: { ...preferences.background, ...change } }).catch(() => undefined);
  return (
    <GlassPopover>
      <GlassPopoverTrigger data-glass-fill="" className="deck-appearance" aria-label="Aparência">
        <SlidersHorizontal size={17} aria-hidden="true" />
      </GlassPopoverTrigger>
      <GlassPopoverContent over="edge" side="bottom" align="end">
        <GlassPopoverTitle>Fundo</GlassPopoverTitle>
        <RangeSlider label="Intensidade" showValue size="sm" min={0} max={100} step={5} value={intensity}
          onChange={value => update({ intensity: value })} color={brand.life} startIcon="none" endIcon="none" />
        <Switch size="sm" label="Movimento" color={brand.life} checked={motion} onChange={on => update({ motion: on })} />
      </GlassPopoverContent>
    </GlassPopover>
  );
}
