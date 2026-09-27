/**
 * Migration: 1736450011000_platform_audit_realtime_rbac_workflows_alerts
 * Purpose: Platform audit log, workflows, alerts foundations + expanded membership roles.
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    CREATE SCHEMA IF NOT EXISTS audit;
    CREATE TABLE IF NOT EXISTS audit.audit_events (
      id uuid PRIMARY KEY,
      event_type text NOT NULL,
      occurred_at timestamptz NOT NULL DEFAULT now(),
      organization_id uuid NOT NULL,
      project_id uuid NULL,
      actor_type text NOT NULL,
      actor_id text NOT NULL,
      action text NOT NULL,
      resource_type text NULL,
      resource_id text NULL,
      result text NOT NULL DEFAULT 'success',
      request_id text NULL,
      correlation_id text NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    );
    CREATE INDEX IF NOT EXISTS audit_events_org_occurred_idx ON audit.audit_events (organization_id, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS audit_events_org_action_idx ON audit.audit_events (organization_id, action);

    CREATE SCHEMA IF NOT EXISTS workflows;
    CREATE TABLE IF NOT EXISTS workflows.definitions (
      id uuid PRIMARY KEY,
      organization_id uuid NOT NULL,
      project_id uuid NOT NULL,
      name text NOT NULL,
      version integer NOT NULL DEFAULT 1,
      definition jsonb NOT NULL,
      enabled boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, project_id, name, version)
    );
    CREATE TABLE IF NOT EXISTS workflows.executions (
      id uuid PRIMARY KEY,
      organization_id uuid NOT NULL,
      project_id uuid NOT NULL,
      definition_id uuid NOT NULL REFERENCES workflows.definitions(id),
      status text NOT NULL,
      correlation_id text NULL,
      idempotency_key text NULL,
      started_at timestamptz NOT NULL DEFAULT now(),
      finished_at timestamptz NULL,
      error_summary text NULL,
      UNIQUE (organization_id, project_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS workflow_exec_org_started_idx ON workflows.executions (organization_id, project_id, started_at DESC);

    CREATE SCHEMA IF NOT EXISTS alerts;
    CREATE TABLE IF NOT EXISTS alerts.rules (
      id uuid PRIMARY KEY,
      organization_id uuid NOT NULL,
      project_id uuid NULL,
      name text NOT NULL,
      condition_type text NOT NULL,
      threshold numeric NOT NULL,
      window_seconds integer NOT NULL DEFAULT 300,
      severity text NOT NULL DEFAULT 'warning',
      enabled boolean NOT NULL DEFAULT true,
      notification_channels jsonb NOT NULL DEFAULT '[]'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, name)
    );
    CREATE TABLE IF NOT EXISTS alerts.states (
      rule_id uuid PRIMARY KEY REFERENCES alerts.rules(id) ON DELETE CASCADE,
      state text NOT NULL DEFAULT 'ok',
      last_evaluated_at timestamptz NULL,
      last_transition_at timestamptz NULL,
      firing_count integer NOT NULL DEFAULT 0
    );

    ALTER TABLE identity.memberships DROP CONSTRAINT IF EXISTS memberships_role_chk;
    ALTER TABLE identity.memberships ADD CONSTRAINT memberships_role_chk
      CHECK (role IN ('owner', 'admin', 'developer', 'member', 'viewer', 'billing'));
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    ALTER TABLE identity.memberships DROP CONSTRAINT IF EXISTS memberships_role_chk;
    ALTER TABLE identity.memberships ADD CONSTRAINT memberships_role_chk
      CHECK (role IN ('owner', 'member'));

    DROP TABLE IF EXISTS alerts.states CASCADE;
    DROP TABLE IF EXISTS alerts.rules CASCADE;
    DROP SCHEMA IF EXISTS alerts CASCADE;

    DROP TABLE IF EXISTS workflows.executions CASCADE;
    DROP TABLE IF EXISTS workflows.definitions CASCADE;
    DROP SCHEMA IF EXISTS workflows CASCADE;

    DROP TABLE IF EXISTS audit.audit_events CASCADE;
    DROP SCHEMA IF EXISTS audit CASCADE;
  `);
}
