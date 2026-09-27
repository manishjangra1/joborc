/**
 * @joborc/cli — In-Memory Mock API for Offline / Mock Dev Mode (ADR-CLI-005)
 */
import { randomUUID } from 'node:crypto';
import { RELATIVE_URL_BASE } from '../lib/hosts.js';

export interface MockJob {
  id: string;
  projectId: string;
  queue: string;
  jobType: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'canceled';
  payload: unknown;
  idempotencyKey?: string;
  leaseToken?: string;
  attemptCount: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
}

export function createMockFetch(): typeof globalThis.fetch {
  const jobs = new Map<string, MockJob>();
  const queues = new Map<string, { id: string; name: string; isPaused: boolean; concurrencyLimit: number; defaultPriority: number; visibilityTimeoutSeconds: number; createdAt: string; updatedAt: string; projectId: string }>();

  queues.set('default', {
    id: 'q_default',
    projectId: 'proj_mock_local',
    name: 'default',
    isPaused: false,
    concurrencyLimit: 10,
    defaultPriority: 0,
    visibilityTimeoutSeconds: 30,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return (async (input: any, init?: any): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : (input?.url || ''));
    const url = new URL(urlStr, RELATIVE_URL_BASE);
    const path = url.pathname;
    const method = init?.method ?? 'GET';
    const bodyText = typeof init?.body === 'string' ? init.body : undefined;
    const bodyJson = bodyText ? JSON.parse(bodyText) : undefined;

    // 1. /v1/me
    if (method === 'GET' && path === '/v1/me') {
      return new Response(
        JSON.stringify({
          type: 'api_key',
          apiKeyId: 'key_mock_1',
          projectId: 'proj_mock_local',
          organizationId: 'org_mock_local',
          scopes: null,
          currentProject: { id: 'proj_mock_local', name: 'Local Project' },
          currentOrganization: { id: 'org_mock_local', name: 'Local Org' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }

    // 2. /v1/projects/:id/jobs
    if (path.includes('/jobs')) {
      // POST /jobs (Enqueue)
      if (method === 'POST' && !path.endsWith('/cancel') && !path.endsWith('/replay')) {
        const jobType = bodyJson?.jobType as string;
        const payload = bodyJson?.payload;
        const queue = (bodyJson?.queue as string) || 'default';
        const idempotencyKey = bodyJson?.idempotencyKey as string | undefined;

        if (idempotencyKey) {
          const allJobs = Array.from(jobs.values());
          for (let i = 0; i < allJobs.length; i++) {
            const existing = allJobs[i];
            if (existing.idempotencyKey === idempotencyKey) {
              return new Response(JSON.stringify(existing), {
                status: 200,
                headers: { 'content-type': 'application/json', 'idempotency-replayed': 'true' },
              });
            }
          }
        }

        const id = `job_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const job: MockJob = {
          id,
          projectId: 'proj_mock_local',
          queue,
          jobType,
          status: 'queued',
          payload,
          idempotencyKey,
          attemptCount: 0,
          maxAttempts: 3,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        jobs.set(id, job);

        return new Response(JSON.stringify(job), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        });
      }

      // GET /jobs (List)
      if (method === 'GET' && !path.match(/\/jobs\/[A-Za-z0-9_-]+$/)) {
        return new Response(
          JSON.stringify({
            data: Array.from(jobs.values()),
            nextCursor: null,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      // GET /jobs/:id
      const getMatch = path.match(/\/jobs\/([A-Za-z0-9_-]+)$/);
      if (method === 'GET' && getMatch) {
        const id = getMatch[1];
        const job = jobs.get(id);
        if (!job) {
          return new Response(
            JSON.stringify({
              code: 'JOBORC-NOT_FOUND-JOB',
              status: 404,
              title: 'Not Found',
              detail: `Job ${id} not found`,
            }),
            { status: 404, headers: { 'content-type': 'application/problem+json' } }
          );
        }
        return new Response(JSON.stringify(job), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
    }

    // 3. /v1/projects/:id/queues
    if (path.includes('/queues')) {
      if (method === 'GET') {
        return new Response(
          JSON.stringify({
            data: Array.from(queues.values()),
            nextCursor: null,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof globalThis.fetch;
}
