import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { PLATFORM_EVENT_TYPES, type PlatformEventEnvelope } from '@joborc/contracts-platform';
import {
  orgRealtimeChannel,
  RealtimeConnectionRegistry,
  defaultRealtimeMetrics,
  type RealtimeHubPort,
  type RealtimeMetrics,
} from '@joborc/application-platform';
import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import type { PlatformRuntimeConfig } from '@joborc/config';
import { requireOrgPermission, requireProjectPermission } from '../require-permission.js';
import type { HttpRequest } from '../../routes/v1-router.js';
import type { SessionAuthenticator } from '../../middleware/session.middleware.js';
import type { ApiKeyAuthenticator } from '../../middleware/authenticate-api-key.middleware.js';
import { mapErrorToProblemDetails } from '../../middleware/error-handler.middleware.js';

/**
 * Dashboard EventSource only delivers unnamed events to `onmessage`.
 * The typed discriminator stays on the JSON envelope (`eventType`).
 *
 * Delivery semantics: best-effort / at-least-once notifications with a bounded
 * Last-Event-ID backlog. Not exactly-once. Gap events tell clients to refetch.
 */
export function formatDashboardSseMessage(event: PlatformEventEnvelope): string {
  return `id: ${event.eventId}\ndata: ${JSON.stringify(event)}\n\n`;
}

export function realtimeGapEvent(
  organizationId: string,
  projectId: string | undefined,
  reason: 'overflow' | 'replay_gap',
): PlatformEventEnvelope {
  return {
    eventId: randomUUID(),
    eventType: PLATFORM_EVENT_TYPES.REALTIME_GAP,
    occurredAt: new Date().toISOString(),
    organizationId,
    projectId,
    payload: { reason },
    schemaVersion: 1,
  };
}

export class RealtimeSseHandler {
  private readonly registry: RealtimeConnectionRegistry;
  private readonly heartbeatMs: number;
  private readonly maxPending: number;
  private readonly metrics: RealtimeMetrics;

  constructor(
    public readonly featureFlagEnabled: boolean,
    private readonly hub: RealtimeHubPort,
    private readonly authz: AuthorizePort,
    private readonly sessionAuth: SessionAuthenticator,
    private readonly apiKeyAuth: ApiKeyAuthenticator,
    runtime?: PlatformRuntimeConfig['realtime'],
    metrics: RealtimeMetrics = defaultRealtimeMetrics,
  ) {
    this.metrics = metrics;
    this.heartbeatMs = runtime?.heartbeatIntervalMs ?? 15_000;
    this.maxPending = runtime?.maxPendingEvents ?? 64;
    this.registry = new RealtimeConnectionRegistry(
      {
        maxConnections: runtime?.maxConnections ?? 1000,
        maxConnectionsPerOrg: runtime?.maxConnectionsPerOrg ?? 50,
      },
      metrics,
    );
  }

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

  metricsSnapshot() {
    return this.metrics.snapshot();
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

  stream(req: HttpRequest, res: ServerResponse): Promise<void> {
    return this.runStream(req, res);
  }

  private async runStream(req: HttpRequest, res: ServerResponse): Promise<void> {
    let acquiredOrg: string | null = null;
    let cleaned = false;
    try {
      this.assertFeatureEnabled();
      const { organizationId, projectId } = await this.authorize(req);
      if (!this.registry.tryAcquire(organizationId)) {
        const err = new Error('Too many realtime connections');
        (err as unknown as { code: string }).code = 'JOBORC-REALTIME-CONNECTION-LIMIT';
        (err as unknown as { statusCode: number }).statusCode = 429;
        throw err;
      }
      acquiredOrg = organizationId;
      const channel = orgRealtimeChannel(organizationId);

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');

      const lastEventId =
        headerValue(req.headers['last-event-id']) || (req.query?.lastEventId ?? '').trim();
      if (lastEventId) {
        const replay = await this.hub.replaySince(channel, lastEventId);
        this.metrics.replayAttempt(replay.gap);
        if (replay.gap) {
          this.metrics.gapEvent();
          res.write(formatDashboardSseMessage(realtimeGapEvent(organizationId, projectId, 'replay_gap')));
        } else {
          for (const event of replay.events) {
            if (projectId && event.projectId && event.projectId !== projectId) continue;
            res.write(formatDashboardSseMessage(event));
            this.metrics.eventDelivered();
          }
        }
      }

      const pending: PlatformEventEnvelope[] = [];
      let dropped = false;
      let flushing = false;

      const flush = (): void => {
        if (flushing) return;
        flushing = true;
        if (dropped) {
          dropped = false;
          pending.length = 0;
          this.metrics.slowClient();
          this.metrics.gapEvent();
          res.write(formatDashboardSseMessage(realtimeGapEvent(organizationId, projectId, 'overflow')));
          flushing = false;
          return;
        }
        while (pending.length > 0) {
          const event = pending.shift()!;
          const ok = res.write(formatDashboardSseMessage(event));
          this.metrics.eventDelivered();
          if (!ok) {
            pending.unshift(event);
            break;
          }
        }
        flushing = false;
      };

      const onEvent = (event: PlatformEventEnvelope): void => {
        // Project-scoped streams only receive matching project events or org-wide (no projectId).
        if (projectId && event.projectId && event.projectId !== projectId) {
          return;
        }
        if (pending.length >= this.maxPending) {
          pending.shift();
          dropped = true;
        }
        pending.push(event);
        flush();
      };

      const unsubscribe = this.hub.subscribe(channel, onEvent);
      const heartbeat = setInterval(() => {
        if (!res.writableEnded) {
          res.write(': heartbeat\n\n');
        }
      }, this.heartbeatMs);
      heartbeat.unref();

      const cleanup = (): void => {
        if (cleaned) return;
        cleaned = true;
        clearInterval(heartbeat);
        unsubscribe();
        if (acquiredOrg) {
          this.registry.release(acquiredOrg);
          acquiredOrg = null;
        }
        if (!res.writableEnded) {
          res.end();
        }
      };

      res.on('drain', flush);
      res.on('close', cleanup);
      res.on('error', cleanup);
    } catch (err) {
      if (acquiredOrg) {
        this.registry.release(acquiredOrg);
        acquiredOrg = null;
      }
      if (!res.headersSent) {
        const problem = mapErrorToProblemDetails(err, req.path);
        res.writeHead(problem.status, { 'Content-Type': 'application/problem+json' });
        res.end(JSON.stringify(problem));
        return;
      }
      res.end();
    }
  }
}

function headerValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? '';
  return value?.trim() ?? '';
}
