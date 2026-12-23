import { useLayoutEffect, useRef } from 'react';
import { GlassSelect } from '../liquid-glass/glass-select';

export interface SelectOption<T extends string = string> { value: T; label: string; disabled?: boolean }

interface SelectFieldProps<T extends string> {
  label: string;
  /** Esconde o rótulo na tela; leitores de tela continuam a anunciá-lo. Para filtros em linha. */
  hideLabel?: boolean;
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

/* O GlassSelect usa null para "sem escolha"; aqui a opção vazia é uma escolha válida ("Nenhum", "Todos"). */
const none = '__none__';

export function SelectField<T extends string>({ label, hideLabel, options, value, onChange, disabled, className = '' }: SelectFieldProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  // O kit pinta o vidro com a cor do próprio controle quando ele traz data-glass-fill, mas o GlassSelect não repassa o atributo.
  useLayoutEffect(() => { root.current?.querySelector('[data-glass-host]')?.setAttribute('data-glass-fill', ''); }, []);
  return (
    <div ref={root} className="nexoos-select-root">
    <GlassSelect label={label} disabled={disabled} value={value || none}
      className={`nexoos-select ${hideLabel ? 'nexoos-select-inline' : ''} ${className}`}
      options={options.map(option => ({ ...option, value: option.value || none }))}
      onValueChange={next => { if (next !== null) onChange((next === none ? '' : next) as T); }} />
    </div>
  );
}
