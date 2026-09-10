import { Badge } from '@/components/ui/badge';
import type { JobStatus, QueueHealth, WorkerStatus } from '@/types/models';

const jobVariant: Record<
  JobStatus,
  'default' | 'brand' | 'success' | 'warning' | 'danger' | 'muted' | 'info'
> = {
  queued: 'muted',
  running: 'info',
  succeeded: 'success',
  failed: 'danger',
  retrying: 'warning',
  cancelled: 'muted',
};

const workerVariant: Record<WorkerStatus, 'success' | 'danger' | 'warning'> = {
  online: 'success',
  offline: 'danger',
  draining: 'warning',
};

const queueVariant: Record<QueueHealth, 'success' | 'warning' | 'muted'> = {
  healthy: 'success',
  degraded: 'warning',
  paused: 'muted',
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <Badge variant={jobVariant[status]}>{status}</Badge>;
}

export function WorkerStatusBadge({ status }: { status: WorkerStatus }) {
  return <Badge variant={workerVariant[status]}>{status}</Badge>;
}

export function QueueHealthBadge({ health }: { health: QueueHealth }) {
  return <Badge variant={queueVariant[health]}>{health}</Badge>;
}

export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = status.toLowerCase();
  let variant: 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'muted' | 'info' = 'muted';

  if (normalized === 'completed' || normalized === 'succeeded' || normalized === 'healthy' || normalized === 'online') {
    variant = 'success';
  } else if (normalized === 'running') {
    variant = 'info';
  } else if (normalized === 'failed' || normalized === 'offline') {
    variant = 'danger';
  } else if (normalized === 'retrying' || normalized === 'degraded' || normalized === 'draining') {
    variant = 'warning';
  }

  return <Badge variant={variant}>{status}</Badge>;
}
