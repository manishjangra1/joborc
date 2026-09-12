/**
 * @jobinn/domain-workers — Worker Presence
 * Strictly per /docs/04-backend/worker-runtime/README.md §32 and /docs/04-backend/worker-runtime/api.md §12
 */

export interface WorkerPresenceData {
  readonly workerId: string;
  readonly organizationId: string;
  readonly projectId: string;
  readonly queues: readonly string[];
  readonly version?: string;
  readonly startedAt: Date;
  readonly lastHeartbeatAt: Date;
  readonly lastClaimAt: Date;
  readonly activeJobCount?: number;
}

export class WorkerPresence {
  readonly workerId: string;
  readonly organizationId: string;
  readonly projectId: string;
  readonly queues: readonly string[];
  readonly version?: string;
  readonly startedAt: Date;
  lastHeartbeatAt: Date;
  lastClaimAt: Date;
  activeJobCount: number;

  constructor(data: WorkerPresenceData) {
    this.workerId = data.workerId;
    this.organizationId = data.organizationId;
    this.projectId = data.projectId;
    this.queues = [...data.queues];
    this.version = data.version;
    this.startedAt = data.startedAt;
    this.lastHeartbeatAt = data.lastHeartbeatAt;
    this.lastClaimAt = data.lastClaimAt;
    this.activeJobCount = data.activeJobCount ?? 0;
  }

  touchHeartbeat(now: Date = new Date()): void {
    this.lastHeartbeatAt = now;
  }

  touchClaim(now: Date = new Date(), claimedCount = 0): void {
    this.lastClaimAt = now;
    this.activeJobCount += claimedCount;
  }

  jobFinished(): void {
    this.activeJobCount = Math.max(0, this.activeJobCount - 1);
  }
}
