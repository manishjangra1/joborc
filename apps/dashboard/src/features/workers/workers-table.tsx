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
import { operateCopy } from '@/config/operate';

interface WorkersTableProps {
  workers: Worker[];
}

export function WorkersTable({ workers }: WorkersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{operateCopy.workers.columns.worker}</TableHead>
          <TableHead>{operateCopy.workers.columns.activeJobs}</TableHead>
          <TableHead>{operateCopy.workers.columns.queues}</TableHead>
          <TableHead>{operateCopy.workers.columns.version}</TableHead>
          <TableHead>{operateCopy.workers.columns.heartbeat}</TableHead>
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
