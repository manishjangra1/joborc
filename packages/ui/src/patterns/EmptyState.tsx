import React from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';

export interface EmptyStateProps {
  icon?: JobinnIconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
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
        padding: 'var(--jobinn-space-12, 48px) var(--jobinn-space-6, 24px)',
        textAlign: 'center',
        backgroundColor: 'var(--jobinn-color-bg-subtle)',
        border: '1px dashed var(--jobinn-color-border-strong)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {icon && (
        <div
          style={{
            marginBottom: 'var(--jobinn-space-3, 12px)',
            color: 'var(--jobinn-color-fg-subtle)',
          }}
        >
          <Icon name={icon} size="xl" decorative={true} />
        </div>
      )}
      <h3
        style={{
          margin: '0 0 var(--jobinn-space-1, 4px) 0',
          fontSize: '1rem',
          fontWeight: '600',
          color: 'var(--jobinn-color-fg)',
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            margin: '0 0 var(--jobinn-space-4, 16px) 0',
            fontSize: '0.875rem',
            color: 'var(--jobinn-color-fg-muted)',
            maxWidth: '420px',
          }}
        >
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
};
