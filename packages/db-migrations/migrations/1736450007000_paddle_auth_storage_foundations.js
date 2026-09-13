/**
 * Migration: 1736450007000_paddle_auth_storage_foundations
 * Purpose: Stripe→Paddle rename, email verify/oauth/totp tables, orphan ledger, plan seeds.
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // --------------------------------------------------------------------------
  // Billing: Stripe → Paddle column/table renames
  // --------------------------------------------------------------------------
  pgm.sql(`
    ALTER TABLE billing.plan_prices
      RENAME COLUMN stripe_price_id TO paddle_price_id;

    ALTER TABLE billing.billing_profiles
      RENAME COLUMN stripe_customer_id TO paddle_customer_id;

    ALTER TABLE billing.subscriptions
      RENAME COLUMN stripe_subscription_id TO paddle_subscription_id;

    ALTER TABLE billing.subscription_items
      RENAME COLUMN stripe_subscription_item_id TO paddle_subscription_item_id;

    ALTER TABLE billing.invoices
      RENAME COLUMN stripe_invoice_id TO paddle_invoice_id;

    ALTER TABLE billing.stripe_webhook_events
      RENAME TO paddle_webhook_events;

    ALTER TABLE billing.paddle_webhook_events
      RENAME COLUMN stripe_event_id TO paddle_event_id;
  `);

  // --------------------------------------------------------------------------
  // Identity: email verification, OAuth, TOTP
  // --------------------------------------------------------------------------
  pgm.sql(`
    ALTER TABLE identity.users
      ADD COLUMN IF NOT EXISTS email_verified_at timestamptz NULL;

    CREATE TABLE IF NOT EXISTS identity.email_verification_tokens (
      id            uuid PRIMARY KEY,
      user_id       uuid NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
      email         citext NOT NULL,
      token_hash    text NOT NULL,
      expires_at    timestamptz NOT NULL,
      consumed_at   timestamptz NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS email_verification_tokens_token_hash_uidx
      ON identity.email_verification_tokens (token_hash);

    CREATE INDEX IF NOT EXISTS email_verification_tokens_user_idx
      ON identity.email_verification_tokens (user_id)
      WHERE consumed_at IS NULL;

    CREATE TABLE IF NOT EXISTS identity.oauth_identities (
      id              uuid PRIMARY KEY,
      user_id         uuid NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
      provider        text NOT NULL,
      provider_subject text NOT NULL,
      email           citext NULL,
      raw_profile     jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at      timestamptz NOT NULL DEFAULT now(),
      updated_at      timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT oauth_identities_provider_chk CHECK (
        provider IN ('github', 'google', 'microsoft')
      ),
      CONSTRAINT oauth_identities_provider_subject_uq UNIQUE (provider, provider_subject)
    );

    CREATE INDEX IF NOT EXISTS oauth_identities_user_idx
      ON identity.oauth_identities (user_id);

    CREATE TABLE IF NOT EXISTS identity.totp_secrets (
      user_id           uuid PRIMARY KEY REFERENCES identity.users (id) ON DELETE CASCADE,
      secret_ciphertext text NOT NULL,
      enabled_at        timestamptz NULL,
      created_at        timestamptz NOT NULL DEFAULT now(),
      updated_at        timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS identity.totp_recovery_codes (
      id              uuid PRIMARY KEY,
      user_id         uuid NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
      code_hash       text NOT NULL,
      consumed_at     timestamptz NULL,
      created_at      timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT totp_recovery_codes_hash_uq UNIQUE (user_id, code_hash)
    );
  `);

  // --------------------------------------------------------------------------
  // Storage orphan ledger
  // --------------------------------------------------------------------------
  pgm.sql(`
    CREATE SCHEMA IF NOT EXISTS storage;

    CREATE TABLE IF NOT EXISTS storage.orphan_objects (
      key               text PRIMARY KEY,
      organization_id   uuid NOT NULL,
      project_id        uuid NOT NULL,
      job_id            uuid NULL,
      content_hash      text NOT NULL,
      byte_size         bigint NOT NULL,
      created_at        timestamptz NOT NULL DEFAULT now(),
      linked_at         timestamptz NULL
    );

    CREATE INDEX IF NOT EXISTS orphan_objects_unlinked_idx
      ON storage.orphan_objects (created_at)
      WHERE linked_at IS NULL;
  `);

  // --------------------------------------------------------------------------
  // Seed Free / Pro / Team plans (paddle_price_id filled at runtime from env)
  // --------------------------------------------------------------------------
  pgm.sql(`
    INSERT INTO billing.plans (code, version, name, description, is_public, is_self_serve, allows_overage)
    VALUES
      ('free', 1, 'Free', 'Developer tier with hard execution caps.', true, true, false),
      ('pro', 1, 'Pro', 'Self-serve production tier with higher quotas.', true, true, true),
      ('team', 1, 'Team', 'Team collaboration with elevated concurrency.', true, true, true)
    ON CONFLICT (code, version) DO NOTHING;

    INSERT INTO billing.plan_prices (
      id, plan_code, plan_version, currency, interval, unit_amount_cents, paddle_price_id
    ) VALUES
      ('018f0000-0000-7000-8000-00000000a001', 'free', 1, 'usd', 'month', 0, NULL),
      ('018f0000-0000-7000-8000-00000000a002', 'pro', 1, 'usd', 'month', 1900, NULL),
      ('018f0000-0000-7000-8000-00000000a003', 'pro', 1, 'usd', 'year', 19000, NULL),
      ('018f0000-0000-7000-8000-00000000a004', 'team', 1, 'usd', 'month', 4900, NULL),
      ('018f0000-0000-7000-8000-00000000a005', 'team', 1, 'usd', 'year', 49000, NULL)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO billing.plan_included_quotas (plan_code, plan_version, dimension, quantity)
    VALUES
      ('free', 1, 'executions', 25000),
      ('free', 1, 'concurrency', 5),
      ('free', 1, 'retention_tier_days', 3),
      ('free', 1, 'seats', 1),
      ('free', 1, 'projects', 1),
      ('free', 1, 'schedules', 5),
      ('pro', 1, 'executions', 500000),
      ('pro', 1, 'concurrency', 25),
      ('pro', 1, 'retention_tier_days', 14),
      ('pro', 1, 'seats', 3),
      ('pro', 1, 'projects', 5),
      ('pro', 1, 'schedules', 50),
      ('team', 1, 'executions', 3000000),
      ('team', 1, 'concurrency', 100),
      ('team', 1, 'retention_tier_days', 30),
      ('team', 1, 'seats', 5),
      ('team', 1, 'projects', 25),
      ('team', 1, 'schedules', 500)
    ON CONFLICT (plan_code, plan_version, dimension) DO NOTHING;

    INSERT INTO billing.plan_features (plan_code, plan_version, feature_key, is_enabled, limit_value)
    VALUES
      ('free', 1, 'schedules', true, 5),
      ('free', 1, 'webhooks', true, 2),
      ('free', 1, 'workflows', false, NULL),
      ('pro', 1, 'schedules', true, 50),
      ('pro', 1, 'webhooks', true, 25),
      ('pro', 1, 'workflows', true, NULL),
      ('team', 1, 'schedules', true, 500),
      ('team', 1, 'webhooks', true, NULL),
      ('team', 1, 'workflows', true, NULL),
      ('team', 1, 'sso', true, NULL),
      ('team', 1, 'audit_export', true, NULL)
    ON CONFLICT (plan_code, plan_version, feature_key) DO NOTHING;
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    DROP TABLE IF EXISTS storage.orphan_objects CASCADE;
    DROP TABLE IF EXISTS identity.totp_recovery_codes CASCADE;
    DROP TABLE IF EXISTS identity.totp_secrets CASCADE;
    DROP TABLE IF EXISTS identity.oauth_identities CASCADE;
    DROP TABLE IF EXISTS identity.email_verification_tokens CASCADE;
    ALTER TABLE identity.users DROP COLUMN IF EXISTS email_verified_at;

    ALTER TABLE billing.paddle_webhook_events
      RENAME COLUMN paddle_event_id TO stripe_event_id;
    ALTER TABLE billing.paddle_webhook_events
      RENAME TO stripe_webhook_events;

    ALTER TABLE billing.invoices
      RENAME COLUMN paddle_invoice_id TO stripe_invoice_id;
    ALTER TABLE billing.subscription_items
      RENAME COLUMN paddle_subscription_item_id TO stripe_subscription_item_id;
    ALTER TABLE billing.subscriptions
      RENAME COLUMN paddle_subscription_id TO stripe_subscription_id;
    ALTER TABLE billing.billing_profiles
      RENAME COLUMN paddle_customer_id TO stripe_customer_id;
    ALTER TABLE billing.plan_prices
      RENAME COLUMN paddle_price_id TO stripe_price_id;
  `);
}
