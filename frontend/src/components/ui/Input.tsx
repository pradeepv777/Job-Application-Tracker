import React, { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, rightElement, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="form-group">
        {label && (
          <div className="form-label-row">
            <label htmlFor={inputId} className="form-label">
              {label}
            </label>
            {rightElement}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`form-input ${error ? 'has-error' : ''} ${className}`}
          {...props}
        />
        {error && <span className="form-error">{error}</span>}
        {!error && helperText && <span style={{ fontSize: '0.775rem', color: 'var(--text-subtle)' }}>{helperText}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
