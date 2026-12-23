import { GlassDateReel } from '../liquid-glass/glass-date-reel';
import { Switch } from '../liquid-glass/controls/Switch';
import { localDate } from '../../lib/date';

interface DateFieldProps {
  label: string;
  /** Data no formato AAAA-MM-DD, ou vazio quando não há data. */
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  min?: string;
  max?: string;
}

/** Data em carretéis. Quando é opcional, um interruptor decide se o registro tem data. */
export function DateField({ label, value, onChange, required, min, max }: DateFieldProps) {
  return (
    <div className="nexoos-date" role="group" aria-label={label}>
      {required
        ? <span className="nexoos-date-label">{label}</span>
        : <Switch size="sm" color="#51DFB3" label={label} checked={Boolean(value)} onChange={on => onChange(on ? localDate() : '')} />}
      {value && <GlassDateReel mode="date" aria-label={label} locale="pt-BR" value={value} min={min} max={max}
        onValueChange={next => { if (next) onChange(next); }} />}
    </div>
  );
}
