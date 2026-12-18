import { InputHTMLAttributes, forwardRef, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({
    label, error, helperText, id, className = '', 'aria-describedby': describedBy,
    'aria-invalid': invalid, ...props
  }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const message = error || helperText;
    const messageId = message ? `${inputId}-description` : undefined;

    return (
      <div className="nexoos-field">
        {label && <label htmlFor={inputId}>{label}</label>}
        <input
          {...props}
          data-glass={props.type === 'search' ? 'soft' : undefined}
          id={inputId}
          ref={ref}
          className={`${props.type === 'search' ? 'lg lg--pill ' : ''}nexoos-input ${className}`}
          aria-invalid={error ? true : invalid}
          aria-describedby={[describedBy, messageId].filter(Boolean).join(' ') || undefined}
        />
        {message && <span id={messageId} data-error={Boolean(error)}>{message}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
