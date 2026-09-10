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
  return (
    <Badge variant={jobVariant[status]}>
      <span className="opacity-80">
        {status === 'succeeded' && '✓'}
        {status === 'failed' && '✕'}
        {status === 'running' && '⟳'}
        {status === 'queued' && '⋯'}
        {status === 'retrying' && '⟲'}
        {status === 'cancelled' && '⊘'}
      </span>
      <span>{status}</span>
    </Badge>
  );
}

export function WorkerStatusBadge({ status }: { status: WorkerStatus }) {
  return (
    <Badge variant={workerVariant[status]}>
      <span className="opacity-80">
        {status === 'online' ? '✓' : status === 'offline' ? '✕' : '⚠'}
      </span>
      <span>{status}</span>
    </Badge>
  );
}

export function QueueHealthBadge({ health }: { health: QueueHealth }) {
  return (
    <Badge variant={queueVariant[health]}>
      <span className="opacity-80">{health === 'healthy' ? '✓' : '⚠'}</span>
      <span>{health}</span>
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let variant: 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'muted' | 'info' = 'muted';
  let icon = '•';

  if (
    normalized === 'completed' ||
    normalized === 'succeeded' ||
    normalized === 'healthy' ||
    normalized === 'online'
  ) {
    variant = 'success';
    icon = '✓';
  } else if (normalized === 'running') {
    variant = 'info';
    icon = '⟳';
  } else if (normalized === 'failed' || normalized === 'offline') {
    variant = 'danger';
    icon = '✕';
  } else if (
    normalized === 'retrying' ||
    normalized === 'degraded' ||
    normalized === 'draining'
  ) {
    variant = 'warning';
    icon = '⟲';
  } else if (normalized === 'queued' || normalized === 'idle') {
    variant = 'muted';
    icon = '⋯';
  }

  return (
    <Badge variant={variant}>
      <span className="text-[10px] leading-none opacity-80">{icon}</span>
      <span>{status}</span>
    </Badge>
  );
}
