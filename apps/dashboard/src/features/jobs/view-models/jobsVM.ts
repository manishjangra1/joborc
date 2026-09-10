import type { JobStatus } from '../../../shared/types/common.js';

export interface JobRowVM {
  id: string;
  queueName: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt?: string;
  runAt?: string;
  completedAt?: string;
  failedAt?: string;
}

export interface JobsFilterState {
  status?: JobStatus | 'all';
  queue?: string;
  search?: string;
}

export interface JobsListVM {
  items: JobRowVM[];
  cursor?: string;
  nextCursor?: string;
  totalCount?: number;
  isLoading: boolean;
  error?: string;
}

export interface JobAttemptVM {
  attemptNumber: number;
  workerId: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  finishedAt?: string;
  error?: string;
}

export interface JobDetailVM {
  id: string;
  queueName: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  attempts: number;
  maxAttempts: number;
  timeoutMs: number;
  payloadInline?: unknown;
  payloadRef?: { storageKey: string; byteSize: number };
  result?: unknown;
  error?: { code: string; message: string; stack?: string };
  createdAt: string;
  runAt?: string;
  startedAt?: string;
  finishedAt?: string;
  attemptHistory: JobAttemptVM[];
  isLoading: boolean;
  apiError?: string;
}
