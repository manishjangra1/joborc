import React from 'react';
import { Button } from '@jobinn/ui';

export interface OverviewQuickActionsProps {
  onNavigate?: (path: string) => void;
  className?: string;
}

export const OverviewQuickActions: React.FC<OverviewQuickActionsProps> = ({
  onNavigate = (path) => {
    if (typeof window !== 'undefined') window.location.href = path;
  },
  className,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--jobinn-space-3, 12px)',
        alignItems: 'center',
      }}
    >
      <Button
        variant="primary"
        size="sm"
        onClick={() => onNavigate('/jobs')}
      >
        View All Jobs
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onNavigate('/queues')}
      >
        Manage Queues
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onNavigate('/workers')}
      >
        Worker Status
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onNavigate('/settings/api-keys')}
      >
        API Keys
      </Button>
    </div>
  );
};
