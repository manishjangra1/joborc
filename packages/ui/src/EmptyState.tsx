import React from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--jobinn-space-3)',
        padding: 'var(--jobinn-space-12) var(--jobinn-space-6)',
        textAlign: 'center',
        backgroundColor: 'var(--jobinn-color-surface-elevated)',
        border: '1px dashed var(--jobinn-color-border)',
        borderRadius: 'var(--jobinn-radius-sm)',
        fontFamily: 'var(--jobinn-font-sans)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {icon ? <div style={{ color: 'var(--jobinn-color-fg-muted)' }}>{icon}</div> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-1)' }}>
        <h3
          style={{
            margin: 0,
            fontSize: '1rem',
            fontWeight: 600,
            color: 'var(--jobinn-color-fg)',
          }}
        >
          {title}
        </h3>
        {description ? (
          <p
            style={{
              margin: 0,
              maxWidth: '28rem',
              fontSize: '0.875rem',
              color: 'var(--jobinn-color-fg-secondary)',
            }}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
};
