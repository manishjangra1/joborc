/**
 * JobStateAssertions — custom assertions for Job lifecycle, FSM invariants, and lease fences
 * Strictly per /docs/09-testing/02-unit-testing.md, /docs/02-architecture/03-data-plane.md, and INV-07
 */

import { Job, JobStatus } from '@jobinn/domain-jobs';

export class JobStateAssertions {
  /**
   * Assert that a job is in the expected status
   */
  public static assertStatus(job: Job, expectedStatus: JobStatus): void {
    if (job.status !== expectedStatus) {
      throw new Error(`Job status assertion failed: expected '${expectedStatus}', got '${job.status}' (id: ${job.id})`);
    }
  }

  /**
   * Assert that a job attempt count matches expected
   */
  public static assertAttemptCount(job: Job, expectedCount: number): void {
    if (job.attemptCount !== expectedCount) {
      throw new Error(`Job attempt count assertion failed: expected ${expectedCount}, got ${job.attemptCount} (id: ${job.id})`);
    }
  }

  /**
   * Assert that worker fence token matches expected
   */
  public static assertFenceToken(workerFence: number, expectedFence: number): void {
    if (workerFence !== expectedFence) {
      throw new Error(`Lease fence token mismatch (INV-07): expected ${expectedFence}, got ${workerFence}`);
    }
  }

  /**
   * Assert that a job was externalized to object storage
   */
  public static assertPayloadExternalized(job: Job): void {
    if (job.payloadStorage !== 'object') {
      throw new Error(`Expected payloadStorage to be 'object', got '${job.payloadStorage}' (id: ${job.id})`);
    }
    if (!job.payloadRef || !job.payloadRef.startsWith('s3://') && !job.payloadRef.startsWith('minio://')) {
      throw new Error(`Expected payloadRef to be set to object URI, got '${job.payloadRef}'`);
    }
  }
}
