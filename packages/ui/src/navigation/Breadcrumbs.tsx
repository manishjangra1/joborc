import React from 'react';
import { Icon } from '../icons/Icon.js';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  style?: React.CSSProperties;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  className,
  style,
}) => {
  return (
    <nav
      aria-label="Breadcrumb"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: '0.875rem',
        ...style,
      }}
    >
      <ol
        style={{
          display: 'flex',
          alignItems: 'center',
          listStyle: 'none',
          padding: 0,
          margin: 0,
          gap: 'var(--jobinn-space-2, 8px)',
        }}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li
              key={index}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--jobinn-space-2, 8px)',
              }}
            >
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  style={{
                    color: isLast ? 'var(--jobinn-color-fg)' : 'var(--jobinn-color-fg-muted)',
                    fontWeight: isLast ? '600' : '400',
                  }}
                >
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href}
                  style={{
                    color: 'var(--jobinn-color-fg-muted)',
                    textDecoration: 'none',
                  }}
                >
                  {item.label}
                </a>
              )}
              {!isLast && (
                <Icon
                  name="chevron-right"
                  size="xs"
                  color="fg-muted"
                  decorative={true}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
