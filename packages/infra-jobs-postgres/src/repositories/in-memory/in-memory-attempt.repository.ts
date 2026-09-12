/**
 * @jobinn/infra-jobs-postgres — Attempt Repository
 * Strictly per /docs/04-backend/queue-service/repositories.md §10.4 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.4
 */

import {
  AttemptRepository,
  TenantRef,
  NewAttemptRecord,
  AttemptRecord,
  FinalizeAttemptInput,
  UnitOfWork,
} from '@jobinn/application-jobs';

export class InMemoryAttemptRepository implements AttemptRepository {
  private attempts: Map<string, AttemptRecord> = new Map();

  async insertRunning(
    attempt: NewAttemptRecord,
    _uow?: UnitOfWork
  ): Promise<AttemptRecord> {
    // Unique on (job_id, attempt_number)
    for (const a of this.attempts.values()) {
      if (
        a.jobId === attempt.jobId &&
        a.attemptNumber === attempt.attemptNumber
      ) {
        const err = new Error(
          `Attempt #${attempt.attemptNumber} already exists for job '${attempt.jobId}'`
        );
        (err as unknown as { code: string }).code = 'JOBINN-CONFLICT-ATTEMPT_NUMBER';
        throw err;
      }
    }

    const record: AttemptRecord = { ...attempt };
    this.attempts.set(record.id, record);
    return { ...record };
  }

  async finalize(
    tenant: TenantRef,
    attemptId: string,
    result: FinalizeAttemptInput,
    _uow?: UnitOfWork
  ): Promise<AttemptRecord> {
    const attempt = this.attempts.get(attemptId);
    if (
      !attempt ||
      attempt.organizationId !== tenant.organizationId ||
      attempt.projectId !== tenant.projectId
    ) {
      const err = new Error(`Attempt '${attemptId}' not found`);
      (err as unknown as { code: string }).code = 'JOBINN-NOT_FOUND-ATTEMPT';
      throw err;
    }

    const updated: AttemptRecord = {
      ...attempt,
      status: result.status,
      errorCode: result.errorCode ?? null,
      errorMessage: result.errorMessage ?? null,
      finishedAt: result.finishedAt,
      durationMs: result.durationMs ?? (result.finishedAt.getTime() - attempt.startedAt.getTime()),
    };

    this.attempts.set(attemptId, updated);
    return { ...updated };
  }

  async listForJob(tenant: TenantRef, jobId: string): Promise<AttemptRecord[]> {
    const matched: AttemptRecord[] = [];
    for (const a of this.attempts.values()) {
      if (
        a.organizationId === tenant.organizationId &&
        a.projectId === tenant.projectId &&
        a.jobId === jobId
      ) {
        matched.push({ ...a });
      }
    }

    matched.sort((a, b) => b.attemptNumber - a.attemptNumber);
    return matched;
  }

  clear(): void {
    this.attempts.clear();
  }
}
