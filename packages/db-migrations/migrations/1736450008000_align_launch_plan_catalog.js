/**
 * Align billing catalog to self-serve launch pricing ($19 Pro / $49 Team)
 * and full quota dimensions shown in the dashboard.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    -- Prices: Pro $19 / $190, Team $49 / $490
    UPDATE billing.plan_prices
    SET unit_amount_cents = 1900
    WHERE id = '018f0000-0000-7000-8000-00000000a002'
      AND plan_code = 'pro' AND interval = 'month';

    UPDATE billing.plan_prices
    SET unit_amount_cents = 19000
    WHERE id = '018f0000-0000-7000-8000-00000000a003'
      AND plan_code = 'pro' AND interval = 'year';

    UPDATE billing.plan_prices
    SET unit_amount_cents = 4900
    WHERE id = '018f0000-0000-7000-8000-00000000a004'
      AND plan_code = 'team' AND interval = 'month';

    UPDATE billing.plan_prices
    SET unit_amount_cents = 49000
    WHERE id = '018f0000-0000-7000-8000-00000000a005'
      AND plan_code = 'team' AND interval = 'year';

    -- Descriptions
    UPDATE billing.plans SET
      description = 'Developer tier with hard execution caps. No overage.'
    WHERE code = 'free' AND version = 1;

    UPDATE billing.plans SET
      description = 'Production jobs for indie builders — higher limits, workflows, optional overage.'
    WHERE code = 'pro' AND version = 1;

    UPDATE billing.plans SET
      description = 'Team collaboration with elevated quotas, SSO, and audit export.'
    WHERE code = 'team' AND version = 1;

    -- Full included quotas (upsert)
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
    ON CONFLICT (plan_code, plan_version, dimension)
    DO UPDATE SET quantity = EXCLUDED.quantity;

    -- Feature flags / limits
    INSERT INTO billing.plan_features (plan_code, plan_version, feature_key, is_enabled, limit_value)
    VALUES
      ('free', 1, 'schedules', true, 5),
      ('free', 1, 'webhooks', true, 2),
      ('free', 1, 'workflows', false, NULL),
      ('free', 1, 'sso', false, NULL),
      ('free', 1, 'audit_export', false, NULL),
      ('pro', 1, 'schedules', true, 50),
      ('pro', 1, 'webhooks', true, 25),
      ('pro', 1, 'workflows', true, NULL),
      ('pro', 1, 'sso', false, NULL),
      ('pro', 1, 'audit_export', false, NULL),
      ('team', 1, 'schedules', true, 500),
      ('team', 1, 'webhooks', true, NULL),
      ('team', 1, 'workflows', true, NULL),
      ('team', 1, 'sso', true, NULL),
      ('team', 1, 'audit_export', true, NULL)
    ON CONFLICT (plan_code, plan_version, feature_key)
    DO UPDATE SET
      is_enabled = EXCLUDED.is_enabled,
      limit_value = EXCLUDED.limit_value;
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    UPDATE billing.plan_prices SET unit_amount_cents = 2900
    WHERE id = '018f0000-0000-7000-8000-00000000a002';
    UPDATE billing.plan_prices SET unit_amount_cents = 29000
    WHERE id = '018f0000-0000-7000-8000-00000000a003';
    UPDATE billing.plan_prices SET unit_amount_cents = 9900
    WHERE id = '018f0000-0000-7000-8000-00000000a004';
    UPDATE billing.plan_prices SET unit_amount_cents = 99000
    WHERE id = '018f0000-0000-7000-8000-00000000a005';
  `);
}
