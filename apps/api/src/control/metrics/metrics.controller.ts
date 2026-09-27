/**
 * MetricsController — Thin HTTP controller. AuthZ via AuthorizePort.
 * Cited from /docs/04-backend/metrics/api.md.
 */

import { MetricsUseCases } from '@joborc/application-metrics';
import {
  MetricsUsageSummaryDto,
  JobTimelineResponseDto,
  JobLogsResponseDto,
  MetricsExportDto,
  StartMetricsExportRequestDto,
} from '@joborc/contracts-metrics';
import { Principal } from '@joborc/contracts-identity';
import type { AuthorizePort } from '@joborc/application-identity';
import { requireOrgPermission, requireProjectPermission } from '../require-permission.js';

export class MetricsController {
  constructor(
    private readonly useCases: MetricsUseCases,
    private readonly authz?: AuthorizePort,
  ) { }

  private ensureAuthz(): AuthorizePort {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    return this.authz;
  }

  async getOrgUsage(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<MetricsUsageSummaryDto> {
    await requireOrgPermission(this.ensureAuthz(), principal, 'metrics:read', organizationId);
    const start = query['period_start'] ? new Date(query['period_start']) : new Date(Date.now() - 30 * 86400000);
    const end = query['period_end'] ? new Date(query['period_end']) : new Date();
    const grain = (query['granularity'] as 'hour' | 'day') || 'day';

    return this.useCases.getUsageSummary({
      organizationId,
      periodStart: start,
      periodEnd: end,
      granularity: grain,
    });
  }

  async getProjectUsage(
    projectId: string,
    query: Record<string, string>,
    principal: Principal,
    organizationId?: string,
  ): Promise<MetricsUsageSummaryDto> {
    const orgId = await requireProjectPermission(
      this.ensureAuthz(),
      principal,
      'metrics:read',
      projectId,
      organizationId,
    );
    const start = query['period_start'] ? new Date(query['period_start']) : new Date(Date.now() - 30 * 86400000);
    const end = query['period_end'] ? new Date(query['period_end']) : new Date();
    const grain = (query['granularity'] as 'hour' | 'day') || 'day';

    return this.useCases.getUsageSummary({
      organizationId: orgId,
      projectId,
      periodStart: start,
      periodEnd: end,
      granularity: grain,
    });
  }

  async getJobTimeline(
    projectId: string,
    jobId: string,
    query: Record<string, string>,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobTimelineResponseDto> {
    const orgId = await requireProjectPermission(
      this.ensureAuthz(),
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );
    const limit = query['limit'] ? parseInt(query['limit'], 10) : 200;

    return this.useCases.getJobTimeline({
      organizationId: orgId,
      projectId,
      jobId,
      limit,
    });
  }

  async getJobLogAccess(
    projectId: string,
    jobId: string,
    logRefId: string,
    principal: Principal,
    organizationId?: string,
  ) {
    const orgId = await requireProjectPermission(
      this.ensureAuthz(),
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );
    return this.useCases.getJobLogAccess({
      organizationId: orgId,
      projectId,
      jobId,
      logRefId,
    });
  }

  async getJobLogs(
    projectId: string,
    jobId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobLogsResponseDto> {
    const orgId = await requireProjectPermission(
      this.ensureAuthz(),
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );
    return this.useCases.getJobLogs({
      organizationId: orgId,
      projectId,
      jobId,
    });
  }

  async startExport(
    organizationId: string,
    body: StartMetricsExportRequestDto,
    principal: Principal
  ): Promise<MetricsExportDto> {
    await requireOrgPermission(this.ensureAuthz(), principal, 'metrics:read', organizationId);
    return this.useCases.startExport({
      organizationId,
      projectId: body.projectId,
      periodStart: new Date(body.periodStart),
      periodEnd: new Date(body.periodEnd),
      granularity: body.granularity,
      groupBy: body.groupBy,
    });
  }

  async listExports(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<MetricsExportDto[]> {
    await requireOrgPermission(this.ensureAuthz(), principal, 'metrics:read', organizationId);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : 20;
    return this.useCases.listExports(organizationId, limit);
  }

  async getExport(
    organizationId: string,
    exportId: string,
    principal: Principal
  ): Promise<MetricsExportDto> {
    await requireOrgPermission(this.ensureAuthz(), principal, 'metrics:read', organizationId);
    return this.useCases.getExport(organizationId, exportId);
  }
}
