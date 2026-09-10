import React from 'react';
import { JobStatusBadge, CopyButton, Button, Badge } from '@jobinn/ui';
import type { JobDetailVM } from '../view-models/jobsVM.js';

export interface JobHeaderProps {
  job: JobDetailVM;
  onRetry?: () => void;
  onCancel?: () => void;
  onBack?: () => void;
  className?: string;
}

export const JobHeader: React.FC<JobHeaderProps> = ({
  job,
  onRetry,
  onCancel,
  onBack = () => {
    if (typeof window !== 'undefined') window.location.href = '/jobs';
  },
  className,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: 'var(--jobinn-space-4, 16px)',
        paddingBottom: 'var(--jobinn-space-4, 16px)',
        borderBottom: '1px solid var(--jobinn-color-border)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-3, 12px)' }}>
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Back to Jobs
          </Button>
          <Badge tone="neutral" size="sm">
            {job.queueName}
          </Badge>
          <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>{job.jobType}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.875rem', color: 'var(--jobinn-color-fg-muted)' }}>
            {job.id}
          </span>
          <CopyButton value={job.id} label="Copy Job ID" />
          <JobStatusBadge status={job.status} />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
        {job.status === 'failed' && onRetry && (
          <Button variant="primary" size="sm" onClick={onRetry}>
            Retry Job
          </Button>
        )}
        {(job.status === 'running' || job.status === 'queued') && onCancel && (
          <Button variant="danger" size="sm" onClick={onCancel}>
            Cancel Job
          </Button>
        )}
      </div>
    </div>
  );
};
