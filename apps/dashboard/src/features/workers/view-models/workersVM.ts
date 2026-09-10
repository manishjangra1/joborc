export type WorkerStatus = 'healthy' | 'stale' | 'offline';

export interface WorkerRowVM {
  id: string;
  hostname: string;
  queuesSubscribed: string[];
  currentConcurrency: number;
  maxConcurrency: number;
  activeJobsCount: number;
  lastHeartbeatAt: string;
  status: WorkerStatus;
}

export interface WorkersListVM {
  workers: WorkerRowVM[];
  isLoading: boolean;
  error?: string;
}
