/**
 * Health check handler per JOBORC-P1-03 §9.4.
 * Optionally probes Postgres/Redis when URLs are configured.
 */
import { createPgPool } from '@joborc/infra-identity-auth';

export interface HealthStatus {
  status: 'ok' | 'degraded' | 'unhealthy';
  timestamp: string;
  checks?: Record<string, 'ok' | 'fail' | 'skipped'>;
}

export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
  };
}

export async function getReadinessStatus(
  env: Record<string, string | undefined> = process.env,
): Promise<HealthStatus> {
  const checks: Record<string, 'ok' | 'fail' | 'skipped'> = {
    postgres: 'skipped',
    redis: 'skipped',
  };

  if (env['DATABASE_URL']) {
    const pool = createPgPool(env['DATABASE_URL']);
    try {
      await pool.query('SELECT 1');
      checks.postgres = 'ok';
    } catch {
      checks.postgres = 'fail';
    } finally {
      await pool.end().catch(() => undefined);
    }
  }

  if (env['REDIS_URL']) {
    try {
      const url = new URL(env['REDIS_URL']);
      const host = url.hostname;
      if (!host) {
        checks.redis = 'fail';
      } else {
        const port = Number(url.port || 6379);
        const net = await import('node:net');
        await new Promise<void>((resolve, reject) => {
          const socket = net.createConnection({ host, port }, () => {
            socket.end();
            resolve();
          });
          socket.on('error', reject);
          socket.setTimeout(1500, () => {
            socket.destroy();
            reject(new Error('redis timeout'));
          });
        });
        checks.redis = 'ok';
      }
    } catch {
      checks.redis = 'fail';
    }
  }

  const failed = Object.values(checks).includes('fail');
  return {
    status: failed ? 'unhealthy' : 'ok',
    timestamp: new Date().toISOString(),
    checks,
  };
}
