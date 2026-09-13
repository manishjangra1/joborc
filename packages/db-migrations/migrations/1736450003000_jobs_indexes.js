/**
 * Migration: 1736450003000_jobs_indexes
 * Purpose: Create hot-path indexes for jobs, attempts, DLQ, idempotency, and outbox tables.
 * References: JOBORC-P3-04 §11.3 - §11.7, JOBORC-P3-09 §5.1, §6
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // 1. Hot-path indexes on jobs.jobs (P3-04 §11.3)
  pgm.sql(`
    -- Dashboard / API list (project_id, created_at DESC)
    CREATE INDEX jobs_project_created_at_idx
      ON jobs.jobs (project_id, created_at DESC)
      WHERE deleted_at IS NULL;

    -- Tenant isolation helper
    CREATE INDEX jobs_org_project_id_idx
      ON jobs.jobs (organization_id, project_id, id);

    -- Reconcile / delayed promotion (queue_id, status, run_at, priority DESC, created_at)
    CREATE INDEX jobs_claim_reconcile_idx
      ON jobs.jobs (queue_id, status, run_at, priority DESC, created_at)
      WHERE status IN ('queued', 'retrying') AND deleted_at IS NULL;

    -- Running stuck detection
    CREATE INDEX jobs_running_lock_idx
      ON jobs.jobs (lock_fenced_at)
      WHERE status = 'running';
  `);

  // 2. Indexes on jobs.job_attempts (P3-04 §11.4)
  pgm.sql(`
    CREATE INDEX job_attempts_job_id_idx
      ON jobs.job_attempts (job_id, started_at DESC);

    CREATE INDEX job_attempts_project_started_idx
      ON jobs.job_attempts (project_id, started_at DESC);
  `);

  // 3. Indexes on jobs.dead_letter_jobs (P3-04 §11.5)
  pgm.sql(`
    CREATE INDEX dead_letter_jobs_project_idx
      ON jobs.dead_letter_jobs (project_id, dead_lettered_at DESC)
      WHERE redriven_at IS NULL;
  `);

  // 4. Indexes on jobs.idempotency_keys (P3-04 §11.6)
  pgm.sql(`
    CREATE INDEX idempotency_keys_expires_at_idx
      ON jobs.idempotency_keys (expires_at);
  `);

  // 5. Indexes on jobs.outbox_messages (P3-04 §11.7)
  pgm.sql(`
    CREATE INDEX jobs_outbox_unpublished_idx
      ON jobs.outbox_messages (available_at, created_at)
      WHERE published_at IS NULL;

    CREATE INDEX jobs_outbox_aggregate_idx
      ON jobs.outbox_messages (aggregate_type, aggregate_id, created_at);
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    DROP INDEX IF EXISTS jobs.jobs_outbox_aggregate_idx;
    DROP INDEX IF EXISTS jobs.jobs_outbox_unpublished_idx;
    DROP INDEX IF EXISTS jobs.idempotency_keys_expires_at_idx;
    DROP INDEX IF EXISTS jobs.dead_letter_jobs_project_idx;
    DROP INDEX IF EXISTS jobs.job_attempts_project_started_idx;
    DROP INDEX IF EXISTS jobs.job_attempts_job_id_idx;
    DROP INDEX IF EXISTS jobs.jobs_running_lock_idx;
    DROP INDEX IF EXISTS jobs.jobs_claim_reconcile_idx;
    DROP INDEX IF EXISTS jobs.jobs_org_project_id_idx;
    DROP INDEX IF EXISTS jobs.jobs_project_created_at_idx;
  `);
}
