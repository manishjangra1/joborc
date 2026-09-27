/**
 * Main boot entrypoint for apps/api per JOBORC-P1-03 §9.4.
 * Bootstraps HTTP listener and composition root.
 */
import * as http from 'node:http';
import { RELATIVE_URL_BASE, resolveListenHost, resolveListenPort } from '@joborc/config';
import { createApiContainer, type ApiContainer } from './composition-root.js';
import { getHealthStatus, getReadinessStatus } from './routes/health.js';
import { mapErrorToProblemDetails } from './middleware/error-handler.middleware.js';

export async function bootstrap(env = process.env): Promise<{ server: http.Server; container: ApiContainer }> {
  // Auto-apply PostgreSQL schema migrations on boot when DATABASE_URL is configured
  if (env['DATABASE_URL'] && env['NODE_ENV'] !== 'test') {
    try {
      const { runMigrations } = await import('@joborc/db-migrations');
      const migrationRes = await runMigrations('up');
      if (migrationRes.success) {
        if (migrationRes.appliedCount > 0) {
          console.log(`[joborc-api] Database migrations applied successfully (${migrationRes.appliedCount} applied).`);
        } else {
          console.log('[joborc-api] Database schema is up to date.');
        }
      } else if (migrationRes.error) {
        console.error('[joborc-api] Database migration failed:', migrationRes.error.message);
      }
    } catch (err: any) {
      console.warn('[joborc-api] Database migration run skipped:', err?.message || err);
    }
  }

  const container = createApiContainer(env);
  const port = resolveListenPort(env, 8080);
  const listenHost = resolveListenHost(env);

  const server = http.createServer(async (req, res) => {
    // 1. Liveness
    if (req.url === '/healthz' || req.url === '/health') {
      const health = getHealthStatus();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'joborc-api', health }));
      return;
    }

    // 1b. Readiness (dependency probes)
    if (req.url === '/readyz') {
      const ready = await getReadinessStatus(env);
      const statusCode = ready.status === 'ok' ? 200 : 503;
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: ready.status, service: 'joborc-api', health: ready }));
      return;
    }

    // 2. Parse request URL and path
    const parsedUrl = new URL(req.url ?? '/', req.headers.host ? `http://${req.headers.host}` : RELATIVE_URL_BASE);
    const pathname = parsedUrl.pathname;
    const query: Record<string, string> = {};
    parsedUrl.searchParams.forEach((val, key) => {
      query[key] = val;
    });

    // 3. Read request body
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      let body: unknown = undefined;
      const rawBody = Buffer.concat(chunks).toString('utf-8');
      if (rawBody.trim().length > 0) {
        try {
          body = JSON.parse(rawBody);
        } catch {
          body = rawBody;
        }
      }

      // 4. Realtime SSE (streaming; not JSON)
      if (pathname === '/v1/realtime/events' && (req.method ?? 'GET') === 'GET') {
        try {
          container.platform.realtimeSseHandler.stream(
            {
              method: req.method ?? 'GET',
              path: pathname,
              headers: req.headers as Record<string, string | undefined>,
              query,
            },
            res,
          );
          return;
        } catch (err: any) {
          const problem = mapErrorToProblemDetails(err, pathname);
          res.writeHead(problem.status, { 'Content-Type': 'application/problem+json' });
          res.end(JSON.stringify(problem));
          return;
        }
      }

      // 5. Dispatch to API router
      try {
        const response = await container.router.handleRequest({
          method: req.method ?? 'GET',
          path: pathname,
          headers: req.headers as Record<string, string | undefined>,
          query,
          body,
        });

        if (response.headers?.['X-JobOrc-Sse'] === '1') {
          container.platform.realtimeSseHandler.stream(
            {
              method: req.method ?? 'GET',
              path: pathname,
              headers: req.headers as Record<string, string | undefined>,
              query,
            },
            res,
          );
          return;
        }

        // 6. Send response
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          ...(response.headers as Record<string, string> | undefined),
        };
        res.writeHead(response.status, headers);
        if (response.body !== undefined) {
          res.end(typeof response.body === 'string' ? response.body : JSON.stringify(response.body));
        } else {
          res.end();
        }
      } catch (err: any) {
        const problem = mapErrorToProblemDetails(err, pathname);
        const headers: Record<string, string> = { 'Content-Type': 'application/problem+json' };
        if (problem.status === 429 && typeof err?.retryAfter === 'number') {
          headers['Retry-After'] = String(err.retryAfter);
        }
        res.writeHead(problem.status, headers);
        res.end(JSON.stringify(problem));
      }
    });
  });

  if (env['NODE_ENV'] !== 'test') {
    const onListening = () => {
      const address = server.address();
      const bound =
        typeof address === 'string'
          ? address
          : address
            ? `${address.address}:${address.port}`
            : `:${port}`;
      console.log(`[joborc-api] HTTP Server listening on ${bound}`);
    };
    if (listenHost) {
      server.listen(port, listenHost, onListening);
    } else {
      server.listen(port, onListening);
    }

    const outboxRelayIntervalMs = Number.parseInt(env['OUTBOX_RELAY_INTERVAL_MS'] ?? '1000', 10);
    const outboxRelayTimer = setInterval(() => {
      void container.jobs.outboxRelay.tick().catch((err) => {
        console.error('[joborc-api] JobsOutboxRelay tick error:', err);
      });
    }, Number.isNaN(outboxRelayIntervalMs) ? 1000 : outboxRelayIntervalMs);

    const shutdown = () => {
      console.log('[joborc-api] Received termination signal. Closing server...');
      clearInterval(outboxRelayTimer);
      server.close(() => {
        console.log('[joborc-api] HTTP Server closed cleanly.');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }

  return { server, container };
}

// Auto-bootstrap when executed directly as script
if (process.env['NODE_ENV'] !== 'test') {
  bootstrap().catch((err) => {
    console.error('[joborc-api] Fatal error during bootstrap:', err);
    process.exit(1);
  });
}

export { createApiContainer, getHealthStatus };
