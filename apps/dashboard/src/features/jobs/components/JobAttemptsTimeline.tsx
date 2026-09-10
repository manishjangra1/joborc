import React from 'react';
import { Table, type TableColumn, Badge } from '@jobinn/ui';
import type { JobAttemptVM } from '../view-models/jobsVM.js';

export interface JobAttemptsTimelineProps {
  attempts: JobAttemptVM[];
  className?: string;
}

export const JobAttemptsTimeline: React.FC<JobAttemptsTimelineProps> = ({
  attempts,
  className,
}) => {
  const columns: TableColumn<JobAttemptVM>[] = [
    {
      id: 'attemptNumber',
      header: 'Attempt #',
      cell: (a) => <span style={{ fontWeight: 600 }}>#{a.attemptNumber}</span>,
    },
    {
      id: 'workerId',
      header: 'Worker Host',
      cell: (a) => (
        <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
          {a.workerId}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge
          tone={
            a.status === 'completed'
              ? 'success'
              : a.status === 'failed'
                ? 'danger'
                : 'accent'
          }
          size="sm"
        >
          {a.status}
        </Badge>
      ),
    },
    {
      id: 'startedAt',
      header: 'Started At',
      cell: (a) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--jobinn-color-fg-muted)' }}>
          {new Date(a.startedAt).toLocaleTimeString()}
        </span>
      ),
    },
    {
      id: 'duration',
      header: 'Duration',
      cell: (a) => {
        if (!a.finishedAt) return <span style={{ color: 'var(--jobinn-color-accent)' }}>Running...</span>;
        const diffMs = new Date(a.finishedAt).getTime() - new Date(a.startedAt).getTime();
        return (
          <span style={{ fontSize: '0.8125rem', color: 'var(--jobinn-color-fg-muted)' }}>
            {(diffMs / 1000).toFixed(2)}s
          </span>
        );
      },
    },
    {
      id: 'error',
      header: 'Error / Note',
      cell: (a) => (
        <span style={{ color: 'var(--jobinn-color-danger)', fontSize: '0.8125rem' }}>
          {a.error || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-3, 12px)' }}>
      <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Execution Attempts</h3>
      <Table
        columns={columns}
        rows={attempts}
        getRowId={(a) => `attempt-${a.attemptNumber}`}
        density="comfortable"
      />
    </div>
  );
};
