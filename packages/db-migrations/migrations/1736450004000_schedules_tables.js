/**
 * Migration: 1736450004000_schedules_tables
 * Purpose: Create data-plane physical tables for schedules, schedule_runs, and scheduler_leader_leases.
 * References: JOBINN-P3-05 §10.2 - §10.4
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // Ensure schema schedules exists
  pgm.sql(`CREATE SCHEMA IF NOT EXISTS schedules;`);

  // 1. schedules.schedules (P3-05 §10.2)
  pgm.sql(`
    CREATE TABLE schedules.schedules (
      id                    uuid PRIMARY KEY,
      organization_id       uuid NOT NULL,
      project_id            uuid NOT NULL,
      name                  text NOT NULL,
      description           text NULL,
      kind                  text NOT NULL CHECK (kind IN ('cron', 'one_shot')),
      cron_expression       text NULL,
      timezone              text NOT NULL DEFAULT 'UTC',
      run_at                timestamptz NULL,
      queue_name            text NULL,
      job_type              text NOT NULL,
      payload_inline        jsonb NULL,
      payload_blob_key      text NULL,
      payload_content_type  text NULL,
      payload_byte_size     int NULL,
      priority              int NOT NULL DEFAULT 0,
      catch_up_policy       text NOT NULL DEFAULT 'fire_once'
                              CHECK (catch_up_policy IN ('skip', 'fire_once', 'fire_all_capped')),
      max_catch_up          int NOT NULL DEFAULT 10
                              CHECK (max_catch_up >= 0 AND max_catch_up <= 1000),
      overlap_policy        text NOT NULL DEFAULT 'forbid'
                              CHECK (overlap_policy IN ('forbid', 'allow', 'replace')),
      next_run_at           timestamptz NULL,
      catch_up_cursor_at    timestamptz NOT NULL,
      last_fire_at          timestamptz NULL,
      last_job_id           uuid NULL,
      status                text NOT NULL DEFAULT 'active'
                              CHECK (status IN ('active', 'paused', 'completed', 'deleted')),
      paused_at             timestamptz NULL,
      created_by_actor_id   uuid NULL,
      created_at            timestamptz NOT NULL DEFAULT now(),
      updated_at            timestamptz NOT NULL DEFAULT now(),
      deleted_at            timestamptz NULL,
      metadata              jsonb NOT NULL DEFAULT '{}'::jsonb,
      CONSTRAINT schedules_cron_fields_chk CHECK (
        (kind = 'cron' AND cron_expression IS NOT NULL AND run_at IS NULL)
        OR (kind = 'one_shot' AND run_at IS NOT NULL)
      ),
      CONSTRAINT schedules_name_tenant_uq UNIQUE (organization_id, project_id, name)
    );

    CREATE INDEX schedules_due_idx
      ON schedules.schedules (status, next_run_at)
      WHERE deleted_at IS NULL AND status = 'active';

    CREATE INDEX schedules_tenant_idx
      ON schedules.schedules (organization_id, project_id, created_at DESC);
  `);

  // 2. schedules.schedule_runs (P3-05 §10.3)
  pgm.sql(`
    CREATE TABLE schedules.schedule_runs (
      id                    uuid PRIMARY KEY,
      organization_id       uuid NOT NULL,
      project_id            uuid NOT NULL,
      schedule_id           uuid NOT NULL REFERENCES schedules.schedules(id) ON DELETE CASCADE,
      fire_bucket           text NOT NULL,
      nominal_fire_at       timestamptz NOT NULL,
      status                text NOT NULL
                              CHECK (status IN (
                                'claimed', 'enqueued', 'enqueue_failed',
                                'skipped_overlap', 'skipped_catch_up'
                              )),
      job_id                uuid NULL,
      idempotency_key       text NOT NULL,
      fencing_token         bigint NOT NULL,
      error_code            text NULL,
      error_message         text NULL,
      created_at            timestamptz NOT NULL DEFAULT now(),
      updated_at            timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT schedule_runs_fire_uq UNIQUE (schedule_id, fire_bucket),
      CONSTRAINT schedule_runs_idem_uq UNIQUE (organization_id, idempotency_key)
    );

    CREATE INDEX schedule_runs_schedule_created_idx
      ON schedules.schedule_runs (schedule_id, created_at DESC);

    CREATE INDEX schedule_runs_tenant_created_idx
      ON schedules.schedule_runs (organization_id, project_id, created_at DESC);
  `);

  // 3. schedules.scheduler_leader_leases (P3-05 §10.4)
  pgm.sql(`
    CREATE TABLE schedules.scheduler_leader_leases (
      shard_id              text PRIMARY KEY,
      holder_id             text NOT NULL,
      fencing_token         bigint NOT NULL,
      expires_at            timestamptz NOT NULL,
      renewed_at            timestamptz NOT NULL DEFAULT now(),
      metadata              jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE INDEX scheduler_leader_leases_expires_idx
      ON schedules.scheduler_leader_leases (expires_at);
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`DROP TABLE IF EXISTS schedules.scheduler_leader_leases CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS schedules.schedule_runs CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS schedules.schedules CASCADE;`);
  pgm.sql(`DROP SCHEMA IF EXISTS schedules CASCADE;`);
}
