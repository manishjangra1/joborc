/**
 * @joborc/application-workers — Worker Presence DTOs
 * Strictly per /docs/04-backend/worker-runtime/api.md §11, §12
 */

export interface WorkerPresenceItem {
  workerId: string;
  organizationId: string;
  projectId: string;
  queues: string[];
  version?: string;
  startedAt: string;
  lastHeartbeatAt: string;
  lastClaimAt: string;
  activeJobCount: number;
}

export interface ListWorkersResponse {
  workers: WorkerPresenceItem[];
}
