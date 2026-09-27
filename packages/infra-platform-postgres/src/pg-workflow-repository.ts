import type { Pool } from 'pg';
import type {
  WorkflowDefinitionRecord,
  WorkflowExecutionRecord,
  WorkflowRepositoryPort,
} from '@joborc/application-platform';
import {
  isWorkflowExecutionStatus,
  isWorkflowStatus,
  parseWorkflowDefinitionBody,
  type WorkflowDefinitionBody,
  type WorkflowStepResult,
  type WorkflowTriggerKind,
} from '@joborc/application-platform';

/** @deprecated Use WorkflowDefinitionRecord from application-platform. */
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

const DEFAULT_MAX_STEPS = 100;

function parseStepResults(raw: unknown): WorkflowStepResult[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const row = item as Record<string, unknown>;
      const status = String(row.status ?? 'pending');
      return {
        stepId: String(row.stepId),
        jobId: row.jobId != null ? String(row.jobId) : undefined,
        status:
          status === 'running' ||
          status === 'succeeded' ||
          status === 'failed' ||
          status === 'cancelled'
            ? status
            : 'pending',
        error: row.error != null ? String(row.error) : undefined,
      };
    });
}

function mapDefinitionRow(
  row: Record<string, unknown>,
  maxSteps: number,
): WorkflowDefinitionRecord {
  const statusRaw = String(row.status ?? 'draft');
  const triggerRaw = String(row.trigger_kind ?? 'manual');
  const definitionRaw =
    row.definition && typeof row.definition === 'object'
      ? row.definition
      : { steps: [] };
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: String(row.project_id),
    name: String(row.name),
    version: Number(row.version),
    definition: parseWorkflowDefinitionBody(definitionRaw, maxSteps),
    status: isWorkflowStatus(statusRaw) ? statusRaw : 'draft',
    triggerKind: isWorkflowTriggerKind(triggerRaw) ? triggerRaw : 'manual',
    enabled: Boolean(row.enabled),
    createdAt: new Date(String(row.created_at)),
    updatedAt: new Date(String(row.updated_at)),
  };
}

function isWorkflowTriggerKind(value: string): value is WorkflowTriggerKind {
  return value === 'manual' || value === 'schedule';
}

function mapExecutionRow(row: Record<string, unknown>): WorkflowExecutionRecord {
  const statusRaw = String(row.status);
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: String(row.project_id),
    definitionId: String(row.definition_id),
    status: isWorkflowExecutionStatus(statusRaw) ? statusRaw : 'queued',
    correlationId: row.correlation_id != null ? String(row.correlation_id) : null,
    idempotencyKey: row.idempotency_key != null ? String(row.idempotency_key) : null,
    triggerKind: isWorkflowTriggerKind(String(row.trigger_kind ?? 'manual'))
      ? (String(row.trigger_kind) as WorkflowTriggerKind)
      : 'manual',
    currentStep: Number(row.current_step ?? 0),
    attempt: Number(row.attempt ?? 0),
    stepResults: parseStepResults(row.step_results),
    startedAt: new Date(String(row.started_at)),
    finishedAt: row.finished_at != null ? new Date(String(row.finished_at)) : null,
    errorSummary: row.error_summary != null ? String(row.error_summary) : null,
  };
}

function toDto(record: WorkflowDefinitionRecord): WorkflowDefinitionDto {
  return {
    id: record.id,
    organizationId: record.organizationId,
    projectId: record.projectId,
    name: record.name,
    version: record.version,
    definition: record.definition as unknown as Record<string, unknown>,
    enabled: record.enabled,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class PgWorkflowRepository implements WorkflowRepositoryPort {
  constructor(
    private readonly pool: Pool | null,
    private readonly maxSteps: number = DEFAULT_MAX_STEPS,
  ) {}

  async listDefinitions(
    organizationId: string,
    projectId: string,
  ): Promise<WorkflowDefinitionRecord[]> {
    if (!this.pool) return [];
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, name, version, definition, enabled,
             status, trigger_kind, created_at, updated_at
      FROM workflows.definitions
      WHERE organization_id = $1 AND project_id = $2
      ORDER BY name ASC, version DESC
      `,
      [organizationId, projectId],
    );
    return rows.map((row) => mapDefinitionRow(row as Record<string, unknown>, this.maxSteps));
  }

  /** Backward-compatible list for existing API controllers. */
  async listByProject(organizationId: string, projectId: string): Promise<WorkflowDefinitionDto[]> {
    const records = await this.listDefinitions(organizationId, projectId);
    return records.map(toDto);
  }

  async getDefinition(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, name, version, definition, enabled,
             status, trigger_kind, created_at, updated_at
      FROM workflows.definitions
      WHERE organization_id = $1 AND project_id = $2 AND id = $3
      LIMIT 1
      `,
      [organizationId, projectId, definitionId],
    );
    const row = rows[0];
    return row ? mapDefinitionRow(row as Record<string, unknown>, this.maxSteps) : null;
  }

  async createDefinition(
    input: Omit<WorkflowDefinitionRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<WorkflowDefinitionRecord> {
    if (!this.pool) {
      throw new Error('Database unavailable');
    }
    const now = input.createdAt ?? new Date();
    const updatedAt = input.updatedAt ?? now;
    const body = input.definition as WorkflowDefinitionBody;
    await this.pool.query(
      `
      INSERT INTO workflows.definitions (
        id, organization_id, project_id, name, version, definition, enabled,
        status, trigger_kind, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11)
      `,
      [
        input.id,
        input.organizationId,
        input.projectId,
        input.name,
        input.version,
        JSON.stringify(body),
        input.enabled,
        input.status,
        input.triggerKind,
        now,
        updatedAt,
      ],
    );
    return {
      ...input,
      createdAt: now,
      updatedAt,
    };
  }

  async updateDefinition(input: {
    organizationId: string;
    projectId: string;
    definitionId: string;
    name?: string;
    definition?: WorkflowDefinitionBody;
    status?: WorkflowDefinitionRecord['status'];
    triggerKind?: WorkflowTriggerKind;
    enabled?: boolean;
    version?: number;
  }): Promise<WorkflowDefinitionRecord | null> {
    if (!this.pool) return null;
    const sets: string[] = ['updated_at = now()'];
    const params: unknown[] = [input.organizationId, input.projectId, input.definitionId];
    let idx = 4;
    if (input.name !== undefined) {
      sets.push(`name = $${idx++}`);
      params.push(input.name);
    }
    if (input.definition !== undefined) {
      sets.push(`definition = $${idx++}::jsonb`);
      params.push(JSON.stringify(input.definition));
    }
    if (input.status !== undefined) {
      sets.push(`status = $${idx++}`);
      params.push(input.status);
    }
    if (input.triggerKind !== undefined) {
      sets.push(`trigger_kind = $${idx++}`);
      params.push(input.triggerKind);
    }
    if (input.enabled !== undefined) {
      sets.push(`enabled = $${idx++}`);
      params.push(input.enabled);
    }
    if (input.version !== undefined) {
      sets.push(`version = $${idx++}`);
      params.push(input.version);
    }
    const { rows } = await this.pool.query(
      `
      UPDATE workflows.definitions
      SET ${sets.join(', ')}
      WHERE organization_id = $1 AND project_id = $2 AND id = $3
      RETURNING id, organization_id, project_id, name, version, definition, enabled,
                status, trigger_kind, created_at, updated_at
      `,
      params,
    );
    const row = rows[0];
    return row ? mapDefinitionRow(row as Record<string, unknown>, this.maxSteps) : null;
  }

  async listExecutions(
    organizationId: string,
    projectId: string,
    opts?: { definitionId?: string; limit?: number },
  ): Promise<WorkflowExecutionRecord[]> {
    if (!this.pool) return [];
    const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 200);
    const params: unknown[] = [organizationId, projectId];
    let clause = '';
    if (opts?.definitionId) {
      clause = ' AND definition_id = $3';
      params.push(opts.definitionId);
    }
    params.push(limit);
    const limitIdx = params.length;
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, definition_id, status, correlation_id,
             idempotency_key, trigger_kind, current_step, attempt, step_results,
             started_at, finished_at, error_summary
      FROM workflows.executions
      WHERE organization_id = $1 AND project_id = $2${clause}
      ORDER BY started_at DESC
      LIMIT $${limitIdx}
      `,
      params,
    );
    return rows.map((row) => mapExecutionRow(row as Record<string, unknown>));
  }

  async getExecution(
    organizationId: string,
    projectId: string,
    executionId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, definition_id, status, correlation_id,
             idempotency_key, trigger_kind, current_step, attempt, step_results,
             started_at, finished_at, error_summary
      FROM workflows.executions
      WHERE organization_id = $1 AND project_id = $2 AND id = $3
      LIMIT 1
      `,
      [organizationId, projectId, executionId],
    );
    const row = rows[0];
    return row ? mapExecutionRow(row as Record<string, unknown>) : null;
  }

  async createExecution(
    input: Omit<WorkflowExecutionRecord, 'startedAt' | 'finishedAt'> & {
      startedAt?: Date;
      finishedAt?: Date | null;
    },
  ): Promise<WorkflowExecutionRecord> {
    if (!this.pool) {
      throw new Error('Database unavailable');
    }
    if (input.idempotencyKey) {
      const existing = await this.findExecutionByIdempotencyKey(
        input.organizationId,
        input.projectId,
        input.idempotencyKey,
      );
      if (existing) return existing;
    }
    const startedAt = input.startedAt ?? new Date();
    await this.pool.query(
      `
      INSERT INTO workflows.executions (
        id, organization_id, project_id, definition_id, status, correlation_id,
        idempotency_key, trigger_kind, current_step, attempt, step_results,
        started_at, finished_at, error_summary
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14)
      `,
      [
        input.id,
        input.organizationId,
        input.projectId,
        input.definitionId,
        input.status,
        input.correlationId ?? null,
        input.idempotencyKey ?? null,
        input.triggerKind,
        input.currentStep,
        input.attempt,
        JSON.stringify(input.stepResults),
        startedAt,
        input.finishedAt ?? null,
        input.errorSummary ?? null,
      ],
    );
    return {
      ...input,
      startedAt,
      finishedAt: input.finishedAt ?? null,
    };
  }

  async updateExecution(input: {
    organizationId: string;
    projectId: string;
    executionId: string;
    status?: WorkflowExecutionRecord['status'];
    currentStep?: number;
    attempt?: number;
    stepResults?: WorkflowStepResult[];
    finishedAt?: Date | null;
    errorSummary?: string | null;
  }): Promise<WorkflowExecutionRecord | null> {
    if (!this.pool) return null;
    const sets: string[] = [];
    const params: unknown[] = [input.organizationId, input.projectId, input.executionId];
    let idx = 4;
    if (input.status !== undefined) {
      sets.push(`status = $${idx++}`);
      params.push(input.status);
    }
    if (input.currentStep !== undefined) {
      sets.push(`current_step = $${idx++}`);
      params.push(input.currentStep);
    }
    if (input.attempt !== undefined) {
      sets.push(`attempt = $${idx++}`);
      params.push(input.attempt);
    }
    if (input.stepResults !== undefined) {
      sets.push(`step_results = $${idx++}::jsonb`);
      params.push(JSON.stringify(input.stepResults));
    }
    if (input.finishedAt !== undefined) {
      sets.push(`finished_at = $${idx++}`);
      params.push(input.finishedAt);
    }
    if (input.errorSummary !== undefined) {
      sets.push(`error_summary = $${idx++}`);
      params.push(input.errorSummary);
    }
    if (sets.length === 0) {
      return this.getExecution(input.organizationId, input.projectId, input.executionId);
    }
    const { rows } = await this.pool.query(
      `
      UPDATE workflows.executions
      SET ${sets.join(', ')}
      WHERE organization_id = $1 AND project_id = $2 AND id = $3
      RETURNING id, organization_id, project_id, definition_id, status, correlation_id,
                idempotency_key, trigger_kind, current_step, attempt, step_results,
                started_at, finished_at, error_summary
      `,
      params,
    );
    const row = rows[0];
    return row ? mapExecutionRow(row as Record<string, unknown>) : null;
  }

  async countActiveExecutions(organizationId: string, projectId: string): Promise<number> {
    if (!this.pool) return 0;
    const { rows } = await this.pool.query(
      `
      SELECT COUNT(*)::int AS count
      FROM workflows.executions
      WHERE organization_id = $1 AND project_id = $2
        AND status IN ('queued', 'running', 'waiting')
      `,
      [organizationId, projectId],
    );
    return Number(rows[0]?.count ?? 0);
  }

  async findExecutionByJobId(
    organizationId: string,
    projectId: string,
    jobId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, definition_id, status, correlation_id,
             idempotency_key, trigger_kind, current_step, attempt, step_results,
             started_at, finished_at, error_summary
      FROM workflows.executions
      WHERE organization_id = $1 AND project_id = $2
        AND step_results @> $3::jsonb
      ORDER BY started_at DESC
      LIMIT 1
      `,
      [organizationId, projectId, JSON.stringify([{ jobId }])],
    );
    const row = rows[0];
    if (row) return mapExecutionRow(row as Record<string, unknown>);

    const recent = await this.listExecutions(organizationId, projectId, { limit: 100 });
    return recent.find((exec) => exec.stepResults.some((s) => s.jobId === jobId)) ?? null;
  }

  private async findExecutionByIdempotencyKey(
    organizationId: string,
    projectId: string,
    idempotencyKey: string,
  ): Promise<WorkflowExecutionRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT id, organization_id, project_id, definition_id, status, correlation_id,
             idempotency_key, trigger_kind, current_step, attempt, step_results,
             started_at, finished_at, error_summary
      FROM workflows.executions
      WHERE organization_id = $1 AND project_id = $2 AND idempotency_key = $3
      LIMIT 1
      `,
      [organizationId, projectId, idempotencyKey],
    );
    const row = rows[0];
    return row ? mapExecutionRow(row as Record<string, unknown>) : null;
  }
}
