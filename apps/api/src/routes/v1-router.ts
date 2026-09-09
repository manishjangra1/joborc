import { AuthController } from '../control/auth/auth.controller.js';
import { OrganizationsController } from '../control/organizations/organizations.controller.js';
import { ProjectsController } from '../control/organizations/projects.controller.js';
import { MembersController } from '../control/organizations/members.controller.js';
import { InvitationsController } from '../control/organizations/invitations.controller.js';
import { ApiKeysController } from '../control/api-keys/api-keys.controller.js';
import { StorageAdminController } from '../control/storage/storage-admin.controller.js';
import { SessionAuthenticator } from '../middleware/session.middleware.js';
import { ApiKeyAuthenticator } from '../middleware/authenticate-api-key.middleware.js';
import { mapErrorToProblemDetails, ProblemDetails } from '../middleware/error-handler.middleware.js';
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
    public readonly storageAdminController?: StorageAdminController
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
    try {
      // 1. Auth routes (public / session)
      if (req.path === '/v1/auth/signup' && req.method === 'POST') {
        const res = await this.authController.signup(req.body as any);
        return {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (req.path === '/v1/auth/login' && req.method === 'POST') {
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

      if (req.path === '/v1/auth/magic-link' && req.method === 'POST') {
        const res = await this.authController.requestMagicLink(req.body as any);
        return {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (req.path === '/v1/auth/magic-link/redeem' && req.method === 'POST') {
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

      if (req.path.startsWith('/v1/auth/oauth/')) {
        const parts = req.path.split('/');
        const provider = parts[4] || 'unknown';
        this.authController.oauthStart(provider);
      }

      // 2. Storage Admin / Internal routes (operator authz)
      if (req.path.startsWith('/v1/internal/storage')) {
        if (!this.storageAdminController) {
          return {
            status: 501,
            headers: { 'Content-Type': 'application/problem+json' },
            body: mapErrorToProblemDetails(new Error('Storage admin controller not configured'), req.path),
          };
        }

        // Orphans list
        if (req.path === '/v1/internal/storage/orphans' && req.method === 'GET') {
          const res = await this.storageAdminController.listOrphans(req.query || {});
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }

        // Orphans sweep trigger
        if (req.path === '/v1/internal/storage/orphans/sweep' && req.method === 'POST') {
          const res = await this.storageAdminController.sweepOrphans(req.body as any);
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }

        // Object metadata inspection: /v1/internal/storage/objects/{key}
        if (req.path.startsWith('/v1/internal/storage/objects/') && req.method === 'GET') {
          const encodedKey = req.path.replace('/v1/internal/storage/objects/', '');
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
        if (req.path.startsWith('/v1/internal/storage/objects/') && req.method === 'DELETE') {
          const encodedKey = req.path.replace('/v1/internal/storage/objects/', '');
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

      if (req.path === '/v1/auth/me' && req.method === 'GET') {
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

      if (req.path === '/v1/auth/sessions' && req.method === 'GET') {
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

      if (req.path === '/v1/organizations' && req.method === 'POST') {
        const res = await this.orgsController.create(req.body as any, principal);
        return {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (req.path === '/v1/organizations' && req.method === 'GET') {
        const res = await this.orgsController.list(principal);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      return {
        status: 404,
        headers: { 'Content-Type': 'application/problem+json' },
        body: mapErrorToProblemDetails(new Error(`Route not found: ${req.method} ${req.path}`), req.path),
      };
    } catch (err: unknown) {
      const problem = mapErrorToProblemDetails(err, req.path);
      return {
        status: problem.status,
        headers: { 'Content-Type': 'application/problem+json' },
        body: problem,
      };
    }
  }
}
