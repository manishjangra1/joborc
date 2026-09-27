#!/usr/bin/env node
/**
 * Seed UI demo data for a specific user/org/project.
 *
 * Defaults:
 *   SEED_USER_EMAIL=dev.jangramanish@gmail.com
 *   SEED_ORG_SLUG=manish-org
 *   SEED_PROJECT_SLUG=project-one
 *
 * Required: DATABASE_URL
 * Optional: REDIS_URL (worker presence; long TTL for UI testing)
 *
 * Usage:
 *   DATABASE_URL=... REDIS_URL=... node scripts/ui-demo/seed.mjs
 *   pnpm ui-demo:seed
 *
 * Clean with: node scripts/ui-demo/clean.mjs
 */
import {
  SEED,
  loadPg,
  loadRedis,
  requireDatabaseUrl,
  resolveTenant,
  uuid,
} from './shared.mjs';

const WORKER_TTL_SECONDS = Number(process.env.SEED_WORKER_TTL_SECONDS || 86400);

async function main() {
  const databaseUrl = requireDatabaseUrl();
  const { Client } = await loadPg();
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const { user, org, project } = await resolveTenant(client);
    console.log('=== UI demo seed ===');
    console.log(`User:    ${user.email} (${user.id})`);
    console.log(`Org:     ${org.slug} (${org.id})`);
    console.log(`Project: ${project.slug} (${project.id})`);

    await client.query('BEGIN');

    // --- Queues ---
    const queueDefs = [
      { name: 'ui-demo-emails', concurrency: 10, paused: false, description: 'UI demo emails queue' },
      { name: 'ui-demo-billing', concurrency: 5, paused: false, description: 'UI demo billing queue' },
      { name: 'ui-demo-priority', concurrency: 3, paused: true, description: 'UI demo paused priority queue' },
    ];

    const queues = {};
    for (const q of queueDefs) {
      const existing = await client.query(
        `SELECT id FROM jobs.queues
         WHERE project_id = $1 AND name = $2 AND deleted_at IS NULL`,
        [project.id, q.name],
      );
      if (existing.rows[0]) {
        queues[q.name] = existing.rows[0].id;
        await client.query(
          `UPDATE jobs.queues
           SET concurrency_limit = $2, is_paused = $3, description = $4, updated_at = now()
           WHERE id = $1`,
          [queues[q.name], q.concurrency, q.paused, q.description],
        );
      } else {
        const id = uuid();
        await client.query(
          `INSERT INTO jobs.queues (
             id, organization_id, project_id, name, description,
             concurrency_limit, default_priority, visibility_timeout_seconds, is_paused
           ) VALUES ($1,$2,$3,$4,$5,$6,0,30,$7)`,
          [id, org.id, project.id, q.name, q.description, q.concurrency, q.paused],
        );
        queues[q.name] = id;
      }
      console.log(`Queue: ${q.name} (${queues[q.name]})${q.paused ? ' [paused]' : ''}`);
    }

    // --- Jobs across statuses ---
    // Wipe previous demo jobs first (idempotent re-seed)
    await deleteDemoJobs(client, org.id, project.id);

    const now = new Date();
    const jobSpecs = [
      // queued
      ...[1, 2, 3].map((n) => ({
        queue: 'ui-demo-emails',
        jobType: 'ui.demo.email.send',
        status: 'queued',
        attemptCount: 0,
        payload: { to: `user${n}@example.com`, seed: true, n },
      })),
      // running
      {
        queue: 'ui-demo-emails',
        jobType: 'ui.demo.email.send',
        status: 'running',
        attemptCount: 1,
        lockedBy: 'ui-demo-worker-1',
        startedAt: new Date(now.getTime() - 30_000),
        payload: { to: 'running@example.com', seed: true },
      },
      // succeeded
      ...[1, 2].map((n) => ({
        queue: 'ui-demo-billing',
        jobType: 'ui.demo.invoice.generate',
        status: 'succeeded',
        attemptCount: 1,
        startedAt: new Date(now.getTime() - 120_000),
        finishedAt: new Date(now.getTime() - 90_000),
        payload: { invoiceId: `inv-seed-${n}`, seed: true },
      })),
      // retrying
      {
        queue: 'ui-demo-billing',
        jobType: 'ui.demo.payment.charge',
        status: 'retrying',
        attemptCount: 2,
        maxAttempts: 5,
        lastErrorCode: 'JOBORC-WORKER-HANDLER',
        lastErrorMessage: 'Transient payment gateway timeout',
        payload: { orderId: 'ord-seed-1', seed: true },
      },
      // cancelled
      {
        queue: 'ui-demo-priority',
        jobType: 'ui.demo.report.export',
        status: 'cancelled',
        attemptCount: 0,
        finishedAt: new Date(now.getTime() - 60_000),
        payload: { report: 'weekly', seed: true },
      },
      // failed → will also go to DLQ
      ...[1, 2, 3].map((n) => ({
        queue: 'ui-demo-emails',
        jobType: 'ui.demo.webhook.deliver',
        status: 'failed',
        attemptCount: 5,
        maxAttempts: 5,
        lastErrorCode: 'JOBORC-WORKER-HANDLER',
        lastErrorMessage: `No handler registered for jobType ui.demo.webhook.deliver (#${n})`,
        finishedAt: new Date(now.getTime() - 10_000 * n),
        deadLetter: true,
        payload: { url: `https://example.com/hook/${n}`, seed: true, n },
      })),
    ];

    let jobCount = 0;
    let attemptCount = 0;
    let dlqCount = 0;

    for (const [idx, spec] of jobSpecs.entries()) {
      const jobId = uuid();
      const queueId = queues[spec.queue];
      const payload = JSON.stringify(spec.payload);
      const payloadBytes = Buffer.byteLength(payload, 'utf8');
      const idempotencyKey = `${SEED.idempotencyPrefix}${Date.now()}-${idx}`;

      await client.query(
        `INSERT INTO jobs.jobs (
           id, organization_id, project_id, queue_id, job_type, status, priority,
           run_at, version, attempt_count, max_attempts, idempotency_key,
           payload_storage, payload_inline, payload_bytes,
           locked_by_worker_id, last_error_code, last_error_message,
           started_at, finished_at, created_at, updated_at
         ) VALUES (
           $1,$2,$3,$4,$5,$6,$7,
           now(), 1, $8, $9, $10,
           'inline', $11::jsonb, $12,
           $13, $14, $15,
           $16, $17, now(), now()
         )`,
        [
          jobId,
          org.id,
          project.id,
          queueId,
          spec.jobType,
          spec.status,
          spec.priority ?? 0,
          spec.attemptCount ?? 0,
          spec.maxAttempts ?? 5,
          idempotencyKey,
          payload,
          payloadBytes,
          spec.lockedBy ?? null,
          spec.lastErrorCode ?? null,
          spec.lastErrorMessage ?? null,
          spec.startedAt ?? null,
          spec.finishedAt ?? null,
        ],
      );
      jobCount += 1;

      // Attempts for non-queued jobs
      if ((spec.attemptCount ?? 0) > 0) {
        for (let a = 1; a <= spec.attemptCount; a++) {
          const attemptId = uuid();
          const isLast = a === spec.attemptCount;
          let attemptStatus = 'failed';
          if (spec.status === 'succeeded' && isLast) attemptStatus = 'succeeded';
          if (spec.status === 'running' && isLast) attemptStatus = 'running';
          if (spec.status === 'retrying' && isLast) attemptStatus = 'failed';

          await client.query(
            `INSERT INTO jobs.job_attempts (
               id, organization_id, project_id, job_id, attempt_number, status,
               worker_id, error_code, error_message, started_at, finished_at, duration_ms
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [
              attemptId,
              org.id,
              project.id,
              jobId,
              a,
              attemptStatus,
              spec.lockedBy || 'ui-demo-worker-1',
              attemptStatus === 'failed' ? spec.lastErrorCode ?? 'JOBORC-WORKER-HANDLER' : null,
              attemptStatus === 'failed' ? spec.lastErrorMessage ?? 'seed failure' : null,
              new Date(now.getTime() - 60_000 * (spec.attemptCount - a + 1)),
              attemptStatus === 'running' ? null : new Date(now.getTime() - 50_000 * (spec.attemptCount - a + 1)),
              attemptStatus === 'running' ? null : 1200 + a * 100,
            ],
          );
          attemptCount += 1;

          if (spec.deadLetter && isLast) {
            await client.query(
              `INSERT INTO jobs.dead_letter_jobs (
                 id, organization_id, project_id, job_id, queue_id,
                 reason_code, reason_detail, last_attempt_id, dead_lettered_at
               ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now())
               ON CONFLICT (job_id) DO NOTHING`,
              [
                uuid(),
                org.id,
                project.id,
                jobId,
                queueId,
                'MAX_ATTEMPTS_EXCEEDED',
                spec.lastErrorMessage ?? 'Exhausted retries (UI demo seed)',
                attemptId,
              ],
            );
            dlqCount += 1;
          }
        }
      }
    }

    // --- Schedules ---
    await client.query(
      `DELETE FROM schedules.schedule_runs
       WHERE project_id = $1
         AND schedule_id IN (
           SELECT id FROM schedules.schedules
           WHERE project_id = $1 AND name LIKE $2
         )`,
      [project.id, `${SEED.schedulePrefix}%`],
    );
    await client.query(
      `DELETE FROM schedules.schedules
       WHERE project_id = $1 AND name LIKE $2`,
      [project.id, `${SEED.schedulePrefix}%`],
    );

    const scheduleDefs = [
      {
        name: 'ui-demo-hourly-digest',
        cron: '0 * * * *',
        queue: 'ui-demo-emails',
        jobType: 'ui.demo.email.digest',
        status: 'active',
      },
      {
        name: 'ui-demo-daily-report',
        cron: '0 9 * * *',
        queue: 'ui-demo-billing',
        jobType: 'ui.demo.report.daily',
        status: 'active',
      },
      {
        name: 'ui-demo-paused-sync',
        cron: '*/15 * * * *',
        queue: 'ui-demo-priority',
        jobType: 'ui.demo.sync.run',
        status: 'paused',
      },
    ];

    let scheduleCount = 0;
    for (const s of scheduleDefs) {
      const id = uuid();
      const nextRun =
        s.status === 'active' ? new Date(now.getTime() + 15 * 60_000) : null;
      await client.query(
        `INSERT INTO schedules.schedules (
           id, organization_id, project_id, name, description, kind,
           cron_expression, timezone, queue_name, job_type, payload_inline,
           catch_up_cursor_at, next_run_at, last_fire_at, status, paused_at,
           created_by_actor_id, metadata
         ) VALUES (
           $1,$2,$3,$4,$5,'cron',
           $6,'UTC',$7,$8,$9::jsonb,
           now(), $10, $11, $12, $13,
           $14, $15::jsonb
         )`,
        [
          id,
          org.id,
          project.id,
          s.name,
          'UI demo seed schedule',
          s.cron,
          s.queue,
          s.jobType,
          JSON.stringify({ seed: true, marker: SEED.marker }),
          nextRun,
          s.status === 'active' ? new Date(now.getTime() - 3600_000) : null,
          s.status,
          s.status === 'paused' ? now : null,
          user.id,
          JSON.stringify({ uiDemoSeed: true, marker: SEED.marker }),
        ],
      );
      scheduleCount += 1;
      console.log(`Schedule: ${s.name} [${s.status}]`);
    }

    await client.query('COMMIT');
    console.log(`\nPostgres seeded: ${Object.keys(queues).length} queues, ${jobCount} jobs, ${attemptCount} attempts, ${dlqCount} DLQ, ${scheduleCount} schedules`);

    // --- Workers (Redis presence) ---
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      console.warn('REDIS_URL not set — skipping worker presence seed');
      return;
    }

    const redisMod = await loadRedis();
    if (!redisMod?.createClient) {
      console.warn('redis package not resolvable — skipping worker presence seed');
      return;
    }

    const redis = redisMod.createClient({ url: redisUrl });
    redis.on('error', (err) => console.error('Redis error', err.message));
    await redis.connect();

    try {
      const workers = [
        {
          workerId: 'ui-demo-worker-1',
          queues: ['ui-demo-emails', 'ui-demo-billing'],
          activeJobCount: 1,
        },
        {
          workerId: 'ui-demo-worker-2',
          queues: ['ui-demo-priority'],
          activeJobCount: 0,
        },
      ];

      const indexKey = `joborc:presence:index:${org.id}:${project.id}`;
      for (const w of workers) {
        const key = `joborc:presence:${org.id}:${project.id}:${w.workerId}`;
        const body = JSON.stringify({
          workerId: w.workerId,
          organizationId: org.id,
          projectId: project.id,
          queues: w.queues,
          version: 'ui-demo-seed',
          startedAt: new Date(now.getTime() - 600_000).toISOString(),
          lastHeartbeatAt: now.toISOString(),
          lastClaimAt: new Date(now.getTime() - 30_000).toISOString(),
          activeJobCount: w.activeJobCount,
        });
        await redis.set(key, body, { EX: WORKER_TTL_SECONDS });
        await redis.sAdd(indexKey, w.workerId);
        console.log(`Worker presence: ${w.workerId} (TTL ${WORKER_TTL_SECONDS}s)`);
      }
    } finally {
      await redis.quit();
    }

    console.log('\nDone. Refresh dashboard Jobs / Queues / Workers / Dead letter / Scheduler.');
    console.log('Clean with: pnpm ui-demo:clean');
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* ignore */
    }
    console.error('Seed failed:', err.message || err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

async function deleteDemoJobs(client, organizationId, projectId) {
  await client.query(
    `DELETE FROM jobs.dead_letter_jobs
     WHERE project_id = $1
       AND job_id IN (
         SELECT j.id FROM jobs.jobs j
         WHERE j.project_id = $1
           AND (
             j.job_type LIKE $2
             OR j.idempotency_key LIKE $3
             OR j.queue_id IN (
               SELECT id FROM jobs.queues WHERE project_id = $1 AND name LIKE $4
             )
           )
       )`,
    [projectId, `${SEED.jobTypePrefix}%`, `${SEED.idempotencyPrefix}%`, `${SEED.queuePrefix}%`],
  );

  await client.query(
    `DELETE FROM jobs.job_attempts
     WHERE project_id = $1
       AND job_id IN (
         SELECT j.id FROM jobs.jobs j
         WHERE j.project_id = $1
           AND (
             j.job_type LIKE $2
             OR j.idempotency_key LIKE $3
             OR j.queue_id IN (
               SELECT id FROM jobs.queues WHERE project_id = $1 AND name LIKE $4
             )
           )
       )`,
    [projectId, `${SEED.jobTypePrefix}%`, `${SEED.idempotencyPrefix}%`, `${SEED.queuePrefix}%`],
  );

  await client.query(
    `DELETE FROM jobs.idempotency_keys
     WHERE project_id = $1 AND key LIKE $2`,
    [projectId, `${SEED.idempotencyPrefix}%`],
  );

  await client.query(
    `DELETE FROM jobs.outbox_messages
     WHERE project_id = $1
       AND aggregate_id = ANY(
         SELECT j.id FROM jobs.jobs j
         WHERE j.project_id = $1
           AND (j.job_type LIKE $2 OR j.idempotency_key LIKE $3)
       )`,
    [projectId, `${SEED.jobTypePrefix}%`, `${SEED.idempotencyPrefix}%`],
  ).catch(() => {
    /* ignore */
  });

  await client.query(
    `DELETE FROM jobs.jobs
     WHERE project_id = $1
       AND (
         job_type LIKE $2
         OR idempotency_key LIKE $3
         OR queue_id IN (
           SELECT id FROM jobs.queues WHERE project_id = $1 AND name LIKE $4
         )
       )`,
    [projectId, `${SEED.jobTypePrefix}%`, `${SEED.idempotencyPrefix}%`, `${SEED.queuePrefix}%`],
  );
}

main();
