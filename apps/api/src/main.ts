/**
 * Main boot entrypoint for apps/api per JOBINN-P1-03 §9.4.
 * Boot composition root only.
 */
import { createApiContainer } from './composition-root.js';
import { getHealthStatus } from './routes/health.js';

export async function bootstrap(): Promise<void> {
  const container = createApiContainer(process.env);
  const health = getHealthStatus();
  // Boot signal
  if (process.env['NODE_ENV'] !== 'test') {
    // Scaffold stub ready
  }
}

// Scaffold entrypoint
export { createApiContainer, getHealthStatus };
