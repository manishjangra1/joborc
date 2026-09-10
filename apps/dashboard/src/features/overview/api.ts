import type { OverviewHealthStripVM, OverviewRecentJobVM } from './view-models/overviewVM.js';
import { apiClient } from '../../shared/lib/api-client.js';

export interface RawMetricsOverviewResponse {
  activeQueues: number;
  pausedQueues: number;
  workersOnline: number;
  pendingJobs: number;
  runningJobs: number;
  failedJobs24h: number;
}

export interface RawJobSummaryResponse {
  id: string;
  jobType: string;
  queueName: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export async function fetchOverviewData(projectId: string): Promise<{
  health: OverviewHealthStripVM;
  recentJobs: OverviewRecentJobVM[];
}> {
  try {
    const [metricsRes, jobsRes] = await Promise.all([
      apiClient<RawMetricsOverviewResponse>(`/v1/projects/${projectId}/metrics/overview`),
      apiClient<{ items: RawJobSummaryResponse[] }>(`/v1/projects/${projectId}/jobs?limit=10`),
    ]);

    return {
      health: {
        activeQueues: metricsRes.activeQueues ?? 0,
        pausedQueues: metricsRes.pausedQueues ?? 0,
        workersOnline: metricsRes.workersOnline ?? 0,
        totalPendingJobs: metricsRes.pendingJobs ?? 0,
        totalRunningJobs: metricsRes.runningJobs ?? 0,
        totalFailedJobs24h: metricsRes.failedJobs24h ?? 0,
      },
      recentJobs: (jobsRes.items || []).map((j) => ({
        id: j.id,
        jobType: j.jobType,
        queueName: j.queueName,
        status: j.status as OverviewRecentJobVM['status'],
        createdAt: j.createdAt,
        updatedAt: j.updatedAt,
      })),
    };
  } catch {
    // Fallback default for mock / initial empty state
    return {
      health: {
        activeQueues: 0,
        pausedQueues: 0,
        workersOnline: 0,
        totalPendingJobs: 0,
        totalRunningJobs: 0,
        totalFailedJobs24h: 0,
      },
      recentJobs: [],
    };
  }
}
