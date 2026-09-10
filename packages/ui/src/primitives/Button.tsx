import React from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';
import { Spinner } from './Spinner.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: JobinnIconName;
  iconPosition?: 'start' | 'end';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'start',
  fullWidth = false,
  disabled = false,
  children,
  className,
  style,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
    sm: {
      height: 'var(--jobinn-space-8, 32px)',
      padding: '0 var(--jobinn-space-3, 12px)',
      fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
      gap: 'var(--jobinn-space-1, 4px)',
    },
    md: {
      height: 'var(--jobinn-space-10, 40px)',
      padding: '0 var(--jobinn-space-4, 16px)',
      fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      gap: 'var(--jobinn-space-2, 8px)',
    },
    lg: {
      height: 'var(--jobinn-space-12, 48px)',
      padding: '0 var(--jobinn-space-5, 20px)',
      fontSize: 'var(--jobinn-text-body-font-size, 1rem)',
      gap: 'var(--jobinn-space-2, 8px)',
    },
  };

  const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      backgroundColor: 'var(--jobinn-color-accent)',
      color: 'var(--jobinn-color-accent-fg)',
      border: '1px solid transparent',
    },
    secondary: {
      backgroundColor: 'var(--jobinn-control-bg)',
      color: 'var(--jobinn-color-fg)',
      border: '1px solid var(--jobinn-color-border)',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--jobinn-color-fg)',
      border: '1px solid transparent',
    },
    danger: {
      backgroundColor: 'var(--jobinn-color-danger)',
      color: '#FFFFFF',
      border: '1px solid transparent',
    },
    'danger-ghost': {
      backgroundColor: 'transparent',
      color: 'var(--jobinn-color-danger)',
      border: '1px solid transparent',
    },
  };

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--jobinn-font-sans)',
    fontWeight: '500',
    borderRadius: 'var(--jobinn-radius-md, 8px)',
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    opacity: isDisabled ? 0.6 : 1,
    width: fullWidth ? '100%' : 'auto',
    transition: 'background-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback), border-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback)',
    outline: 'none',
    boxSizing: 'border-box',
    textDecoration: 'none',
    userSelect: 'none',
    ...sizeStyles[size],
    ...variantStyles[variant],
    ...style,
  };

  const iconSize = size === 'sm' ? 'xs' : 'sm';

  return (
    <button
      disabled={isDisabled}
      aria-busy={loading ? true : undefined}
      className={className}
      style={baseStyle}
      {...rest}
    >
      {loading && <Spinner size={iconSize} color="inherit" />}
      {!loading && icon && iconPosition === 'start' && (
        <Icon name={icon} size={iconSize} decorative={!!children} />
      )}
      {children}
      {!loading && icon && iconPosition === 'end' && (
        <Icon name={icon} size={iconSize} decorative={!!children} />
      )}
    </button>
  );
};
