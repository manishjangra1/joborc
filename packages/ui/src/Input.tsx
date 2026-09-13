import React, { useId } from 'react';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> { }

export const Label: React.FC<LabelProps> = ({ className, style, children, ...rest }) => {
  return (
    <label
      className={className}
      style={{
        display: 'block',
        fontFamily: 'var(--joborc-font-sans)',
        fontSize: '0.875rem',
        fontWeight: 500,
        color: 'var(--joborc-color-fg)',
        marginBottom: 'var(--joborc-space-1)',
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
    height: 'var(--joborc-space-8)',
    padding: '0 var(--joborc-space-3)',
    fontSize: '0.875rem',
  },
  md: {
    height: 'var(--joborc-space-10)',
    padding: '0 var(--joborc-space-3)',
    fontSize: '0.875rem',
  },
  lg: {
    height: 'var(--joborc-space-12)',
    padding: '0 var(--joborc-space-4)',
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
    fontFamily: 'var(--joborc-font-sans)',
    color: 'var(--joborc-control-fg)',
    backgroundColor: 'var(--joborc-control-bg)',
    border: '1px solid var(--joborc-control-border)',
    borderRadius: 'var(--joborc-radius-sm)',
    outline: 'none',
    cursor: disabled ? 'not-allowed' : 'text',
    opacity: disabled ? 0.5 : 1,
    transition: `border-color var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback), background-color var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback)`,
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
        event.currentTarget.style.borderColor = 'var(--joborc-control-border-focus)';
        onFocus?.(event);
      }}
      onBlur={(event) => {
        event.currentTarget.style.borderColor = 'var(--joborc-control-border)';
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
