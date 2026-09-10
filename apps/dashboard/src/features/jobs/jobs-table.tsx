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
import { EmptyState } from '@/components/ui/empty-state';
import { ListTodo } from 'lucide-react';

interface JobsTableProps {
  jobs: Job[];
}

export function JobsTable({ jobs }: JobsTableProps) {
  if (jobs.length === 0) {
    return (
      <EmptyState
        icon={<ListTodo className="h-8 w-8" />}
        title="No jobs yet"
        description="Enqueue from the SDK to see jobs appear here."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Job ID</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Queue</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Updated</TableHead>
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
            <TableCell className="font-medium">{job.jobType}</TableCell>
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
