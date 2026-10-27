import { InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, id, className = '', style = {}, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{
              fontSize: 'var(--fs-sm)',
              fontWeight: 500,
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>{label}</span>
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          style={{
            height: '38px',
            padding: '0 12px',
            backgroundColor: 'var(--surface)',
            color: 'var(--text)',
            border: error ? '1px solid var(--negative)' : '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--fs-base)',
            fontFamily: 'var(--font-sans)',
            outline: 'none',
            transition: 'border-color var(--transition-fast)',
            boxSizing: 'border-box',
            width: '100%',
            ...style,
          }}
          onFocus={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--border-focus)';
            }
          }}
          onBlur={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--border)';
            }
          }}
          className={`nexoos-input ${className}`}
          {...props}
        />
        {error && (
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--negative)', marginTop: '2px' }}>
            {error}
          </span>
        )}
        {!error && helperText && (
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-faint)', marginTop: '2px' }}>
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
