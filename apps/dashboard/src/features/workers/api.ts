import type { WorkerRowVM } from './view-models/workersVM.js';
import { apiClient } from '../../shared/lib/api-client.js';

export interface RawWorkerResponse {
  id: string;
  hostname: string;
  queues: string[];
  concurrency: number;
  maxConcurrency: number;
  activeJobs: number;
  lastHeartbeatAt: string;
  status?: string;
}

export async function fetchWorkers(projectId: string): Promise<WorkerRowVM[]> {
  try {
    const res = await apiClient<{ items: RawWorkerResponse[] }>(`/v1/projects/${projectId}/workers`);
    return (res.items || []).map((w) => ({
      id: w.id,
      hostname: w.hostname,
      queuesSubscribed: w.queues || ['default'],
      currentConcurrency: w.concurrency ?? 10,
      maxConcurrency: w.maxConcurrency ?? 20,
      activeJobsCount: w.activeJobs ?? 0,
      lastHeartbeatAt: w.lastHeartbeatAt,
      status: (w.status as WorkerRowVM['status']) || 'healthy',
    }));
  } catch {
    // Fallback mock workers
    return [
      {
        id: 'wrk_0191e4a1-0030-7000-8000-000000000001',
        hostname: 'worker-node-prod-01.us-east.jobinn.internal',
        queuesSubscribed: ['default', 'email-high'],
        currentConcurrency: 10,
        maxConcurrency: 20,
        activeJobsCount: 2,
        lastHeartbeatAt: new Date().toISOString(),
        status: 'healthy',
      },
      {
        id: 'wrk_0191e4a1-0030-7000-8000-000000000002',
        hostname: 'worker-node-prod-02.us-east.jobinn.internal',
        queuesSubscribed: ['default'],
        currentConcurrency: 10,
        maxConcurrency: 20,
        activeJobsCount: 0,
        lastHeartbeatAt: new Date(Date.now() - 5000).toISOString(),
        status: 'healthy',
      },
    ];
  }
}
