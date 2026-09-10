import React from 'react';

export type BadgeVariant =
  | 'default'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'muted';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, React.CSSProperties> = {
  default: {
    backgroundColor: 'var(--jobinn-color-surface-elevated)',
    color: 'var(--jobinn-color-fg-secondary)',
    borderColor: 'var(--jobinn-color-border)',
  },
  brand: {
    backgroundColor: 'var(--jobinn-color-brand)',
    color: 'var(--jobinn-color-brand-fg)',
    borderColor: 'transparent',
  },
  success: {
    backgroundColor: 'var(--jobinn-color-surface)',
    color: 'var(--jobinn-color-success-fg)',
    borderColor: 'var(--jobinn-color-success)',
  },
  warning: {
    backgroundColor: 'var(--jobinn-color-surface)',
    color: 'var(--jobinn-color-warning-fg)',
    borderColor: 'var(--jobinn-color-warning)',
  },
  danger: {
    backgroundColor: 'var(--jobinn-color-surface)',
    color: 'var(--jobinn-color-danger-fg)',
    borderColor: 'var(--jobinn-color-danger)',
  },
  info: {
    backgroundColor: 'var(--jobinn-color-surface)',
    color: 'var(--jobinn-color-info-fg)',
    borderColor: 'var(--jobinn-color-info)',
  },
  muted: {
    backgroundColor: 'var(--jobinn-color-surface-elevated)',
    color: 'var(--jobinn-color-fg-secondary)',
    borderColor: 'var(--jobinn-color-border)',
  },
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  children,
  className,
  style,
  ...rest
}) => {
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'var(--jobinn-space-1) var(--jobinn-space-2)',
    fontFamily: 'var(--jobinn-font-sans)',
    fontSize: '0.75rem',
    fontWeight: 500,
    lineHeight: 1.25,
    borderRadius: 'var(--jobinn-radius-sm)',
    border: '1px solid',
    boxSizing: 'border-box',
    whiteSpace: 'nowrap',
    ...variantStyles[variant],
    ...style,
  };

  return (
    <span className={className} style={baseStyle} {...rest}>
      {children}
    </span>
  );
};
