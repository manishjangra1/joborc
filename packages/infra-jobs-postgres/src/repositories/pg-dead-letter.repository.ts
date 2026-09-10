/**
 * @jobinn/infra-jobs-postgres — Dead Letter Repository
 * Strictly per /docs/04-backend/queue-service/repositories.md §10.5 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.5
 */

import {
  DeadLetterRepository,
  TenantRef,
  NewDeadLetterRecord,
  DeadLetterRecord,
  CursorPage,
  UnitOfWork,
} from '@jobinn/application-jobs';

export class InMemoryDeadLetterRepository implements DeadLetterRepository {
  private deadLetters: Map<string, DeadLetterRecord> = new Map();

  async insert(row: NewDeadLetterRecord, _uow?: UnitOfWork): Promise<DeadLetterRecord> {
    // Unique on job_id
    for (const dl of this.deadLetters.values()) {
      if (dl.jobId === row.jobId) {
        // Overwrite or update
        const record: DeadLetterRecord = { ...row };
        this.deadLetters.set(dl.id, record);
        return { ...record };
      }
    }

    const record: DeadLetterRecord = { ...row };
    this.deadLetters.set(record.id, record);
    return { ...record };
  }

  async getByJobId(tenant: TenantRef, jobId: string): Promise<DeadLetterRecord | null> {
    for (const dl of this.deadLetters.values()) {
      if (
        dl.organizationId === tenant.organizationId &&
        dl.projectId === tenant.projectId &&
        dl.jobId === jobId
      ) {
        return { ...dl };
      }
    }
    return null;
  }

  async list(
    tenant: TenantRef,
    cursor?: { deadLetteredAt: Date; id: string } | null,
    limit = 50
  ): Promise<CursorPage<DeadLetterRecord>> {
    const matched: DeadLetterRecord[] = [];
    for (const dl of this.deadLetters.values()) {
      if (
        dl.organizationId === tenant.organizationId &&
        dl.projectId === tenant.projectId &&
        dl.redrivenAt === null
      ) {
        matched.push({ ...dl });
      }
    }

    // Sort by dead_lettered_at DESC, id DESC
    matched.sort((a, b) => {
      const timeDiff = b.deadLetteredAt.getTime() - a.deadLetteredAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.id.localeCompare(a.id);
    });

    let startIndex = 0;
    if (cursor) {
      const cursorTime = cursor.deadLetteredAt.getTime();
      const cursorId = cursor.id;
      const idx = matched.findIndex((d) => {
        const dTime = d.deadLetteredAt.getTime();
        return dTime < cursorTime || (dTime === cursorTime && d.id.localeCompare(cursorId) < 0);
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
        c: lastItem.deadLetteredAt.toISOString(),
        i: lastItem.id,
      });
      nextCursor = Buffer.from(rawCursor).toString('base64url');
    }

    return {
      data: page,
      nextCursor,
    };
  }

  async markRedriven(
    tenant: TenantRef,
    jobId: string,
    redrivenAt: Date,
    _uow?: UnitOfWork
  ): Promise<void> {
    const dl = await this.getByJobId(tenant, jobId);
    if (dl) {
      dl.redrivenAt = redrivenAt;
      this.deadLetters.set(dl.id, dl);
    }
  }

  clear(): void {
    this.deadLetters.clear();
  }
}
