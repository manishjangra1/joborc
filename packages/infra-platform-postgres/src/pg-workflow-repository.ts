import type { Pool } from 'pg';

export interface WorkflowDefinitionDto {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  version: number;
  definition: Record<string, unknown>;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

function mapRow(row: Record<string, unknown>): WorkflowDefinitionDto {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: String(row.project_id),
    name: String(row.name),
    version: Number(row.version),
    definition:
      row.definition && typeof row.definition === 'object'
        ? (row.definition as Record<string, unknown>)
        : {},
    enabled: Boolean(row.enabled),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export class PgWorkflowRepository {
  constructor(private readonly pool: Pool | null) {}

  async listByProject(organizationId: string, projectId: string): Promise<WorkflowDefinitionDto[]> {
    if (!this.pool) {
      return [];
    }
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, name, version, definition, enabled, created_at, updated_at
      FROM workflows.definitions
      WHERE organization_id = $1 AND project_id = $2
      ORDER BY name ASC, version DESC
      `,
      [organizationId, projectId],
    );
    return rows.map((row) => mapRow(row as Record<string, unknown>));
  }
}
