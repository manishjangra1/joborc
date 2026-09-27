/**
 * Shared helpers for UI demo seed/clean scripts.
 * Marker: queues `ui-demo-*`, job types `ui.demo.*`, schedules `ui-demo-*`, workers `ui-demo-worker-*`
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const require = createRequire(import.meta.url);

export const SEED = {
  email: process.env.SEED_USER_EMAIL || 'dev.jangramanish@gmail.com',
  orgSlug: process.env.SEED_ORG_SLUG || 'manish-org',
  projectSlug: process.env.SEED_PROJECT_SLUG || 'project-one',
  marker: 'ui-demo',
  queuePrefix: 'ui-demo-',
  jobTypePrefix: 'ui.demo.',
  schedulePrefix: 'ui-demo-',
  workerPrefix: 'ui-demo-worker-',
  idempotencyPrefix: 'ui-demo:',
};

export async function loadPg() {
  const pgPkg = require.resolve('pg', {
    paths: [path.join(repoRoot, 'packages/db-migrations')],
  });
  const mod = await import(pathToFileURL(pgPkg).href);
  return mod.default ?? mod;
}

export async function loadRedis() {
  try {
    const redisPkg = require.resolve('redis', {
      paths: [path.join(repoRoot, 'packages/infra-jobs-redis')],
    });
    const mod = await import(pathToFileURL(redisPkg).href);
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

export function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }
  return url;
}

export async function resolveTenant(client) {
  const userRes = await client.query(
    `SELECT id, email FROM identity.users WHERE lower(email) = lower($1) LIMIT 1`,
    [SEED.email],
  );
  if (!userRes.rows[0]) {
    throw new Error(`User not found: ${SEED.email}`);
  }
  const user = userRes.rows[0];

  const orgRes = await client.query(
    `SELECT id, slug, name FROM identity.organizations
     WHERE slug = $1 AND deleted_at IS NULL LIMIT 1`,
    [SEED.orgSlug],
  );
  if (!orgRes.rows[0]) {
    throw new Error(`Organization not found: slug=${SEED.orgSlug}`);
  }
  const org = orgRes.rows[0];

  const membership = await client.query(
    `SELECT 1 FROM identity.memberships
     WHERE organization_id = $1 AND user_id = $2 LIMIT 1`,
    [org.id, user.id],
  );
  if (!membership.rows[0]) {
    console.warn(
      `Warning: user ${SEED.email} is not a member of org ${SEED.orgSlug} (continuing anyway)`,
    );
  }

  const projectRes = await client.query(
    `SELECT id, slug, name, organization_id FROM identity.projects
     WHERE organization_id = $1 AND slug = $2 AND deleted_at IS NULL LIMIT 1`,
    [org.id, SEED.projectSlug],
  );
  if (!projectRes.rows[0]) {
    throw new Error(
      `Project not found: org=${SEED.orgSlug} project=${SEED.projectSlug}`,
    );
  }
  const project = projectRes.rows[0];

  return { user, org, project };
}

export function uuid() {
  return crypto.randomUUID();
}
