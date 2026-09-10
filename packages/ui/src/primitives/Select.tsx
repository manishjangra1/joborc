import React from 'react';

export type SelectSize = 'sm' | 'md' | 'lg';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  selectSize?: SelectSize;
  invalid?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ selectSize = 'md', invalid = false, disabled = false, children, className, style, ...rest }, ref) => {
    const sizeStyles: Record<SelectSize, React.CSSProperties> = {
      sm: {
        height: 'var(--jobinn-space-8, 32px)',
        padding: '0 var(--jobinn-space-6, 24px) 0 var(--jobinn-space-2, 8px)',
        fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
      },
      md: {
        height: 'var(--jobinn-space-10, 40px)',
        padding: '0 var(--jobinn-space-8, 32px) 0 var(--jobinn-space-3, 12px)',
        fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      },
      lg: {
        height: 'var(--jobinn-space-12, 48px)',
        padding: '0 var(--jobinn-space-8, 32px) 0 var(--jobinn-space-4, 16px)',
        fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      },
    };

    const baseStyle: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      width: '100%',
      backgroundColor: 'var(--jobinn-control-bg)',
      color: 'var(--jobinn-color-fg)',
      fontFamily: 'var(--jobinn-font-sans)',
      border: invalid
        ? '1px solid var(--jobinn-color-danger)'
        : '1px solid var(--jobinn-color-border-strong)',
      borderRadius: 'var(--jobinn-radius-md, 8px)',
      outline: 'none',
      boxSizing: 'border-box',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      appearance: 'none',
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'right 10px center',
      ...sizeStyles[selectSize],
      ...style,
    };

    return (
      <select
        ref={ref}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        className={className}
        style={baseStyle}
        {...rest}
      >
        {children}
      </select>
    );
  }
);

Select.displayName = 'Select';
