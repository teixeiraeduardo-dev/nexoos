import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field';
import { GlassInput, GlassInputError } from '../../components/liquid-glass/glass-input';

interface AuthFieldProps extends Omit<ComponentProps<typeof GlassInput>, 'onValueChange' | 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}

export function AuthField({ label, value, onChange, error, hint, type = 'text', ...input }: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const secret = type === 'password';
  return (
    <Field invalid={Boolean(error)} className="auth-field">
      <FieldLabel>{label}</FieldLabel>
      <GlassInput {...input} size="lg" className="w-full!" value={value} onValueChange={next => onChange(next)}
        type={secret && revealed ? 'text' : type} clearable={!secret} clearLabel={`Limpar ${label.toLowerCase()}`}
        end={secret ? (
          <button type="button" className="auth-reveal" aria-label={revealed ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={revealed} onClick={() => setRevealed(!revealed)}>
            {revealed ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        ) : undefined} />
      {hint && !error && <FieldDescription className="auth-hint">{hint}</FieldDescription>}
      {error && <GlassInputError match hideAfter={0}>{error}</GlassInputError>}
    </Field>
  );
}
