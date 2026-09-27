/**
 * Migration: 1736450010000_billing_plan_change_idempotency
 * Purpose: Persist Idempotency-Key for billing plan-change mutations.
 * Additive only — does not alter or drop existing billing tables.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS billing.plan_change_idempotency (
      organization_id     uuid NOT NULL,
      idempotency_key     text NOT NULL,
      request_hash        text NOT NULL,
      result_plan_code    text NOT NULL,
      result_plan_version integer NOT NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT plan_change_idempotency_pkey PRIMARY KEY (organization_id, idempotency_key),
      CONSTRAINT plan_change_idempotency_key_len CHECK (char_length(idempotency_key) BETWEEN 1 AND 256)
    );
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`DROP TABLE IF EXISTS billing.plan_change_idempotency CASCADE;`);
}
