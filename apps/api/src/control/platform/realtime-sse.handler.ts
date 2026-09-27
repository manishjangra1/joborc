import type { ServerResponse } from 'node:http';
import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import {
  orgRealtimeChannel,
  type RealtimeHubPort,
} from '@joborc/application-platform';
import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { requireOrgPermission, requireProjectPermission } from '../require-permission.js';
import type { HttpRequest } from '../../routes/v1-router.js';
import type { SessionAuthenticator } from '../../middleware/session.middleware.js';
import type { ApiKeyAuthenticator } from '../../middleware/authenticate-api-key.middleware.js';

const HEARTBEAT_MS = 15_000;
const MAX_PENDING_EVENTS = 64;

export class RealtimeSseHandler {
  constructor(
    public readonly featureFlagEnabled: boolean,
    private readonly hub: RealtimeHubPort,
    private readonly authz: AuthorizePort,
    private readonly sessionAuth: SessionAuthenticator,
    private readonly apiKeyAuth: ApiKeyAuthenticator,
  ) {}

  private featureDisabledError(): Error {
    const err = new Error('Feature disabled');
    (err as unknown as { code: string }).code = 'JOBORC-FEATURE-DISABLED';
    (err as unknown as { statusCode: number }).statusCode = 404;
    return err;
  }

  assertFeatureEnabled(): void {
    if (!this.featureFlagEnabled) {
      throw this.featureDisabledError();
    }
  }

  async handleHttpRequest(req: HttpRequest): Promise<{ status: number; body: unknown } | 'sse'> {
    this.assertFeatureEnabled();
    if (req.method !== 'GET') {
      const err = new Error('Method not allowed');
      (err as unknown as { code: string }).code = 'JOBORC-METHOD-NOT-ALLOWED';
      throw err;
    }
    return 'sse';
  }

  private async resolvePrincipal(req: HttpRequest): Promise<Principal | null> {
    const authHeader = (req.headers['authorization'] as string) || '';
    const cookieHeader = (req.headers['cookie'] as string) || '';

    if (authHeader.startsWith('Bearer jk_')) {
      return this.apiKeyAuth.authenticate(authHeader);
    }
    if (authHeader.startsWith('Bearer jsess_')) {
      return this.sessionAuth.authenticate(authHeader);
    }
    if (cookieHeader.includes('joborc_session=')) {
      const match = cookieHeader.match(/joborc_session=([^;]+)/);
      if (match?.[1]) {
        return this.sessionAuth.authenticate(match[1]);
      }
    }
    return null;
  }

  async authorize(req: HttpRequest): Promise<{ organizationId: string; projectId?: string }> {
    const principal = await this.resolvePrincipal(req);
    if (!principal) {
      const err = new Error('Unauthorized');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const organizationId = (
      ((req.headers['x-organization-id'] as string) || '').trim() ||
      (req.query?.organizationId || '').trim()
    );
    if (!organizationId) {
      const err = new Error('Organization context is required (x-organization-id header or organizationId query)');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-ORGANIZATION-ID';
      throw err;
    }

    const projectId =
      ((req.headers['x-project-id'] as string) || '').trim() ||
      (req.query?.projectId || '').trim() ||
      undefined;
    if (projectId) {
      await requireProjectPermission(
        this.authz,
        principal,
        'jobs:read',
        projectId,
        organizationId,
      );
    } else {
      await requireOrgPermission(this.authz, principal, 'jobs:read', organizationId);
    }

    return { organizationId, projectId };
  }

  stream(req: HttpRequest, res: ServerResponse): void {
    void this.runStream(req, res);
  }

  private async runStream(req: HttpRequest, res: ServerResponse): Promise<void> {
    try {
      this.assertFeatureEnabled();
      const { organizationId, projectId } = await this.authorize(req);
      const channel = orgRealtimeChannel(organizationId);

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');

      const pending: PlatformEventEnvelope[] = [];
      let flushing = false;

      const flush = (): void => {
        if (flushing || pending.length === 0) return;
        flushing = true;
        while (pending.length > 0) {
          const event = pending.shift()!;
          const chunk =
            `id: ${event.eventId}\n` +
            `event: ${event.eventType}\n` +
            `data: ${JSON.stringify(event)}\n\n`;
          const ok = res.write(chunk);
          if (!ok) {
            pending.unshift(event);
            break;
          }
        }
        flushing = false;
      };

      const onEvent = (event: PlatformEventEnvelope): void => {
        if (projectId && event.projectId && event.projectId !== projectId) {
          return;
        }
        if (pending.length >= MAX_PENDING_EVENTS) {
          pending.shift();
        }
        pending.push(event);
        flush();
      };

      const unsubscribe = this.hub.subscribe(channel, onEvent);
      const heartbeat = setInterval(() => {
        res.write(': heartbeat\n\n');
      }, HEARTBEAT_MS);

      res.on('drain', flush);
      req as unknown as { on?: (event: string, cb: () => void) => void };
      const cleanup = (): void => {
        clearInterval(heartbeat);
        unsubscribe();
        res.end();
      };
      res.on('close', cleanup);
    } catch (err) {
      if (!res.headersSent) {
        throw err;
      }
      res.end();
    }
  }
}
