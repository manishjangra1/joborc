/**
 * @joborc/application-jobs — In-Memory Test Doubles / Fakes
 * Strictly for pure application-layer unit testing without infra dependencies.
 */

import {
  JobRepository,
  QueueRepository,
  IdempotencyRepository,
  AttemptRepository,
  DeadLetterRepository,
  QueuePort,
  UnitOfWork,
  UnitOfWorkFactory,
  OutboxWriter,
  TenantRef,
  NewJobRecord,
  JobRecord,
  JobPatch,
  JobListQuery,
  CursorPage,
  NewQueueRecord,
  QueueRecord,
  QueuePatch,
  NewIdempotencyRecord,
  IdempotencyRecord,
  IdempotencyResult,
  NewAttemptRecord,
  AttemptRecord,
  FinalizeAttemptInput,
  NewDeadLetterRecord,
  DeadLetterRecord,
  TenantScope,
  JobReadyProjection,
  LeaseRequest,
  LeasedMessage,
  NackDisposition,
} from '../index.js';
import { IntegrationEventEnvelope } from '@joborc/contracts-jobs';
import { LeaseFenceConflictError } from '@joborc/domain-jobs';

export class FakeOutboxWriter implements OutboxWriter {
  public messages: IntegrationEventEnvelope<unknown>[] = [];
  async append(event: IntegrationEventEnvelope<unknown>): Promise<void> {
    this.messages.push(event);
  }
}

export class FakeUnitOfWork implements UnitOfWork {
  public outbox: FakeOutboxWriter;
  private pending: IntegrationEventEnvelope<unknown>[] = [];
  private active = false;

  constructor(private globalOutbox: FakeOutboxWriter) {
    this.outbox = {
      append: async (event: IntegrationEventEnvelope<unknown>) => {
        if (this.active) {
          this.pending.push(event);
        } else {
          await this.globalOutbox.append(event);
        }
      },
    } as any;
  }

  async begin(): Promise<void> {
    this.active = true;
    this.pending = [];
  }

  async commit(): Promise<void> {
    if (!this.active) return;
    for (const evt of this.pending) {
      await this.globalOutbox.append(evt);
    }
    this.pending = [];
    this.active = false;
  }

  async rollback(): Promise<void> {
    this.pending = [];
    this.active = false;
  }

  getClient(): unknown {
    return this;
  }
}

export class FakeUnitOfWorkFactory implements UnitOfWorkFactory {
  public globalOutbox = new FakeOutboxWriter();
  async create(): Promise<UnitOfWork> {
    return new FakeUnitOfWork(this.globalOutbox);
  }
}

export class FakeJobRepository implements JobRepository {
  private jobs = new Map<string, JobRecord>();

  async insert(job: NewJobRecord): Promise<JobRecord> {
    const record: JobRecord = { ...job, deletedAt: job.deletedAt ?? null };
    this.jobs.set(record.id, record);
    return { ...record };
  }

  async get(tenant: TenantRef, id: string): Promise<JobRecord | null> {
    const job = this.jobs.get(id);
    if (job && job.organizationId === tenant.organizationId && job.projectId === tenant.projectId && !job.deletedAt) {
      return { ...job };
    }
    return null;
  }

  async list(tenant: TenantRef, query: JobListQuery): Promise<CursorPage<JobRecord>> {
    const limit = query.limit ?? 50;
    const matched: JobRecord[] = [];
    for (const j of this.jobs.values()) {
      if (j.organizationId !== tenant.organizationId || j.projectId !== tenant.projectId || j.deletedAt) continue;
      if (query.status && j.status !== query.status) continue;
      if (query.queueId && j.queueId !== query.queueId) continue;
      if (query.jobType && j.jobType !== query.jobType) continue;
      matched.push({ ...j });
    }
    matched.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));
    return { data: matched.slice(0, limit) };
  }

  async casUpdate(tenant: TenantRef, id: string, expectedVersion: number, patch: JobPatch): Promise<JobRecord> {
    const job = this.jobs.get(id);
    if (!job || job.organizationId !== tenant.organizationId || job.projectId !== tenant.projectId || job.deletedAt) {
      const err = new Error(`Job '${id}' not found`);
      (err as any).code = 'JOBORC-NOT_FOUND-JOB';
      throw err;
    }
    if (job.version !== expectedVersion) {
      const err = new Error(`Optimistic concurrency conflict on job '${id}'`);
      (err as any).code = 'JOBORC-CONFLICT-VERSION';
      throw err;
    }
    const updated: JobRecord = {
      ...job,
      ...patch,
      version: job.version + 1,
      updatedAt: new Date(),
    };
    this.jobs.set(id, updated);
    return { ...updated };
  }

  async listRunnableForReconcile(batch: number): Promise<JobRecord[]> {
    const now = new Date();
    const matched: JobRecord[] = [];
    for (const j of this.jobs.values()) {
      if (!j.deletedAt && (j.status === 'queued' || j.status === 'retrying') && j.runAt.getTime() <= now.getTime()) {
        matched.push({ ...j });
      }
    }
    return matched.slice(0, batch);
  }

  async listStalledForReconcile(batch: number, olderThan: Date): Promise<JobRecord[]> {
    const matched: JobRecord[] = [];
    for (const j of this.jobs.values()) {
      if (
        !j.deletedAt &&
        j.status === 'running' &&
        j.lockFencedAt != null &&
        j.lockFencedAt.getTime() < olderThan.getTime()
      ) {
        matched.push({ ...j });
      }
    }
    matched.sort((a, b) => a.lockFencedAt!.getTime() - b.lockFencedAt!.getTime());
    return matched.slice(0, batch);
  }
}

export class FakeQueueRepository implements QueueRepository {
  private queues = new Map<string, QueueRecord>();

  async insert(queue: NewQueueRecord): Promise<QueueRecord> {
    const record: QueueRecord = { ...queue, deletedAt: queue.deletedAt ?? null };
    this.queues.set(record.id, record);
    return { ...record };
  }

  async getByName(tenant: TenantRef, name: string): Promise<QueueRecord | null> {
    for (const q of this.queues.values()) {
      if (q.organizationId === tenant.organizationId && q.projectId === tenant.projectId && q.name === name && !q.deletedAt) {
        return { ...q };
      }
    }
    return null;
  }

  async getById(tenant: TenantRef, id: string): Promise<QueueRecord | null> {
    const q = this.queues.get(id);
    if (q && q.organizationId === tenant.organizationId && q.projectId === tenant.projectId && !q.deletedAt) {
      return { ...q };
    }
    return null;
  }

  async list(tenant: TenantRef, _cursor?: string | null, limit = 50): Promise<{ data: QueueRecord[]; nextCursor?: string | null }> {
    const matched: QueueRecord[] = [];
    for (const q of this.queues.values()) {
      if (q.organizationId === tenant.organizationId && q.projectId === tenant.projectId && !q.deletedAt) {
        matched.push({ ...q });
      }
    }
    return { data: matched.slice(0, limit) };
  }

  async update(tenant: TenantRef, name: string, patch: QueuePatch): Promise<QueueRecord> {
    const q = await this.getByName(tenant, name);
    if (!q) {
      const err = new Error(`Queue '${name}' not found`);
      (err as any).code = 'JOBORC-NOT_FOUND-QUEUE';
      throw err;
    }
    const updated: QueueRecord = { ...q, ...patch, updatedAt: new Date() };
    this.queues.set(updated.id, updated);
    return { ...updated };
  }

  async softDelete(tenant: TenantRef, name: string): Promise<void> {
    const q = await this.getByName(tenant, name);
    if (q) {
      q.deletedAt = new Date();
      this.queues.set(q.id, q);
    }
  }
}

export class FakeIdempotencyRepository implements IdempotencyRepository {
  private records = new Map<string, IdempotencyRecord>();

  async tryInsert(row: NewIdempotencyRecord): Promise<IdempotencyResult> {
    const key = `${row.projectId}:${row.key}`;
    const existing = this.records.get(key);
    if (existing) {
      return { type: 'conflict', existingRecord: { ...existing } };
    }
    const rec: IdempotencyRecord = { ...row };
    this.records.set(key, rec);
    return { type: 'inserted', record: { ...rec } };
  }

  async get(tenant: TenantRef, key: string): Promise<IdempotencyRecord | null> {
    return this.records.get(`${tenant.projectId}:${key}`) ?? null;
  }
}

export class FakeAttemptRepository implements AttemptRepository {
  private attempts = new Map<string, AttemptRecord>();

  async insertRunning(attempt: NewAttemptRecord): Promise<AttemptRecord> {
    const rec: AttemptRecord = { ...attempt };
    this.attempts.set(rec.id, rec);
    return { ...rec };
  }

  async finalize(tenant: TenantRef, attemptId: string, result: FinalizeAttemptInput): Promise<AttemptRecord> {
    const att = this.attempts.get(attemptId);
    if (!att || att.organizationId !== tenant.organizationId || att.projectId !== tenant.projectId) {
      const err = new Error(`Attempt '${attemptId}' not found`);
      (err as any).code = 'JOBORC-NOT_FOUND-ATTEMPT';
      throw err;
    }
    const updated: AttemptRecord = { ...att, ...result, durationMs: result.durationMs ?? (result.finishedAt.getTime() - att.startedAt.getTime()) };
    this.attempts.set(attemptId, updated);
    return { ...updated };
  }

  async listForJob(tenant: TenantRef, jobId: string): Promise<AttemptRecord[]> {
    const matched: AttemptRecord[] = [];
    for (const a of this.attempts.values()) {
      if (a.organizationId === tenant.organizationId && a.projectId === tenant.projectId && a.jobId === jobId) {
        matched.push({ ...a });
      }
    }
    return matched;
  }
}

export class FakeDeadLetterRepository implements DeadLetterRepository {
  private deadLetters = new Map<string, DeadLetterRecord>();

  async insert(row: NewDeadLetterRecord): Promise<DeadLetterRecord> {
    const rec: DeadLetterRecord = { ...row, redrivenAt: row.redrivenAt ?? null };
    this.deadLetters.set(row.id, rec);
    return { ...rec };
  }

  async getByJobId(tenant: TenantRef, jobId: string): Promise<DeadLetterRecord | null> {
    for (const dl of this.deadLetters.values()) {
      if (dl.organizationId === tenant.organizationId && dl.projectId === tenant.projectId && dl.jobId === jobId) {
        return { ...dl };
      }
    }
    return null;
  }

  async list(tenant: TenantRef, _cursor?: { deadLetteredAt: Date; id: string } | null, limit = 50): Promise<CursorPage<DeadLetterRecord>> {
    const matched: DeadLetterRecord[] = [];
    for (const dl of this.deadLetters.values()) {
      if (dl.organizationId === tenant.organizationId && dl.projectId === tenant.projectId && !dl.redrivenAt) {
        matched.push({ ...dl });
      }
    }
    return { data: matched.slice(0, limit) };
  }

  async markRedriven(tenant: TenantRef, jobId: string, redrivenAt: Date): Promise<void> {
    const dl = await this.getByJobId(tenant, jobId);
    if (dl) {
      dl.redrivenAt = redrivenAt;
      this.deadLetters.set(dl.id, dl);
    }
  }
}

export class FakeQueuePort implements QueuePort {
  private readyMap = new Map<string, { jobId: string; priority: number; runAt: Date }>();
  private leases = new Map<string, { leaseToken: string; visibilityDeadline: Date }>();

  async projectReady(projection: JobReadyProjection): Promise<void> {
    this.readyMap.set(projection.jobId, { jobId: projection.jobId, priority: projection.priority, runAt: projection.runAt });
  }

  async lease(req: LeaseRequest): Promise<LeasedMessage[]> {
    const items = Array.from(this.readyMap.values()).slice(0, req.maxMessages);
    const msgs: LeasedMessage[] = [];
    const now = new Date();
    for (const item of items) {
      this.readyMap.delete(item.jobId);
      const token = `lease_${item.jobId}_${Date.now()}`;
      const deadline = new Date(now.getTime() + req.visibilityTimeoutSeconds * 1000);
      this.leases.set(item.jobId, { leaseToken: token, visibilityDeadline: deadline });
      msgs.push({
        jobId: item.jobId,
        queueId: req.queueId,
        workerId: req.workerId,
        leaseToken: token,
        fenceToken: 1,
        visibilityDeadline: deadline,
      });
    }
    return msgs;
  }

  async ack(_scope: TenantScope, jobId: string, leaseToken: string): Promise<void> {
    const stored = this.leases.get(jobId);
    if (!stored || stored.leaseToken !== leaseToken) {
      throw new LeaseFenceConflictError('Invalid lease token');
    }
    this.leases.delete(jobId);
  }

  async nack(_scope: TenantScope, jobId: string, leaseToken: string, disposition: NackDisposition): Promise<void> {
    const stored = this.leases.get(jobId);
    if (!stored || stored.leaseToken !== leaseToken) {
      throw new LeaseFenceConflictError('Invalid lease token on nack');
    }
    this.leases.delete(jobId);
    if (disposition.type === 'requeue') {
      this.readyMap.set(jobId, { jobId, priority: 0, runAt: disposition.availableAt ?? new Date() });
    }
  }

  async extendVisibility(_scope: TenantScope, jobId: string, leaseToken: string, visibilityTimeoutSeconds: number): Promise<{ visibilityDeadline: Date }> {
    const stored = this.leases.get(jobId);
    if (!stored || stored.leaseToken !== leaseToken) {
      throw new LeaseFenceConflictError('Invalid lease token');
    }
    const deadline = new Date(Date.now() + visibilityTimeoutSeconds * 1000);
    stored.visibilityDeadline = deadline;
    return { visibilityDeadline: deadline };
  }

  async remove(_scope: TenantScope, _queueId: string, jobId: string): Promise<void> {
    this.readyMap.delete(jobId);
    this.leases.delete(jobId);
  }
}
