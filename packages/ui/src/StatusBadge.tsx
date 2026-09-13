import React from 'react';
import type { JobStatus } from '@joborc/tokens';
import { Badge, type BadgeVariant } from './Badge.js';

const jobVariant: Record<JobStatus, BadgeVariant> = {
  queued: 'muted',
  running: 'info',
  succeeded: 'success',
  failed: 'danger',
  retrying: 'warning',
  cancelled: 'muted',
};

export interface JobStatusBadgeProps {
  status: JobStatus;
  className?: string;
  style?: React.CSSProperties;
}

/** Job status chip — Ash & Lime semantic tones via Badge. */
export const JobStatusBadge: React.FC<JobStatusBadgeProps> = ({
  status,
  className,
  style,
}) => {
  return (
    <Badge variant={jobVariant[status]} className={className} style={style}>
      {status}
    </Badge>
  );
};

/** Alias for JobStatusBadge. */
export const StatusBadge = JobStatusBadge;
