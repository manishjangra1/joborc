import React from 'react';
import { Table, type TableColumn, JobStatusBadge, CopyButton, Button } from '@jobinn/ui';
import type { OverviewRecentJobVM } from '../view-models/overviewVM.js';

export interface OverviewRecentJobsProps {
  jobs: OverviewRecentJobVM[];
  onOpenJob?: (jobId: string) => void;
  className?: string;
}

export const OverviewRecentJobs: React.FC<OverviewRecentJobsProps> = ({
  jobs,
  onOpenJob = (id) => {
    if (typeof window !== 'undefined') window.location.href = `/jobs/${id}`;
  },
  className,
}) => {
  const columns: TableColumn<OverviewRecentJobVM>[] = [
    {
      id: 'id',
      header: 'Job ID',
      cell: (job) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
            {job.id.slice(0, 12)}...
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
      id: 'updatedAt',
      header: 'Updated',
      cell: (job) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.8125rem' }}>
          {new Date(job.updatedAt || job.createdAt).toLocaleTimeString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (job) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onOpenJob(job.id)}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-3, 12px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Recent Activity</h2>
      </div>
      <Table
        columns={columns}
        rows={jobs}
        getRowId={(job) => job.id}
        density="comfortable"
      />
    </div>
  );
};
