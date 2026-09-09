/**
 * Health check handler stub per JOBINN-P1-03 §9.4.
 * Thin HTTP route: zero business logic.
 */
export interface HealthStatus {
  status: 'ok' | 'degraded' | 'unhealthy';
  timestamp: string;
}

export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
  };
}
