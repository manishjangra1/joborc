import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  meta,
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-2, 8px)',
        paddingBottom: 'var(--jobinn-space-6, 24px)',
        borderBottom: '1px solid var(--jobinn-color-border)',
        marginBottom: 'var(--jobinn-space-6, 24px)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {breadcrumbs && <div style={{ marginBottom: 'var(--jobinn-space-1, 4px)' }}>{breadcrumbs}</div>}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--jobinn-space-4, 16px)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-3, 12px)' }}>
            <h1
              style={{
                margin: 0,
                fontSize: '1.5rem',
                fontWeight: '600',
                color: 'var(--jobinn-color-fg)',
              }}
            >
              {title}
            </h1>
            {meta}
          </div>
          {description && (
            <p
              style={{
                margin: 'var(--jobinn-space-1, 4px) 0 0 0',
                fontSize: '0.875rem',
                color: 'var(--jobinn-color-fg-muted)',
              }}
            >
              {description}
            </p>
          )}
        </div>
        {actions && <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>{actions}</div>}
      </div>
    </div>
  );
};
