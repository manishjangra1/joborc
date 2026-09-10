/**
 * @jobinn/sdk — Queues Resource (P7-02 / P7-03)
 */
import { ResolvedJobinnConfig } from '../config.js';
import { JobinnValidationError } from '../errors/types.js';
import { HttpTransport } from '../http/transport.js';
import {
  CreateQueueInput,
  CursorPage,
  Queue,
  QueuesClient,
  UpdateQueueInput,
} from '../types/public.js';

export class QueuesResource implements QueuesClient {
  constructor(
    private readonly config: ResolvedJobinnConfig,
    private readonly transport: HttpTransport
  ) {}

  async create(input: CreateQueueInput): Promise<Queue> {
    if (!input?.name || typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new JobinnValidationError('JOBINN: Queue name must be a non-empty string.', {
        code: 'JOBINN-VALIDATION-INVALID_QUEUE_NAME',
      });
    }

    const response = await this.transport.request<Queue>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/queues`,
      body: input,
      idempotent: false,
    });

    return response.data;
  }

  async get(queueName: string): Promise<Queue> {
    if (!queueName || typeof queueName !== 'string' || queueName.trim().length === 0) {
      throw new JobinnValidationError('JOBINN: queueName must be a non-empty string.', {
        code: 'JOBINN-VALIDATION-INVALID_QUEUE_NAME',
      });
    }

    const response = await this.transport.request<Queue>({
      method: 'GET',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/queues/${encodeURIComponent(
        queueName.trim()
      )}`,
      idempotent: true,
    });

    return response.data;
  }

  async list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Queue>> {
    const query = new URLSearchParams();
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const path = `/v1/projects/${encodeURIComponent(this.config.projectId)}/queues${
      queryString ? `?${queryString}` : ''
    }`;

    const response = await this.transport.request<CursorPage<Queue>>({
      method: 'GET',
      path,
      idempotent: true,
    });

    return response.data;
  }

  async update(queueName: string, patch: UpdateQueueInput): Promise<Queue> {
    if (!queueName || typeof queueName !== 'string' || queueName.trim().length === 0) {
      throw new JobinnValidationError('JOBINN: queueName must be a non-empty string.', {
        code: 'JOBINN-VALIDATION-INVALID_QUEUE_NAME',
      });
    }

    const response = await this.transport.request<Queue>({
      method: 'PATCH',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/queues/${encodeURIComponent(
        queueName.trim()
      )}`,
      body: patch,
      idempotent: false,
    });

    return response.data;
  }
}
