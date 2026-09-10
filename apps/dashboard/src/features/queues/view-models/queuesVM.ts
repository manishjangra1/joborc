export type QueueStatus = 'active' | 'paused';

export interface QueueRowVM {
  id: string;
  name: string;
  status: QueueStatus;
  concurrencyLimit: number;
  activeCount: number;
  pendingCount: number;
  failedCount: number;
  dlqCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface QueueListVM {
  queues: QueueRowVM[];
  isLoading: boolean;
  error?: string;
}
