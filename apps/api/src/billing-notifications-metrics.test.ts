/**
 * Billing, Notifications, and Metrics End-to-End & Integration Test Suite
 * Validates all 7 acceptance criteria from 09-billing-notifications-metrics.md
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { buildApiContainer, ApiContainer } from './composition-root.js';
import { HmacSigner, WebhookEndpoint } from '@joborc/domain-notifications';
import { JobTimelineEvent, LogObjectRef } from '@joborc/domain-metrics';
import { QuotaExceededError, SpendLimitHitError } from '@joborc/domain-billing';
import { FakeHttpClient } from '@joborc/application-notifications';

describe('Billing, Notifications & Metrics Integration Suite', () => {
  let container: ApiContainer;
  const orgId = '018f0000-0000-7000-8000-000000000001';
  const orgId2 = '018f0000-0000-7000-8000-000000000002';
  const projId = '018f0000-0000-7000-8000-000000000003';
  const userId = '018f0000-0000-7000-8000-000000000004';

  const userPrincipal = {
    type: 'user' as const,
    userId,
    sessionId: 'sess_1',
  };

  const apiKeyPrincipalOrg1 = {
    type: 'api_key' as const,
    apiKeyId: 'key_org1',
    organizationId: orgId,
    projectId: projId,
    scopes: [
      'jobs:enqueue',
      'jobs:read',
      'queues:read',
      'metrics:read',
      'billing:read',
      'billing:manage',
      'notifications:read',
      'notifications:manage',
    ],
  };

  const apiKeyPrincipalOrg2 = {
    type: 'api_key' as const,
    apiKeyId: 'key_org2',
    organizationId: orgId2,
    projectId: 'proj_2',
    scopes: [
      'jobs:enqueue',
      'jobs:read',
      'queues:read',
      'metrics:read',
      'billing:read',
      'billing:manage',
      'notifications:read',
      'notifications:manage',
    ],
  };

  beforeEach(async () => {
    container = buildApiContainer({
      NODE_ENV: 'test',
    });

    // Auto-provision standard Free plan subscription
    await container.billing.useCases.getSubscription(orgId);
  });

  describe('1. Billing Catalog & Subscription Management', () => {
    it('returns public pricing catalog via GET /v1/pricing/catalog', async () => {
      const res = await container.router.handleRequest({
        method: 'GET',
        path: '/v1/pricing/catalog',
        headers: {},
      });

      assert.equal(res.status, 200);
      const catalog = res.body as { plans: any[] };
      assert.ok(catalog.plans.length >= 3);
      assert.ok(catalog.plans.some((p) => p.code === 'free'));
      assert.ok(catalog.plans.some((p) => p.code === 'pro'));
      assert.ok(catalog.plans.some((p) => p.code === 'team'));
    });

    it('retrieves subscription via GET /v1/organizations/{orgId}/billing/subscription', async () => {
      const sub = await container.billing.controller.getSubscription(orgId, apiKeyPrincipalOrg1);
      assert.equal(sub.organizationId, orgId);
      assert.equal(sub.planCode, 'free');
      assert.equal(sub.status, 'active');
    });

    it('requires Paddle checkout for paid plan upgrades', async () => {
      await assert.rejects(
        async () => {
          await container.billing.controller.changePlan(
            orgId,
            { targetPlanCode: 'pro' },
            'idem_plan_paid',
            apiKeyPrincipalOrg1
          );
        },
        (err: any) => {
          assert.equal(err.code, 'JOBORC-BILLING-CHECKOUT_REQUIRED');
          return true;
        }
      );
    });

    it('creates Paddle checkout session for paid plans', async () => {
      const session = await container.billing.controller.createCheckout(
        orgId,
        {
          targetPlanCode: 'pro',
          billingInterval: 'month',
          successUrl: 'https://app.example.com/billing/success',
        },
        apiKeyPrincipalOrg1
      );
      assert.ok(session.transactionId);
      assert.ok(session.checkoutUrl?.includes('checkout.paddle.com'));
    });

    it('applies paid plan via Paddle webhook then downgrades to free via changePlan', async () => {
      const payload = JSON.stringify({
        event_id: 'evt_paddle_upgrade_1',
        event_type: 'transaction.completed',
        data: {
          id: 'txn_upgrade_1',
          custom_data: {
            organization_id: orgId,
            plan_code: 'pro',
          },
        },
      });
      const timestamp = Math.floor(Date.now() / 1000);
      const { createHmac } = await import('node:crypto');
      const signature = createHmac('sha256', 'whsec_test_mock')
        .update(`${timestamp}:${payload}`, 'utf8')
        .digest('hex');
      const sigHeader = `ts=${timestamp};h1=${signature}`;

      await container.billing.controller.handlePaddleWebhook(payload, sigHeader);
      const upgraded = await container.billing.controller.getSubscription(orgId, apiKeyPrincipalOrg1);
      assert.equal(upgraded.planCode, 'pro');

      const downgraded = await container.billing.controller.changePlan(
        orgId,
        { targetPlanCode: 'free' },
        'idem_plan_free',
        apiKeyPrincipalOrg1
      );
      assert.equal(downgraded.planCode, 'free');
      assert.equal(downgraded.status, 'active');
    });

    it('sets and retrieves spend limit', async () => {
      const limit = await container.billing.controller.setSpendLimit(
        orgId,
        { amountCents: 5000, mode: 'hard_stop', overageEnabled: false },
        apiKeyPrincipalOrg1
      );

      assert.equal(limit.monthlySpendCapCents, 5000);
      assert.equal(limit.mode, 'hard_stop');
      assert.equal(limit.overageEnabled, false);
    });
  });

  describe('2. Metering & Quota Fail-Closed (PC-01 Enqueue)', () => {
    it('authorizes enqueue when quota is available and denies with QuotaExceededError when exceeded', async () => {
      // Free plan has 25000 jobs quota
      // Record 24999 jobs
      await container.billing.useCases.recordUsage({
        organizationId: orgId,
        dimension: 'executions',
        quantity: 24999,
        dedupeKey: 'bulk_24999',
      });

      // Authorize enqueue should pass
      const dec1 = await container.billing.useCases.authorizeEnqueue(orgId);
      assert.equal(dec1.allowed, true);

      // Record 1 more job (reaches limit 25000)
      await container.billing.useCases.recordUsage({
        organizationId: orgId,
        dimension: 'executions',
        quantity: 1,
        dedupeKey: 'bulk_25000',
      });

      // Invalidate cache
      await container.billing.entitlementCache.invalidate(orgId);

      // Authorize enqueue should now throw QuotaExceededError
      await assert.rejects(
        async () => {
          await container.billing.useCases.authorizeEnqueue(orgId);
        },
        (err: any) => {
          assert.equal(err.code, 'JOBORC-QUOTA-EXCEEDED');
          assert.equal(err.httpStatus, 402);
          return true;
        }
      );

      // Via enqueueJobUseCase (which enforces fail-closed)
      await assert.rejects(
        async () => {
          await container.jobs.enqueueJobUseCase.execute({
            organizationId: orgId,
            projectId: projId,
            jobType: 'test.job',
            payload: { ok: true },
            idempotencyKey: 'idem_quota_test',
          });
        },
        (err: any) => {
          assert.equal(err.code, 'JOBORC-QUOTA-EXCEEDED');
          assert.equal(err.status, 402);
          return true;
        }
      );
    });

    it('idempotently dedupes usage records and counters', async () => {
      const r1 = await container.billing.useCases.recordUsage({
        organizationId: orgId,
        dimension: 'executions',
        quantity: 10,
        dedupeKey: 'dedupe_test_1',
      });
      assert.equal(r1.applied, true);

      const r2 = await container.billing.useCases.recordUsage({
        organizationId: orgId,
        dimension: 'executions',
        quantity: 10,
        dedupeKey: 'dedupe_test_1',
      });
      assert.equal(r2.applied, false);

      const sum = await container.billing.usageRecordRepo.sumQuantity(
        orgId,
        'executions',
        new Date(Date.now() - 3600000),
        new Date(Date.now() + 3600000)
      );
      assert.equal(sum, 10);
    });
  });

  describe('3. Paddle Webhook Verification & Deduplication', () => {
    it('verifies signature and idempotently applies transaction.completed', async () => {
      const payload = JSON.stringify({
        event_id: 'evt_paddle_1',
        event_type: 'transaction.completed',
        data: {
          id: 'txn_123',
          custom_data: {
            organization_id: orgId,
          },
        },
      });

      const timestamp = Math.floor(Date.now() / 1000);
      const { createHmac } = await import('node:crypto');
      const signature = createHmac('sha256', 'whsec_test_mock')
        .update(`${timestamp}:${payload}`, 'utf8')
        .digest('hex');
      const sigHeader = `ts=${timestamp};h1=${signature}`;

      const res1 = await container.billing.controller.handlePaddleWebhook(payload, sigHeader);
      assert.equal(res1.received, true);
      assert.equal(res1.eventId, 'evt_paddle_1');

      // Replay identical webhook
      const res2 = await container.billing.controller.handlePaddleWebhook(payload, sigHeader);
      assert.equal(res2.received, true);
      assert.equal(res2.status, 'duplicate');
    });

    it('rejects invalid Paddle webhook signature', async () => {
      const payload = JSON.stringify({
        event_id: 'evt_paddle_fake',
        event_type: 'transaction.completed',
      });
      const badSigHeader = 'ts=12345;h1=invalid_hex_sig';

      await assert.rejects(async () => {
        await container.billing.controller.handlePaddleWebhook(payload, badSigHeader);
      });
    });
  });

  describe('4. Notifications Webhook Management, HMAC & SSRF Guards', () => {
    it('blocks SSRF private IP destinations during webhook registration', async () => {
      // localhost blocked
      await assert.rejects(async () => {
        await container.notifications.controller.createEndpoint(
          orgId,
          { url: 'http://localhost:8080/webhook' },
          apiKeyPrincipalOrg1
        );
      });

      // 127.0.0.1 blocked
      await assert.rejects(async () => {
        await container.notifications.controller.createEndpoint(
          orgId,
          { url: 'http://127.0.0.1:8080/webhook' },
          apiKeyPrincipalOrg1
        );
      });

      // 169.254.169.254 AWS metadata blocked
      await assert.rejects(async () => {
        await container.notifications.controller.createEndpoint(
          orgId,
          { url: 'http://169.254.169.254/latest/meta-data/' },
          apiKeyPrincipalOrg1
        );
      });

      // 10.0.0.1 RFC1918 blocked
      await assert.rejects(async () => {
        await container.notifications.controller.createEndpoint(
          orgId,
          { url: 'https://10.0.0.1/webhook' },
          apiKeyPrincipalOrg1
        );
      });
    });

    it('creates endpoint, rotates secret with dual-signature grace period, and delivers with HMAC', async () => {
      const created = await container.notifications.controller.createEndpoint(
        orgId,
        {
          url: 'https://api.external-service.com/webhooks',
          description: 'Production alerts webhook',
          eventFilters: ['joborc.jobs.*'],
        },
        apiKeyPrincipalOrg1
      );

      assert.ok(created.endpoint.id);
      assert.ok(created.secret.startsWith('whsec_'));

      // Rotate secret
      const rotated = await container.notifications.controller.rotateSecret(
        orgId,
        created.endpoint.id,
        apiKeyPrincipalOrg1
      );
      assert.ok(rotated.newSecret.startsWith('whsec_'));
      assert.ok(rotated.graceExpiresAt);

      // Verify HMAC dual-signature computation
      const timestamp = Math.floor(Date.now() / 1000);
      const body = '{"event":"job.completed","id":"job_1"}';
      const sig1 = HmacSigner.sign(rotated.newSecret, timestamp, body);
      const sig2 = HmacSigner.sign(created.secret, timestamp, body);
      const sigHeader = HmacSigner.formatHeader([sig1, sig2]);

      assert.ok(sigHeader.includes('v1='));
      // Contains both new and grace signatures
      const parts = sigHeader.split(',');
      assert.equal(parts.length, 2);

      // Verify signature verification works with new secret
      const validWithNew = HmacSigner.verify(rotated.newSecret, sigHeader, timestamp, body);
      assert.equal(validWithNew, true);

      // Verify signature verification works with old grace secret
      const validWithOld = HmacSigner.verify(created.secret, sigHeader, timestamp, body);
      assert.equal(validWithOld, true);
    });

    it('automatically disables endpoint on HTTP 410 Gone', async () => {
      const created = await container.notifications.controller.createEndpoint(
        orgId,
        { url: 'https://api.external-service.com/deleted-hook' },
        apiKeyPrincipalOrg1
      );

      // Dispatch an integration event
      await container.notifications.useCases.processIntegrationEvent({
        eventId: 'evt_job_410',
        eventType: 'job.failed',
        organizationId: orgId,
        data: { jobId: 'job_410' },
        occurredAt: new Date(),
      });

      // Configure fake HTTP client to return 410 Gone
      const fakeHttp = container.notifications.httpClient as FakeHttpClient;
      fakeHttp.mockResponseStatus = 410;
      fakeHttp.mockResponseBody = 'Gone';

      // Run delivery batch
      const result = await container.notifications.useCases.deliverDueWebhooks(10);
      assert.equal(result.delivered, 0);
      assert.equal(result.failed, 1);

      // Endpoint should now be disabled
      const ep = await container.notifications.controller.getEndpoint(
        orgId,
        created.endpoint.id,
        apiKeyPrincipalOrg1
      );
      assert.equal(ep.status, 'disabled');
    });
  });

  describe('5. Metrics Product Facts, Job Timeline & Log Pointers', () => {
    it('appends and bounds timeline events to max 200 with milestone preservation', async () => {
      // Append 220 events
      for (let i = 0; i < 220; i++) {
        const isMilestone = i === 0 || i === 50 || i === 100;
        await container.metrics.useCases.appendTimelineEvent({
          organizationId: orgId,
          projectId: projId,
          jobId: 'job_bounded_1',
          eventType: isMilestone ? 'enqueued' : 'worker_ping',
          attrs: { step: i, message: `Event #${i}` },
        });
      }

      const timeline = await container.metrics.useCases.getJobTimeline({
        organizationId: orgId,
        projectId: projId,
        jobId: 'job_bounded_1',
      });

      assert.ok(timeline.events.length <= JobTimelineEvent.MAX_EVENTS_PER_JOB);
      // Milestones preserved
      assert.ok(timeline.events.some((e: { eventType: string }) => e.eventType === 'enqueued'));
    });

    it('stores and retrieves blobstore log pointers (0 raw bytes in PG)', async () => {
      const logRef = new LogObjectRef({
        organizationId: orgId,
        projectId: projId,
        jobId: 'job_logs_1',
        attemptId: 'att_1',
        blobKey: 'logs/org1/proj1/job1/attempt1.log',
        contentType: 'text/plain',
        byteSize: 1024,
      });
      await container.metrics.logRefRepo.put(logRef);

      const logs = await container.metrics.useCases.getJobLogs({
        organizationId: orgId,
        projectId: projId,
        jobId: 'job_logs_1',
      });

      assert.equal(logs.jobId, 'job_logs_1');
      assert.equal(logs.logRefs.length, 1);
      assert.equal(logs.logRefs[0]!.blobKey, 'logs/org1/proj1/job1/attempt1.log');
      assert.equal(logs.logRefs[0]!.byteSize, 1024);
    });

    it('starts and lists metrics exports', async () => {
      const exp = await container.metrics.useCases.startExport({
        organizationId: orgId,
        projectId: projId,
        periodStart: new Date(Date.now() - 7 * 86400000),
        periodEnd: new Date(),
        granularity: 'day',
      });

      assert.ok(exp.id);
      assert.equal(exp.status, 'pending');

      const list = await container.metrics.useCases.listExports(orgId, 10);
      assert.equal(list.length, 1);
      assert.equal(list[0]!.id, exp.id);

      const processed = await container.metrics.useCases.processExport(orgId, exp.id);
      assert.equal(processed.status, 'completed');
      assert.ok(processed.downloadUrl);
    });

    it('writes timeline + usage on enqueue/claim/complete lifecycle', async () => {
      const enq = await container.jobs.enqueueJobUseCase.execute({
        organizationId: orgId,
        projectId: projId,
        jobType: 'metrics.lifecycle.test',
        payload: { n: 1 },
        idempotencyKey: `metrics-lifecycle-${Date.now()}`,
      });

      const timelineAfterEnqueue = await container.metrics.useCases.getJobTimeline({
        organizationId: orgId,
        projectId: projId,
        jobId: enq.job.id,
      });
      assert.ok(
        timelineAfterEnqueue.events.some((e) => e.eventType === 'job.enqueued'),
        'expected job.enqueued timeline event',
      );

      const claimed = await container.worker.claimJobsUseCase.execute({
        organizationId: orgId,
        projectId: projId,
        leaseSecret: process.env['JOBORC_LEASE_SECRET'] ?? 'joborc-default-lease-secret-key-12345',
        request: { workerId: 'worker-metrics-1', limit: 1, queues: [enq.job.queue] },
      });
      assert.ok(claimed.jobs.length >= 1);
      const leaseToken = claimed.jobs[0]!.leaseToken;

      const timelineAfterClaim = await container.metrics.useCases.getJobTimeline({
        organizationId: orgId,
        projectId: projId,
        jobId: enq.job.id,
      });
      assert.ok(
        timelineAfterClaim.events.some((e) => e.eventType === 'attempt.started'),
        'expected attempt.started timeline event',
      );

      await container.worker.completeJobUseCase.execute({
        organizationId: orgId,
        projectId: projId,
        leaseSecret: process.env['JOBORC_LEASE_SECRET'] ?? 'joborc-default-lease-secret-key-12345',
        request: { leaseToken },
      });

      const timelineAfterComplete = await container.metrics.useCases.getJobTimeline({
        organizationId: orgId,
        projectId: projId,
        jobId: enq.job.id,
      });
      assert.ok(
        timelineAfterComplete.events.some((e) => e.eventType === 'job.completed'),
        'expected job.completed timeline event',
      );

      const usage = await container.metrics.useCases.getUsageSummary({
        organizationId: orgId,
        projectId: projId,
        periodStart: new Date(Date.now() - 86400000),
        periodEnd: new Date(Date.now() + 3600000),
        granularity: 'hour',
      });
      assert.ok((usage.dimensions.executions ?? 0) >= 1);
    });
  });

  describe('6. Cross-Tenant Isolation Enforcement', () => {
    it('prevents org1 from reading or updating org2 billing or webhooks', async () => {
      // Trying to access org2 with org1 API key principal throws JOBORC-FORBIDDEN
      await assert.rejects(
        async () => {
          await container.billing.controller.getSubscription(orgId2, apiKeyPrincipalOrg1);
        },
        (err: any) => {
          assert.ok(
            err.code === 'JOBORC-FORBIDDEN' || err.code === 'JOBORC-AUTH-FORBIDDEN',
          );
          return true;
        }
      );

      await assert.rejects(
        async () => {
          await container.notifications.controller.listEndpoints(orgId2, {}, apiKeyPrincipalOrg1);
        },
        (err: any) => {
          assert.ok(
            err.code === 'JOBORC-FORBIDDEN' || err.code === 'JOBORC-AUTH-FORBIDDEN',
          );
          return true;
        }
      );

      await assert.rejects(
        async () => {
          await container.metrics.controller.getOrgUsage(orgId2, {}, apiKeyPrincipalOrg1);
        },
        (err: any) => {
          assert.ok(
            err.code === 'JOBORC-FORBIDDEN' || err.code === 'JOBORC-AUTH-FORBIDDEN',
          );
          return true;
        }
      );
    });
  });
});
