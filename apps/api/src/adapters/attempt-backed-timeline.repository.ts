/**
 * Derives job timeline events from durable job attempts when metrics event store is empty.
 * When an inner TimelineRepository is provided (e.g. PgTimelineRepository), appends go there
 * and list merges attempt-derived events with durable store events.
 */
import { JobTimelineEvent } from '@joborc/domain-metrics';
import type { TimelineRepository } from '@joborc/application-metrics';
import type { AttemptRepository } from '@joborc/application-jobs';

export class AttemptBackedTimelineRepository implements TimelineRepository {
  private readonly memory = new Map<string, JobTimelineEvent[]>();

  constructor(
    private readonly attemptRepo: AttemptRepository,
    private readonly durable?: TimelineRepository,
  ) {}

  async append(event: JobTimelineEvent): Promise<'ok' | 'dropped_cap' | 'truncated'> {
    if (this.durable) {
      return this.durable.append(event);
    }
    const key = this.key(event.organizationId, event.projectId, event.jobId);
    const list = this.memory.get(key) ?? [];
    if (list.length >= JobTimelineEvent.MAX_EVENTS_PER_JOB) {
      return 'dropped_cap';
    }
    list.push(event);
    this.memory.set(key, list);
    return 'ok';
  }

  async listByJob(
    organizationId: string,
    projectId: string,
    jobId: string,
    limit = 200,
  ): Promise<{
    events: JobTimelineEvent[];
    totalCount: number;
    truncated: boolean;
    overflowRef?: string | null;
  }> {
    const key = this.key(organizationId, projectId, jobId);
    let appended: JobTimelineEvent[] = this.memory.get(key) ?? [];
    let overflowRef: string | null | undefined = null;

    if (this.durable) {
      const durableList = await this.durable.listByJob(organizationId, projectId, jobId, limit);
      appended = durableList.events;
      overflowRef = durableList.overflowRef;
    }

    const attempts = await this.attemptRepo.listForJob(
      { organizationId, projectId },
      jobId,
    );

    const fromAttempts: JobTimelineEvent[] = [];
    for (const attempt of [...attempts].reverse()) {
      fromAttempts.push(
        new JobTimelineEvent({
          id: `${attempt.id}:started`,
          organizationId,
          projectId,
          jobId,
          attemptId: attempt.id,
          eventType: 'attempt.started',
          occurredAt: attempt.startedAt,
          attrs: {
            attemptNumber: attempt.attemptNumber,
            workerId: attempt.workerId,
          },
        }),
      );

      if (attempt.status === 'succeeded' && attempt.finishedAt) {
        fromAttempts.push(
          new JobTimelineEvent({
            id: `${attempt.id}:succeeded`,
            organizationId,
            projectId,
            jobId,
            attemptId: attempt.id,
            eventType: 'attempt.succeeded',
            occurredAt: attempt.finishedAt,
            attrs: {
              attemptNumber: attempt.attemptNumber,
              durationMs: attempt.durationMs,
            },
          }),
        );
      }

      if (attempt.status === 'failed' && attempt.finishedAt) {
        fromAttempts.push(
          new JobTimelineEvent({
            id: `${attempt.id}:failed`,
            organizationId,
            projectId,
            jobId,
            attemptId: attempt.id,
            eventType: 'attempt.failed',
            occurredAt: attempt.finishedAt,
            attrs: {
              attemptNumber: attempt.attemptNumber,
              errorCode: attempt.errorCode,
              errorMessage: attempt.errorMessage,
              durationMs: attempt.durationMs,
            },
          }),
        );
      }
    }

    const seen = new Set<string>();
    const merged: JobTimelineEvent[] = [];
    for (const ev of [...fromAttempts, ...appended].sort(
      (a, b) => a.occurredAt.getTime() - b.occurredAt.getTime(),
    )) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
      merged.push(ev);
    }

    const truncated = merged.length > limit;
    const events = truncated ? merged.slice(-limit) : merged;

    return {
      events,
      totalCount: merged.length,
      truncated,
      overflowRef: overflowRef ?? null,
    };
  }

  private key(organizationId: string, projectId: string, jobId: string): string {
    return `${organizationId}:${projectId}:${jobId}`;
  }
}
