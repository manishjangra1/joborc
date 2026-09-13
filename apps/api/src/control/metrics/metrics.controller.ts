/**
 * MetricsController — Thin HTTP controller mapping /v1/organizations/{org_id}/metrics/* and /v1/projects/{project_id}/...
 * Contains zero business rules (INV-04).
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
import { resolveOrganizationId } from '../resolve-organization-id.js';

export class MetricsController {
  constructor(private readonly useCases: MetricsUseCases) { }

  // GET /v1/organizations/{org_id}/metrics/usage
  async getOrgUsage(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<MetricsUsageSummaryDto> {
    this.assertTenantAccess(organizationId, principal);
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

  // GET /v1/projects/{project_id}/metrics/usage
  async getProjectUsage(
    projectId: string,
    query: Record<string, string>,
    principal: Principal,
    organizationId?: string,
  ): Promise<MetricsUsageSummaryDto> {
    const orgId = resolveOrganizationId(principal, organizationId);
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

  // GET /v1/projects/{project_id}/jobs/{job_id}/timeline
  async getJobTimeline(
    projectId: string,
    jobId: string,
    query: Record<string, string>,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobTimelineResponseDto> {
    const orgId = resolveOrganizationId(principal, organizationId);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : 200;

    return this.useCases.getJobTimeline({
      organizationId: orgId,
      projectId,
      jobId,
      limit,
    });
  }

  // GET /v1/projects/{project_id}/jobs/{job_id}/logs
  async getJobLogs(
    projectId: string,
    jobId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobLogsResponseDto> {
    const orgId = resolveOrganizationId(principal, organizationId);
    return this.useCases.getJobLogs({
      organizationId: orgId,
      projectId,
      jobId,
    });
  }

  // POST /v1/organizations/{org_id}/metrics/exports
  async startExport(
    organizationId: string,
    body: StartMetricsExportRequestDto,
    principal: Principal
  ): Promise<MetricsExportDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.startExport({
      organizationId,
      projectId: body.projectId,
      periodStart: new Date(body.periodStart),
      periodEnd: new Date(body.periodEnd),
      granularity: body.granularity,
      groupBy: body.groupBy,
    });
  }

  // GET /v1/organizations/{org_id}/metrics/exports
  async listExports(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<MetricsExportDto[]> {
    this.assertTenantAccess(organizationId, principal);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : 20;
    return this.useCases.listExports(organizationId, limit);
  }

  // GET /v1/organizations/{org_id}/metrics/exports/{export_id}
  async getExport(
    organizationId: string,
    exportId: string,
    principal: Principal
  ): Promise<MetricsExportDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.getExport(organizationId, exportId);
  }

  private assertTenantAccess(organizationId: string, principal: Principal): void {
    if (principal.type === 'api_key' && principal.organizationId !== organizationId) {
      const err = new Error('Cross-tenant access forbidden');
      (err as unknown as { code: string }).code = 'JOBORC-FORBIDDEN';
      throw err;
    }
  }
}
