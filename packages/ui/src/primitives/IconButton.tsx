import React from 'react';
import { Icon, IconSizeToken } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';
import { Spinner } from './Spinner.js';

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  icon: JobinnIconName;
  variant?: 'ghost' | 'secondary' | 'danger-ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  style,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const sizeDimensions: Record<'sm' | 'md', { dimension: string; iconSize: IconSizeToken }> = {
    sm: { dimension: 'var(--jobinn-space-8, 32px)', iconSize: 'sm' },
    md: { dimension: 'var(--jobinn-space-10, 40px)', iconSize: 'md' },
  };

  const variantStyles: Record<'ghost' | 'secondary' | 'danger-ghost', React.CSSProperties> = {
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--jobinn-color-fg)',
      border: '1px solid transparent',
    },
    secondary: {
      backgroundColor: 'var(--jobinn-control-bg)',
      color: 'var(--jobinn-color-fg)',
      border: '1px solid var(--jobinn-color-border)',
    },
    'danger-ghost': {
      backgroundColor: 'transparent',
      color: 'var(--jobinn-color-danger)',
      border: '1px solid transparent',
    },
  };

  const { dimension, iconSize } = sizeDimensions[size];

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: dimension,
    height: dimension,
    borderRadius: 'var(--jobinn-radius-md, 8px)',
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    opacity: isDisabled ? 0.6 : 1,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'background-color var(--jobinn-motion-duration-fast), border-color var(--jobinn-motion-duration-fast)',
    ...variantStyles[variant],
    ...style,
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={isDisabled}
      aria-busy={loading ? true : undefined}
      className={className}
      style={baseStyle}
      {...rest}
    >
      {loading ? (
        <Spinner size={iconSize === 'sm' ? 'xs' : 'sm'} color="inherit" />
      ) : (
        <Icon name={icon} size={iconSize} decorative={true} />
      )}
    </button>
  );
};
