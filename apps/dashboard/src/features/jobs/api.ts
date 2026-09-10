import type { JobRowVM, JobsFilterState, JobDetailVM } from './view-models/jobsVM.js';
import { apiClient } from '../../shared/lib/api-client.js';

export interface RawJobListItem {
  id: string;
  queueName: string;
  jobType: string;
  status: string;
  priority: number;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt?: string;
  runAt?: string;
  completedAt?: string;
  failedAt?: string;
}

export interface RawJobDetailResponse {
  id: string;
  queueName: string;
  jobType: string;
  status: string;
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
  attempts_history?: Array<{
    attemptNumber: number;
    workerId: string;
    status: 'running' | 'completed' | 'failed';
    startedAt: string;
    finishedAt?: string;
    error?: string;
  }>;
}

function normalizeStatus(status: string): JobRowVM['status'] {
  if (status === 'completed' || status === 'succeeded') return 'succeeded';
  if (status === 'failed') return 'failed';
  if (status === 'running') return 'running';
  if (status === 'retrying') return 'retrying';
  if (status === 'cancelled') return 'cancelled';
  return 'queued';
}

export async function fetchJobs(
  projectId: string,
  filters?: JobsFilterState,
  cursor?: string
): Promise<{ items: JobRowVM[]; nextCursor?: string }> {
  try {
    const params: Record<string, string | number | undefined> = {
      limit: 25,
      cursor,
    };
    if (filters?.status && filters.status !== 'all') {
      params.status = filters.status;
    }
    if (filters?.queue) {
      params.queue = filters.queue;
    }
    if (filters?.search) {
      params.search = filters.search;
    }

    const res = await apiClient<{ items: RawJobListItem[]; nextCursor?: string }>(
      `/v1/projects/${projectId}/jobs`,
      { params }
    );

    return {
      items: (res.items || []).map((j) => ({
        ...j,
        status: normalizeStatus(j.status),
      })),
      nextCursor: res.nextCursor,
    };
  } catch {
    // Fallback mock list
    return {
      items: [
        {
          id: 'job_0191e4a1-0020-7000-8000-000000000001',
          queueName: 'default',
          jobType: 'email.send',
          status: 'succeeded',
          priority: 0,
          attempts: 1,
          maxAttempts: 3,
          createdAt: new Date(Date.now() - 60000).toISOString(),
          updatedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
        },
        {
          id: 'job_0191e4a1-0020-7000-8000-000000000002',
          queueName: 'default',
          jobType: 'image.resize',
          status: 'running',
          priority: 10,
          attempts: 1,
          maxAttempts: 3,
          createdAt: new Date(Date.now() - 10000).toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    };
  }
}

export async function fetchJobDetail(projectId: string, jobId: string): Promise<JobDetailVM> {
  try {
    const res = await apiClient<RawJobDetailResponse>(`/v1/projects/${projectId}/jobs/${jobId}`);
    return {
      id: res.id,
      queueName: res.queueName,
      jobType: res.jobType,
      status: normalizeStatus(res.status),
      priority: res.priority,
      attempts: res.attempts,
      maxAttempts: res.maxAttempts,
      timeoutMs: res.timeoutMs || 30000,
      payloadInline: res.payloadInline,
      payloadRef: res.payloadRef,
      result: res.result,
      error: res.error,
      createdAt: res.createdAt,
      runAt: res.runAt,
      startedAt: res.startedAt,
      finishedAt: res.finishedAt,
      attemptHistory: (res.attempts_history || []).map((a) => ({
        attemptNumber: a.attemptNumber,
        workerId: a.workerId,
        status: a.status,
        startedAt: a.startedAt,
        finishedAt: a.finishedAt,
        error: a.error,
      })),
      isLoading: false,
    };
  } catch {
    // Fallback mock detail
    return {
      id: jobId,
      queueName: 'default',
      jobType: 'email.send',
      status: 'succeeded',
      priority: 0,
      attempts: 1,
      maxAttempts: 3,
      timeoutMs: 30000,
      payloadInline: { to: 'customer@example.com', subject: 'Invoice #1024' },
      result: { sent: true, messageId: 'msg_98723' },
      createdAt: new Date(Date.now() - 300000).toISOString(),
      startedAt: new Date(Date.now() - 290000).toISOString(),
      finishedAt: new Date(Date.now() - 285000).toISOString(),
      attemptHistory: [
        {
          attemptNumber: 1,
          workerId: 'worker-node-prod-01',
          status: 'completed',
          startedAt: new Date(Date.now() - 290000).toISOString(),
          finishedAt: new Date(Date.now() - 285000).toISOString(),
        },
      ],
      isLoading: false,
    };
  }
}

export async function retryJob(projectId: string, jobId: string): Promise<void> {
  await apiClient(`/v1/projects/${projectId}/jobs/${jobId}/retry`, { method: 'POST' });
}

export async function cancelJob(projectId: string, jobId: string): Promise<void> {
  await apiClient(`/v1/projects/${projectId}/jobs/${jobId}/cancel`, { method: 'POST' });
}

export async function bulkRetryJobs(projectId: string, jobIds: string[]): Promise<{ retried: number }> {
  return await apiClient<{ retried: number }>(`/v1/projects/${projectId}/jobs/bulk-retry`, {
    method: 'POST',
    body: { jobIds },
  });
}

export async function bulkCancelJobs(projectId: string, jobIds: string[]): Promise<{ cancelled: number }> {
  return await apiClient<{ cancelled: number }>(`/v1/projects/${projectId}/jobs/bulk-cancel`, {
    method: 'POST',
    body: { jobIds },
  });
}
