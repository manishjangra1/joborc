/**
 * Migration: 1736450001000_identity_tables
 * Purpose: Create control-plane physical tables for identity domain.
 * References: JOBORC-P3-03 §11.2 - §11.9
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // 1. identity.organizations (P3-03 §11.2)
  pgm.sql(`
    CREATE TABLE identity.organizations (
      id            uuid PRIMARY KEY,
      name          text NOT NULL,
      slug          text NOT NULL,
      home_region   text NULL,
      created_at    timestamptz NOT NULL DEFAULT now(),
      updated_at    timestamptz NOT NULL DEFAULT now(),
      deleted_at    timestamptz NULL,
      CONSTRAINT organizations_slug_format CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$')
    );

    CREATE UNIQUE INDEX organizations_slug_active_uidx
      ON identity.organizations (slug)
      WHERE deleted_at IS NULL;

    CREATE INDEX organizations_created_at_idx
      ON identity.organizations (created_at);
  `);

  // 2. identity.users (P3-03 §11.3)
  pgm.sql(`
    CREATE TABLE identity.users (
      id                 uuid PRIMARY KEY,
      email              citext NOT NULL,
      email_verified_at  timestamptz NULL,
      password_hash      text NULL,
      name               text NULL,
      created_at         timestamptz NOT NULL DEFAULT now(),
      updated_at         timestamptz NOT NULL DEFAULT now(),
      deleted_at         timestamptz NULL
    );

    CREATE UNIQUE INDEX users_email_active_uidx
      ON identity.users (email)
      WHERE deleted_at IS NULL;
  `);

  // 3. identity.memberships (P3-03 §11.4)
  pgm.sql(`
    CREATE TABLE identity.memberships (
      id               uuid PRIMARY KEY,
      organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
      user_id          uuid NOT NULL REFERENCES identity.users (id),
      role             text NOT NULL,
      created_at       timestamptz NOT NULL DEFAULT now(),
      updated_at       timestamptz NOT NULL DEFAULT now(),
      deleted_at       timestamptz NULL,
      CONSTRAINT memberships_role_chk CHECK (role IN ('owner', 'member'))
    );

    CREATE UNIQUE INDEX memberships_org_user_active_uidx
      ON identity.memberships (organization_id, user_id)
      WHERE deleted_at IS NULL;

    CREATE INDEX memberships_user_id_idx
      ON identity.memberships (user_id)
      WHERE deleted_at IS NULL;
  `);

  // 4. identity.projects (P3-03 §11.5)
  pgm.sql(`
    CREATE TABLE identity.projects (
      id               uuid PRIMARY KEY,
      organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
      name             text NOT NULL,
      slug             text NOT NULL,
      created_at       timestamptz NOT NULL DEFAULT now(),
      updated_at       timestamptz NOT NULL DEFAULT now(),
      deleted_at       timestamptz NULL,
      CONSTRAINT projects_slug_format CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$')
    );

    CREATE UNIQUE INDEX projects_org_slug_active_uidx
      ON identity.projects (organization_id, slug)
      WHERE deleted_at IS NULL;

    CREATE INDEX projects_organization_id_idx
      ON identity.projects (organization_id)
      WHERE deleted_at IS NULL;
  `);

  // 5. identity.sessions (P3-03 §11.6)
  pgm.sql(`
    CREATE TABLE identity.sessions (
      id            uuid PRIMARY KEY,
      user_id       uuid NOT NULL REFERENCES identity.users (id),
      token_hash    text NOT NULL,
      user_agent    text NULL,
      ip_inet       inet NULL,
      expires_at    timestamptz NOT NULL,
      revoked_at    timestamptz NULL,
      created_at    timestamptz NOT NULL DEFAULT now(),
      last_seen_at  timestamptz NULL
    );

    CREATE UNIQUE INDEX sessions_token_hash_uidx ON identity.sessions (token_hash);
    CREATE INDEX sessions_user_id_idx ON identity.sessions (user_id);
    CREATE INDEX sessions_expires_at_idx ON identity.sessions (expires_at)
      WHERE revoked_at IS NULL;
  `);

  // 6. identity.invitations (P3-03 §11.7)
  pgm.sql(`
    CREATE TABLE identity.invitations (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL REFERENCES identity.organizations (id),
      email               citext NOT NULL,
      role                text NOT NULL,
      token_hash          text NOT NULL,
      invited_by_user_id  uuid NULL REFERENCES identity.users (id),
      expires_at          timestamptz NOT NULL,
      accepted_at         timestamptz NULL,
      revoked_at          timestamptz NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT invitations_role_chk CHECK (role IN ('owner', 'member'))
    );

    CREATE UNIQUE INDEX invitations_token_hash_uidx ON identity.invitations (token_hash);
    CREATE INDEX invitations_org_email_idx
      ON identity.invitations (organization_id, email)
      WHERE accepted_at IS NULL AND revoked_at IS NULL;
  `);

  // 7. identity.api_keys (P3-03 §11.8)
  pgm.sql(`
    CREATE TABLE identity.api_keys (
      id                  uuid PRIMARY KEY,
      organization_id     uuid NOT NULL,
      project_id          uuid NOT NULL REFERENCES identity.projects (id),
      created_by_user_id  uuid NULL REFERENCES identity.users (id),
      name                text NOT NULL,
      key_prefix          text NOT NULL,
      key_hash            text NOT NULL,
      scopes              jsonb NULL,
      last_used_at        timestamptz NULL,
      expires_at          timestamptz NULL,
      revoked_at          timestamptz NULL,
      created_at          timestamptz NOT NULL DEFAULT now(),
      updated_at          timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT api_keys_prefix_len CHECK (char_length(key_prefix) BETWEEN 8 AND 32)
    );

    CREATE UNIQUE INDEX api_keys_key_prefix_uidx ON identity.api_keys (key_prefix);
    CREATE INDEX api_keys_project_id_idx ON identity.api_keys (project_id)
      WHERE revoked_at IS NULL;
    CREATE INDEX api_keys_organization_id_idx ON identity.api_keys (organization_id)
      WHERE revoked_at IS NULL;
  `);

  // 8. identity.outbox_messages (P3-03 §11.9)
  pgm.sql(`
    CREATE TABLE identity.outbox_messages (
      id                uuid PRIMARY KEY,
      organization_id   uuid NOT NULL,
      project_id        uuid NULL,
      aggregate_type    text NOT NULL,
      aggregate_id      uuid NOT NULL,
      event_type        text NOT NULL,
      payload           jsonb NOT NULL,
      headers           jsonb NOT NULL DEFAULT '{}'::jsonb,
      occurred_at       timestamptz NOT NULL,
      created_at        timestamptz NOT NULL DEFAULT now(),
      published_at      timestamptz NULL,
      publish_attempts  int NOT NULL DEFAULT 0,
      available_at      timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX identity_outbox_unpublished_idx
      ON identity.outbox_messages (available_at, created_at)
      WHERE published_at IS NULL;
  `);
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql(`
    DROP TABLE IF EXISTS identity.outbox_messages CASCADE;
    DROP TABLE IF EXISTS identity.api_keys CASCADE;
    DROP TABLE IF EXISTS identity.invitations CASCADE;
    DROP TABLE IF EXISTS identity.sessions CASCADE;
    DROP TABLE IF EXISTS identity.projects CASCADE;
    DROP TABLE IF EXISTS identity.memberships CASCADE;
    DROP TABLE IF EXISTS identity.users CASCADE;
    DROP TABLE IF EXISTS identity.organizations CASCADE;
  `);
}
