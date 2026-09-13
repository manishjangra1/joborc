/**
 * Main boot entrypoint for apps/api per JOBORC-P1-03 §9.4.
 * Bootstraps HTTP listener and composition root.
 */
import * as http from 'node:http';
import { createApiContainer, type ApiContainer } from './composition-root.js';
import { getHealthStatus } from './routes/health.js';

export async function bootstrap(env = process.env): Promise<{ server: http.Server; container: ApiContainer }> {
  const container = createApiContainer(env);
  const port = Number.parseInt(env['PORT'] ?? '8080', 10);

  const server = http.createServer(async (req, res) => {
    // 1. Healthcheck endpoint
    if (req.url === '/healthz' || req.url === '/health') {
      const health = getHealthStatus();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'joborc-api', health }));
      return;
    }

    // 2. Parse request URL and path
    const parsedUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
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

      // 4. Dispatch to API router
      try {
        const response = await container.router.handleRequest({
          method: req.method ?? 'GET',
          path: pathname,
          headers: req.headers as Record<string, string | undefined>,
          query,
          body,
        });

        // 5. Send response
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
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            type: 'https://errors.joborc.io/JOBORC-INTERNAL-SERVER-ERROR',
            title: 'Internal Server Error',
            status: 500,
            detail: err?.message ?? 'An unexpected error occurred',
          })
        );
      }
    });
  });

  if (env['NODE_ENV'] !== 'test') {
    server.listen(port, '0.0.0.0', () => {
      console.log(`[joborc-api] HTTP Server listening on http://0.0.0.0:${port}`);
    });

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
