/**
 * Best-effort side effects after durable job lifecycle commits.
 * Failures must not roll back the job transaction (PC-01 / MET-NFR enqueue path).
 */

export interface JobLifecycleEnqueuedContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  queueName: string;
  jobType: string;
  occurredAt: Date;
  traceId?: string | null;
}

export interface JobLifecycleClaimedContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId: string;
  attemptNumber: number;
  workerId: string;
  occurredAt: Date;
  durationMs?: number | null;
}

export interface JobLifecycleCompletedContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  attemptNumber: number;
  occurredAt: Date;
  durationMs?: number | null;
}

export interface JobLifecycleFailedContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  attemptNumber: number;
  occurredAt: Date;
  terminal: boolean;
  retrying: boolean;
  errorCode?: string | null;
  errorMessage?: string | null;
  durationMs?: number | null;
}

export interface JobLifecycleCancelledContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  occurredAt: Date;
  fromStatus: string;
}

export interface JobLifecycleDeadLetteredContext {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  occurredAt: Date;
  reasonCode: string;
  errorCode?: string | null;
}

export interface JobLifecycleObserver {
  afterEnqueued?(ctx: JobLifecycleEnqueuedContext): Promise<void>;
  afterClaimed?(ctx: JobLifecycleClaimedContext): Promise<void>;
  afterCompleted?(ctx: JobLifecycleCompletedContext): Promise<void>;
  afterFailed?(ctx: JobLifecycleFailedContext): Promise<void>;
  afterCancelled?(ctx: JobLifecycleCancelledContext): Promise<void>;
  afterDeadLettered?(ctx: JobLifecycleDeadLetteredContext): Promise<void>;
}

/** Fire observer hook without failing the caller. */
export async function notifyLifecycle(
  observer: JobLifecycleObserver | undefined,
  method: keyof JobLifecycleObserver,
  ctx: unknown,
): Promise<void> {
  const fn = observer?.[method];
  if (!fn) return;
  try {
    await (fn as (c: unknown) => Promise<void>).call(observer, ctx);
  } catch (err) {
    console.error(`[JobLifecycleObserver] ${String(method)} failed:`, err);
  }
}
