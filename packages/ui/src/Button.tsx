import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'mono' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
  sm: {
    height: 'var(--joborc-space-8)',
    padding: '0 var(--joborc-space-3)',
    fontSize: '0.875rem',
    gap: 'var(--joborc-space-1)',
  },
  md: {
    height: 'var(--joborc-space-10)',
    padding: '0 var(--joborc-space-4)',
    fontSize: '0.875rem',
    gap: 'var(--joborc-space-2)',
  },
  lg: {
    height: 'var(--joborc-space-12)',
    padding: '0 var(--joborc-space-5)',
    fontSize: '1rem',
    gap: 'var(--joborc-space-2)',
  },
};

/** JobOrc brand primary + monochrome secondary */
const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--joborc-color-brand)',
    color: 'var(--joborc-color-brand-fg)',
    border: '1px solid transparent',
  },
  secondary: {
    backgroundColor: 'var(--joborc-color-surface)',
    color: 'var(--joborc-color-fg)',
    border: '1px solid var(--joborc-color-border-strong)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--joborc-color-fg)',
    border: '1px solid transparent',
  },
  accent: {
    backgroundColor: 'var(--joborc-color-brand)',
    color: 'var(--joborc-color-brand-fg)',
    border: '1px solid transparent',
  },
  mono: {
    backgroundColor: 'var(--joborc-color-fg)',
    color: 'var(--joborc-color-fg-inverse)',
    border: '1px solid transparent',
  },
  danger: {
    backgroundColor: 'var(--joborc-color-danger)',
    color: 'var(--joborc-color-fg-inverse)',
    border: '1px solid transparent',
  },
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  children,
  className,
  style,
  ...rest
}) => {
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--joborc-font-sans)',
    fontWeight: 500,
    borderRadius: 'var(--joborc-radius-sm)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    width: fullWidth ? '100%' : 'auto',
    transition: `background-color var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback), opacity var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback)`,
    outline: 'none',
    boxSizing: 'border-box',
    textDecoration: 'none',
    userSelect: 'none',
    whiteSpace: 'nowrap',
    ...sizeStyles[size],
    ...variantStyles[variant],
    ...style,
  };

  return (
    <button disabled={disabled} className={className} style={baseStyle} {...rest}>
      {children}
    </button>
  );
};
