import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { JobStatus } from '@/types/models';

const jobStatusClass: Record<JobStatus, string> = {
  queued: 'border-border bg-job-queued text-job-queued-fg',
  running: 'border-execution/40 bg-job-running text-job-running-fg',
  succeeded: 'border-success/30 bg-job-succeeded text-job-succeeded-fg',
  failed: 'border-error/30 bg-job-failed text-job-failed-fg',
  retrying: 'border-execution/40 bg-job-retrying text-job-retrying-fg',
  cancelled: 'border-border bg-job-cancelled text-job-cancelled-fg',
};

const jobStatusIcon: Record<JobStatus, string> = {
  queued: '⋯',
  running: '⟳',
  succeeded: '✓',
  failed: '✕',
  retrying: '⟲',
  cancelled: '⊘',
};

const executionSurfaceStatusClass: Record<JobStatus, string> = {
  queued: 'border-execution-border bg-execution-surface-elevated text-execution-surface-muted',
  running: 'border-execution/40 bg-execution-muted text-execution',
  succeeded: 'border-success/30 bg-success/10 text-success',
  failed: 'border-error/30 bg-error/10 text-error',
  retrying: 'border-execution/40 bg-execution-muted text-execution',
  cancelled: 'border-execution-border bg-execution-surface-elevated text-execution-surface-muted',
};

const jobVariant: Record<
  JobStatus,
  'default' | 'success' | 'warning' | 'danger' | 'muted' | 'neutral'
> = {
  queued: 'muted',
  running: 'neutral',
  succeeded: 'success',
  failed: 'danger',
  retrying: 'warning',
  cancelled: 'muted',
};

export function JobStatusBadge({
  status,
  inactive = false,
  tone = 'default',
  className,
}: {
  status: JobStatus;
  inactive?: boolean;
  tone?: 'default' | 'execution';
  className?: string;
}) {
  return (
    <Badge
      variant={jobVariant[status]}
      className={cn(
        inactive
          ? tone === 'execution'
            ? 'border-execution-border bg-execution-surface-elevated text-execution-surface-muted'
            : 'border-border bg-surface-elevated text-fg-muted'
          : tone === 'execution'
            ? executionSurfaceStatusClass[status]
            : jobStatusClass[status],
        className,
      )}
    >
      <span className="opacity-80">{jobStatusIcon[status]}</span>
      <span>{status}</span>
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let variant: 'default' | 'success' | 'warning' | 'danger' | 'muted' | 'neutral' = 'muted';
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
    variant = 'neutral';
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
