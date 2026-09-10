import React, { useState } from 'react';
import { PageHeader, Skeleton } from '@jobinn/ui';
import type { QueueListVM, QueueRowVM } from '../view-models/queuesVM.js';
import { QueueHealthSummary } from './QueueHealthSummary.js';
import { QueueTable } from './QueueTable.js';
import { QueueDrawer } from './QueueDrawer.js';

export interface QueuesPageProps {
  data: QueueListVM;
  onTogglePause?: (queue: QueueRowVM) => Promise<void>;
  onUpdateConcurrency?: (queue: QueueRowVM, newLimit: number) => Promise<void>;
}

export const QueuesPage: React.FC<QueuesPageProps> = ({
  data,
  onTogglePause,
  onUpdateConcurrency,
}) => {
  const [selectedQueue, setSelectedQueue] = useState<QueueRowVM | null>(null);

  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="180px" height="32px" />
        <Skeleton width="100%" height="80px" />
        <Skeleton width="100%" height="250px" />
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
        title="Queues"
        description="Monitor queue backlogs, concurrency limits, and pause/resume states."
      />

      <QueueHealthSummary queues={data.queues} />
      <QueueTable
        queues={data.queues}
        onSelectQueue={(q) => setSelectedQueue(q)}
      />

      <QueueDrawer
        queue={selectedQueue}
        open={selectedQueue !== null}
        onClose={() => setSelectedQueue(null)}
        onTogglePause={onTogglePause}
        onUpdateConcurrency={onUpdateConcurrency}
      />
    </div>
  );
};
