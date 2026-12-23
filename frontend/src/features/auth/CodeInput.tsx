import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  label?: string;
  error?: string;
  autoFocus?: boolean;
}

/** Código de 5 dígitos em casas separadas: avança sozinho, aceita colar o código inteiro e volta com Backspace. */
export function CodeInput({ value, onChange, length = 5, label = 'Código de verificação', error, autoFocus }: CodeInputProps) {
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');
  const focus = (index: number) => boxes.current[Math.max(0, Math.min(length - 1, index))]?.focus();

  const set = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join('').slice(0, length));
  };

  const type = (index: number, raw: string) => {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return set(index, '');
    if (typed.length > 1) {
      // Colado ou preenchido pelo sistema: distribui a partir desta casa.
      const next = (digits.slice(0, index).join('') + typed).slice(0, length);
      onChange(next);
      focus(next.length);
      return;
    }
    set(index, typed);
    focus(index + 1);
  };

  const key = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      set(index - 1, '');
      focus(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(index + 1);
    }
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focus(pasted.length);
  };

  return (
    <fieldset className="auth-code" data-invalid={Boolean(error) || undefined}>
      <legend>{label}</legend>
      <div className="auth-code-boxes">
        {digits.map((digit, index) => (
          <input key={index} ref={element => { boxes.current[index] = element; }} value={digit}
            inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'} maxLength={length}
            aria-label={`Dígito ${index + 1} de ${length}`} aria-invalid={Boolean(error) || undefined}
            autoFocus={autoFocus && index === 0}
            onChange={event => type(index, event.target.value)} onKeyDown={event => key(index, event)}
            onPaste={paste} onFocus={event => event.target.select()} />
        ))}
      </div>
      {error && <p className="auth-code-error" role="alert">{error}</p>}
    </fieldset>
  );
}
