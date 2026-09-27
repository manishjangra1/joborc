import type { RealtimeMetrics } from './realtime-metrics.js';

export interface RealtimeConnectionLimits {
  maxConnections: number;
  maxConnectionsPerOrg: number;
}

/**
 * Tracks active SSE connections for bounded resource use.
 * Rejects new connections when instance or per-org limits are exceeded.
 */
export class RealtimeConnectionRegistry {
  private readonly byOrg = new Map<string, number>();
  private total = 0;

  constructor(
    private readonly limits: RealtimeConnectionLimits,
    private readonly metrics?: RealtimeMetrics,
  ) {}

  tryAcquire(organizationId: string): boolean {
    const orgCount = this.byOrg.get(organizationId) ?? 0;
    if (this.total >= this.limits.maxConnections || orgCount >= this.limits.maxConnectionsPerOrg) {
      this.metrics?.connectionRejected();
      return false;
    }
    this.byOrg.set(organizationId, orgCount + 1);
    this.total += 1;
    this.metrics?.connectionAccepted();
    return true;
  }

  release(organizationId: string): void {
    const orgCount = this.byOrg.get(organizationId) ?? 0;
    if (orgCount <= 1) this.byOrg.delete(organizationId);
    else this.byOrg.set(organizationId, orgCount - 1);
    this.total = Math.max(0, this.total - 1);
    this.metrics?.connectionClosed();
  }

  stats(): { total: number; byOrg: Record<string, number> } {
    return { total: this.total, byOrg: Object.fromEntries(this.byOrg) };
  }
}
