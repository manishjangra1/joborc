import React from 'react';
import { Breadcrumbs, Avatar, Badge, type BreadcrumbItem } from '@jobinn/ui';
import { ProjectSwitcher } from './ProjectSwitcher.js';
import { getSession } from '../lib/session.js';

export interface TopNavProps {
  breadcrumbs?: BreadcrumbItem[];
  currentProjectId?: string;
  onProjectChange?: (projectId: string) => void;
  className?: string;
}

export const TopNav: React.FC<TopNavProps> = ({
  breadcrumbs = [],
  currentProjectId,
  onProjectChange,
  className,
}) => {
  const session = getSession();

  return (
    <header
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '56px',
        padding: '0 var(--jobinn-space-4, 16px)',
        borderBottom: '1px solid var(--jobinn-color-border)',
        backgroundColor: 'var(--jobinn-color-bg)',
        boxSizing: 'border-box',
        gap: 'var(--jobinn-space-4, 16px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-4, 16px)', flex: 1 }}>
        <ProjectSwitcher
          currentProjectId={currentProjectId}
          onProjectChange={onProjectChange}
        />
        {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-3, 12px)' }}>
        <Badge tone="neutral" size="sm">
          {session.organization.name}
        </Badge>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <Avatar name={session.displayName} size="sm" />
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--jobinn-color-fg)' }}>
            {session.displayName}
          </span>
        </div>
      </div>
    </header>
  );
};
