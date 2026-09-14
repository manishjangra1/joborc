/**
 * @joborc/sdk — Schedules Resource (P7-02 / P7-03)
 */
import { ResolvedJobOrcConfig } from '../config.js';
import { JobOrcValidationError } from '../errors/types.js';
import { HttpTransport } from '../http/transport.js';
import {
  CreateScheduleInput,
  CursorPage,
  Schedule,
  ScheduleRun,
  SchedulesClient,
  UpdateScheduleInput,
} from '../types/public.js';

export class SchedulesResource implements SchedulesClient {
  constructor(
    private readonly config: ResolvedJobOrcConfig,
    private readonly transport: HttpTransport
  ) { }

  async create(input: CreateScheduleInput, options?: { idempotencyKey?: string }): Promise<Schedule> {
    if (!input?.name || typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: Schedule name must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_NAME',
      });
    }

    const cronExpr = input.cronExpression || input.cron;
    if (!cronExpr || typeof cronExpr !== 'string' || cronExpr.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: Schedule cron expression must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_CRON',
      });
    }

    if (!input?.jobType || typeof input.jobType !== 'string' || input.jobType.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: Schedule jobType must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_TYPE',
      });
    }

    const requestBody = {
      ...input,
      kind: input.kind || 'cron',
      cron: cronExpr,
      cronExpression: cronExpr,
    };

    const response = await this.transport.request<Schedule>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules`,
      body: requestBody,
      idempotencyKey: options?.idempotencyKey,
      idempotent: typeof options?.idempotencyKey === 'string',
    });

    return response.data;
  }

  async get(scheduleId: string): Promise<Schedule> {
    if (!scheduleId || typeof scheduleId !== 'string' || scheduleId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: scheduleId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_ID',
      });
    }

    const response = await this.transport.request<Schedule>({
      method: 'GET',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules/${encodeURIComponent(
        scheduleId.trim()
      )}`,
      idempotent: true,
    });

    return response.data;
  }

  async list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Schedule>> {
    const query = new URLSearchParams();
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const path = `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules${queryString ? `?${queryString}` : ''
      }`;

    const response = await this.transport.request<CursorPage<Schedule>>({
      method: 'GET',
      path,
      idempotent: true,
    });

    return response.data;
  }

  async update(scheduleId: string, patch: UpdateScheduleInput): Promise<Schedule> {
    if (!scheduleId || typeof scheduleId !== 'string' || scheduleId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: scheduleId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_ID',
      });
    }

    const response = await this.transport.request<Schedule>({
      method: 'PATCH',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules/${encodeURIComponent(
        scheduleId.trim()
      )}`,
      body: patch,
      idempotent: false,
    });

    return response.data;
  }

  async pause(scheduleId: string): Promise<Schedule> {
    if (!scheduleId || typeof scheduleId !== 'string' || scheduleId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: scheduleId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_ID',
      });
    }

    const response = await this.transport.request<Schedule>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules/${encodeURIComponent(
        scheduleId.trim()
      )}/pause`,
      idempotent: false,
    });

    return response.data;
  }

  async resume(scheduleId: string): Promise<Schedule> {
    if (!scheduleId || typeof scheduleId !== 'string' || scheduleId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: scheduleId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_ID',
      });
    }

    const response = await this.transport.request<Schedule>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules/${encodeURIComponent(
        scheduleId.trim()
      )}/resume`,
      idempotent: false,
    });

    return response.data;
  }

  async listRuns(
    scheduleId: string,
    params?: { cursor?: string; limit?: number }
  ): Promise<CursorPage<ScheduleRun>> {
    if (!scheduleId || typeof scheduleId !== 'string' || scheduleId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: scheduleId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_SCHEDULE_ID',
      });
    }

    const query = new URLSearchParams();
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const path = `/v1/projects/${encodeURIComponent(this.config.projectId)}/schedules/${encodeURIComponent(
      scheduleId.trim()
    )}/runs${queryString ? `?${queryString}` : ''}`;

    const response = await this.transport.request<CursorPage<ScheduleRun>>({
      method: 'GET',
      path,
      idempotent: true,
    });

    return response.data;
  }
}
