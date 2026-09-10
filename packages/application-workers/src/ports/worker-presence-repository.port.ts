/**
 * @jobinn/application-workers — Worker Presence Repository Port
 * Strictly per /docs/04-backend/worker-runtime/README.md §32
 */

import { WorkerPresence } from '@jobinn/domain-workers';

export interface WorkerPresenceRepository {
  save(presence: WorkerPresence, ttlSeconds?: number): Promise<void>;
  findByWorkerId(projectId: string, workerId: string): Promise<WorkerPresence | null>;
  listByProject(projectId: string): Promise<WorkerPresence[]>;
  remove(projectId: string, workerId: string): Promise<void>;
}
