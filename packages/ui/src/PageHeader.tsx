import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  className,
  style,
}) => {
  return (
    <header
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-3)',
        marginBottom: 'var(--jobinn-space-6)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {breadcrumbs ? <div>{breadcrumbs}</div> : null}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--jobinn-space-4)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-1)' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--jobinn-color-fg)',
            }}
          >
            {title}
          </h1>
          {description ? (
            <p
              style={{
                margin: 0,
                maxWidth: '42rem',
                fontSize: '0.875rem',
                color: 'var(--jobinn-color-fg-secondary)',
              }}
            >
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 'var(--jobinn-space-2)',
            }}
          >
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
};
