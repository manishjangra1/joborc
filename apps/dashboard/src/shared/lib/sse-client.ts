import type { JobStatus } from '../types/common.js';

export interface JobEventPayload {
  jobId: string;
  projectId: string;
  queueName: string;
  eventType: 'job.enqueued' | 'job.started' | 'job.completed' | 'job.failed' | 'job.cancelled';
  status: JobStatus;
  attemptNumber?: number;
  workerId?: string;
  timestamp: string;
  error?: string;
}

export type JobEventListener = (event: JobEventPayload) => void;

/**
 * Realtime SSE Subscriber for live job state updates.
 */
export class JobEventSubscriber {
  private listeners: Set<JobEventListener> = new Set();
  private isConnected = false;

  constructor(public readonly jobId?: string) {}

  public subscribe(listener: JobEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Dispatches an event to all subscribers (used by SSE stream or simulated mock).
   */
  public emit(event: JobEventPayload): void {
    if (this.jobId && event.jobId !== this.jobId) {
      return;
    }
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  public get listenerCount(): number {
    return this.listeners.size;
  }
}
