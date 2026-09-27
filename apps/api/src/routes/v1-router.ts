import { AuthController } from '../control/auth/auth.controller.js';
import { OrganizationsController } from '../control/organizations/organizations.controller.js';
import { ProjectsController } from '../control/organizations/projects.controller.js';
import { MembersController } from '../control/organizations/members.controller.js';
import { RolesController } from '../control/organizations/roles.controller.js';
import { InvitationsController } from '../control/organizations/invitations.controller.js';
import { ApiKeysController } from '../control/api-keys/api-keys.controller.js';
import { StorageAdminController } from '../control/storage/storage-admin.controller.js';
import { JobsController, QueuesController, DeadLetterController } from '../control/jobs/index.js';
import { WorkerController } from '../control/worker/index.js';
import { SchedulesController } from '../control/schedules/index.js';
import { BillingController } from '../control/billing/billing.controller.js';
import { NotificationsController } from '../control/notifications/notifications.controller.js';
import { MetricsController } from '../control/metrics/metrics.controller.js';
import { AuditController } from '../control/platform/audit.controller.js';
import { RealtimeSseHandler } from '../control/platform/realtime-sse.handler.js';
import { WorkflowsController } from '../control/platform/workflows.controller.js';
import { AlertsController } from '../control/platform/alerts.controller.js';
import { SessionAuthenticator } from '../middleware/session.middleware.js';
import { ApiKeyAuthenticator } from '../middleware/authenticate-api-key.middleware.js';
import { mapErrorToProblemDetails } from '../middleware/error-handler.middleware.js';
import { Principal } from '@joborc/contracts-identity';
import { buildSessionCookie } from '../middleware/session-cookie.js';
import { operatorTokensMatch } from '@joborc/config/operator-token';
import {
  InMemoryRateLimiter,
  clientKeyFromRequest,
} from '../middleware/rate-limit.middleware.js';
import { resolveProjectFromPrincipal } from '../control/resolve-project-from-principal.js';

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
  private readonly authRateLimiter = new InMemoryRateLimiter(20, 0.5); // 20 burst, ~30/min
  private readonly enqueueRateLimiter = new InMemoryRateLimiter(100, 5); // 100 burst, 5/sec
  private readonly cookieEnv: Record<string, string | undefined>;
  private readonly operatorToken: string | undefined;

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
    public readonly schedulesController?: SchedulesController,
    public readonly billingController?: BillingController,
    public readonly notificationsController?: NotificationsController,
    public readonly metricsController?: MetricsController,
    public readonly rolesController?: RolesController,
    public readonly auditController?: AuditController,
    public readonly realtimeSseHandler?: RealtimeSseHandler,
    public readonly workflowsController?: WorkflowsController,
    public readonly alertsController?: AlertsController,
    options?: {
      env?: Record<string, string | undefined>;
    },
  ) {
    this.cookieEnv = options?.env ?? process.env;
    this.operatorToken = this.cookieEnv['JOBORC_OPERATOR_TOKEN'];
  }

  private sessionCookie(token: string): string {
    return buildSessionCookie(token, this.cookieEnv);
  }

  private rateLimitOrThrow(
    limiter: InMemoryRateLimiter,
    key: string,
    path: string,
  ): void {
    const result = limiter.consume(key);
    if (!result.allowed) {
      const err = new Error('Rate limit exceeded');
      (err as unknown as { code: string; retryAfter?: number }).code = 'JOBORC-RATE_LIMITED';
      (err as unknown as { retryAfter?: number }).retryAfter = result.retryAfterSeconds;
      (err as unknown as { instance?: string }).instance = path;
      throw err;
    }
  }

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
    if (cookieHeader.includes('joborc_session=')) {
      const match = cookieHeader.match(/joborc_session=([^;]+)/);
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
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.signup(req.body as any);
        return {
          status: 201,
          headers: {
            'Content-Type': 'application/json',
            ...(res.sessionToken
              ? { 'Set-Cookie': this.sessionCookie(res.sessionToken) }
              : {}),
          },
          body: res,
        };
      }

      if (path === '/v1/auth/login' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.login(req.body as any);
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...(res.sessionToken ? { 'Set-Cookie': this.sessionCookie(res.sessionToken) } : {}),
          },
          body: res,
        };
      }

      if (path === '/v1/auth/verify-email' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.verifyEmail(req.body as any);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/totp/verify-login' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.verifyTotpLogin(req.body as any, {
          userAgent: (req.headers['user-agent'] as string) || undefined,
          ipInet: (req.headers['x-forwarded-for'] as string) || undefined,
        });
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...(res.sessionToken ? { 'Set-Cookie': this.sessionCookie(res.sessionToken) } : {}),
          },
          body: res,
        };
      }

      if (path === '/v1/auth/magic-link' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.requestMagicLink(req.body as any);
        return {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/password/forgot' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const body = req.body as { email?: string };
        const res = await this.authController.requestPasswordReset(
          { email: body.email ?? '' },
          {
            userAgent: (req.headers['user-agent'] as string) || undefined,
            ipInet: (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || undefined,
          },
        );
        return {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/password/reset' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const body = req.body as {
          token?: string;
          newPassword?: string;
          new_password?: string;
        };
        const res = await this.authController.resetPassword({
          token: body.token ?? '',
          newPassword: body.newPassword ?? body.new_password ?? '',
        });
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/magic-link/redeem' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.redeemMagicLink(req.body as any);
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...(res.sessionToken ? { 'Set-Cookie': this.sessionCookie(res.sessionToken) } : {}),
          },
          body: res,
        };
      }

      if (path === '/v1/auth/oauth/session' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        const res = await this.authController.oauthLogin(req.body as any, {
          userAgent: (req.headers['user-agent'] as string) || undefined,
          ipInet: (req.headers['x-forwarded-for'] as string) || undefined,
        });
        return {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...(res.sessionToken ? { 'Set-Cookie': this.sessionCookie(res.sessionToken) } : {}),
          },
          body: res,
        };
      }

      if (path.startsWith('/v1/auth/oauth/')) {
        const parts = path.split('/');
        const provider = parts[4] || 'unknown';
        this.authController.oauthStart(provider);
      }

      // 1.1 Public pricing catalog
      if (path === '/v1/pricing/catalog' && req.method === 'GET') {
        if (this.billingController) {
          const res = await this.billingController.getCatalog();
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }
      }

      // 1.2 Paddle Webhooks (verified via Paddle-Signature); stripe paths kept as aliases
      if (
        (path === '/v1/webhooks/paddle' ||
          path === '/v1/internal/billing/paddle/webhooks' ||
          path === '/v1/internal/billing/stripe/webhooks' ||
          path === '/v1/webhooks/stripe') &&
        req.method === 'POST'
      ) {
        if (this.billingController) {
          const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
          const sig =
            (req.headers['paddle-signature'] as string) ||
            (req.headers['stripe-signature'] as string) ||
            '';
          const res = await this.billingController.handlePaddleWebhook(rawBody, sig);
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: res,
          };
        }
      }

      // 2. Storage Admin / Internal routes (operator token required)
      if (path.startsWith('/v1/internal/storage')) {
        if (!this.storageAdminController) {
          return {
            status: 501,
            headers: { 'Content-Type': 'application/problem+json' },
            body: mapErrorToProblemDetails(new Error('Storage admin controller not configured'), path),
          };
        }

        const provided =
          (req.headers['x-joborc-operator-token'] as string) ||
          ((req.headers['authorization'] as string) || '').replace(/^Bearer\s+/i, '');
        if (!this.operatorToken || !provided) {
          const err = new Error('Operator credentials required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        if (!operatorTokensMatch(this.operatorToken, provided)) {
          const err = new Error('Operator credentials required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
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
          const orgId = ((req.headers['x-organization-id'] as string) || '').trim();
          const projId = ((req.headers['x-project-id'] as string) || '').trim();
          if (!orgId || !projId) {
            const err = new Error('x-organization-id and x-project-id are required for storage object access');
            (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-MISSING_TENANT_HEADERS';
            throw err;
          }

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
          const orgId = ((req.headers['x-organization-id'] as string) || '').trim();
          const projId = ((req.headers['x-project-id'] as string) || '').trim();
          if (!orgId || !projId) {
            const err = new Error('x-organization-id and x-project-id are required for storage object access');
            (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-MISSING_TENANT_HEADERS';
            throw err;
          }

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
      if (path === '/v1/realtime/events' && req.method === 'GET') {
        if (!this.realtimeSseHandler) {
          const err = new Error('Not Found');
          (err as unknown as { code: string }).code = 'JOBORC-NOT_FOUND';
          (err as unknown as { statusCode: number }).statusCode = 404;
          throw err;
        }
        this.realtimeSseHandler.assertFeatureEnabled();
        return {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream',
            'X-JobOrc-Sse': '1',
          },
          body: null,
        };
      }

      const principal = await this.resolvePrincipal(req);
      if (!principal) {
        const err = new Error('Authentication credentials required');
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
        throw err;
      }

      // Identity introspection for SDK/CLI (API key or session)
      if (path === '/v1/me' && req.method === 'GET') {
        if (principal.type === 'api_key') {
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: {
              type: 'api_key',
              apiKeyId: principal.apiKeyId,
              projectId: principal.projectId,
              organizationId: principal.organizationId,
              scopes: principal.scopes,
              currentProject: { id: principal.projectId },
              currentOrganization: { id: principal.organizationId },
            },
          };
        }
        if (principal.type === 'user') {
          const res = await this.authController.me(principal.userId);
          return {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: {
              type: 'user',
              ...res,
            },
          };
        }
        const err = new Error('Unsupported principal for /v1/me');
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
        throw err;
      }

      if (path === '/v1/auth/me' && req.method === 'GET') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.me(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/verify-email/resend' && req.method === 'POST') {
        this.rateLimitOrThrow(this.authRateLimiter, `auth:${clientKeyFromRequest(req.headers)}`, path);
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.resendEmailVerification(principal.userId);
        return {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/sessions' && req.method === 'GET') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.listSessions(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/sessions/revoke-all' && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const count = await this.authController.revokeAllSessions(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: { revoked: count },
        };
      }

      const sessionRevokeMatch = path.match(/^\/v1\/auth\/sessions\/([^/]+)\/revoke$/);
      if (sessionRevokeMatch && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        await this.authController.revokeSession(sessionRevokeMatch[1]!, principal.userId);
        return { status: 204, headers: {}, body: null };
      }

      if (path === '/v1/auth/password/change' && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const body = req.body as { currentPassword?: string; current_password?: string; newPassword?: string; new_password?: string };
        await this.authController.changePassword(principal.userId, {
          currentPassword: body.currentPassword ?? body.current_password ?? '',
          newPassword: body.newPassword ?? body.new_password ?? '',
        });
        return { status: 204, headers: {}, body: null };
      }

      if (path === '/v1/auth/totp/enroll' && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.beginTotpEnroll(principal.userId);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/totp/confirm' && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        const res = await this.authController.confirmTotpEnroll(principal.userId, req.body as any);
        return {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: res,
        };
      }

      if (path === '/v1/auth/totp/disable' && req.method === 'POST') {
        if (principal.type !== 'user') {
          const err = new Error('Human session required');
          (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
          throw err;
        }
        await this.authController.disableTotp(principal.userId, req.body as any);
        return { status: 204, headers: {}, body: null };
      }

      if (path === '/v1/invitations/accept' && req.method === 'POST') {
        const res = await this.invitationsController.accept(req.body as any, principal);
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

      // Organization sub-resources: /v1/organizations/{orgId}/...
      const orgRouteMatch = path.match(/^\/v1\/organizations\/([^/]+)(\/.*)?$/);
      if (orgRouteMatch) {
        const orgId = orgRouteMatch[1]!;
        const orgSubPath = orgRouteMatch[2] || '';

        // Billing subroutes
        if (orgSubPath.startsWith('/billing') && this.billingController) {
          if (orgSubPath === '/billing/subscription' && req.method === 'GET') {
            const res = await this.billingController.getSubscription(orgId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/plan-change' && req.method === 'POST') {
            const idempotencyKey = (req.headers['idempotency-key'] as string) || '';
            const res = await this.billingController.changePlan(orgId, req.body as any, idempotencyKey, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/spend-limit' && req.method === 'PUT') {
            const res = await this.billingController.setSpendLimit(orgId, req.body as any, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/usage' && req.method === 'GET') {
            const res = await this.billingController.getUsage(orgId, query, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/preview' && req.method === 'POST') {
            const res = await this.billingController.previewInvoice(orgId, req.body as any, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/invoices' && req.method === 'GET') {
            const res = await this.billingController.listInvoices(orgId, query, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/checkout' && req.method === 'POST') {
            const res = await this.billingController.createCheckout(orgId, req.body as any, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/billing/portal' && req.method === 'POST') {
            const res = await this.billingController.createCustomerPortal(
              orgId,
              req.body as any,
              principal,
            );
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
        }

        // Notification preferences
        if (orgSubPath === '/notification-preferences' && this.notificationsController) {
          if (req.method === 'GET') {
            const res = await this.notificationsController.getPreferences(orgId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (req.method === 'PUT') {
            const res = await this.notificationsController.updatePreferences(orgId, req.body as any, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
        }

        // Webhook endpoints subroutes
        if (orgSubPath.startsWith('/webhook-endpoints') && this.notificationsController) {
          if (orgSubPath === '/webhook-endpoints' && req.method === 'POST') {
            const res = await this.notificationsController.createEndpoint(orgId, req.body as any, principal);
            return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/webhook-endpoints' && req.method === 'GET') {
            const res = await this.notificationsController.listEndpoints(orgId, query, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }

          const endpointMatch = orgSubPath.match(/^\/webhook-endpoints\/([^/]+)(.*)$/);
          if (endpointMatch) {
            const endpointId = endpointMatch[1]!;
            const action = endpointMatch[2]!;

            if (action === '' && req.method === 'GET') {
              const res = await this.notificationsController.getEndpoint(orgId, endpointId, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (action === '' && req.method === 'PATCH') {
              const res = await this.notificationsController.updateEndpoint(orgId, endpointId, req.body as any, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (action === '' && req.method === 'DELETE') {
              await this.notificationsController.deleteEndpoint(orgId, endpointId, principal);
              return { status: 204, headers: {}, body: null };
            }
            if (action === '/rotate-secret' && req.method === 'POST') {
              const res = await this.notificationsController.rotateSecret(orgId, endpointId, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (action === '/deliveries' && req.method === 'GET') {
              const res = await this.notificationsController.listDeliveries(orgId, endpointId, query, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            const replayMatch = action.match(/^\/deliveries\/([^/]+)\/replay$/);
            if (replayMatch && req.method === 'POST') {
              const deliveryId = replayMatch[1]!;
              const res = await this.notificationsController.replayDelivery(orgId, endpointId, deliveryId, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
          }
        }

        // Audit subroutes
        if (orgSubPath === '/audit' && req.method === 'GET' && this.auditController) {
          const res = await this.auditController.list(orgId, query, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }

        // Metrics subroutes
        if (orgSubPath.startsWith('/metrics') && this.metricsController) {
          if (orgSubPath === '/metrics/usage' && req.method === 'GET') {
            const res = await this.metricsController.getOrgUsage(orgId, query, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/metrics/exports' && req.method === 'POST') {
            const res = await this.metricsController.startExport(orgId, req.body as any, principal);
            return { status: 202, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/metrics/exports' && req.method === 'GET') {
            const res = await this.metricsController.listExports(orgId, query, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          const exportMatch = orgSubPath.match(/^\/metrics\/exports\/([^/]+)$/);
          if (exportMatch && req.method === 'GET') {
            const exportId = exportMatch[1]!;
            const res = await this.metricsController.getExport(orgId, exportId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
        }

        // Organization self: /v1/organizations/{orgId}
        if (orgSubPath === '') {
          if (req.method === 'GET') {
            const res = await this.orgsController.get(orgId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (req.method === 'PATCH' || req.method === 'PUT') {
            const res = await this.orgsController.update(orgId, req.body as any, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (req.method === 'DELETE') {
            await this.orgsController.delete(orgId, principal);
            return { status: 204, headers: {}, body: null };
          }
        }

        // Role catalog (enterprise RBAC)
        if (orgSubPath === '/roles' && req.method === 'GET' && this.rolesController) {
          const res = await this.rolesController.catalog(orgId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }

        // Members
        if (orgSubPath === '/members' && req.method === 'GET') {
          const res = await this.membersController.list(orgId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        const memberMatch = orgSubPath.match(/^\/members\/([^/]+)$/);
        if (memberMatch) {
          const userId = memberMatch[1]!;
          if (req.method === 'PATCH') {
            const body = req.body as { role?: string };
            await this.membersController.changeRole(orgId, userId, body.role ?? 'member', principal);
            return { status: 204, headers: {}, body: null };
          }
          if (req.method === 'DELETE') {
            await this.membersController.remove(orgId, userId, principal);
            return { status: 204, headers: {}, body: null };
          }
        }
        if (orgSubPath === '/transfer-ownership' && req.method === 'POST') {
          const body = req.body as { userId?: string; user_id?: string };
          const newOwnerId = body.userId ?? body.user_id ?? '';
          await this.membersController.transferOwnership(orgId, newOwnerId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: { ok: true } };
        }

        // Invitations
        if (orgSubPath === '/invitations' && req.method === 'GET') {
          const res = await this.invitationsController.list(orgId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        if (orgSubPath === '/invitations' && req.method === 'POST') {
          const res = await this.invitationsController.invite(orgId, req.body as any, principal);
          return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        const inviteRevokeMatch = orgSubPath.match(/^\/invitations\/([^/]+)\/revoke$/);
        if (inviteRevokeMatch && req.method === 'POST') {
          await this.invitationsController.revoke(orgId, inviteRevokeMatch[1]!, principal);
          return { status: 204, headers: {}, body: null };
        }

        // Projects subroutes (/v1/organizations/{orgId}/projects...)
        if (orgSubPath.startsWith('/projects') && this.projectsController) {
          if (orgSubPath === '/projects' && req.method === 'POST') {
            const res = await this.projectsController.create(orgId, req.body as any, principal);
            return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (orgSubPath === '/projects' && req.method === 'GET') {
            const res = await this.projectsController.list(orgId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          const projectMatch = orgSubPath.match(/^\/projects\/([^/]+)$/);
          if (projectMatch) {
            const projectId = projectMatch[1]!;
            if (req.method === 'GET') {
              const res = await this.projectsController.get(projectId, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (req.method === 'PATCH' || req.method === 'PUT') {
              const res = await this.projectsController.update(projectId, req.body as any, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (req.method === 'DELETE') {
              await this.projectsController.delete(projectId, principal);
              return { status: 204, headers: {}, body: null };
            }
          }

          // Nested project API Keys (/v1/organizations/{orgId}/projects/{projectId}/api-keys...)
          const projectApiKeysMatch = orgSubPath.match(/^\/projects\/([^/]+)\/api-keys(\/.*)?$/);
          if (projectApiKeysMatch && this.apiKeysController) {
            const projectId = projectApiKeysMatch[1]!;
            const keySubPath = projectApiKeysMatch[2] || '';
            if (keySubPath === '' && req.method === 'GET') {
              const res = await this.apiKeysController.list(orgId, projectId, principal);
              return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            if (keySubPath === '' && req.method === 'POST') {
              const res = await this.apiKeysController.create(orgId, projectId, req.body as any, principal);
              return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            const rotateMatch = keySubPath.match(/^\/([^/]+)\/rotate$/);
            if (rotateMatch && req.method === 'POST') {
              const keyId = rotateMatch[1]!;
              const res = await this.apiKeysController.rotate(orgId, projectId, keyId, req.body as any, principal);
              return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
            }
            const singleKeyMatch = keySubPath.match(/^\/([^/]+)$/);
            if (singleKeyMatch) {
              const keyId = singleKeyMatch[1]!;
              if (req.method === 'GET') {
                const res = await this.apiKeysController.get(orgId, projectId, keyId, principal);
                return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
              }
              if (req.method === 'DELETE') {
                await this.apiKeysController.revoke(orgId, projectId, keyId, principal);
                return { status: 204, headers: {}, body: null };
              }
            }
          }
        }
      }

      // Direct project resource routes (/v1/projects/{projectId})
      const directProjectMatch = path.match(/^\/v1\/projects\/([^/]+)$/);
      if (directProjectMatch && this.projectsController) {
        const projectId = directProjectMatch[1]!;
        if (req.method === 'GET') {
          const res = await this.projectsController.get(projectId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        if (req.method === 'PATCH' || req.method === 'PUT') {
          const res = await this.projectsController.update(projectId, req.body as any, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        if (req.method === 'DELETE') {
          await this.projectsController.delete(projectId, principal);
          return { status: 204, headers: {}, body: null };
        }
      }

      // Direct project API Keys routes (/v1/projects/{projectId}/api-keys...)
      const directApiKeysMatch = path.match(/^\/v1\/projects\/([^/]+)\/api-keys(\/.*)?$/);
      if (directApiKeysMatch && this.apiKeysController) {
        const projectId = directApiKeysMatch[1]!;
        const keySubPath = directApiKeysMatch[2] || '';
        let orgId = ((req.headers['x-organization-id'] as string) || '').trim();
        if (!orgId && this.projectsController) {
          const project = await this.projectsController.get(projectId, principal);
          orgId = project.organizationId;
        }
        if (!orgId) {
          return {
            status: 400,
            headers: { 'Content-Type': 'application/problem+json' },
            body: {
              type: 'https://joborc.dev/errors/validation-error',
              title: 'Validation Error',
              status: 400,
              detail: 'x-organization-id is required for /v1/projects/{projectId}/api-keys (or use /v1/organizations/{orgId}/projects/.../api-keys)',
              code: 'JOBORC-VALIDATION-ORGANIZATION_ID',
              instance: path,
            },
          };
        }
        if (keySubPath === '' && req.method === 'GET') {
          const res = await this.apiKeysController.list(orgId, projectId, principal);
          return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        if (keySubPath === '' && req.method === 'POST') {
          const res = await this.apiKeysController.create(orgId, projectId, req.body as any, principal);
          return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        const rotateMatch = keySubPath.match(/^\/([^/]+)\/rotate$/);
        if (rotateMatch && req.method === 'POST') {
          const keyId = rotateMatch[1]!;
          const res = await this.apiKeysController.rotate(orgId, projectId, keyId, req.body as any, principal);
          return { status: 201, headers: { 'Content-Type': 'application/json' }, body: res };
        }
        const singleKeyMatch = keySubPath.match(/^\/([^/]+)$/);
        if (singleKeyMatch) {
          const keyId = singleKeyMatch[1]!;
          if (req.method === 'GET') {
            const res = await this.apiKeysController.get(orgId, projectId, keyId, principal);
            return { status: 200, headers: { 'Content-Type': 'application/json' }, body: res };
          }
          if (req.method === 'DELETE') {
            await this.apiKeysController.revoke(orgId, projectId, keyId, principal);
            return { status: 204, headers: {}, body: null };
          }
        }
      }

      // 3. Jobs, Queues, Worker & Schedules routes
      // Nested: /v1/projects/{projectId}/... or /v1/organizations/{orgId}/projects/{projectId}/...
      // Key-scoped aliases: /v1/{resource}/... (project from API-key principal only)
      const orgProjectRouteMatch = path.match(
        /^\/v1\/organizations\/([^/]+)\/projects\/([^/]+)\/(jobs|queues|dead-letter-jobs|workers|worker|schedules|metrics|workflows|workflow-executions|alerts)(.*)$/,
      );
      const projectOnlyRouteMatch = path.match(
        /^\/v1\/projects\/([^/]+)\/(jobs|queues|dead-letter-jobs|workers|worker|schedules|metrics|workflows|workflow-executions|alerts)(.*)$/,
      );
      const keyScopedRouteMatch = path.match(
        /^\/v1\/(jobs|queues|dead-letter-jobs|workers|worker|schedules|metrics|workflows|workflow-executions|alerts)(.*)$/,
      );
      const projectRouteMatch = orgProjectRouteMatch || projectOnlyRouteMatch || keyScopedRouteMatch;
      if (projectRouteMatch) {
        let organizationId: string | undefined;
        let projectId: string;
        let resource: string;
        let subPath: string;

        if (orgProjectRouteMatch) {
          organizationId = orgProjectRouteMatch[1]!;
          projectId = orgProjectRouteMatch[2]!;
          resource = orgProjectRouteMatch[3]!;
          subPath = orgProjectRouteMatch[4]!;
        } else if (projectOnlyRouteMatch) {
          organizationId =
            ((req.headers['x-organization-id'] as string) || '').trim() || undefined;
          projectId = projectOnlyRouteMatch[1]!;
          resource = projectOnlyRouteMatch[2]!;
          subPath = projectOnlyRouteMatch[3]!;
        } else {
          // Key-scoped alias — project/org bound to the API key only
          const ctx = resolveProjectFromPrincipal(principal);
          organizationId = ctx.organizationId;
          projectId = ctx.projectId;
          resource = keyScopedRouteMatch![1]!;
          subPath = keyScopedRouteMatch![2]!;
        }

        // 3.1 Jobs routes
        if (resource === 'jobs' && this.jobsController) {
          // POST /v1/projects/{projectId}/jobs (PC-01 Enqueue)
          if (subPath === '' && req.method === 'POST') {
            this.rateLimitOrThrow(
              this.enqueueRateLimiter,
              `enqueue:${organizationId ?? 'na'}:${projectId}`,
              path,
            );
            const idempotencyKey = (req.headers['idempotency-key'] as string) || '';
            const traceparent = (req.headers['traceparent'] as string) || undefined;
            const res = await this.jobsController.enqueue(
              projectId,
              req.body as any,
              idempotencyKey,
              principal,
              traceparent,
              organizationId,
            );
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
            const res = await this.jobsController.list(projectId, query, principal, organizationId);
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
            const res = await this.jobsController.cancel(projectId, jobId, principal, organizationId);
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
            const res = await this.jobsController.replay(
              projectId,
              jobId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/jobs/{jobId}/timeline
          const timelineMatch = subPath.match(/^\/([^/]+)\/timeline$/);
          if (timelineMatch && req.method === 'GET' && this.metricsController) {
            const jobId = timelineMatch[1]!;
            const res = await this.metricsController.getJobTimeline(
              projectId,
              jobId,
              query,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/jobs/{jobId}/logs/{logRefId}/access
          const logAccessMatch = subPath.match(/^\/([^/]+)\/logs\/([^/]+)\/access$/);
          if (logAccessMatch && req.method === 'GET' && this.metricsController) {
            const jobId = logAccessMatch[1]!;
            const logRefId = logAccessMatch[2]!;
            const res = await this.metricsController.getJobLogAccess(
              projectId,
              jobId,
              logRefId,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/jobs/{jobId}/logs
          const logsMatch = subPath.match(/^\/([^/]+)\/logs$/);
          if (logsMatch && req.method === 'GET' && this.metricsController) {
            const jobId = logsMatch[1]!;
            const res = await this.metricsController.getJobLogs(
              projectId,
              jobId,
              principal,
              organizationId,
            );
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
            const res = await this.jobsController.get(projectId, jobId, principal, organizationId);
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
            const res = await this.queuesController.create(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/queues
          if (subPath === '' && req.method === 'GET') {
            const res = await this.queuesController.list(projectId, query, principal, organizationId);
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
            const res = await this.queuesController.get(
              projectId,
              queueName,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // PATCH /v1/projects/{projectId}/queues/{queueName}
          if (queueNameMatch && req.method === 'PATCH') {
            const queueName = queueNameMatch[1]!;
            const res = await this.queuesController.patch(
              projectId,
              queueName,
              req.body as any,
              principal,
              organizationId,
            );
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
            const res = await this.deadLetterController.list(
              projectId,
              query,
              principal,
              organizationId,
            );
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
            const res = await this.workerController.claim(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/heartbeat
          if (subPath === '/heartbeat' && req.method === 'POST') {
            const res = await this.workerController.heartbeat(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/complete
          if (subPath === '/complete' && req.method === 'POST') {
            const res = await this.workerController.complete(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // POST /v1/projects/{projectId}/worker/fail
          if (subPath === '/fail' && req.method === 'POST') {
            const res = await this.workerController.fail(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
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
            const res = await this.workerController.listWorkers(
              projectId,
              principal,
              organizationId,
            );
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
            const res = await this.schedulesController.create(
              projectId,
              req.body as any,
              principal,
              organizationId,
            );
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          // GET /v1/projects/{projectId}/schedules
          if (subPath === '' && req.method === 'GET') {
            const res = await this.schedulesController.list(
              projectId,
              query,
              principal,
              organizationId,
            );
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
              const res = await this.schedulesController.get(
                projectId,
                scheduleId,
                principal,
                organizationId,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // PATCH /v1/projects/{projectId}/schedules/{scheduleId}
            if (action === '' && req.method === 'PATCH') {
              const res = await this.schedulesController.update(
                projectId,
                scheduleId,
                req.body as any,
                principal,
                organizationId,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // POST /v1/projects/{projectId}/schedules/{scheduleId}/pause
            if (action === '/pause' && req.method === 'POST') {
              const res = await this.schedulesController.pause(
                projectId,
                scheduleId,
                principal,
                organizationId,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // POST /v1/projects/{projectId}/schedules/{scheduleId}/resume
            if (action === '/resume' && req.method === 'POST') {
              const res = await this.schedulesController.resume(
                projectId,
                scheduleId,
                principal,
                organizationId,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            // GET /v1/projects/{projectId}/schedules/{scheduleId}/runs
            if (action === '/runs' && req.method === 'GET') {
              const res = await this.schedulesController.listRuns(
                projectId,
                scheduleId,
                query,
                principal,
                organizationId,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }
          }
        }

        // 3.7 Metrics routes
        if (resource === 'metrics' && this.metricsController) {
          // GET /v1/projects/{projectId}/metrics/usage
          if (subPath === '/usage' && req.method === 'GET') {
            const res = await this.metricsController.getProjectUsage(
              projectId,
              query,
              principal,
              organizationId,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.8 Workflow executions (project-scoped, feature-flagged)
        if (resource === 'workflow-executions' && this.workflowsController) {
          const requireOrgId = (): string => {
            if (!organizationId) {
              const err = new Error('x-organization-id is required');
              (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-ORGANIZATION-ID';
              throw err;
            }
            return organizationId;
          };

          const workflowExecCancelMatch = subPath.match(/^\/([^/]+)\/cancel$/);
          if (workflowExecCancelMatch && req.method === 'POST') {
            const orgId = requireOrgId();
            const executionId = workflowExecCancelMatch[1]!;
            const res = await this.workflowsController.cancelExecution(
              projectId,
              orgId,
              executionId,
              principal,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          const workflowExecMatch = subPath.match(/^\/([^/]+)$/);
          if (workflowExecMatch && req.method === 'GET') {
            const orgId = requireOrgId();
            const executionId = workflowExecMatch[1]!;
            const res = await this.workflowsController.getExecution(
              projectId,
              orgId,
              executionId,
              principal,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }
        }

        // 3.8b Workflows routes (feature-flagged)
        if (resource === 'workflows' && this.workflowsController) {
          const requireOrgId = (): string => {
            if (!organizationId) {
              const err = new Error('x-organization-id is required');
              (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-ORGANIZATION-ID';
              throw err;
            }
            return organizationId;
          };

          if (subPath === '' && req.method === 'GET') {
            const orgId = requireOrgId();
            const res = await this.workflowsController.list(projectId, orgId, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          if (subPath === '' && req.method === 'POST') {
            const orgId = requireOrgId();
            const res = await this.workflowsController.create(
              projectId,
              orgId,
              (req.body ?? {}) as Record<string, unknown>,
              principal,
            );
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          const workflowExecCancelMatch = subPath.match(/^\/executions\/([^/]+)\/cancel$/);
          if (workflowExecCancelMatch && req.method === 'POST') {
            const orgId = requireOrgId();
            const executionId = workflowExecCancelMatch[1]!;
            const res = await this.workflowsController.cancelExecution(
              projectId,
              orgId,
              executionId,
              principal,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          const workflowExecMatch = subPath.match(/^\/executions\/([^/]+)$/);
          if (workflowExecMatch && req.method === 'GET') {
            const orgId = requireOrgId();
            const executionId = workflowExecMatch[1]!;
            const res = await this.workflowsController.getExecution(
              projectId,
              orgId,
              executionId,
              principal,
            );
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          const workflowMatch = subPath.match(/^\/([^/]+)(.*)$/);
          if (workflowMatch) {
            const workflowId = workflowMatch[1]!;
            const action = workflowMatch[2]!;

            if (action === '' && req.method === 'GET') {
              const orgId = requireOrgId();
              const res = await this.workflowsController.get(
                projectId,
                orgId,
                workflowId,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '' && req.method === 'PATCH') {
              const orgId = requireOrgId();
              const res = await this.workflowsController.update(
                projectId,
                orgId,
                workflowId,
                (req.body ?? {}) as Record<string, unknown>,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/publish' && req.method === 'POST') {
              const orgId = requireOrgId();
              const res = await this.workflowsController.publish(
                projectId,
                orgId,
                workflowId,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/pause' && req.method === 'POST') {
              const orgId = requireOrgId();
              const res = await this.workflowsController.pause(
                projectId,
                orgId,
                workflowId,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/trigger' && req.method === 'POST') {
              const orgId = requireOrgId();
              const idempotencyKey = (req.headers['idempotency-key'] as string) || '';
              if (!idempotencyKey.trim()) {
                const err = new Error('Idempotency-Key header is required');
                (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-IDEMPOTENCY_KEY';
                throw err;
              }
              const res = await this.workflowsController.trigger(
                projectId,
                orgId,
                workflowId,
                idempotencyKey,
                principal,
              );
              return {
                status: 202,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/executions' && req.method === 'GET') {
              const orgId = requireOrgId();
              const res = await this.workflowsController.listExecutions(
                projectId,
                orgId,
                workflowId,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }
          }
        }

        // 3.9 Alerts routes (feature-flagged)
        if (resource === 'alerts' && this.alertsController) {
          const requireOrgId = (): string => {
            if (!organizationId) {
              const err = new Error('x-organization-id is required');
              (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-ORGANIZATION-ID';
              throw err;
            }
            return organizationId;
          };

          if (subPath === '' && req.method === 'GET') {
            const orgId = requireOrgId();
            const res = await this.alertsController.list(projectId, orgId, principal);
            return {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          if (subPath === '' && req.method === 'POST') {
            const orgId = requireOrgId();
            const res = await this.alertsController.create(
              projectId,
              orgId,
              (req.body ?? {}) as Record<string, unknown>,
              principal,
            );
            return {
              status: 201,
              headers: { 'Content-Type': 'application/json' },
              body: res,
            };
          }

          const alertMatch = subPath.match(/^\/([^/]+)(.*)$/);
          if (alertMatch) {
            const ruleId = alertMatch[1]!;
            const action = alertMatch[2]!;

            if (action === '' && req.method === 'DELETE') {
              const orgId = requireOrgId();
              await this.alertsController.remove(projectId, orgId, ruleId, principal);
              return {
                status: 204,
                headers: {},
                body: undefined,
              };
            }

            if (action === '' && req.method === 'GET') {
              const orgId = requireOrgId();
              const res = await this.alertsController.get(projectId, orgId, ruleId, principal);
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '' && req.method === 'PATCH') {
              const orgId = requireOrgId();
              const res = await this.alertsController.update(
                projectId,
                orgId,
                ruleId,
                (req.body ?? {}) as Record<string, unknown>,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/enable' && req.method === 'POST') {
              const orgId = requireOrgId();
              const res = await this.alertsController.setEnabled(
                projectId,
                orgId,
                ruleId,
                true,
                principal,
              );
              return {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
                body: res,
              };
            }

            if (action === '/disable' && req.method === 'POST') {
              const orgId = requireOrgId();
              const res = await this.alertsController.setEnabled(
                projectId,
                orgId,
                ruleId,
                false,
                principal,
              );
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
