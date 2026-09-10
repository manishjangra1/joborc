import React, { useId } from 'react';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const Label: React.FC<LabelProps> = ({ className, style, children, ...rest }) => {
  return (
    <label
      className={className}
      style={{
        display: 'block',
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: '0.875rem',
        fontWeight: 500,
        color: 'var(--jobinn-color-fg)',
        marginBottom: 'var(--jobinn-space-1)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </label>
  );
};

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  label?: React.ReactNode;
  labelProps?: LabelProps;
}

const sizeStyles: Record<InputSize, React.CSSProperties> = {
  sm: {
    height: 'var(--jobinn-space-8)',
    padding: '0 var(--jobinn-space-3)',
    fontSize: '0.875rem',
  },
  md: {
    height: 'var(--jobinn-space-10)',
    padding: '0 var(--jobinn-space-3)',
    fontSize: '0.875rem',
  },
  lg: {
    height: 'var(--jobinn-space-12)',
    padding: '0 var(--jobinn-space-4)',
    fontSize: '1rem',
  },
};

export const Input: React.FC<InputProps> = ({
  size = 'md',
  label,
  labelProps,
  id,
  disabled = false,
  className,
  style,
  onFocus,
  onBlur,
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id ?? (label != null ? generatedId : undefined);

  const inputStyle: React.CSSProperties = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'var(--jobinn-font-sans)',
    color: 'var(--jobinn-control-fg)',
    backgroundColor: 'var(--jobinn-control-bg)',
    border: '1px solid var(--jobinn-control-border)',
    borderRadius: 'var(--jobinn-radius-sm)',
    outline: 'none',
    cursor: disabled ? 'not-allowed' : 'text',
    opacity: disabled ? 0.5 : 1,
    transition: `border-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback), background-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback)`,
    ...sizeStyles[size],
    ...style,
  };

  const input = (
    <input
      id={inputId}
      disabled={disabled}
      className={className}
      style={inputStyle}
      onFocus={(event) => {
        event.currentTarget.style.borderColor = 'var(--jobinn-control-border-focus)';
        onFocus?.(event);
      }}
      onBlur={(event) => {
        event.currentTarget.style.borderColor = 'var(--jobinn-control-border)';
        onBlur?.(event);
      }}
      {...rest}
    />
  );

  if (label == null) {
    return input;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <Label htmlFor={inputId} {...labelProps}>
        {label}
      </Label>
      {input}
    </div>
  );
};
