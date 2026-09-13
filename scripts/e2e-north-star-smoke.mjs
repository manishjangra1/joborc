#!/usr/bin/env node
/**
 * North-star smoke: signup → org → project → API key → queue → enqueue → claim → complete → timeline
 * Extended (default on; set SMOKE_EXTENDED=0 to skip):
 *   verify-email invalid-token path, webhook endpoint create, paddle webhook → subscription
 *
 * Usage:
 *   node scripts/e2e-north-star-smoke.mjs [API_BASE_URL]
 *   pnpm test:smoke
 *
 * Env:
 *   API_BASE_URL / argv[2]     default http://127.0.0.1:8081
 *   SMOKE_EXTENDED=0           skip optional ship checks
 *   PADDLE_WEBHOOK_SECRET      default whsec_test_mock (must match API)
 *   JOBORC_ALLOW_HTTP_WEBHOOKS must be true on API for http:// webhook URLs in extended step
 *
 * Tip: if the API process loaded live SMTP_* from .env, signup can 500 on mail auth.
 * For CI/local smoke, start the API without SMTP_HOST (in-memory EmailSender) and with
 * empty/test Paddle keys (fake-mode). Live SMTP/Paddle are manual staging checks.
 */
import { createHmac } from 'node:crypto';

const API = process.argv[2] || process.env.API_BASE_URL || 'http://127.0.0.1:8081';
const EXTENDED = process.env.SMOKE_EXTENDED !== '0';
const PADDLE_WHSEC = process.env.PADDLE_WEBHOOK_SECRET || 'whsec_test_mock';

async function req(method, path, { token, apiKey, body, headers = {}, expectOk = true } = {}) {
  const h = { 'Content-Type': 'application/json', ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (apiKey) h.Authorization = `Bearer ${apiKey}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (expectOk && !res.ok) {
    throw new Error(`${method} ${path} → ${res.status}: ${typeof json === 'string' ? json : JSON.stringify(json)}`);
  }
  return { status: res.status, body: json, headers: res.headers };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  const stamp = Date.now();
  const email = `smoke-${stamp}@example.com`;
  const password = 'SmokeTest123!';

  console.log(`[smoke] API=${API} extended=${EXTENDED}`);
  console.log('[smoke] 0) readiness');
  const ready = await fetch(`${API}/readyz`).then((r) => r.json());
  assert(ready.status === 'ok', `readyz failed: ${JSON.stringify(ready)}`);

  console.log('[smoke] 1) signup');
  const signup = await req('POST', '/v1/auth/signup', {
    body: { email, password, name: 'Smoke Client' },
  });
  assert(signup.body.sessionToken, 'missing sessionToken');
  const session = signup.body.sessionToken;

  console.log('[smoke] 2) create org + project');
  const org = (
    await req('POST', '/v1/organizations', {
      token: session,
      body: { name: `Smoke Org ${stamp}`, slug: `smoke-org-${stamp}` },
    })
  ).body;
  assert(org.id, 'missing org id');
  const project = (
    await req('POST', `/v1/organizations/${org.id}/projects`, {
      token: session,
      body: { name: 'Smoke Project', slug: `smoke-proj-${stamp}` },
    })
  ).body;
  assert(project.id, 'missing project id');

  console.log('[smoke] 3) create API key');
  const keyRes = (
    await req('POST', `/v1/organizations/${org.id}/projects/${project.id}/api-keys`, {
      token: session,
      body: { name: 'smoke-key' },
    })
  ).body;
  const apiKey = keyRes.plaintextKey || keyRes.secret || keyRes.key || keyRes.apiKey;
  assert(apiKey, `missing api key secret in ${JSON.stringify(keyRes)}`);

  console.log('[smoke] 4) create queue');
  const queue = (
    await req('POST', `/v1/organizations/${org.id}/projects/${project.id}/queues`, {
      apiKey,
      body: { name: 'default', concurrency: 5 },
    })
  ).body;
  assert(queue.name || queue.id, 'queue create failed');

  console.log('[smoke] 5) enqueue job');
  const enqueued = (
    await req('POST', `/v1/organizations/${org.id}/projects/${project.id}/jobs`, {
      apiKey,
      headers: { 'Idempotency-Key': `smoke-${stamp}` },
      body: {
        queue: 'default',
        jobType: 'smoke.echo',
        payload: { hello: 'client', stamp },
        maxAttempts: 3,
      },
    })
  ).body;
  const jobId = enqueued.id || enqueued.job?.id;
  assert(jobId, `missing job id: ${JSON.stringify(enqueued)}`);

  console.log('[smoke] 6) worker claim');
  const claimed = (
    await req('POST', `/v1/organizations/${org.id}/projects/${project.id}/worker/claim`, {
      apiKey,
      body: { workerId: `smoke-worker-${stamp}`, limit: 1 },
    })
  ).body;
  const jobs = claimed.jobs || [];
  assert(jobs.length >= 1, `expected claimed job, got ${JSON.stringify(claimed)}`);
  const lease = jobs[0];
  const claimedJobId = lease.id;
  const leaseToken = lease.leaseToken;
  assert(claimedJobId && leaseToken, `claim missing fields: ${JSON.stringify(lease)}`);

  console.log('[smoke] 7) complete job');
  await req('POST', `/v1/organizations/${org.id}/projects/${project.id}/worker/complete`, {
    apiKey,
    body: { leaseToken, result: { ok: true } },
  });

  console.log('[smoke] 8) get job + timeline');
  const job = (
    await req('GET', `/v1/organizations/${org.id}/projects/${project.id}/jobs/${claimedJobId}`, {
      apiKey,
    })
  ).body;
  assert(
    ['succeeded', 'completed', 'success'].includes(job.status),
    `unexpected job status: ${job.status}`,
  );

  const timeline = (
    await req(
      'GET',
      `/v1/organizations/${org.id}/projects/${project.id}/jobs/${claimedJobId}/timeline`,
      { apiKey },
    )
  ).body;
  assert(
    (timeline.events && timeline.events.length >= 1) || timeline.totalEvents >= 1,
    `timeline empty: ${JSON.stringify(timeline)}`,
  );

  console.log('[smoke] 9) storage admin requires operator token');
  const denied = await fetch(`${API}/v1/internal/storage/orphans`);
  assert(denied.status === 401 || denied.status === 403, `expected 401/403, got ${denied.status}`);

  if (EXTENDED) {
    console.log('[smoke] 10) verify-email invalid token path (stub redeem)');
    const verifyBad = await req('POST', '/v1/auth/verify-email', {
      body: { token: 'not-a-real-verification-token' },
      expectOk: false,
    });
    assert(
      verifyBad.status === 400 || verifyBad.status === 401 || verifyBad.status === 404,
      `verify-email expected 4xx, got ${verifyBad.status}: ${JSON.stringify(verifyBad.body)}`,
    );

    console.log('[smoke] 11) create webhook endpoint');
    const endpointRes = (
      await req('POST', `/v1/organizations/${org.id}/webhook-endpoints`, {
        token: session,
        body: {
          url: 'https://example.com/joborc-smoke-webhook',
          eventFilters: ['joborc.jobs.*'],
        },
      })
    ).body;
    const endpoint = endpointRes.endpoint || endpointRes;
    assert(endpoint.id, `webhook endpoint missing id: ${JSON.stringify(endpointRes)}`);

    console.log('[smoke] 12) paddle webhook fixture → subscription upgrade');
    const payload = JSON.stringify({
      event_id: `evt_smoke_${stamp}`,
      event_type: 'transaction.completed',
      data: {
        id: `txn_smoke_${stamp}`,
        custom_data: {
          organization_id: org.id,
          plan_code: 'pro',
        },
      },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac('sha256', PADDLE_WHSEC)
      .update(`${timestamp}:${payload}`, 'utf8')
      .digest('hex');
    const paddleRes = await fetch(`${API}/v1/webhooks/paddle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Paddle-Signature': `ts=${timestamp};h1=${signature}`,
      },
      body: payload,
    });
    const paddleText = await paddleRes.text();
    let paddleBody;
    try {
      paddleBody = paddleText ? JSON.parse(paddleText) : null;
    } catch {
      paddleBody = paddleText;
    }
    assert(
      paddleRes.ok,
      `paddle webhook → ${paddleRes.status}: ${JSON.stringify(paddleBody)}`,
    );

    const sub = (
      await req('GET', `/v1/organizations/${org.id}/billing/subscription`, {
        token: session,
      })
    ).body;
    assert(sub.planCode === 'pro', `expected planCode=pro after webhook, got ${JSON.stringify(sub)}`);
  }

  console.log('[smoke] PASS — north-star' + (EXTENDED ? ' + extended ship checks' : '') + ' verified');
  console.log(
    JSON.stringify(
      {
        email,
        organizationId: org.id,
        projectId: project.id,
        jobId: claimedJobId,
        apiKeyPrefix: String(apiKey).slice(0, 12) + '…',
        readiness: ready.health?.checks,
        extended: EXTENDED,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error('[smoke] FAIL', err.message || err);
  process.exit(1);
});
