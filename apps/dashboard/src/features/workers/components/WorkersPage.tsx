import React from 'react';
import { PageHeader, Skeleton } from '@jobinn/ui';
import type { WorkersListVM } from '../view-models/workersVM.js';
import { WorkerSummaryDataList } from './WorkerSummaryDataList.js';
import { WorkersTable } from './WorkersTable.js';

export interface WorkersPageProps {
  data: WorkersListVM;
}

export const WorkersPage: React.FC<WorkersPageProps> = ({ data }) => {
  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="180px" height="32px" />
        <Skeleton width="100%" height="80px" />
        <Skeleton width="100%" height="240px" />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6, 24px)',
        maxWidth: '1200px',
      }}
    >
      <PageHeader
        title="Workers"
        description="Monitor active worker instances, heartbeats, and queue processing capacity."
      />

      <WorkerSummaryDataList workers={data.workers} />
      <WorkersTable workers={data.workers} />
    </div>
  );
};
