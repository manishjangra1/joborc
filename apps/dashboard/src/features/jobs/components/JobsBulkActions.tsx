import React from 'react';
import { Button } from '@jobinn/ui';

export interface JobsBulkActionsProps {
  selectedCount: number;
  onBulkRetry: () => void;
  onBulkCancel: () => void;
  className?: string;
}

export const JobsBulkActions: React.FC<JobsBulkActionsProps> = ({
  selectedCount,
  onBulkRetry,
  onBulkCancel,
  className,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--jobinn-space-2, 8px) var(--jobinn-space-3, 12px)',
        backgroundColor: 'var(--jobinn-color-bg-muted)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        border: '1px solid var(--jobinn-color-border)',
      }}
    >
      <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
        {selectedCount} {selectedCount === 1 ? 'job' : 'jobs'} selected
      </span>
      <div style={{ display: 'flex', gap: 'var(--jobinn-space-2, 8px)' }}>
        <Button variant="secondary" size="sm" onClick={onBulkRetry}>
          Bulk Retry
        </Button>
        <Button variant="danger" size="sm" onClick={onBulkCancel}>
          Bulk Cancel
        </Button>
      </div>
    </div>
  );
};
