import { useState } from 'react';
import { RangeSlider } from '../../components/liquid-glass/controls/RangeSlider';
import { Switch } from '../../components/liquid-glass/controls/Switch';
import { Preloader, preloaderLabels, preloaderStyles, type PreloaderStyle } from '../../components/effects/Preloader';
import { SelectField } from '../../components/ui/SelectField';
import { brand } from '../../components/ui/Logo';
import { modules } from '../../components/layout/navigation';
import { readLoaderStyle, saveLoaderStyle } from '../../lib/loaderStyle';
import { useAccountPreferences } from '../../lib/useAccountPreferences';
import type { AccountPreferences } from '../../lib/accountPreferences';
import { FormError, Section, errorMessage } from './Section';

const startOptions = modules.flatMap(module => module.views.map(view => ({ value: view.id as string, label: `${module.label} · ${view.label}` })));
const sidebarOptions = [
  { value: 'remember', label: 'Como deixei da última vez' },
  { value: 'open', label: 'Sempre aberta' },
  { value: 'closed', label: 'Sempre recolhida' },
] as const;

export function PreferenceSettings() {
  const [preferences, update] = useAccountPreferences();
  const [error, setError] = useState<string>();
  const save = (change: Partial<AccountPreferences>) => {
    setError(undefined);
    update(change).catch(failure => setError(errorMessage(failure, 'Não foi possível salvar a preferência.')));
  };

  return (
    <>
      <Section title="Ao entrar" description="Valem para esta conta, em qualquer computador em que ela for restaurada.">
        <div className="settings-pair">
          <SelectField label="Tela inicial" options={startOptions} value={preferences.startTab} onChange={value => save({ startTab: value })} />
          <SelectField label="Barra lateral" options={sidebarOptions} value={preferences.sidebar}
            onChange={value => save({ sidebar: value as AccountPreferences['sidebar'] })} />
        </div>
      </Section>
      <Section title="Fundo animado" description="Voxels no LifeOS e no Second Brain, chuva de código no DevPilot.">
        <RangeSlider label="Intensidade" showValue size="sm" min={0} max={100} step={5} value={preferences.background.intensity}
          onChange={value => save({ background: { ...preferences.background, intensity: value } })} color={brand.life} startIcon="none" endIcon="none" />
        <Switch size="sm" color={brand.life} label="Movimento" checked={preferences.background.motion}
          onChange={on => save({ background: { ...preferences.background, motion: on } })} />
        <p className="settings-note">Com o movimento reduzido do Windows ligado, o fundo fica parado de qualquer jeito. Sem aceleração por placa de vídeo, ele não aparece e o vidro usa um visual mais simples.</p>
      </Section>
      <LoaderSection />
      <FormError message={error} />
    </>
  );
}

/** O estilo da tela de carregamento vale para este computador: ela aparece antes de qualquer conta entrar. */
function LoaderSection() {
  const [style, setStyle] = useState<PreloaderStyle>(readLoaderStyle);
  return (
    <Section title="Tela de carregamento" description="Aparece ao abrir o NexoOS neste computador.">
      <div className="settings-loaders" role="radiogroup" aria-label="Estilo da tela de carregamento">
        {preloaderStyles.map(option => (
          <button key={option} type="button" role="radio" aria-checked={style === option} className="settings-loader"
            onClick={() => { setStyle(option); saveLoaderStyle(option); }}>
            <Preloader variant={option} preview />
            <span>{preloaderLabels[option]}</span>
          </button>
        ))}
      </div>
    </Section>
  );
}
