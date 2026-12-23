import type { KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { GlassInput } from '../liquid-glass/glass-input';

interface SearchFieldProps {
  /** Nome do campo para leitores de tela. */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/** Busca dentro de uma lista. A busca global é o GlobalSearchModal. */
export function SearchField({ label, placeholder, value, onChange, onKeyDown }: SearchFieldProps) {
  return (
    <GlassInput type="search" size="md" aria-label={label} placeholder={placeholder} value={value} onValueChange={onChange}
      onKeyDown={onKeyDown} clearLabel="Limpar busca" className="nexoos-search w-full!" start={<Search size={16} aria-hidden="true" />} />
  );
}
