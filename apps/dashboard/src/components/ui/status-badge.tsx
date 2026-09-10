import { Badge } from '@/components/ui/badge';
import type { JobStatus } from '@/types/models';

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

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let variant: 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'muted' | 'info' = 'muted';
  let icon = '•';

  if (
    normalized === 'completed' ||
    normalized === 'succeeded' ||
    normalized === 'healthy' ||
    normalized === 'online' ||
    normalized === 'active'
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
    normalized === 'draining' ||
    normalized === 'paused'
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

/** @deprecated Prefer StatusBadge with real worker fields; kept for residual callers. */
export function WorkerStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} />;
}

/** @deprecated Prefer StatusBadge with paused/active; kept for residual callers. */
export function QueueHealthBadge({ health }: { health: string }) {
  return <StatusBadge status={health} />;
}
