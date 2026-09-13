/**
 * Password reset tokens (forgot-password flow).
 * Hashed single-use tokens with short TTL — mirror email_verification_tokens shape.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS identity.password_reset_tokens (
      id            uuid PRIMARY KEY,
      user_id       uuid NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
      email         citext NOT NULL,
      token_hash    text NOT NULL,
      expires_at    timestamptz NOT NULL,
      consumed_at   timestamptz NULL,
      created_at    timestamptz NOT NULL DEFAULT now(),
      request_ip    text NULL,
      user_agent    text NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS password_reset_tokens_token_hash_uidx
      ON identity.password_reset_tokens (token_hash);

    CREATE INDEX IF NOT EXISTS password_reset_tokens_user_active_idx
      ON identity.password_reset_tokens (user_id)
      WHERE consumed_at IS NULL;
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    DROP TABLE IF EXISTS identity.password_reset_tokens;
  `);
}
