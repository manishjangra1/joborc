import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { formatRelativeTime, truncateId } from '@/lib/format';
import type { Job } from '@/types/models';
import { operateCopy } from '@/config/operate';

interface JobsTableProps {
  jobs: Job[];
}

export function JobsTable({ jobs }: JobsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{operateCopy.jobs.columns.id}</TableHead>
          <TableHead>{operateCopy.jobs.columns.type}</TableHead>
          <TableHead>{operateCopy.jobs.columns.queue}</TableHead>
          <TableHead>{operateCopy.jobs.columns.status}</TableHead>
          <TableHead>{operateCopy.jobs.columns.updated}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.id}>
            <TableCell>
              <Link
                href={`/app/jobs/${encodeURIComponent(job.id)}`}
                className="font-mono text-xs text-fg hover:underline"
              >
                {truncateId(job.id)}
              </Link>
            </TableCell>
            <TableCell className="font-medium text-fg">{job.jobType}</TableCell>
            <TableCell>
              <Link
                href={`/app/queues/${encodeURIComponent(job.queue)}`}
                className="text-fg-secondary hover:text-fg"
              >
                {job.queue}
              </Link>
            </TableCell>
            <TableCell>
              <JobStatusBadge status={job.status} />
            </TableCell>
            <TableCell className="text-fg-muted">
              {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
