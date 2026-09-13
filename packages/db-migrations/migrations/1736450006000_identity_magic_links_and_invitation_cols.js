/**
 * Migration: 1736450006000_identity_magic_links_and_invitation_cols
 * Purpose: Durable magic-link tokens + invitation acceptance metadata for multi-instance API.
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS identity.magic_link_tokens (
      id            uuid PRIMARY KEY,
      email         citext NOT NULL,
      token_hash    text NOT NULL,
      expires_at    timestamptz NOT NULL,
      consumed_at   timestamptz NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS magic_link_tokens_token_hash_uidx
      ON identity.magic_link_tokens (token_hash);

    CREATE INDEX IF NOT EXISTS magic_link_tokens_email_idx
      ON identity.magic_link_tokens (email)
      WHERE consumed_at IS NULL;

    ALTER TABLE identity.invitations
      ADD COLUMN IF NOT EXISTS accepted_by_user_id uuid NULL REFERENCES identity.users (id),
      ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    ALTER TABLE identity.invitations
      DROP COLUMN IF EXISTS accepted_by_user_id,
      DROP COLUMN IF EXISTS updated_at;

    DROP TABLE IF EXISTS identity.magic_link_tokens CASCADE;
  `);
}
