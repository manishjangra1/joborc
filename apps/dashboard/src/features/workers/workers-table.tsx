import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { WorkerStatusBadge } from '@/components/ui/status-badge';
import { formatRelativeTime } from '@/lib/format';
import type { Worker } from '@/types/models';
import { EmptyState } from '@/components/ui/empty-state';
import { Server } from 'lucide-react';

interface WorkersTableProps {
  workers: Worker[];
}

export function WorkersTable({ workers }: WorkersTableProps) {
  if (workers.length === 0) {
    return (
      <EmptyState
        icon={<Server className="h-8 w-8" />}
        title="No workers connected"
        description="Start a worker process to see presence and heartbeats."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Worker</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Concurrency</TableHead>
          <TableHead>Queues</TableHead>
          <TableHead>Heartbeat</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {workers.map((w) => (
          <TableRow key={w.id}>
            <TableCell>
              <Link
                href={`/app/workers/${w.id}`}
                className="font-medium text-fg hover:underline"
              >
                {w.name}
              </Link>
              <p className="font-mono text-xs text-fg-muted">{w.id}</p>
            </TableCell>
            <TableCell>
              <WorkerStatusBadge status={w.status} />
            </TableCell>
            <TableCell>
              {w.activeJobs}/{w.concurrency}
            </TableCell>
            <TableCell className="text-fg-secondary">{w.queues.join(', ')}</TableCell>
            <TableCell className="text-fg-muted">
              {formatRelativeTime(w.lastHeartbeatAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
