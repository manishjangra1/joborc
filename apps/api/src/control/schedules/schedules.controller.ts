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
import { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from '../resolve-organization-id.js';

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

export class SchedulesController {
  constructor(
    private createScheduleUseCase: CreateScheduleUseCase,
    private updateScheduleUseCase: UpdateScheduleUseCase,
    private pauseScheduleUseCase: PauseScheduleUseCase,
    private resumeScheduleUseCase: ResumeScheduleUseCase,
    private getScheduleUseCase: GetScheduleUseCase,
    private listSchedulesUseCase: ListSchedulesUseCase,
    private listScheduleRunsUseCase: ListScheduleRunsUseCase,
    public readonly featureFlagEnabled: boolean = false
  ) { }

  private checkFeatureFlag(): void {
    if (!this.featureFlagEnabled) {
      const err = new Error('Not Found');
      (err as unknown as { code: string }).code = 'JOBORC-NOT_FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
  }

  private extractOrgId(principal: Principal, organizationId?: string): string {
    return resolveOrganizationId(principal, organizationId);
  }

  private authorizeProjectAccess(
    projectId: string,
    principal: Principal,
    requiredScope?: string
  ): void {
    if (principal.type === 'api_key') {
      if (principal.projectId !== projectId) {
        const err = new Error(`API key does not have access to project '${projectId}'`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
        (err as unknown as { statusCode: number }).statusCode = 403;
        throw err;
      }
      if (
        requiredScope &&
        principal.scopes &&
        !principal.scopes.includes(requiredScope) &&
        !principal.scopes.includes('*')
      ) {
        const err = new Error(`API key missing required scope '${requiredScope}'`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
        (err as unknown as { statusCode: number }).statusCode = 403;
        throw err;
      }
    }
  }

  async create(
    projectId: string,
    body: CreateScheduleHttpRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    this.authorizeProjectAccess(projectId, principal, 'schedules:write');
    const orgId = this.extractOrgId(principal, organizationId);

    const cronExpr = body.cronExpression || (body as Record<string, any>).cron;
    const kind = body.kind || (cronExpr ? 'cron' : body.runAt ? 'one_shot' : 'cron');

    return this.createScheduleUseCase.execute({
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
  }

  async get(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    this.authorizeProjectAccess(projectId, principal, 'schedules:read');
    const orgId = this.extractOrgId(principal, organizationId);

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
    this.authorizeProjectAccess(projectId, principal, 'schedules:read');
    const orgId = this.extractOrgId(principal, organizationId);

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
    this.authorizeProjectAccess(projectId, principal, 'schedules:write');
    const orgId = this.extractOrgId(principal, organizationId);

    return this.updateScheduleUseCase.execute({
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
  }

  async pause(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    this.authorizeProjectAccess(projectId, principal, 'schedules:write');
    const orgId = this.extractOrgId(principal, organizationId);

    return this.pauseScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
    });
  }

  async resume(
    projectId: string,
    scheduleId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<ScheduleDto> {
    this.checkFeatureFlag();
    this.authorizeProjectAccess(projectId, principal, 'schedules:write');
    const orgId = this.extractOrgId(principal, organizationId);

    return this.resumeScheduleUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
    });
  }

  async listRuns(
    projectId: string,
    scheduleId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<CursorPage<ScheduleRunDto>> {
    this.checkFeatureFlag();
    this.authorizeProjectAccess(projectId, principal, 'schedules:read');
    const orgId = this.extractOrgId(principal, organizationId);

    return this.listScheduleRunsUseCase.execute({
      organizationId: orgId,
      projectId,
      scheduleId,
      cursor: query.cursor,
      limit: query.limit,
    });
  }
}
