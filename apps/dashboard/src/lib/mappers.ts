import { ApiError } from '@/lib/api';
import type {
  DeadLetterJob,
  Job,
  JobLogRef,
  JobStatus,
  JobTimelineEvent,
  MetricsUsage,
  Queue,
  Schedule,
  Worker,
} from '@/types/models';

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.userMessage;
  if (err instanceof Error) return err.message;
  return 'Request failed';
}

const JOB_STATUSES = new Set<JobStatus>([
  'queued',
  'running',
  'succeeded',
  'failed',
  'retrying',
  'cancelled',
]);

function asJobStatus(value: unknown): JobStatus {
  const s = String(value ?? 'queued').toLowerCase() as JobStatus;
  return JOB_STATUSES.has(s) ? s : 'queued';
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

export function mapJob(raw: unknown): Job {
  const j = asRecord(raw);
  return {
    id: String(j.id ?? j.jobId ?? ''),
    projectId: j.projectId != null ? String(j.projectId) : undefined,
    jobType: String(j.jobType ?? j.type ?? 'unknown'),
    queue: String(j.queue ?? j.queueName ?? 'default'),
    queueId: j.queueId != null ? String(j.queueId) : undefined,
    status: asJobStatus(j.status),
    attempts: Number(j.attemptCount ?? j.attempts ?? 0),
    maxAttempts: Number(j.maxAttempts ?? 1),
    createdAt: String(j.createdAt ?? ''),
    updatedAt: String(j.updatedAt ?? j.createdAt ?? ''),
    startedAt: (j.startedAt as string | null | undefined) ?? null,
    finishedAt: (j.finishedAt as string | null | undefined) ?? null,
    errorMessage: (j.lastErrorMessage ?? j.errorMessage ?? null) as string | null,
    errorCode: (j.lastErrorCode ?? j.errorCode ?? null) as string | null,
    payload: j.payload,
    workerId: (j.lockedByWorkerId ?? j.workerId ?? null) as string | null,
    priority: j.priority != null ? Number(j.priority) : undefined,
    runAt: j.runAt != null ? String(j.runAt) : undefined,
  };
}

export function mapQueue(raw: unknown): Queue {
  const q = asRecord(raw);
  return {
    id: String(q.id ?? ''),
    projectId: String(q.projectId ?? ''),
    name: String(q.name ?? q.queueName ?? ''),
    description: (q.description as string | null | undefined) ?? null,
    concurrencyLimit: Number(q.concurrencyLimit ?? 0),
    defaultPriority: Number(q.defaultPriority ?? 0),
    visibilityTimeoutSeconds: Number(q.visibilityTimeoutSeconds ?? 0),
    rateLimitPerSecond:
      q.rateLimitPerSecond == null ? null : Number(q.rateLimitPerSecond),
    isPaused: Boolean(q.isPaused ?? q.paused),
    createdAt: String(q.createdAt ?? ''),
    updatedAt: String(q.updatedAt ?? ''),
  };
}

export function mapWorker(raw: unknown): Worker {
  const w = asRecord(raw);
  return {
    id: String(w.workerId ?? w.id ?? ''),
    projectId: String(w.projectId ?? ''),
    queues: Array.isArray(w.queues) ? w.queues.map(String) : [],
    version: w.version != null ? String(w.version) : undefined,
    startedAt: String(w.startedAt ?? ''),
    lastHeartbeatAt: String(w.lastHeartbeatAt ?? ''),
    lastClaimAt: String(w.lastClaimAt ?? ''),
    activeJobCount: Number(w.activeJobCount ?? w.activeJobs ?? 0),
  };
}

export function mapSchedule(raw: unknown): Schedule {
  const s = asRecord(raw);
  const isPaused = Boolean(s.isPaused);
  return {
    id: String(s.id ?? s.scheduleId ?? ''),
    name: String(s.name ?? s.id ?? ''),
    cron: String(s.cron ?? s.cronExpression ?? ''),
    queue: s.queue != null ? String(s.queue) : undefined,
    jobType: String(s.jobType ?? ''),
    enabled: s.enabled !== false && !isPaused,
    nextRunAt: s.nextRunAt != null ? String(s.nextRunAt) : undefined,
    lastRunAt: s.lastRunAt != null ? String(s.lastRunAt) : undefined,
    isPaused,
  };
}

export function mapDeadLetterJob(raw: unknown): DeadLetterJob {
  const d = asRecord(raw);
  return {
    id: String(d.id ?? ''),
    projectId: String(d.projectId ?? ''),
    jobId: String(d.jobId ?? ''),
    queueId: String(d.queueId ?? ''),
    reasonCode: String(d.reasonCode ?? ''),
    reasonDetail: (d.reasonDetail as string | null | undefined) ?? null,
    lastAttemptId: (d.lastAttemptId as string | null | undefined) ?? null,
    deadLetteredAt: String(d.deadLetteredAt ?? ''),
    redrivenAt: (d.redrivenAt as string | null | undefined) ?? null,
    createdAt: String(d.createdAt ?? ''),
    jobType: d.jobType != null ? String(d.jobType) : undefined,
    status: d.status != null ? String(d.status) : undefined,
    attemptCount: d.attemptCount != null ? Number(d.attemptCount) : undefined,
  };
}

export function mapMetricsUsage(raw: unknown): MetricsUsage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const dimensions = asRecord(m.dimensions);
  return {
    organizationId: String(m.organizationId ?? ''),
    projectId: (m.projectId as string | null | undefined) ?? null,
    periodStart: String(m.periodStart ?? ''),
    periodEnd: String(m.periodEnd ?? ''),
    granularity: m.granularity === 'hour' ? 'hour' : 'day',
    dimensions: {
      executions: Number(dimensions.executions ?? 0),
      ...(dimensions.computeBuckets && typeof dimensions.computeBuckets === 'object'
        ? { computeBuckets: dimensions.computeBuckets as MetricsUsage['dimensions']['computeBuckets'] }
        : {}),
      ...dimensions,
    },
    series:
      m.series && typeof m.series === 'object'
        ? (m.series as MetricsUsage['series'])
        : undefined,
  };
}

export function mapTimelineEvents(raw: unknown): JobTimelineEvent[] {
  const root = asRecord(raw);
  const events = Array.isArray(raw)
    ? raw
    : Array.isArray(root.events)
      ? root.events
      : [];
  return events.map((e) => {
    const ev = asRecord(e);
    return {
      id: String(ev.id ?? ''),
      jobId: String(ev.jobId ?? ''),
      attemptId: (ev.attemptId as string | null | undefined) ?? null,
      eventType: String(ev.eventType ?? 'event'),
      occurredAt: String(ev.occurredAt ?? ''),
      attrs: asRecord(ev.attrs),
      requestId: (ev.requestId as string | null | undefined) ?? null,
      traceId: (ev.traceId as string | null | undefined) ?? null,
    };
  });
}

export function mapLogRefs(raw: unknown): JobLogRef[] {
  const root = asRecord(raw);
  const refs = Array.isArray(raw)
    ? raw
    : Array.isArray(root.logRefs)
      ? root.logRefs
      : [];
  return refs.map((r) => {
    const ref = asRecord(r);
    return {
      id: String(ref.id ?? ''),
      jobId: String(ref.jobId ?? ''),
      attemptId: (ref.attemptId as string | null | undefined) ?? null,
      blobKey: String(ref.blobKey ?? ''),
      contentType: String(ref.contentType ?? ''),
      byteSize: Number(ref.byteSize ?? 0),
      contentSha256: (ref.contentSha256 as string | null | undefined) ?? null,
      compression: (ref.compression as string | null | undefined) ?? null,
      createdAt: String(ref.createdAt ?? ''),
    };
  });
}
