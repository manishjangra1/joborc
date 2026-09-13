/**
 * @joborc/infra-jobs-postgres — Job Repository
 * Strictly per /docs/04-backend/queue-service/repositories.md §10.2 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.3
 */

import {
  JobRepository,
  TenantRef,
  NewJobRecord,
  JobRecord,
  JobPatch,
  JobListQuery,
  CursorPage,
  UnitOfWork,
} from '@joborc/application-jobs';

export class InMemoryJobRepository implements JobRepository {
  private jobs: Map<string, JobRecord> = new Map();

  async insert(job: NewJobRecord, _uow?: UnitOfWork): Promise<JobRecord> {
    const record: JobRecord = { ...job };
    this.jobs.set(record.id, record);
    return { ...record };
  }

  async get(tenant: TenantRef, id: string): Promise<JobRecord | null> {
    const job = this.jobs.get(id);
    if (
      job &&
      job.organizationId === tenant.organizationId &&
      job.projectId === tenant.projectId &&
      job.deletedAt === null
    ) {
      return { ...job };
    }
    return null;
  }

  async list(tenant: TenantRef, query: JobListQuery): Promise<CursorPage<JobRecord>> {
    const limit = query.limit ?? 50;
    const matched: JobRecord[] = [];

    for (const job of this.jobs.values()) {
      if (
        job.organizationId !== tenant.organizationId ||
        job.projectId !== tenant.projectId ||
        job.deletedAt !== null
      ) {
        continue;
      }

      if (query.status && job.status !== query.status) {
        continue;
      }
      if (query.queueId && job.queueId !== query.queueId) {
        continue;
      }
      if (query.jobType && job.jobType !== query.jobType) {
        continue;
      }

      matched.push({ ...job });
    }

    // Sort by created_at DESC, id DESC
    matched.sort((a, b) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.id.localeCompare(a.id);
    });

    let startIndex = 0;
    if (query.cursor) {
      const cursorTime = query.cursor.createdAt.getTime();
      const cursorId = query.cursor.id;
      const idx = matched.findIndex((j) => {
        const jTime = j.createdAt.getTime();
        return jTime < cursorTime || (jTime === cursorTime && j.id.localeCompare(cursorId) < 0);
      });
      if (idx !== -1) {
        startIndex = idx;
      } else {
        startIndex = matched.length;
      }
    }

    const page = matched.slice(startIndex, startIndex + limit);
    let nextCursor: string | null = null;
    if (startIndex + limit < matched.length && page.length > 0) {
      const lastItem = page[page.length - 1]!;
      const rawCursor = JSON.stringify({
        c: lastItem.createdAt.toISOString(),
        i: lastItem.id,
      });
      nextCursor = Buffer.from(rawCursor).toString('base64url');
    }

    return {
      data: page,
      nextCursor,
    };
  }

  async casUpdate(
    tenant: TenantRef,
    id: string,
    expectedVersion: number,
    patch: JobPatch,
    _uow?: UnitOfWork
  ): Promise<JobRecord> {
    const job = this.jobs.get(id);
    if (
      !job ||
      job.organizationId !== tenant.organizationId ||
      job.projectId !== tenant.projectId ||
      job.deletedAt !== null
    ) {
      const err = new Error(`Job '${id}' not found`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT_FOUND-JOB';
      throw err;
    }

    if (job.version !== expectedVersion) {
      const err = new Error(
        `Optimistic concurrency conflict on job '${id}'. Expected version ${expectedVersion}, got ${job.version}`
      );
      (err as unknown as { code: string }).code = 'JOBORC-CONFLICT-VERSION';
      throw err;
    }

    const updated: JobRecord = {
      ...job,
      status: patch.status !== undefined ? patch.status : job.status,
      runAt: patch.runAt !== undefined ? patch.runAt : job.runAt,
      attemptCount: patch.attemptCount !== undefined ? patch.attemptCount : job.attemptCount,
      maxAttempts: patch.maxAttempts !== undefined ? patch.maxAttempts : job.maxAttempts,
      lockedByWorkerId: patch.lockedByWorkerId !== undefined ? patch.lockedByWorkerId : job.lockedByWorkerId,
      lockFencedAt: patch.lockFencedAt !== undefined ? patch.lockFencedAt : job.lockFencedAt,
      lastErrorCode: patch.lastErrorCode !== undefined ? patch.lastErrorCode : job.lastErrorCode,
      lastErrorMessage: patch.lastErrorMessage !== undefined ? patch.lastErrorMessage : job.lastErrorMessage,
      startedAt: patch.startedAt !== undefined ? patch.startedAt : job.startedAt,
      finishedAt: patch.finishedAt !== undefined ? patch.finishedAt : job.finishedAt,
      deletedAt: patch.deletedAt !== undefined ? patch.deletedAt : job.deletedAt,
      version: job.version + 1,
      updatedAt: new Date(),
    };

    this.jobs.set(id, updated);
    return { ...updated };
  }

  async listRunnableForReconcile(batch = 100): Promise<JobRecord[]> {
    const now = new Date();
    const matched: JobRecord[] = [];

    for (const job of this.jobs.values()) {
      if (
        (job.status === 'queued' || job.status === 'retrying') &&
        job.runAt.getTime() <= now.getTime() &&
        job.deletedAt === null
      ) {
        matched.push({ ...job });
      }
    }

    matched.sort((a, b) => b.priority - a.priority || a.createdAt.getTime() - b.createdAt.getTime());
    return matched.slice(0, batch);
  }

  async listStalledForReconcile(batch = 100, olderThan: Date): Promise<JobRecord[]> {
    const matched: JobRecord[] = [];

    for (const job of this.jobs.values()) {
      if (
        job.status === 'running' &&
        job.lockFencedAt != null &&
        job.deletedAt === null &&
        job.lockFencedAt.getTime() < olderThan.getTime()
      ) {
        matched.push({ ...job });
      }
    }

    matched.sort((a, b) => {
      const aAt = a.lockFencedAt!.getTime();
      const bAt = b.lockFencedAt!.getTime();
      return aAt - bAt;
    });
    return matched.slice(0, batch);
  }

  clear(): void {
    this.jobs.clear();
  }
}
