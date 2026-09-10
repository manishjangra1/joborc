import React from 'react';
import type { JobStatus } from '@jobinn/tokens';
import { JobStateIcon } from '../icons/JobStateIcon.js';
import { Spinner } from '../primitives/Spinner.js';

export interface JobStatusBadgeProps {
  status: JobStatus;
  size?: 'sm' | 'md';
  showIcon?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const statusLabels: Record<JobStatus, string> = {
  queued: 'Queued',
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
  retrying: 'Retrying',
  cancelled: 'Cancelled',
};

const statusToneStyles: Record<JobStatus, React.CSSProperties> = {
  queued: {
    backgroundColor: 'var(--jobinn-color-job-queued)',
    color: 'var(--jobinn-color-job-queued-fg)',
    borderColor: 'var(--jobinn-color-border-strong)',
  },
  running: {
    backgroundColor: 'var(--jobinn-color-job-running)',
    color: 'var(--jobinn-color-job-running-fg)',
    borderColor: 'var(--jobinn-color-accent)',
  },
  succeeded: {
    backgroundColor: 'var(--jobinn-color-job-succeeded)',
    color: 'var(--jobinn-color-job-succeeded-fg)',
    borderColor: 'var(--jobinn-color-success)',
  },
  failed: {
    backgroundColor: 'var(--jobinn-color-job-failed)',
    color: 'var(--jobinn-color-job-failed-fg)',
    borderColor: 'var(--jobinn-color-danger)',
  },
  retrying: {
    backgroundColor: 'var(--jobinn-color-job-retrying)',
    color: 'var(--jobinn-color-job-retrying-fg)',
    borderColor: 'var(--jobinn-color-warning)',
  },
  cancelled: {
    backgroundColor: 'var(--jobinn-color-job-cancelled)',
    color: 'var(--jobinn-color-job-cancelled-fg)',
    borderColor: 'var(--jobinn-color-border)',
  },
};

export const JobStatusBadge: React.FC<JobStatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
  className,
  style,
}) => {
  const label = statusLabels[status] || status;

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'sm' ? '4px' : '6px',
        padding: size === 'sm' ? '2px 6px' : '3px 8px',
        fontSize: size === 'sm' ? '0.75rem' : '0.8125rem',
        fontWeight: '500',
        fontFamily: 'var(--jobinn-font-sans)',
        borderRadius: 'var(--jobinn-radius-sm, 4px)',
        border: '1px solid',
        whiteSpace: 'nowrap',
        userSelect: 'none',
        ...statusToneStyles[status],
        ...style,
      }}
    >
      {showIcon && (
        status === 'running' ? (
          <Spinner size="xs" color="accent" />
        ) : (
          <JobStateIcon status={status} size={size === 'sm' ? 'xs' : 'sm'} />
        )
      )}
      <span>{label}</span>
    </span>
  );
};
