/**
 * Migration: 1736450012000_platform_runtime_foundation
 * Purpose: Expand/contract columns + indexes for workflow execution, alert evaluation,
 * and audit retention/query. Does not rewrite 1736450011000.
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    ALTER TABLE workflows.definitions
      ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft',
      ADD COLUMN IF NOT EXISTS trigger_kind text NOT NULL DEFAULT 'manual';

    ALTER TABLE workflows.executions
      ADD COLUMN IF NOT EXISTS current_step integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS attempt integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS step_results jsonb NOT NULL DEFAULT '[]'::jsonb,
      ADD COLUMN IF NOT EXISTS trigger_kind text NOT NULL DEFAULT 'manual';

    CREATE INDEX IF NOT EXISTS workflow_exec_status_idx
      ON workflows.executions (organization_id, project_id, status, started_at DESC);
    CREATE INDEX IF NOT EXISTS workflow_def_status_idx
      ON workflows.definitions (organization_id, project_id, status, name);

    ALTER TABLE alerts.rules
      ADD COLUMN IF NOT EXISTS description text NULL,
      ADD COLUMN IF NOT EXISTS cooldown_seconds integer NOT NULL DEFAULT 300,
      ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

    CREATE INDEX IF NOT EXISTS alert_rules_enabled_idx
      ON alerts.rules (organization_id, enabled)
      WHERE enabled = true;

    CREATE INDEX IF NOT EXISTS audit_events_org_actor_idx
      ON audit.audit_events (organization_id, actor_id, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS audit_events_org_resource_idx
      ON audit.audit_events (organization_id, resource_type, resource_id, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS audit_events_occurred_idx
      ON audit.audit_events (occurred_at);
    CREATE INDEX IF NOT EXISTS audit_events_org_project_idx
      ON audit.audit_events (organization_id, project_id, occurred_at DESC);
  `);
}

/**
 * Forward-only expand migration. Dropping columns risks production data loss.
 *
 * @param {import('node-pg-migrate').MigrationBuilder} _pgm
 */
export async function down(_pgm) {
  throw new Error(
    '1736450012000_platform_runtime_foundation is forward-only. ' +
      'down() is refused; roll forward with a new migration if columns must change.',
  );
}
