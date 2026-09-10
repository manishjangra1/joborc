import { AuthController } from '../control/auth/auth.controller.js';
import { OrganizationsController } from '../control/organizations/organizations.controller.js';
import { ProjectsController } from '../control/organizations/projects.controller.js';
import { MembersController } from '../control/organizations/members.controller.js';
import { InvitationsController } from '../control/organizations/invitations.controller.js';
import { ApiKeysController } from '../control/api-keys/api-keys.controller.js';
import { StorageAdminController } from '../control/storage/storage-admin.controller.js';
import { JobsController, QueuesController, DeadLetterController } from '../control/jobs/index.js';
import { WorkerController } from '../control/worker/index.js';
import { SchedulesController } from '../control/schedules/index.js';
import { SessionAuthenticator } from '../middleware/session.middleware.js';
import { ApiKeyAuthenticator } from '../middleware/authenticate-api-key.middleware.js';
import { mapErrorToProblemDetails } from '../middleware/error-handler.middleware.js';
import { Principal } from '@jobinn/contracts-identity';

export interface HttpRequest {
  method: string;
  path: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, string>;
  params?: Record<string, string>;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

export class V1Router {
  constructor(
    public readonly authController: AuthController,
    public readonly orgsController: OrganizationsController,
    public readonly projectsController: ProjectsController,
    public readonly membersController: MembersController,
    public readonly invitationsController: InvitationsController,
    public readonly apiKeysController: ApiKeysController,
    public readonly sessionAuth: SessionAuthenticator,
    public readonly apiKeyAuth: ApiKeyAuthenticator,
    public readonly storageAdminController?: StorageAdminController,
    public readonly jobsController?: JobsController,
    public readonly queuesController?: QueuesController,
    public readonly deadLetterController?: DeadLetterController,
    public readonly workerController?: WorkerController,
    public readonly schedulesController?: SchedulesController
  ) {}

  async resolvePrincipal(req: HttpRequest): Promise<Principal | null> {
    const authHeader = (req.headers['authorization'] as string) || '';
    const cookieHeader = (req.headers['cookie'] as string) || '';

    // 1. Try machine API key Bearer (jk_live_ / jk_test_)
    if (authHeader.startsWith('Bearer jk_')) {
      return this.apiKeyAuth.authenticate(authHeader);
    }

    // 2. Try Bearer session token
    if (authHeader.startsWith('Bearer jsess_')) {
      return this.sessionAuth.authenticate(authHeader);
    }

    // 3. Try cookie session
    if (cookieHeader.includes('jobinn_session=')) {
      const match = cookieHeader.match(/jobinn_session=([^;]+)/);
      if (match && match[1]) {
        return this.sessionAuth.authenticate(match[1]);
      }
    }

    return null;
  }

  async handleRequest(req: HttpRequest): Promise<HttpResponse> {
    const [pathWithoutQuery, queryString] = req.path.split('?');
    const path = pathWithoutQuery!;
    const query: Record<string, string> = { ...(req.query || {}) };
    if (queryString) {
      const searchParams = new URLSearchParams(queryString);
      for (const [k, v] of searchParams.entries()) {
        query[k] = v;
      }
    }

    try {
      // 1. Auth routes (public / session)
      if (path === '/v1/auth/signup' && req.method === 'POST') {
        const res = await this.authController.signup(req.body as any);
        return {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/login' && req.method === 'POST') {
        const res = await this.authController.login(req.body as any);
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': `jobinn_session=${res.sessionToken}; HttpOnly; Secure; Path=/; SameSite=Lax`,
          },
          body: res,
        };
      }

      if (path === '/v1/auth/magic-link' && req.method === 'POST') {
        const res = await this.authController.requestMagicLink(req.body as any);
        return {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/magic-link/redeem' && req.method === 'POST') {
        const res = await this.authController.redeemMagicLink(req.body as any);
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': `jobinn_session=${res.sessionToken}; HttpOnly; Secure; Path=/; SameSite=Lax`,
          },
          body: res,
        };
      }

      if (path.startsWith('/v1/auth/oauth/')) {
        const parts = path.split('/');
        const provider = parts[4] || 'unknown';
        this.authController.oauthStart(provider);
      }

      // 2. Storage Admin / Internal routes (operator authz)
      if (path.startsWith('/v1/internal/storage')) {
        if (!this.storageAdminController) {
          return {
            status: 501,
            headers: { 'Content-Type': 'application/problem+json' },
            body: mapErrorToProblemDetails(new Error('Storage admin controller not configured'), path),
          };
        }

        // Orphans list
        if (path === '/v1/internal/storage/orphans' && req.method === 'GET') {
          const res = await this.storageAdminController.listOrphans(query);
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }

        // Orphans sweep trigger
        if (path === '/v1/internal/storage/orphans/sweep' && req.method === 'POST') {
          const res = await this.storageAdminController.sweepOrphans(req.body as any);
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }

        // Object metadata inspection: /v1/internal/storage/objects/{key}
        if (path.startsWith('/v1/internal/storage/objects/') && req.method === 'GET') {
          const encodedKey = path.replace('/v1/internal/storage/objects/', '');
          const key = decodeURIComponent(encodedKey);
          const orgId = req.headers['x-organization-id'] as string || '';
          const projId = req.headers['x-project-id'] as string || '';

          const res = await this.storageAdminController.getObjectMetadata(key, {
            organizationId: orgId,
            projectId: projId,
            isOperator: true,
          });
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }

        // Object operator delete: /v1/internal/storage/objects/{key}
        if (path.startsWith('/v1/internal/storage/objects/') && req.method === 'DELETE') {
          const encodedKey = path.replace('/v1/internal/storage/objects/', '');
          const key = decodeURIComponent(encodedKey);
          const orgId = req.headers['x-organization-id'] as string || '';
          const projId = req.headers['x-project-id'] as string || '';

          await this.storageAdminController.operatorDeleteObject(key, {
            organizationId: orgId,
            projectId: projId,
            isOperator: true,
          });
          return {
            status: 204,
            headers: {},
            body: null,
          };
        }
      }

      // Require authentication for all protected routes below
      const principal = await this.resolvePrincipal(req);
      if (!principal) {
        const err = new Error('Authentication credentials required');
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
        throw err;
      }

      if (path === '/v1/auth/me' && req.method === 'GET') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.me(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/sessions' && req.method === 'GET') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.listSessions(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/organizations' && req.method === 'POST') {
        const res = await this.orgsController.create(req.body as any, principal);
        return {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/organizations' && req.method === 'GET') {
        const res = await this.orgsController.list(principal);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      // 3. Jobs, Queues, Worker & Schedules routes (/v1/projects/{projectId}/...)
      const projectRouteMatch = path.match(/^\/v1\/projects\/([^/]+)\/(jobs|queues|dead-letter-jobs|workers|worker|schedules)(.*)$/);
      if (projectRouteMatch) {
        const projectId = projectRouteMatch[1]!;
        const resource = projectRouteMatch[2]!;
        const subPath = projectRouteMatch[3]!;

        // 3.1 Jobs routes
        if (resource === 'jobs' && this.jobsController) {
          // POST /v1/projects/{projectId}/jobs (PC-01 Enqueue)
          if (subPath === '' && req.method === 'POST') {
            const idempotencyKey = (req.headers['idempotency-key'] as string) || '';
            const traceparent = (req.headers['traceparent'] as string) || undefined;
            const res = await this.jobsController.enqueue(projectId, req.body as any, idempotencyKey, principal, traceparent);
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (res.isReplayed) {
              headers['Idempotency-Replayed'] = 'true';
            }
            return {
              status: 201,
              headers,
              body: res.job,
            };
          }

          // GET /v1/projects/{projectId}/jobs (List Jobs)
          if (subPath === '' && req.method === 'GET') {
            const res = await this.jobsController.list(projectId, query, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/jobs/{jobId}/cancel
          const cancelMatch = subPath.match(/^\/([^/]+)\/cancel$/);
          if (cancelMatch && req.method === 'POST') {
            const jobId = cancelMatch[1]!;
            const res = await this.jobsController.cancel(projectId, jobId, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/jobs/{jobId}/replay
          const replayMatch = subPath.match(/^\/([^/]+)\/replay$/);
          if (replayMatch && req.method === 'POST') {
            const jobId = replayMatch[1]!;
            const res = await this.jobsController.replay(projectId, jobId, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/jobs/{jobId}
          const getJobMatch = subPath.match(/^\/([^/]+)$/);
          if (getJobMatch && req.method === 'GET') {
            const jobId = getJobMatch[1]!;
            const res = await this.jobsController.get(projectId, jobId, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.2 Queues routes
        if (resource === 'queues' && this.queuesController) {
          // POST /v1/projects/{projectId}/queues
          if (subPath === '' && req.method === 'POST') {
            const res = await this.queuesController.create(projectId, req.body as any, principal);
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/queues
          if (subPath === '' && req.method === 'GET') {
            const res = await this.queuesController.list(projectId, query, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/queues/{queueName}
          const queueNameMatch = subPath.match(/^\/([^/]+)$/);
          if (queueNameMatch && req.method === 'GET') {
            const queueName = queueNameMatch[1]!;
            const res = await this.queuesController.get(projectId, queueName, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // PATCH /v1/projects/{projectId}/queues/{queueName}
          if (queueNameMatch && req.method === 'PATCH') {
            const queueName = queueNameMatch[1]!;
            const res = await this.queuesController.patch(projectId, queueName, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.3 Dead-letter jobs routes
        if (resource === 'dead-letter-jobs' && this.deadLetterController) {
          // GET /v1/projects/{projectId}/dead-letter-jobs
          if (subPath === '' && req.method === 'GET') {
            const res = await this.deadLetterController.list(projectId, query, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.4 Worker runtime routes
        if (resource === 'worker' && this.workerController) {
          // POST /v1/projects/{projectId}/worker/claim
          if (subPath === '/claim' && req.method === 'POST') {
            const res = await this.workerController.claim(projectId, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/heartbeat
          if (subPath === '/heartbeat' && req.method === 'POST') {
            const res = await this.workerController.heartbeat(projectId, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/complete
          if (subPath === '/complete' && req.method === 'POST') {
            const res = await this.workerController.complete(projectId, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/fail
          if (subPath === '/fail' && req.method === 'POST') {
            const res = await this.workerController.fail(projectId, req.body as any, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.5 Worker presence query
        if (resource === 'workers' && this.workerController) {
          // GET /v1/projects/{projectId}/workers
          if (subPath === '' && req.method === 'GET') {
            const res = await this.workerController.listWorkers(projectId, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.6 Schedules routes (Feature-flagged)
        if (resource === 'schedules' && this.schedulesController) {
          // POST /v1/projects/{projectId}/schedules
          if (subPath === '' && req.method === 'POST') {
            const res = await this.schedulesController.create(projectId, req.body as any, principal);
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/schedules
          if (subPath === '' && req.method === 'GET') {
            const res = await this.schedulesController.list(projectId, query, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // Match /schedules/:scheduleId or /schedules/:scheduleId/*
          const scheduleMatch = subPath.match(/^\/([^\/]+)(.*)$/);
          if (scheduleMatch) {
            const scheduleId = scheduleMatch[1]!;
            const action = scheduleMatch[2]!;

            // GET /v1/projects/{projectId}/schedules/{scheduleId}
            if (action === '' && req.method === 'GET') {
              const res = await this.schedulesController.get(projectId, scheduleId, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // PATCH /v1/projects/{projectId}/schedules/{scheduleId}
            if (action === '' && req.method === 'PATCH') {
              const res = await this.schedulesController.update(projectId, scheduleId, req.body as any, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // POST /v1/projects/{projectId}/schedules/{scheduleId}/pause
            if (action === '/pause' && req.method === 'POST') {
              const res = await this.schedulesController.pause(projectId, scheduleId, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // POST /v1/projects/{projectId}/schedules/{scheduleId}/resume
            if (action === '/resume' && req.method === 'POST') {
              const res = await this.schedulesController.resume(projectId, scheduleId, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // GET /v1/projects/{projectId}/schedules/{scheduleId}/runs
            if (action === '/runs' && req.method === 'GET') {
              const res = await this.schedulesController.listRuns(projectId, scheduleId, query, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }
          }
        }
      }

      return {
        status: 404,
        headers: { 'Content-Type': 'application/problem+json' },
        body: mapErrorToProblemDetails(new Error(`Route not found: ${req.method} ${path}`), path),
      };
    } catch (err: unknown) {
      const problem = mapErrorToProblemDetails(err, path);
      return {
        status: problem.status,
        headers: { 'Content-Type': 'application/problem+json' },
        body: problem,
      };
    }
  }
}
