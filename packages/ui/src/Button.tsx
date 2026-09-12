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
    height: 'var(--jobinn-space-8)',
    padding: '0 var(--jobinn-space-3)',
    fontSize: '0.875rem',
    gap: 'var(--jobinn-space-1)',
  },
  md: {
    height: 'var(--jobinn-space-10)',
    padding: '0 var(--jobinn-space-4)',
    fontSize: '0.875rem',
    gap: 'var(--jobinn-space-2)',
  },
  lg: {
    height: 'var(--jobinn-space-12)',
    padding: '0 var(--jobinn-space-5)',
    fontSize: '1rem',
    gap: 'var(--jobinn-space-2)',
  },
};

/** Jobinn brand primary + monochrome secondary */
const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--jobinn-color-brand)',
    color: 'var(--jobinn-color-brand-fg)',
    border: '1px solid transparent',
  },
  secondary: {
    backgroundColor: 'var(--jobinn-color-surface)',
    color: 'var(--jobinn-color-fg)',
    border: '1px solid var(--jobinn-color-border-strong)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--jobinn-color-fg)',
    border: '1px solid transparent',
  },
  accent: {
    backgroundColor: 'var(--jobinn-color-brand)',
    color: 'var(--jobinn-color-brand-fg)',
    border: '1px solid transparent',
  },
  mono: {
    backgroundColor: 'var(--jobinn-color-fg)',
    color: 'var(--jobinn-color-fg-inverse)',
    border: '1px solid transparent',
  },
  danger: {
    backgroundColor: 'var(--jobinn-color-danger)',
    color: 'var(--jobinn-color-fg-inverse)',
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
    fontFamily: 'var(--jobinn-font-sans)',
    fontWeight: 500,
    borderRadius: 'var(--jobinn-radius-sm)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    width: fullWidth ? '100%' : 'auto',
    transition: `background-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback), opacity var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback)`,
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
