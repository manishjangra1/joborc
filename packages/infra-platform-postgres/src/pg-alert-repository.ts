import type { Pool } from 'pg';

export interface AlertRuleDto {
  id: string;
  organizationId: string;
  projectId: string | null;
  name: string;
  conditionType: string;
  threshold: number;
  windowSeconds: number;
  severity: string;
  enabled: boolean;
  notificationChannels: unknown[];
  createdAt: string;
}

function mapRow(row: Record<string, unknown>): AlertRuleDto {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: row.project_id != null ? String(row.project_id) : null,
    name: String(row.name),
    conditionType: String(row.condition_type),
    threshold: Number(row.threshold),
    windowSeconds: Number(row.window_seconds),
    severity: String(row.severity),
    enabled: Boolean(row.enabled),
    notificationChannels: Array.isArray(row.notification_channels)
      ? row.notification_channels
      : [],
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export class PgAlertRepository {
  constructor(private readonly pool: Pool | null) {}

  async listByProject(organizationId: string, projectId: string): Promise<AlertRuleDto[]> {
    if (!this.pool) {
      return [];
    }
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, name, condition_type, threshold,
             window_seconds, severity, enabled, notification_channels, created_at
      FROM alerts.rules
      WHERE organization_id = $1 AND (project_id = $2 OR project_id IS NULL)
      ORDER BY name ASC
      `,
      [organizationId, projectId],
    );
    return rows.map((row) => mapRow(row as Record<string, unknown>));
  }
}
