import React from 'react';
import { DataList, type DataListItem } from '@jobinn/ui';
import type { WorkerRowVM } from '../view-models/workersVM.js';

export interface WorkerSummaryDataListProps {
  workers: WorkerRowVM[];
  className?: string;
}

export const WorkerSummaryDataList: React.FC<WorkerSummaryDataListProps> = ({
  workers,
  className,
}) => {
  const total = workers.length;
  const healthy = workers.filter((w) => w.status === 'healthy').length;
  const totalActiveClaims = workers.reduce((sum, w) => sum + w.activeJobsCount, 0);
  const totalCapacity = workers.reduce((sum, w) => sum + w.maxConcurrency, 0);

  const items: DataListItem[] = [
    { id: 'active-nodes', title: 'Active Worker Nodes', meta: <span style={{ fontWeight: 600 }}>{healthy} / {total}</span> },
    { id: 'processing-capacity', title: 'Total Processing Capacity', meta: <span style={{ fontWeight: 600 }}>{totalCapacity} slots</span> },
    { id: 'leased-jobs', title: 'Active Leased Jobs', meta: <span style={{ fontWeight: 600 }}>{totalActiveClaims}</span> },
    { id: 'pool-health', title: 'Pool Health', meta: <span style={{ fontWeight: 600, color: total > 0 && healthy === total ? 'var(--jobinn-color-success)' : undefined }}>{total > 0 && healthy === total ? '100% Operational' : 'Degraded'}</span> },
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
