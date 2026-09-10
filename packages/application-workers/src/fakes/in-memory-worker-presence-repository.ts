/**
 * @jobinn/application-workers — In-Memory Worker Presence Repository
 */

import { WorkerPresence } from '@jobinn/domain-workers';
import { WorkerPresenceRepository } from '../ports/worker-presence-repository.port.js';

export class InMemoryWorkerPresenceRepository implements WorkerPresenceRepository {
  // Key: `${projectId}:${workerId}` -> WorkerPresence
  private store = new Map<string, WorkerPresence>();

  async save(presence: WorkerPresence, _ttlSeconds?: number): Promise<void> {
    const key = `${presence.projectId}:${presence.workerId}`;
    this.store.set(key, presence);
  }

  async findByWorkerId(projectId: string, workerId: string): Promise<WorkerPresence | null> {
    const key = `${projectId}:${workerId}`;
    return this.store.get(key) ?? null;
  }

  async listByProject(projectId: string): Promise<WorkerPresence[]> {
    const results: WorkerPresence[] = [];
    for (const [key, val] of this.store.entries()) {
      if (key.startsWith(`${projectId}:`)) {
        results.push(val);
      }
    }
    return results;
  }

  async remove(projectId: string, workerId: string): Promise<void> {
    const key = `${projectId}:${workerId}`;
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}
