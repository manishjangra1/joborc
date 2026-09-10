import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: React.ReactNode;
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, indeterminate = false, disabled = false, className, style, ...rest }, ref) => {
    const inputRef = React.useRef<HTMLInputElement>(null);

    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    React.useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = indeterminate;
      }
    }, [indeterminate]);

    return (
      <label
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--jobinn-space-2, 8px)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          fontFamily: 'var(--jobinn-font-sans)',
          fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
          color: 'var(--jobinn-color-fg)',
          userSelect: 'none',
          ...style,
        }}
      >
        <input
          ref={inputRef}
          type="checkbox"
          disabled={disabled}
          style={{
            width: '18px',
            height: '18px',
            accentColor: 'var(--jobinn-color-accent)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            borderRadius: 'var(--jobinn-radius-sm, 4px)',
          }}
          {...rest}
        />
        {label && <span>{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
