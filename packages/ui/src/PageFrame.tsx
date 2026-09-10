import React from 'react';

export interface PageFrameBreadcrumbItem {
  label: React.ReactNode;
  href?: string;
}

export interface PageFrameProps {
  /** Optional breadcrumb trail — prefer `breadcrumb` node, or `breadcrumbs` link items. */
  breadcrumb?: React.ReactNode;
  breadcrumbs?: PageFrameBreadcrumbItem[];
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  filters?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const PageFrame: React.FC<PageFrameProps> = ({
  breadcrumb,
  breadcrumbs,
  title,
  description,
  actions,
  filters,
  children,
  className,
  style,
}) => {
  const breadcrumbNode =
    breadcrumb ??
    (breadcrumbs && breadcrumbs.length > 0 ? (
      <nav aria-label="Breadcrumb">
        <ol
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--jobinn-space-2)',
            margin: 0,
            padding: 0,
            listStyle: 'none',
            fontSize: '0.875rem',
            color: 'var(--jobinn-color-fg-muted)',
          }}
        >
          {breadcrumbs.map((item, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <li
                key={index}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--jobinn-space-2)',
                }}
              >
                {index > 0 ? (
                  <span aria-hidden style={{ color: 'var(--jobinn-color-fg-subtle)' }}>
                    /
                  </span>
                ) : null}
                {item.href && !isLast ? (
                  <a
                    href={item.href}
                    style={{
                      color: 'var(--jobinn-color-fg-secondary)',
                      textDecoration: 'none',
                    }}
                  >
                    {item.label}
                  </a>
                ) : (
                  <span
                    style={{
                      color: isLast ? 'var(--jobinn-color-fg)' : 'var(--jobinn-color-fg-secondary)',
                    }}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    ) : null);

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6)',
        fontFamily: 'var(--jobinn-font-sans)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <header
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--jobinn-space-3)',
        }}
      >
        {breadcrumbNode}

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
              <div
                style={{
                  maxWidth: '42rem',
                  fontSize: '0.875rem',
                  color: 'var(--jobinn-color-fg-secondary)',
                }}
              >
                {description}
              </div>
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

        {filters ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 'var(--jobinn-space-2)',
            }}
          >
            {filters}
          </div>
        ) : null}
      </header>

      <div>{children}</div>
    </div>
  );
};
