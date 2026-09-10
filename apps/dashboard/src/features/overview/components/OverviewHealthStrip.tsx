import React from 'react';
import { DataList, type DataListItem } from '@jobinn/ui';
import type { OverviewHealthStripVM } from '../view-models/overviewVM.js';

export interface OverviewHealthStripProps {
  health: OverviewHealthStripVM;
  className?: string;
}

export const OverviewHealthStrip: React.FC<OverviewHealthStripProps> = ({
  health,
  className,
}) => {
  const items: DataListItem[] = [
    {
      id: 'active-queues',
      title: 'Active Queues',
      meta: <span style={{ fontWeight: 600 }}>{health.activeQueues}</span>,
    },
    {
      id: 'paused-queues',
      title: 'Paused Queues',
      meta: <span style={{ fontWeight: 600 }}>{health.pausedQueues}</span>,
    },
    {
      id: 'workers-online',
      title: 'Workers Online',
      meta: <span style={{ fontWeight: 600 }}>{health.workersOnline}</span>,
    },
    {
      id: 'pending-jobs',
      title: 'Pending Jobs',
      meta: <span style={{ fontWeight: 600 }}>{health.totalPendingJobs}</span>,
    },
    {
      id: 'running-jobs',
      title: 'Running Jobs',
      meta: <span style={{ fontWeight: 600 }}>{health.totalRunningJobs}</span>,
    },
    {
      id: 'failed-jobs',
      title: 'Failed (24h)',
      meta: <span style={{ fontWeight: 600, color: health.totalFailedJobs24h > 0 ? 'var(--jobinn-color-danger)' : undefined }}>{health.totalFailedJobs24h}</span>,
    },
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
