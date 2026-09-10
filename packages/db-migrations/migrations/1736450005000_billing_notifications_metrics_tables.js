/**
 * Migration: 1736450005000_billing_notifications_metrics_tables
 * Purpose: Create schema tables for billing, notifications, and metrics bounded contexts.
 * References: JOBINN-P3-07 (Billing & Usage), JOBINN-P3-06 (Metrics & Logs), JOBINN-P4-NOTIFICATIONS (Notifications)
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // Ensure schemas exist
  pgm.sql(`CREATE SCHEMA IF NOT EXISTS billing;`);
  pgm.sql(`CREATE SCHEMA IF NOT EXISTS notifications;`);
  pgm.sql(`CREATE SCHEMA IF NOT EXISTS metrics;`);

  // ==========================================
  // 1. BILLING TABLES (P3-07)
  // ==========================================

  // 1.1 plans
  pgm.sql(`
    CREATE TABLE billing.plans (
      code                text NOT NULL,
      version             int NOT NULL,
      name                text NOT NULL,
      description         text NULL,
      is_public           boolean NOT NULL DEFAULT true,
      is_self_serve       boolean NOT NULL DEFAULT true,
      allows_overage      boolean NOT NULL DEFAULT false,
      created_at          timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (code, version),
      CONSTRAINT plans_free_no_overage_chk CHECK (
        NOT (code = 'free' AND allows_overage = true)
      )
    );
  `);

  // 1.2 plan_prices
  pgm.sql(`
    CREATE TABLE billing.plan_prices (
      id                  uuid PRIMARY KEY,
      plan_code           text NOT NULL,
      plan_version        int NOT NULL,
      currency            text NOT NULL DEFAULT 'usd',
      interval            text NOT NULL CHECK (interval IN ('month', 'year')),
      unit_amount_cents   int NOT NULL CHECK (unit_amount_cents >= 0),
      stripe_price_id     text NULL,
      effective_from      timestamptz NOT NULL DEFAULT now(),
      effective_to        timestamptz NULL,
      FOREIGN KEY (plan_code, plan_version) REFERENCES billing.plans(code, version)
    );
  `);

  // 1.3 plan_included_quotas
  pgm.sql(`
    CREATE TABLE billing.plan_included_quotas (
      plan_code           text NOT NULL,
      plan_version        int NOT NULL,
      dimension           text NOT NULL,
      quantity            bigint NOT NULL,
      PRIMARY KEY (plan_code, plan_version, dimension),
      FOREIGN KEY (plan_code, plan_version) REFERENCES billing.plans(code, version)
    );
  `);

  // 1.4 plan_overage_rates
  pgm.sql(`
    CREATE TABLE billing.plan_overage_rates (
      plan_code           text NOT NULL,
      plan_version        int NOT NULL,
      dimension           text NOT NULL,
      unit_amount_micros  bigint NOT NULL,
      PRIMARY KEY (plan_code, plan_version, dimension),
      FOREIGN KEY (plan_code, plan_version) REFERENCES billing.plans(code, version)
    );
  `);

  // 1.5 plan_features
  pgm.sql(`
    CREATE TABLE billing.plan_features (
      plan_code           text NOT NULL,
      plan_version        int NOT NULL,
      feature_key         text NOT NULL,
      is_enabled          boolean NOT NULL DEFAULT false,
      limit_value         bigint NULL,
      PRIMARY KEY (plan_code, plan_version, feature_key),
      FOREIGN KEY (plan_code, plan_version) REFERENCES billing.plans(code, version)
    );
  `);

  // 1.6 billing_profiles
  pgm.sql(`
    CREATE TABLE billing.billing_profiles (
      organization_id         uuid PRIMARY KEY,
      billing_email           text NULL,
      company_name            text NULL,
      country                 text NULL,
      stripe_customer_id      text UNIQUE,
      tax_id                  text NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      updated_at              timestamptz NOT NULL DEFAULT now()
    );
  `);

  // 1.7 subscriptions
  pgm.sql(`
    CREATE TABLE billing.subscriptions (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL UNIQUE,
      plan_code               text NOT NULL,
      plan_version            int NOT NULL,
      status                  text NOT NULL CHECK (status IN (
                                'trialing', 'active', 'past_due', 'canceled', 'paused', 'incomplete'
                              )),
      current_period_start    timestamptz NOT NULL,
      current_period_end      timestamptz NOT NULL,
      cancel_at_period_end    boolean NOT NULL DEFAULT false,
      stripe_subscription_id  text UNIQUE,
      created_at              timestamptz NOT NULL DEFAULT now(),
      updated_at              timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (plan_code, plan_version) REFERENCES billing.plans(code, version)
    );
  `);

  // 1.8 subscription_items
  pgm.sql(`
    CREATE TABLE billing.subscription_items (
      id                      uuid PRIMARY KEY,
      subscription_id         uuid NOT NULL REFERENCES billing.subscriptions(id) ON DELETE CASCADE,
      item_type               text NOT NULL,
      quantity                int NOT NULL DEFAULT 1,
      stripe_subscription_item_id text NULL,
      unit_amount_cents       int NULL,
      metadata                jsonb NOT NULL DEFAULT '{}'::jsonb
    );
  `);

  // 1.9 spend_limits
  pgm.sql(`
    CREATE TABLE billing.spend_limits (
      organization_id         uuid PRIMARY KEY,
      monthly_spend_cap_cents int NULL,
      overage_enabled         boolean NOT NULL DEFAULT true,
      mode                    text NOT NULL DEFAULT 'hard_stop' CHECK (mode IN ('hard_stop', 'alert_only')),
      updated_at              timestamptz NOT NULL DEFAULT now()
    );
  `);

  // 1.10 entitlement_overrides
  pgm.sql(`
    CREATE TABLE billing.entitlement_overrides (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL,
      feature_key             text NULL,
      dimension               text NULL,
      quantity                bigint NULL,
      is_enabled              boolean NULL,
      reason                  text NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      expires_at              timestamptz NULL
    );

    CREATE INDEX entitlement_overrides_org_idx
      ON billing.entitlement_overrides (organization_id);
  `);

  // 1.11 usage_records & dedupe
  pgm.sql(`
    CREATE TABLE billing.usage_records (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL,
      project_id              uuid NULL,
      dimension               text NOT NULL,
      quantity                bigint NOT NULL CHECK (quantity > 0),
      occurred_at             timestamptz NOT NULL,
      billing_period_start    timestamptz NOT NULL,
      dedupe_key              text NOT NULL,
      resource_type           text NULL,
      resource_id             text NULL,
      metadata                jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at              timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT usage_records_dedupe_uq UNIQUE (organization_id, dedupe_key)
    );

    CREATE INDEX usage_records_org_period_idx
      ON billing.usage_records (organization_id, billing_period_start, dimension);

    CREATE TABLE billing.usage_record_dedupe (
      organization_id         uuid NOT NULL,
      dedupe_key              text NOT NULL,
      usage_record_id         uuid NOT NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (organization_id, dedupe_key)
    );
  `);

  // 1.12 invoices & invoice_line_items
  pgm.sql(`
    CREATE TABLE billing.invoices (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL,
      status                  text NOT NULL CHECK (status IN (
                                'draft', 'open', 'paid', 'void', 'uncollectible'
                              )),
      currency                text NOT NULL DEFAULT 'usd',
      period_start            timestamptz NOT NULL,
      period_end              timestamptz NOT NULL,
      subtotal_cents          int NOT NULL DEFAULT 0,
      total_cents             int NOT NULL DEFAULT 0,
      stripe_invoice_id       text UNIQUE,
      hosted_invoice_url      text NULL,
      pdf_blob_key            text NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      finalized_at            timestamptz NULL,
      paid_at                 timestamptz NULL
    );

    CREATE INDEX invoices_org_idx ON billing.invoices (organization_id, created_at DESC);

    CREATE TABLE billing.invoice_line_items (
      id                      uuid PRIMARY KEY,
      invoice_id              uuid NOT NULL REFERENCES billing.invoices(id) ON DELETE CASCADE,
      line_type               text NOT NULL,
      dimension               text NULL,
      description             text NOT NULL,
      quantity                bigint NOT NULL DEFAULT 1,
      unit_amount_cents       int NOT NULL,
      amount_cents            int NOT NULL,
      metadata                jsonb NOT NULL DEFAULT '{}'::jsonb
    );
  `);

  // 1.13 stripe_webhook_events
  pgm.sql(`
    CREATE TABLE billing.stripe_webhook_events (
      stripe_event_id         text PRIMARY KEY,
      event_type              text NOT NULL,
      payload                 jsonb NOT NULL,
      processed_at            timestamptz,
      created_at              timestamptz NOT NULL DEFAULT now()
    );
  `);

  // ==========================================
  // 2. NOTIFICATIONS TABLES (P4-NOTIFICATIONS)
  // ==========================================

  // 2.1 webhook_endpoints
  pgm.sql(`
    CREATE TABLE notifications.webhook_endpoints (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL,
      project_id              uuid NULL,
      url                     text NOT NULL,
      description             text NULL,
      status                  text NOT NULL DEFAULT 'enabled' CHECK (status IN ('enabled', 'disabled')),
      event_filters           jsonb NOT NULL DEFAULT '[]'::jsonb,
      secret_ciphertext       text NOT NULL,
      secret_last4            text NOT NULL,
      grace_secret_ciphertext text NULL,
      grace_secret_last4      text NULL,
      grace_expires_at        timestamptz NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      updated_at              timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX webhook_endpoints_org_idx
      ON notifications.webhook_endpoints (organization_id, status);
  `);

  // 2.2 webhook_deliveries
  pgm.sql(`
    CREATE TABLE notifications.webhook_deliveries (
      id                      uuid PRIMARY KEY,
      organization_id         uuid NOT NULL,
      endpoint_id             uuid NOT NULL REFERENCES notifications.webhook_endpoints(id) ON DELETE CASCADE,
      event_id                text NOT NULL,
      event_type              text NOT NULL,
      payload                 jsonb NOT NULL,
      attempt                 int NOT NULL DEFAULT 0,
      max_attempts            int NOT NULL DEFAULT 8,
      status                  text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_flight', 'delivered', 'failed_permanently')),
      http_status             int NULL,
      last_error              text NULL,
      next_attempt_at         timestamptz NOT NULL DEFAULT now(),
      delivered_at            timestamptz NULL,
      created_at              timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT webhook_deliveries_dedupe_uq UNIQUE (endpoint_id, event_id)
    );

    CREATE INDEX webhook_deliveries_due_idx
      ON notifications.webhook_deliveries (status, next_attempt_at)
      WHERE status IN ('pending', 'in_flight');

    CREATE INDEX webhook_deliveries_endpoint_idx
      ON notifications.webhook_deliveries (endpoint_id, created_at DESC);
  `);

  // 2.3 notification_preferences
  pgm.sql(`
    CREATE TABLE notifications.notification_preferences (
      organization_id         uuid PRIMARY KEY,
      email_spend_limit       boolean NOT NULL DEFAULT true,
      email_usage_threshold   boolean NOT NULL DEFAULT true,
      email_invoice_finalized boolean NOT NULL DEFAULT true,
      email_job_failed        boolean NOT NULL DEFAULT false,
      updated_at              timestamptz NOT NULL DEFAULT now()
    );
  `);

  // ==========================================
  // 3. METRICS TABLES (P3-06)
  // ==========================================

  // 3.1 usage_counters & dedupe
  pgm.sql(`
    CREATE TABLE metrics.usage_counters (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL,
      period_start        timestamptz NOT NULL,
      period_grain        text NOT NULL CHECK (period_grain IN ('hour', 'day')),
      dimension           text NOT NULL,
      dims                jsonb NOT NULL DEFAULT '{}'::jsonb,
      quantity            bigint NOT NULL DEFAULT 0 CHECK (quantity >= 0),
      updated_at          timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT usage_counters_uq UNIQUE (
        organization_id, project_id, period_start, period_grain, dimension, dims
      )
    );

    CREATE INDEX usage_counters_org_period_idx
      ON metrics.usage_counters (organization_id, period_start DESC);

    CREATE TABLE metrics.usage_counter_dedupe (
      organization_id     uuid NOT NULL,
      dedupe_key          text NOT NULL,
      counter_id          uuid NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (organization_id, dedupe_key)
    );
  `);

  // 3.2 usage_rollups_hourly & daily
  pgm.sql(`
    CREATE TABLE metrics.usage_rollups_hourly (
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL,
      hour_start          timestamptz NOT NULL,
      dimension           text NOT NULL,
      quantity            bigint NOT NULL,
      PRIMARY KEY (organization_id, project_id, hour_start, dimension)
    );

    CREATE TABLE metrics.usage_rollups_daily (
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL,
      day_start           date NOT NULL,
      dimension           text NOT NULL,
      quantity            bigint NOT NULL,
      PRIMARY KEY (organization_id, project_id, day_start, dimension)
    );
  `);

  // 3.3 job_timeline_events (bounded <= 200 events, attrs <= 2KB)
  pgm.sql(`
    CREATE TABLE metrics.job_timeline_events (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL,
      job_id              uuid NOT NULL,
      attempt_id          uuid NULL,
      event_type          text NOT NULL,
      occurred_at         timestamptz NOT NULL,
      attrs               jsonb NOT NULL DEFAULT '{}'::jsonb,
      request_id          text NULL,
      trace_id            text NULL,
      created_at          timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX job_timeline_job_idx
      ON metrics.job_timeline_events (job_id, occurred_at);

    CREATE INDEX job_timeline_tenant_idx
      ON metrics.job_timeline_events (organization_id, project_id, occurred_at DESC);
  `);

  // 3.4 log_object_refs (pointers only - no raw bodies in PG)
  pgm.sql(`
    CREATE TABLE metrics.log_object_refs (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL,
      job_id              uuid NOT NULL,
      attempt_id          uuid NULL,
      blob_key            text NOT NULL,
      content_type        text NOT NULL DEFAULT 'application/x-ndjson',
      byte_size           bigint NOT NULL CHECK (byte_size >= 0),
      content_sha256      text NULL,
      compression         text NULL,
      retention_expires_at timestamptz NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT log_object_refs_key_uq UNIQUE (blob_key)
    );

    CREATE INDEX log_object_refs_job_idx
      ON metrics.log_object_refs (job_id, created_at DESC);
  `);

  // 3.5 metrics_exports
  pgm.sql(`
    CREATE TABLE metrics.metrics_exports (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL,
      project_id          uuid NULL,
      period_start        timestamptz NOT NULL,
      period_end          timestamptz NOT NULL,
      granularity         text NOT NULL,
      group_by            text NULL,
      status              text NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
      blob_key            text NULL,
      download_url        text NULL,
      error_message       text NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      completed_at        timestamptz NULL,
      expires_at          timestamptz NULL
    );

    CREATE INDEX metrics_exports_org_idx
      ON metrics.metrics_exports (organization_id, created_at DESC);
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  // Metrics
  pgm.sql(`DROP TABLE IF EXISTS metrics.metrics_exports CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.log_object_refs CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.job_timeline_events CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.usage_rollups_daily CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.usage_rollups_hourly CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.usage_counter_dedupe CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS metrics.usage_counters CASCADE;`);
  pgm.sql(`DROP SCHEMA IF EXISTS metrics CASCADE;`);

  // Notifications
  pgm.sql(`DROP TABLE IF EXISTS notifications.notification_preferences CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS notifications.webhook_deliveries CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS notifications.webhook_endpoints CASCADE;`);
  pgm.sql(`DROP SCHEMA IF EXISTS notifications CASCADE;`);

  // Billing
  pgm.sql(`DROP TABLE IF EXISTS billing.stripe_webhook_events CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.invoice_line_items CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.invoices CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.usage_record_dedupe CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.usage_records CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.entitlement_overrides CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.spend_limits CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.subscription_items CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.subscriptions CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.billing_profiles CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.plan_features CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.plan_overage_rates CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.plan_included_quotas CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.plan_prices CASCADE;`);
  pgm.sql(`DROP TABLE IF EXISTS billing.plans CASCADE;`);
  pgm.sql(`DROP SCHEMA IF EXISTS billing CASCADE;`);
}
