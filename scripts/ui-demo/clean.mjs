#!/usr/bin/env node
/**
 * Remove ALL UI demo seed data for the target org/project.
 * Does NOT delete the user, organization, or project.
 *
 * Defaults match seed.mjs (email / manish-org / project-one).
 *
 * Required: DATABASE_URL
 * Optional: REDIS_URL (clears ui-demo worker presence)
 *
 * Usage:
 *   DATABASE_URL=... REDIS_URL=... node scripts/ui-demo/clean.mjs
 *   pnpm ui-demo:clean
 */
import {
  SEED,
  loadPg,
  loadRedis,
  requireDatabaseUrl,
  resolveTenant,
} from './shared.mjs';

async function main() {
  const databaseUrl = requireDatabaseUrl();
  const { Client } = await loadPg();
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  const counts = {
    dlq: 0,
    attempts: 0,
    idempotency: 0,
    jobs: 0,
    queues: 0,
    scheduleRuns: 0,
    schedules: 0,
    workers: 0,
  };

  try {
    const { user, org, project } = await resolveTenant(client);
    console.log('=== UI demo clean ===');
    console.log(`User:    ${user.email}`);
    console.log(`Org:     ${org.slug} (${org.id})`);
    console.log(`Project: ${project.slug} (${project.id})`);
    console.log('Scope:   ui-demo-* queues, ui.demo.* jobs, ui-demo-* schedules, ui-demo-worker-*');

    await client.query('BEGIN');

    // Collect demo job ids
    const jobIdsRes = await client.query(
      `SELECT id FROM jobs.jobs
       WHERE project_id = $1
         AND (
           job_type LIKE $2
           OR idempotency_key LIKE $3
           OR queue_id IN (
             SELECT id FROM jobs.queues WHERE project_id = $1 AND name LIKE $4
           )
         )`,
      [
        project.id,
        `${SEED.jobTypePrefix}%`,
        `${SEED.idempotencyPrefix}%`,
        `${SEED.queuePrefix}%`,
      ],
    );
    const jobIds = jobIdsRes.rows.map((r) => r.id);

    if (jobIds.length > 0) {
      const dlq = await client.query(
        `DELETE FROM jobs.dead_letter_jobs
         WHERE project_id = $1 AND job_id = ANY($2::uuid[])`,
        [project.id, jobIds],
      );
      counts.dlq = dlq.rowCount ?? 0;

      const attempts = await client.query(
        `DELETE FROM jobs.job_attempts
         WHERE project_id = $1 AND job_id = ANY($2::uuid[])`,
        [project.id, jobIds],
      );
      counts.attempts = attempts.rowCount ?? 0;

      const idem = await client.query(
        `DELETE FROM jobs.idempotency_keys
         WHERE project_id = $1
           AND (key LIKE $2 OR job_id = ANY($3::uuid[]))`,
        [project.id, `${SEED.idempotencyPrefix}%`, jobIds],
      );
      counts.idempotency = idem.rowCount ?? 0;

      // Best-effort outbox cleanup
      try {
        await client.query(
          `DELETE FROM jobs.outbox_messages
           WHERE project_id = $1 AND aggregate_id = ANY($2::uuid[])`,
          [project.id, jobIds],
        );
      } catch {
        /* ignore */
      }

      const jobs = await client.query(
        `DELETE FROM jobs.jobs
         WHERE project_id = $1 AND id = ANY($2::uuid[])`,
        [project.id, jobIds],
      );
      counts.jobs = jobs.rowCount ?? 0;
    }

    // Schedules
    const scheduleIdsRes = await client.query(
      `SELECT id FROM schedules.schedules
       WHERE project_id = $1
         AND (
           name LIKE $2
           OR (metadata ? 'uiDemoSeed')
         )`,
      [project.id, `${SEED.schedulePrefix}%`],
    );
    const scheduleIds = scheduleIdsRes.rows.map((r) => r.id);
    if (scheduleIds.length > 0) {
      const runs = await client.query(
        `DELETE FROM schedules.schedule_runs
         WHERE project_id = $1 AND schedule_id = ANY($2::uuid[])`,
        [project.id, scheduleIds],
      );
      counts.scheduleRuns = runs.rowCount ?? 0;

      const schedules = await client.query(
        `DELETE FROM schedules.schedules
         WHERE project_id = $1 AND id = ANY($2::uuid[])`,
        [project.id, scheduleIds],
      );
      counts.schedules = schedules.rowCount ?? 0;
    }

    // Queues — hard-delete all ui-demo queues once jobs are gone
    const queues = await client.query(
      `DELETE FROM jobs.queues
       WHERE project_id = $1
         AND name LIKE $2
         AND NOT EXISTS (
           SELECT 1 FROM jobs.jobs j WHERE j.queue_id = jobs.queues.id
         )`,
      [project.id, `${SEED.queuePrefix}%`],
    );
    counts.queues = queues.rowCount ?? 0;

    await client.query('COMMIT');
    console.log('\nPostgres deleted:');
    console.log(`  dead_letter_jobs: ${counts.dlq}`);
    console.log(`  job_attempts:     ${counts.attempts}`);
    console.log(`  idempotency_keys: ${counts.idempotency}`);
    console.log(`  jobs:             ${counts.jobs}`);
    console.log(`  schedule_runs:    ${counts.scheduleRuns}`);
    console.log(`  schedules:        ${counts.schedules}`);
    console.log(`  queues:           ${counts.queues}`);

    // Redis workers
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      console.warn('\nREDIS_URL not set — skipping worker presence cleanup');
      console.log('\nDone. User / org / project were NOT deleted.');
      return;
    }

    const redisMod = await loadRedis();
    if (!redisMod?.createClient) {
      console.warn('redis package not resolvable — skipping worker presence cleanup');
      return;
    }

    const redis = redisMod.createClient({ url: redisUrl });
    redis.on('error', (err) => console.error('Redis error', err.message));
    await redis.connect();
    try {
      const indexKey = `joborc:presence:index:${org.id}:${project.id}`;
      const members = await redis.sMembers(indexKey);
      for (const workerId of members) {
        if (!workerId.startsWith(SEED.workerPrefix)) continue;
        await redis.del(`joborc:presence:${org.id}:${project.id}:${workerId}`);
        await redis.sRem(indexKey, workerId);
        counts.workers += 1;
        console.log(`Removed worker presence: ${workerId}`);
      }
      // Also delete known seed workers even if not in index
      for (const workerId of ['ui-demo-worker-1', 'ui-demo-worker-2']) {
        const key = `joborc:presence:${org.id}:${project.id}:${workerId}`;
        const n = await redis.del(key);
        if (n) {
          await redis.sRem(indexKey, workerId);
          if (!members.includes(workerId)) counts.workers += 1;
        }
      }
      console.log(`  workers (redis):  ${counts.workers}`);
    } finally {
      await redis.quit();
    }

    console.log('\nDone. User / org / project were NOT deleted.');
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* ignore */
    }
    console.error('Clean failed:', err.message || err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
