import type { JobStatus } from '../../../shared/types/common.js';

export interface OverviewHealthStripVM {
  activeQueues: number;
  pausedQueues: number;
  workersOnline: number;
  totalPendingJobs: number;
  totalRunningJobs: number;
  totalFailedJobs24h: number;
}

export interface OverviewRecentJobVM {
  id: string;
  jobType: string;
  queueName: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OverviewVM {
  health: OverviewHealthStripVM;
  recentJobs: OverviewRecentJobVM[];
  isLoading: boolean;
  error?: string;
}
