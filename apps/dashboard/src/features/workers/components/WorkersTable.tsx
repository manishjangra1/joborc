import React from 'react';
import { Table, type TableColumn, Badge, CopyButton } from '@jobinn/ui';
import type { WorkerRowVM } from '../view-models/workersVM.js';

export interface WorkersTableProps {
  workers: WorkerRowVM[];
  className?: string;
}

export const WorkersTable: React.FC<WorkersTableProps> = ({
  workers,
  className,
}) => {
  const columns: TableColumn<WorkerRowVM>[] = [
    {
      id: 'hostname',
      header: 'Hostname / Worker ID',
      cell: (w) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{w.hostname}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
            <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.75rem', color: 'var(--jobinn-color-fg-muted)' }}>
              {w.id.slice(0, 14)}...
            </span>
            <CopyButton value={w.id} label="Copy Worker ID" />
          </div>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (w) => (
        <Badge
          tone={
            w.status === 'healthy'
              ? 'success'
              : w.status === 'stale'
                ? 'warning'
                : 'danger'
          }
          size="sm"
        >
          {w.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      id: 'queues',
      header: 'Queues',
      cell: (w) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--jobinn-space-1, 4px)' }}>
          {w.queuesSubscribed.map((q) => (
            <Badge key={q} tone="neutral" size="sm">
              {q}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      id: 'concurrency',
      header: 'Concurrency Capacity',
      cell: (w) => (
        <span style={{ fontSize: '0.875rem' }}>
          {w.currentConcurrency} / {w.maxConcurrency}
        </span>
      ),
    },
    {
      id: 'active',
      header: 'Active Leases',
      cell: (w) => <span style={{ fontWeight: 600 }}>{w.activeJobsCount}</span>,
    },
    {
      id: 'heartbeat',
      header: 'Last Heartbeat',
      cell: (w) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.8125rem' }}>
          {new Date(w.lastHeartbeatAt).toLocaleTimeString()}
        </span>
      ),
    },
  ];

  return (
    <div className={className}>
      <Table
        columns={columns}
        rows={workers}
        getRowId={(w) => w.id}
        density="comfortable"
      />
    </div>
  );
};
