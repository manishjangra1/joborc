import React from 'react';
import { DataList, type DataListItem } from '@jobinn/ui';
import type { JobDetailVM } from '../view-models/jobsVM.js';

export interface JobSummaryDataListProps {
  job: JobDetailVM;
  className?: string;
}

export const JobSummaryDataList: React.FC<JobSummaryDataListProps> = ({
  job,
  className,
}) => {
  const items: DataListItem[] = [
    { id: 'priority', title: 'Priority', meta: <span style={{ fontWeight: 600 }}>P{job.priority}</span> },
    { id: 'attempts', title: 'Attempts Count', meta: <span style={{ fontWeight: 600 }}>{job.attempts} of {job.maxAttempts}</span> },
    { id: 'timeout', title: 'Timeout', meta: <span style={{ fontWeight: 600 }}>{(job.timeoutMs / 1000).toFixed(0)}s</span> },
    { id: 'created', title: 'Created At', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{new Date(job.createdAt).toLocaleString()}</span> },
    { id: 'run-at', title: 'Scheduled Run At', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{job.runAt ? new Date(job.runAt).toLocaleString() : 'Immediate'}</span> },
    { id: 'started', title: 'Started At', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{job.startedAt ? new Date(job.startedAt).toLocaleString() : '—'}</span> },
    { id: 'finished', title: 'Finished At', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{job.finishedAt ? new Date(job.finishedAt).toLocaleString() : '—'}</span> },
  ];

  return (
    <div
      className={className}
      style={{
        borderRadius: 'var(--jobinn-radius-md, 8px)',
      }}
    >
      <DataList items={items} density="compact" />
    </div>
  );
};
