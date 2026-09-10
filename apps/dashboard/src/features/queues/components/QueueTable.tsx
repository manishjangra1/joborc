import React from 'react';
import { Table, type TableColumn, Badge, Button } from '@jobinn/ui';
import type { QueueRowVM } from '../view-models/queuesVM.js';

export interface QueueTableProps {
  queues: QueueRowVM[];
  onSelectQueue?: (queue: QueueRowVM) => void;
  className?: string;
}

export const QueueTable: React.FC<QueueTableProps> = ({
  queues,
  onSelectQueue,
  className,
}) => {
  const columns: TableColumn<QueueRowVM>[] = [
    {
      id: 'name',
      header: 'Queue Name',
      cell: (q) => (
        <span style={{ fontWeight: 600, fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.875rem' }}>
          {q.name}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (q) => (
        <Badge tone={q.status === 'active' ? 'success' : 'warning'} size="sm">
          {q.status}
        </Badge>
      ),
    },
    {
      id: 'concurrency',
      header: 'Concurrency',
      cell: (q) => <span>{q.concurrencyLimit}</span>,
    },
    {
      id: 'active',
      header: 'Active',
      cell: (q) => <span>{q.activeCount}</span>,
    },
    {
      id: 'pending',
      header: 'Pending',
      cell: (q) => <span>{q.pendingCount}</span>,
    },
    {
      id: 'dlq',
      header: 'DLQ',
      cell: (q) => (
        <span style={{ color: q.dlqCount > 0 ? 'var(--jobinn-color-danger)' : 'var(--jobinn-color-fg-muted)' }}>
          {q.dlqCount}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (q) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onSelectQueue && onSelectQueue(q)}
        >
          Configure
        </Button>
      ),
    },
  ];

  return (
    <div className={className}>
      <Table
        columns={columns}
        rows={queues}
        getRowId={(q) => q.id}
        density="comfortable"
      />
    </div>
  );
};
