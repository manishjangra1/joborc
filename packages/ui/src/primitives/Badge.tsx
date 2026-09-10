import React from 'react';

export type BadgeTone = 'default' | 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  rounded?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  tone = 'default',
  size = 'md',
  rounded = false,
  children,
  className,
  style,
  ...rest
}) => {
  const toneStyles: Record<BadgeTone, React.CSSProperties> = {
    default: {
      backgroundColor: 'var(--jobinn-color-bg-muted)',
      color: 'var(--jobinn-color-fg)',
      border: '1px solid var(--jobinn-color-border)',
    },
    neutral: {
      backgroundColor: 'var(--jobinn-color-bg-subtle)',
      color: 'var(--jobinn-color-fg-muted)',
      border: '1px solid var(--jobinn-color-border)',
    },
    accent: {
      backgroundColor: 'var(--jobinn-color-accent-muted)',
      color: 'var(--jobinn-color-accent)',
      border: '1px solid var(--jobinn-color-accent)',
    },
    success: {
      backgroundColor: 'var(--jobinn-color-job-succeeded)',
      color: 'var(--jobinn-color-job-succeeded-fg)',
      border: '1px solid var(--jobinn-color-success)',
    },
    warning: {
      backgroundColor: 'var(--jobinn-color-job-retrying)',
      color: 'var(--jobinn-color-job-retrying-fg)',
      border: '1px solid var(--jobinn-color-warning)',
    },
    danger: {
      backgroundColor: 'var(--jobinn-color-job-failed)',
      color: 'var(--jobinn-color-job-failed-fg)',
      border: '1px solid var(--jobinn-color-danger)',
    },
    info: {
      backgroundColor: 'var(--jobinn-color-bg-subtle)',
      color: 'var(--jobinn-color-info)',
      border: '1px solid var(--jobinn-color-info)',
    },
  };

  const sizeStyles: Record<BadgeSize, React.CSSProperties> = {
    sm: {
      height: '20px',
      padding: '0 6px',
      fontSize: '0.75rem',
      gap: '4px',
    },
    md: {
      height: '24px',
      padding: '0 8px',
      fontSize: '0.8125rem',
      gap: '6px',
    },
  };

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--jobinn-font-sans)',
    fontWeight: '500',
    borderRadius: rounded ? 'var(--jobinn-radius-full, 9999px)' : 'var(--jobinn-radius-sm, 4px)',
    boxSizing: 'border-box',
    whiteSpace: 'nowrap',
    ...sizeStyles[size],
    ...toneStyles[tone],
    ...style,
  };

  return (
    <span className={className} style={baseStyle} {...rest}>
      {children}
    </span>
  );
};
