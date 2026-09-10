import React from 'react';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: InputSize;
  invalid?: boolean;
  mono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ inputSize = 'md', invalid = false, mono = false, disabled = false, className, style, ...rest }, ref) => {
    const sizeStyles: Record<InputSize, React.CSSProperties> = {
      sm: {
        height: 'var(--jobinn-space-8, 32px)',
        padding: '0 var(--jobinn-space-2, 8px)',
        fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
      },
      md: {
        height: 'var(--jobinn-space-10, 40px)',
        padding: '0 var(--jobinn-space-3, 12px)',
        fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      },
      lg: {
        height: 'var(--jobinn-space-12, 48px)',
        padding: '0 var(--jobinn-space-4, 16px)',
        fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      },
    };

    const baseStyle: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      width: '100%',
      backgroundColor: 'var(--jobinn-control-bg)',
      color: 'var(--jobinn-color-fg)',
      fontFamily: mono ? 'var(--jobinn-font-mono)' : 'var(--jobinn-font-sans)',
      fontFeatureSettings: mono ? 'var(--jobinn-font-feature-tabular)' : undefined,
      border: invalid
        ? '1px solid var(--jobinn-color-danger)'
        : '1px solid var(--jobinn-color-border-strong)',
      borderRadius: 'var(--jobinn-radius-md, 8px)',
      outline: 'none',
      boxSizing: 'border-box',
      cursor: disabled ? 'not-allowed' : 'text',
      opacity: disabled ? 0.6 : 1,
      transition: 'border-color var(--jobinn-motion-duration-fast), box-shadow var(--jobinn-motion-duration-fast)',
      ...sizeStyles[inputSize],
      ...style,
    };

    return (
      <input
        ref={ref}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        className={className}
        style={baseStyle}
        {...rest}
      />
    );
  }
);

Input.displayName = 'Input';
