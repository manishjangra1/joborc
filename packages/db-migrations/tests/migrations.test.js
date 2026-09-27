import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, '../migrations');

describe('Database Migrations Contract Test', () => {
  it('should have all expected migration files in chronological order', () => {
    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.js')).sort();
    assert.deepEqual(files, [
      '1736450000000_init_extensions_and_schemas.js',
      '1736450001000_identity_tables.js',
      '1736450002000_jobs_tables.js',
      '1736450003000_jobs_indexes.js',
      '1736450004000_schedules_tables.js',
      '1736450005000_billing_notifications_metrics_tables.js',
      '1736450006000_identity_magic_links_and_invitation_cols.js',
      '1736450007000_paddle_auth_storage_foundations.js',
      '1736450008000_align_launch_plan_catalog.js',
      '1736450009000_password_reset_tokens.js',
      '1736450010000_billing_plan_change_idempotency.js',
      '1736450011000_platform_audit_realtime_rbac_workflows_alerts.js',
      '1736450012000_platform_runtime_foundation.js',
    ]);
  });

  it('migration files must export up and down functions', async () => {
    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.js')).sort();
    for (const file of files) {
      const mod = await import(path.join(migrationsDir, file));
      assert.equal(typeof mod.up, 'function', `${file} must export an async up function`);
      assert.equal(typeof mod.down, 'function', `${file} must export an async down function`);
    }
  });

  it('validates identity schema DDL matches JOBORC-P3-03 specification', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(path.join(migrationsDir, '1736450001000_identity_tables.js'));
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');

    // Assert tables exist
    assert.ok(fullSql.includes('CREATE TABLE identity.organizations'), 'identity.organizations table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.users'), 'identity.users table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.memberships'), 'identity.memberships table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.projects'), 'identity.projects table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.sessions'), 'identity.sessions table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.invitations'), 'identity.invitations table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.api_keys'), 'identity.api_keys table missing');
    assert.ok(fullSql.includes('CREATE TABLE identity.outbox_messages'), 'identity.outbox_messages table missing');

    // Assert security & tenancy invariants
    assert.ok(fullSql.includes('key_prefix'), 'api_keys must store key_prefix');
    assert.ok(fullSql.includes('key_hash'), 'api_keys must store key_hash');
    assert.ok(!fullSql.includes('api_keys') || !fullSql.includes('secret text'), 'api_keys must never store plaintext secrets');
    assert.ok(fullSql.includes('token_hash'), 'sessions must store token_hash');
    assert.ok(fullSql.includes("role IN ('owner', 'member')"), 'memberships role constraint missing');
    assert.ok(fullSql.includes('organizations_slug_active_uidx'), 'organizations active slug unique index missing');
    assert.ok(fullSql.includes('projects_org_slug_active_uidx'), 'projects active slug unique index missing');
  });

  it('validates jobs schema DDL matches JOBORC-P3-04 specification', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(path.join(migrationsDir, '1736450002000_jobs_tables.js'));
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');

    // Assert tables exist
    assert.ok(fullSql.includes('CREATE TABLE jobs.queues'), 'jobs.queues table missing');
    assert.ok(fullSql.includes('CREATE TABLE jobs.jobs'), 'jobs.jobs table missing');
    assert.ok(fullSql.includes('CREATE TABLE jobs.job_attempts'), 'jobs.job_attempts table missing');
    assert.ok(fullSql.includes('CREATE TABLE jobs.dead_letter_jobs'), 'jobs.dead_letter_jobs table missing');
    assert.ok(fullSql.includes('CREATE TABLE jobs.idempotency_keys'), 'jobs.idempotency_keys table missing');
    assert.ok(fullSql.includes('CREATE TABLE jobs.outbox_messages'), 'jobs.outbox_messages table missing');

    // Assert PC-01 / INV-* constraints
    assert.ok(fullSql.includes("payload_storage IN ('inline', 'object')"), 'payload storage check missing');
    assert.ok(fullSql.includes('jobs_payload_xor_chk'), 'payload inline XOR object constraint missing');
    assert.ok(fullSql.includes('payload_bytes <= 262144'), 'payload 256KiB max limit check missing');
    assert.ok(/version\s+int\s+NOT NULL\s+DEFAULT\s+1/.test(fullSql), 'optimistic CAS version column missing on jobs');
    assert.ok(fullSql.includes('attempt_number > 0'), 'attempt_number check missing');
    assert.ok(fullSql.includes('idempotency_keys_project_key_uidx'), 'idempotency project key unique index missing');
  });

  it('validates hot-path indexes match JOBORC-P3-04 and P3-09 specifications', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(path.join(migrationsDir, '1736450003000_jobs_indexes.js'));
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');

    assert.ok(fullSql.includes('jobs_project_created_at_idx'), 'jobs_project_created_at_idx index missing');
    assert.ok(fullSql.includes('jobs_org_project_id_idx'), 'jobs_org_project_id_idx index missing');
    assert.ok(fullSql.includes('jobs_claim_reconcile_idx'), 'jobs_claim_reconcile_idx index missing');
    assert.ok(fullSql.includes('jobs_running_lock_idx'), 'jobs_running_lock_idx index missing');
    assert.ok(fullSql.includes('dead_letter_jobs_project_idx'), 'dead_letter_jobs_project_idx index missing');
    assert.ok(fullSql.includes('jobs_outbox_unpublished_idx'), 'jobs_outbox_unpublished_idx index missing');
  });

  it('validates schedules schema DDL matches JOBORC-P3-05 specification', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(path.join(migrationsDir, '1736450004000_schedules_tables.js'));
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');

    assert.ok(fullSql.includes('CREATE TABLE schedules.schedules'), 'schedules.schedules table missing');
    assert.ok(fullSql.includes('CREATE TABLE schedules.schedule_runs'), 'schedules.schedule_runs table missing');
    assert.ok(fullSql.includes('CREATE TABLE schedules.scheduler_leader_leases'), 'scheduler_leader_leases table missing');
    assert.ok(fullSql.includes('schedules_name_tenant_uq'), 'schedules_name_tenant_uq constraint missing');
    assert.ok(fullSql.includes('schedule_runs_fire_uq'), 'schedule_runs_fire_uq constraint missing');
    assert.ok(fullSql.includes('schedule_runs_idem_uq'), 'schedule_runs_idem_uq constraint missing');
  });

  it('validates billing, notifications, and metrics schema DDL matches specifications', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(path.join(migrationsDir, '1736450005000_billing_notifications_metrics_tables.js'));
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');

    // Billing
    assert.ok(fullSql.includes('CREATE TABLE billing.plans'), 'billing.plans table missing');
    assert.ok(fullSql.includes('CREATE TABLE billing.subscriptions'), 'billing.subscriptions table missing');
    assert.ok(fullSql.includes('CREATE TABLE billing.spend_limits'), 'billing.spend_limits table missing');
    assert.ok(fullSql.includes('CREATE TABLE billing.usage_records'), 'billing.usage_records table missing');
    assert.ok(fullSql.includes('CREATE TABLE billing.invoices'), 'billing.invoices table missing');

    // Notifications
    assert.ok(fullSql.includes('CREATE TABLE notifications.webhook_endpoints'), 'notifications.webhook_endpoints table missing');
    assert.ok(fullSql.includes('CREATE TABLE notifications.webhook_deliveries'), 'notifications.webhook_deliveries table missing');
    assert.ok(fullSql.includes('CREATE TABLE notifications.notification_preferences'), 'notifications.notification_preferences table missing');

    // Metrics
    assert.ok(fullSql.includes('CREATE TABLE metrics.job_timeline_events'), 'metrics.job_timeline_events table missing');
    assert.ok(fullSql.includes('CREATE TABLE metrics.log_object_refs'), 'metrics.log_object_refs table missing');
    assert.ok(fullSql.includes('CREATE TABLE metrics.usage_counters'), 'metrics.usage_counters table missing');
    assert.ok(fullSql.includes('CREATE TABLE metrics.usage_rollups'), 'metrics.usage_rollups table missing');
    assert.ok(fullSql.includes('CREATE TABLE metrics.metrics_exports'), 'metrics.metrics_exports table missing');
  });

  it('validates platform audit, workflows, alerts, and RBAC migration DDL', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(
      path.join(migrationsDir, '1736450011000_platform_audit_realtime_rbac_workflows_alerts.js')
    );
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');
    assert.ok(fullSql.includes('CREATE SCHEMA IF NOT EXISTS audit'), 'audit schema missing');
    assert.ok(fullSql.includes('CREATE TABLE IF NOT EXISTS audit.audit_events'), 'audit_events table missing');
    assert.ok(fullSql.includes('CREATE SCHEMA IF NOT EXISTS workflows'), 'workflows schema missing');
    assert.ok(fullSql.includes('CREATE TABLE IF NOT EXISTS workflows.definitions'), 'workflows.definitions missing');
    assert.ok(fullSql.includes('CREATE TABLE IF NOT EXISTS workflows.executions'), 'workflows.executions missing');
    assert.ok(fullSql.includes('CREATE SCHEMA IF NOT EXISTS alerts'), 'alerts schema missing');
    assert.ok(fullSql.includes('CREATE TABLE IF NOT EXISTS alerts.rules'), 'alerts.rules missing');
    assert.ok(fullSql.includes('CREATE TABLE IF NOT EXISTS alerts.states'), 'alerts.states missing');
    assert.ok(
      fullSql.includes("role IN ('owner', 'admin', 'developer', 'member', 'viewer', 'billing')"),
      'expanded memberships role constraint missing',
    );
    assert.ok(fullSql.includes('memberships_role_chk'), 'memberships_role_chk constraint missing');

    await assert.rejects(
      () => mod.down(mockPgm),
      /forward-only/,
    );
  });

  it('validates platform runtime foundation migration DDL', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(
      path.join(migrationsDir, '1736450012000_platform_runtime_foundation.js')
    );
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');
    assert.ok(fullSql.includes('ADD COLUMN IF NOT EXISTS status text'), 'workflow status column missing');
    assert.ok(fullSql.includes('step_results jsonb'), 'workflow step_results column missing');
    assert.ok(fullSql.includes('cooldown_seconds integer'), 'alert cooldown column missing');
    assert.ok(fullSql.includes('audit_events_org_project_idx'), 'audit project index missing');

    await assert.rejects(
      () => mod.down(mockPgm),
      /forward-only/,
    );
  });

  it('billing plan-change idempotency migration is additive and safe', async () => {
    const executedSql = [];
    const mockPgm = {
      sql: (statement) => executedSql.push(statement),
    };

    const mod = await import(
      path.join(migrationsDir, '1736450010000_billing_plan_change_idempotency.js')
    );
    await mod.up(mockPgm);

    const fullSql = executedSql.join('\n');
    assert.ok(
      fullSql.includes('CREATE TABLE IF NOT EXISTS billing.plan_change_idempotency'),
      'billing.plan_change_idempotency table missing',
    );
    assert.ok(fullSql.includes('idempotency_key'), 'idempotency_key column missing');
    assert.ok(fullSql.includes('request_hash'), 'request_hash column missing');
    assert.ok(
      fullSql.includes('plan_change_idempotency_pkey'),
      'composite primary key missing',
    );
  });
});

