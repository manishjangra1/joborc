import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatRelativeTime, truncateId } from '@/lib/format';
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
          <TableHead>Active jobs</TableHead>
          <TableHead>Queues</TableHead>
          <TableHead>Version</TableHead>
          <TableHead>Heartbeat</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {workers.map((w) => (
          <TableRow key={w.id}>
            <TableCell>
              <Link
                href={`/app/workers/${encodeURIComponent(w.id)}`}
                className="font-mono text-sm font-medium text-fg hover:underline"
              >
                {truncateId(w.id, 12, 4)}
              </Link>
            </TableCell>
            <TableCell>{w.activeJobCount}</TableCell>
            <TableCell className="text-fg-secondary">
              {w.queues.length > 0 ? w.queues.join(', ') : '—'}
            </TableCell>
            <TableCell className="text-fg-muted">{w.version ?? '—'}</TableCell>
            <TableCell className="text-fg-muted">
              {w.lastHeartbeatAt ? formatRelativeTime(w.lastHeartbeatAt) : '—'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
