/**
 * @joborc/api — Schedules Controller
 * Thin HTTP adapter mapping requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/scheduler/api.md and /docs/01-engineering/09-api-standards.md
 */

import {
  CreateScheduleUseCase,
  UpdateScheduleUseCase,
  PauseScheduleUseCase,
  ResumeScheduleUseCase,
  GetScheduleUseCase,
  ListSchedulesUseCase,
  ListScheduleRunsUseCase,
  ScheduleDto,
  ScheduleRunDto,
  CursorPage,
} from '@joborc/application-schedules';
import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

export interface CreateScheduleHttpRequest {
  name: string;
  description?: string | null;
  kind: 'cron' | 'one_shot';
  cronExpression?: string | null;
  timezone?: string;
  runAt?: string | null;
  queue?: string;
  jobType: string;
  payload?: unknown;
  priority?: number;
  overlapPolicy?: 'forbid' | 'allow' | 'replace';
  catchUpPolicy?: 'skip' | 'fire_once' | 'fire_all_capped';
  maxCatchUp?: number;
}

export interface UpdateScheduleHttpRequest {
  name?: string;
  description?: string | null;
  cronExpression?: string;
  timezone?: string;
  runAt?: string | null;
  queue?: string;
  jobType?: string;
  payload?: unknown;
  priority?: number;
  overlapPolicy?: 'forbid' | 'allow' | 'replace';
  catchUpPolicy?: 'skip' | 'fire_once' | 'fire_all_capped';
  maxCatchUp?: number;
}

export interface ScheduleAuditRecorder {
  record(input: {
    organizationId: string;
    projectId: string;
    action: string;
    resourceId: string;
    actorId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void>;
}

export class SchedulesController {
  constructor(
    private createScheduleUseCase: CreateScheduleUseCase,
    private updateScheduleUseCase: UpdateScheduleUseCase,
    private pauseScheduleUseCase: PauseScheduleUseCase,
    private resumeScheduleUseCase: ResumeScheduleUseCase,
    private getScheduleUseCase: GetScheduleUseCase,
    private listSchedulesUseCase: ListSchedulesUseCase,
    private listScheduleRunsUseCase: ListScheduleRunsUseCase,
    public readonly featureFlagEnabled: boolean = false,
    private authz?: AuthorizePort,
    private readonly audit?: ScheduleAuditRecorder,
  ) { }

  private async recordScheduleAudit(
    organizationId: string,
    projectId: string,
    action: string,
    schedule: ScheduleDto,
    principal: Principal,
  ): Promise<void> {
    if (!this.audit) return;
    await this.audit.record({
      organizationId,
      projectId,
      action,
      resourceId: schedule.id,
      actorId: principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined,
      metadata: {
        name: schedule.name,
        status: schedule.status,
        kind: schedule.kind,
      },
    });
  }

  private checkFeatureFlag(): void {
    if (!this.featureFlagEnabled) {
      const err = new Error('Not Found');
      (err as unknown as { code: string }).code = 'JOBORC-NOT_FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
  }

  private async authorize(
    projectId: string,
    principal: Principal,
    permission: string,
    organizationId?: string,
  ): Promise<string> {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    return requireProjectPermission(this.authz, principal, permission, projectId, organizationId);
  }

  async create(
    projectId: string,
    body: CreateScheduleHttpRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:write', organizationId);

    const cronExpr = body.cronExpression || (body as Record<string, any>).cron;
    const kind = body.kind || (cronExpr ? 'cron' : body.runAt ? 'one_shot' : 'cron');

    const created = await this.createScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      name: body.name,
      description: body.description,
      kind,
      cronExpression: cronExpr,
      timezone: body.timezone,
      runAt: body.runAt,
      queue: body.queue,
      jobType: body.jobType,
      payload: body.payload,
      priority: body.priority,
      overlapPolicy: body.overlapPolicy,
      catchUpPolicy: body.catchUpPolicy,
      maxCatchUp: body.maxCatchUp,
      actorId: principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined,
    });
    await this.recordScheduleAudit(orgId, projectId, 'schedule.created', created, principal);
    return created;
  }

  async get(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:read', organizationId);

    return this.getScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
    });
  }

  async list(
    projectId: string,
    query: { status?: any; kind?: any; cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<CursorPage<ScheduleDto>> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:read', organizationId);

    return this.listSchedulesUseCase.execute({
      organizationId: orgId,
      projectId,
      status: query.status,
      kind: query.kind,
      cursor: query.cursor,
      limit: query.limit,
    });
  }

  async update(
    projectId: string,
    scheduleId: string,
    body: UpdateScheduleHttpRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:write', organizationId);

    const updated = await this.updateScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
      name: body.name,
      description: body.description,
      cronExpression: body.cronExpression,
      timezone: body.timezone,
      runAt: body.runAt,
      queue: body.queue,
      jobType: body.jobType,
      payload: body.payload,
      priority: body.priority,
      overlapPolicy: body.overlapPolicy,
      catchUpPolicy: body.catchUpPolicy,
      maxCatchUp: body.maxCatchUp,
    });
    await this.recordScheduleAudit(orgId, projectId, 'schedule.updated', updated, principal);
    return updated;
  }

  async pause(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:write', organizationId);

    const paused = await this.pauseScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
    });
    await this.recordScheduleAudit(orgId, projectId, 'schedule.paused', paused, principal);
    return paused;
  }

  async resume(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:write', organizationId);

    const resumed = await this.resumeScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
    });
    await this.recordScheduleAudit(orgId, projectId, 'schedule.resumed', resumed, principal);
    return resumed;
  }

  async listRuns(
    projectId: string,
    scheduleId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<CursorPage<ScheduleRunDto>> {
    this.checkFeatureFlag();
    const orgId = await this.authorize(projectId, principal, 'schedules:read', organizationId);

    return this.listScheduleRunsUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
      cursor: query.cursor,
      limit: query.limit,
    });
  }
}
