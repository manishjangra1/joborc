import React from 'react';
import { DataList, type DataListItem } from '@jobinn/ui';
import type { QueueRowVM } from '../view-models/queuesVM.js';

export interface QueueHealthSummaryProps {
  queues: QueueRowVM[];
  className?: string;
}

export const QueueHealthSummary: React.FC<QueueHealthSummaryProps> = ({
  queues,
  className,
}) => {
  const totalQueues = queues.length;
  const pausedQueues = queues.filter((q) => q.status === 'paused').length;
  const totalActive = queues.reduce((sum, q) => sum + q.activeCount, 0);
  const totalPending = queues.reduce((sum, q) => sum + q.pendingCount, 0);
  const totalDLQ = queues.reduce((sum, q) => sum + q.dlqCount, 0);

  const items: DataListItem[] = [
    { id: 'total-queues', title: 'Total Queues', meta: <span style={{ fontWeight: 600 }}>{totalQueues}</span> },
    { id: 'active-processing', title: 'Active Processing', meta: <span style={{ fontWeight: 600 }}>{totalActive}</span> },
    { id: 'pending-backlog', title: 'Pending Backlog', meta: <span style={{ fontWeight: 600 }}>{totalPending}</span> },
    { id: 'paused-queues', title: 'Paused', meta: <span style={{ fontWeight: 600 }}>{pausedQueues}</span> },
    { id: 'dlq-count', title: 'Dead Letter (DLQ)', meta: <span style={{ fontWeight: 600, color: totalDLQ > 0 ? 'var(--jobinn-color-danger)' : undefined }}>{totalDLQ}</span> },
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
