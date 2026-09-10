import React from 'react';
import { Table, type TableColumn, JobStatusBadge, CopyButton, Button, Badge } from '@jobinn/ui';
import type { JobRowVM } from '../view-models/jobsVM.js';

export interface JobsTableProps {
  jobs: JobRowVM[];
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  onOpenJob?: (jobId: string) => void;
  onRetryJob?: (jobId: string) => void;
  onCancelJob?: (jobId: string) => void;
  className?: string;
}

export const JobsTable: React.FC<JobsTableProps> = ({
  jobs,
  selectedIds = [],
  onSelectionChange,
  onOpenJob = (id) => {
    if (typeof window !== 'undefined') window.location.href = `/jobs/${id}`;
  },
  onRetryJob,
  onCancelJob,
  className,
}) => {
  const columns: TableColumn<JobRowVM>[] = [
    {
      id: 'id',
      header: 'Job ID',
      cell: (job) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
            {job.id.slice(0, 14)}...
          </span>
          <CopyButton value={job.id} label="Copy full Job ID" />
        </div>
      ),
    },
    {
      id: 'jobType',
      header: 'Type',
      cell: (job) => <span style={{ fontWeight: 500 }}>{job.jobType}</span>,
    },
    {
      id: 'queueName',
      header: 'Queue',
      cell: (job) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.875rem' }}>
          {job.queueName}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (job) => <JobStatusBadge status={job.status} />,
    },
    {
      id: 'priority',
      header: 'Priority',
      cell: (job) => (
        <Badge tone={job.priority > 0 ? 'accent' : 'neutral'} size="sm">
          P{job.priority}
        </Badge>
      ),
    },
    {
      id: 'attempts',
      header: 'Attempts',
      cell: (job) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--jobinn-color-fg-muted)' }}>
          {job.attempts} / {job.maxAttempts}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      cell: (job) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.8125rem' }}>
          {new Date(job.createdAt).toLocaleTimeString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (job) => (
        <div style={{ display: 'flex', gap: 'var(--jobinn-space-1, 4px)', justifyContent: 'flex-end' }}>
          {job.status === 'failed' && onRetryJob && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onRetryJob(job.id)}
            >
              Retry
            </Button>
          )}
          {(job.status === 'running' || job.status === 'queued') && onCancelJob && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onCancelJob(job.id)}
            >
              Cancel
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenJob(job.id)}
          >
            Details
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={className}>
      <Table
        columns={columns}
        rows={jobs}
        getRowId={(job) => job.id}
        density="comfortable"
        selection={
          onSelectionChange
            ? {
                selectedIds,
                onChange: onSelectionChange,
              }
            : undefined
        }
      />
    </div>
  );
};
