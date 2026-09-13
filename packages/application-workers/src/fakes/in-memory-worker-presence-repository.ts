/**
 * @joborc/application-workers — In-Memory Worker Presence Repository
 */

import { WorkerPresence } from '@joborc/domain-workers';
import { WorkerPresenceRepository } from '../ports/worker-presence-repository.port.js';

export class InMemoryWorkerPresenceRepository implements WorkerPresenceRepository {
  // Key: `${organizationId}:${projectId}:${workerId}` -> WorkerPresence
  private store = new Map<string, WorkerPresence>();

  private key(organizationId: string, projectId: string, workerId: string): string {
    return `${organizationId}:${projectId}:${workerId}`;
  }

  async save(presence: WorkerPresence, _ttlSeconds?: number): Promise<void> {
    const key = this.key(presence.organizationId, presence.projectId, presence.workerId);
    this.store.set(key, presence);
  }

  async findByWorkerId(
    organizationId: string,
    projectId: string,
    workerId: string,
  ): Promise<WorkerPresence | null> {
    return this.store.get(this.key(organizationId, projectId, workerId)) ?? null;
  }

  async listByOrganizationProject(
    organizationId: string,
    projectId: string,
  ): Promise<WorkerPresence[]> {
    const prefix = `${organizationId}:${projectId}:`;
    const results: WorkerPresence[] = [];
    for (const [key, val] of this.store.entries()) {
      if (key.startsWith(prefix)) {
        results.push(val);
      }
    }
    return results;
  }

  async remove(organizationId: string, projectId: string, workerId: string): Promise<void> {
    this.store.delete(this.key(organizationId, projectId, workerId));
  }

  clear(): void {
    this.store.clear();
  }
}
