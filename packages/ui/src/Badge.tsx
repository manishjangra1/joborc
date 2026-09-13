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
    backgroundColor: 'var(--joborc-color-surface-elevated)',
    color: 'var(--joborc-color-fg-secondary)',
    borderColor: 'var(--joborc-color-border)',
  },
  brand: {
    backgroundColor: 'var(--joborc-color-brand)',
    color: 'var(--joborc-color-brand-fg)',
    borderColor: 'transparent',
  },
  success: {
    backgroundColor: 'var(--joborc-color-surface)',
    color: 'var(--joborc-color-success-fg)',
    borderColor: 'var(--joborc-color-success)',
  },
  warning: {
    backgroundColor: 'var(--joborc-color-surface)',
    color: 'var(--joborc-color-warning-fg)',
    borderColor: 'var(--joborc-color-warning)',
  },
  danger: {
    backgroundColor: 'var(--joborc-color-surface)',
    color: 'var(--joborc-color-danger-fg)',
    borderColor: 'var(--joborc-color-danger)',
  },
  info: {
    backgroundColor: 'var(--joborc-color-surface)',
    color: 'var(--joborc-color-info-fg)',
    borderColor: 'var(--joborc-color-info)',
  },
  muted: {
    backgroundColor: 'var(--joborc-color-surface-elevated)',
    color: 'var(--joborc-color-fg-secondary)',
    borderColor: 'var(--joborc-color-border)',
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
    padding: 'var(--joborc-space-1) var(--joborc-space-2)',
    fontFamily: 'var(--joborc-font-sans)',
    fontSize: '0.75rem',
    fontWeight: 500,
    lineHeight: 1.25,
    borderRadius: 'var(--joborc-radius-sm)',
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
