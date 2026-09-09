/**
 * Migration: 1736450002000_jobs_tables
 * Purpose: Create data-plane physical tables for queues, jobs, attempts, DLQ, idempotency, and outbox.
 * References: JOBINN-P3-04 §11.2 - §11.7
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // 1. jobs.queues (P3-04 §11.2)
  pgm.sql(`
    CREATE TABLE jobs.queues (
      id                           uuid PRIMARY KEY,
      organization_id              uuid NOT NULL,
      project_id                   uuid NOT NULL,
      name                         text NOT NULL,
      description                  text NULL,
      concurrency_limit            int NOT NULL DEFAULT 10,
      default_priority             int NOT NULL DEFAULT 0,
      visibility_timeout_seconds   int NOT NULL DEFAULT 30,
      rate_limit_per_second        numeric NULL,
      is_paused                    boolean NOT NULL DEFAULT false,
      created_at                   timestamptz NOT NULL DEFAULT now(),
      updated_at                   timestamptz NOT NULL DEFAULT now(),
      deleted_at                   timestamptz NULL,
      CONSTRAINT queues_name_format CHECK (name ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
      CONSTRAINT queues_concurrency_chk CHECK (concurrency_limit > 0),
      CONSTRAINT queues_vt_chk CHECK (visibility_timeout_seconds > 0)
    );

    CREATE UNIQUE INDEX queues_project_name_active_uidx
      ON jobs.queues (project_id, name)
      WHERE deleted_at IS NULL;

    CREATE INDEX queues_org_project_idx
      ON jobs.queues (organization_id, project_id)
      WHERE deleted_at IS NULL;
  `);

  // 2. jobs.jobs (P3-04 §11.3)
  pgm.sql(`
    CREATE TABLE jobs.jobs (
      id                   uuid PRIMARY KEY,
      organization_id      uuid NOT NULL,
      project_id           uuid NOT NULL,
      queue_id             uuid NOT NULL REFERENCES jobs.queues (id),
      job_type             text NOT NULL,
      status               text NOT NULL DEFAULT 'queued',
      priority             int NOT NULL DEFAULT 0,
      run_at               timestamptz NOT NULL DEFAULT now(),
      version              int NOT NULL DEFAULT 1,
      attempt_count        int NOT NULL DEFAULT 0,
      max_attempts         int NOT NULL DEFAULT 5,
      idempotency_key      text NULL,
      payload_storage      text NOT NULL,
      payload_inline       jsonb NULL,
      payload_ref          text NULL,
      payload_sha256       text NULL,
      payload_bytes        int NOT NULL,
      timeout_seconds      int NULL,
      locked_by_worker_id  text NULL,
      lock_fenced_at       timestamptz NULL,
      last_error_code      text NULL,
      last_error_message   text NULL,
      scheduled_job_id     uuid NULL,
      traceparent          text NULL,
      created_at           timestamptz NOT NULL DEFAULT now(),
      updated_at           timestamptz NOT NULL DEFAULT now(),
      started_at           timestamptz NULL,
      finished_at          timestamptz NULL,
      deleted_at           timestamptz NULL,

      CONSTRAINT jobs_status_chk CHECK (status IN (
        'queued', 'running', 'succeeded', 'failed', 'retrying', 'cancelled'
      )),
      CONSTRAINT jobs_payload_storage_chk CHECK (payload_storage IN ('inline', 'object')),
      CONSTRAINT jobs_payload_xor_chk CHECK (
        (payload_storage = 'inline'
          AND payload_inline IS NOT NULL
          AND payload_ref IS NULL)
        OR
        (payload_storage = 'object'
          AND payload_ref IS NOT NULL
          AND payload_inline IS NULL)
      ),
      CONSTRAINT jobs_payload_bytes_chk CHECK (payload_bytes >= 0 AND payload_bytes <= 262144),
      CONSTRAINT jobs_max_attempts_chk CHECK (max_attempts > 0),
      CONSTRAINT jobs_version_chk CHECK (version > 0),
      CONSTRAINT jobs_attempt_count_chk CHECK (attempt_count >= 0)
    );
  `);

  // 3. jobs.job_attempts (P3-04 §11.4)
  pgm.sql(`
    CREATE TABLE jobs.job_attempts (
      id               uuid PRIMARY KEY,
      organization_id  uuid NOT NULL,
      project_id       uuid NOT NULL,
      job_id           uuid NOT NULL REFERENCES jobs.jobs (id),
      attempt_number   int NOT NULL,
      status           text NOT NULL,
      worker_id        text NULL,
      lease_token      text NULL,
      error_code       text NULL,
      error_message    text NULL,
      started_at       timestamptz NOT NULL,
      finished_at      timestamptz NULL,
      duration_ms      int NULL,
      created_at       timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT job_attempts_status_chk CHECK (status IN ('running', 'succeeded', 'failed')),
      CONSTRAINT job_attempts_number_chk CHECK (attempt_number > 0)
    );

    CREATE UNIQUE INDEX job_attempts_job_number_uidx
      ON jobs.job_attempts (job_id, attempt_number);
  `);

  // 4. jobs.dead_letter_jobs (P3-04 §11.5)
  pgm.sql(`
    CREATE TABLE jobs.dead_letter_jobs (
      id                uuid PRIMARY KEY,
      organization_id   uuid NOT NULL,
      project_id        uuid NOT NULL,
      job_id            uuid NOT NULL REFERENCES jobs.jobs (id),
      queue_id          uuid NOT NULL,
      reason_code       text NOT NULL,
      reason_detail     text NULL,
      last_attempt_id   uuid NULL,
      dead_lettered_at  timestamptz NOT NULL DEFAULT now(),
      redriven_at       timestamptz NULL,
      created_at        timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT dead_letter_jobs_job_uid UNIQUE (job_id)
    );
  `);

  // 5. jobs.idempotency_keys (P3-04 §11.6)
  pgm.sql(`
    CREATE TABLE jobs.idempotency_keys (
      id               uuid PRIMARY KEY,
      organization_id  uuid NOT NULL,
      project_id       uuid NOT NULL,
      key              text NOT NULL,
      job_id           uuid NOT NULL REFERENCES jobs.jobs (id),
      request_hash     text NULL,
      created_at       timestamptz NOT NULL DEFAULT now(),
      expires_at       timestamptz NOT NULL,
      CONSTRAINT idempotency_keys_key_len CHECK (char_length(key) BETWEEN 1 AND 256)
    );

    CREATE UNIQUE INDEX idempotency_keys_project_key_uidx
      ON jobs.idempotency_keys (project_id, key);
  `);

  // 6. jobs.outbox_messages (P3-04 §11.7)
  pgm.sql(`
    CREATE TABLE jobs.outbox_messages (
      id                uuid PRIMARY KEY,
      organization_id   uuid NOT NULL,
      project_id        uuid NULL,
      aggregate_type    text NOT NULL,
      aggregate_id      uuid NOT NULL,
      event_type        text NOT NULL,
      payload           jsonb NOT NULL,
      headers           jsonb NOT NULL DEFAULT '{}'::jsonb,
      occurred_at       timestamptz NOT NULL,
      created_at        timestamptz NOT NULL DEFAULT now(),
      published_at      timestamptz NULL,
      publish_attempts  int NOT NULL DEFAULT 0,
      available_at      timestamptz NOT NULL DEFAULT now()
    );
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    DROP TABLE IF EXISTS jobs.outbox_messages CASCADE;
    DROP TABLE IF EXISTS jobs.idempotency_keys CASCADE;
    DROP TABLE IF EXISTS jobs.dead_letter_jobs CASCADE;
    DROP TABLE IF EXISTS jobs.job_attempts CASCADE;
    DROP TABLE IF EXISTS jobs.jobs CASCADE;
    DROP TABLE IF EXISTS jobs.queues CASCADE;
  `);
}
