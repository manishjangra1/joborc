import type { Pool } from 'pg';
import type {
  AlertRepositoryPort,
  AlertRuleRecord,
  AlertStateRecord,
} from '@joborc/application-platform';
import {
  isAlertConditionType,
  isAlertSeverity,
  normalizeAlertState,
  parseNotificationChannels,
  type AlertState,
} from '@joborc/application-platform';

/** @deprecated Use AlertRuleRecord from application-platform. */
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

function mapRuleRow(row: Record<string, unknown>): AlertRuleRecord {
  const conditionType = String(row.condition_type);
  const severity = String(row.severity ?? 'warning');
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: row.project_id != null ? String(row.project_id) : null,
    name: String(row.name),
    description: row.description != null ? String(row.description) : null,
    conditionType: isAlertConditionType(conditionType) ? conditionType : 'job_failures',
    threshold: Number(row.threshold),
    windowSeconds: Number(row.window_seconds),
    cooldownSeconds: Number(row.cooldown_seconds ?? 300),
    severity: isAlertSeverity(severity) ? severity : 'warning',
    enabled: Boolean(row.enabled),
    notificationChannels: parseNotificationChannels(row.notification_channels),
    createdAt: new Date(String(row.created_at)),
    updatedAt: new Date(String(row.updated_at ?? row.created_at)),
  };
}

function mapStateRow(row: Record<string, unknown>): AlertStateRecord {
  return {
    ruleId: String(row.rule_id),
    state: normalizeAlertState(String(row.state ?? 'normal')),
    lastEvaluatedAt:
      row.last_evaluated_at != null ? new Date(String(row.last_evaluated_at)) : null,
    lastTransitionAt:
      row.last_transition_at != null ? new Date(String(row.last_transition_at)) : null,
    firingCount: Number(row.firing_count ?? 0),
  };
}

function toDto(record: AlertRuleRecord): AlertRuleDto {
  return {
    id: record.id,
    organizationId: record.organizationId,
    projectId: record.projectId,
    name: record.name,
    conditionType: record.conditionType,
    threshold: record.threshold,
    windowSeconds: record.windowSeconds,
    severity: record.severity,
    enabled: record.enabled,
    notificationChannels: record.notificationChannels,
    createdAt: record.createdAt.toISOString(),
  };
}

const RULE_COLUMNS = `
  id, organization_id, project_id, name, description, condition_type, threshold,
  window_seconds, cooldown_seconds, severity, enabled, notification_channels,
  created_at, updated_at
`;

export class PgAlertRepository implements AlertRepositoryPort {
  constructor(private readonly pool: Pool | null) {}

  async listRules(organizationId: string, projectId?: string | null): Promise<AlertRuleRecord[]> {
    if (!this.pool) return [];
    if (projectId) {
      const { rows } = await this.pool.query(
        `
        SELECT ${RULE_COLUMNS}
        FROM alerts.rules
        WHERE organization_id = $1 AND (project_id = $2 OR project_id IS NULL)
        ORDER BY name ASC
        `,
        [organizationId, projectId],
      );
      return rows.map((row) => mapRuleRow(row as Record<string, unknown>));
    }
    const { rows } = await this.pool.query(
      `
      SELECT ${RULE_COLUMNS}
      FROM alerts.rules
      WHERE organization_id = $1
      ORDER BY name ASC
      `,
      [organizationId],
    );
    return rows.map((row) => mapRuleRow(row as Record<string, unknown>));
  }

  /** Backward-compatible list for existing API controllers. */
  async listByProject(organizationId: string, projectId: string): Promise<AlertRuleDto[]> {
    const records = await this.listRules(organizationId, projectId);
    return records.map(toDto);
  }

  async listEnabledRules(limit: number): Promise<AlertRuleRecord[]> {
    if (!this.pool) return [];
    const capped = Math.min(Math.max(limit, 1), 1000);
    const { rows } = await this.pool.query(
      `
      SELECT ${RULE_COLUMNS}
      FROM alerts.rules
      WHERE enabled = true
      ORDER BY updated_at ASC
      LIMIT $1
      `,
      [capped],
    );
    return rows.map((row) => mapRuleRow(row as Record<string, unknown>));
  }

  async getRule(organizationId: string, ruleId: string): Promise<AlertRuleRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT ${RULE_COLUMNS}
      FROM alerts.rules
      WHERE organization_id = $1 AND id = $2
      LIMIT 1
      `,
      [organizationId, ruleId],
    );
    const row = rows[0];
    return row ? mapRuleRow(row as Record<string, unknown>) : null;
  }

  async createRule(
    input: Omit<AlertRuleRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<AlertRuleRecord> {
    if (!this.pool) {
      throw new Error('Database unavailable');
    }
    const createdAt = input.createdAt ?? new Date();
    const updatedAt = input.updatedAt ?? createdAt;
    await this.pool.query(
      `
      INSERT INTO alerts.rules (
        id, organization_id, project_id, name, description, condition_type, threshold,
        window_seconds, cooldown_seconds, severity, enabled, notification_channels,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14)
      `,
      [
        input.id,
        input.organizationId,
        input.projectId,
        input.name,
        input.description ?? null,
        input.conditionType,
        input.threshold,
        input.windowSeconds,
        input.cooldownSeconds,
        input.severity,
        input.enabled,
        JSON.stringify(input.notificationChannels),
        createdAt,
        updatedAt,
      ],
    );
    return { ...input, createdAt, updatedAt };
  }

  async updateRule(input: {
    organizationId: string;
    ruleId: string;
    name?: string;
    description?: string | null;
    conditionType?: AlertRuleRecord['conditionType'];
    threshold?: number;
    windowSeconds?: number;
    cooldownSeconds?: number;
    severity?: AlertRuleRecord['severity'];
    enabled?: boolean;
    notificationChannels?: string[];
    projectId?: string | null;
  }): Promise<AlertRuleRecord | null> {
    if (!this.pool) return null;
    const sets: string[] = ['updated_at = now()'];
    const params: unknown[] = [input.organizationId, input.ruleId];
    let idx = 3;
    if (input.name !== undefined) {
      sets.push(`name = $${idx++}`);
      params.push(input.name);
    }
    if (input.description !== undefined) {
      sets.push(`description = $${idx++}`);
      params.push(input.description);
    }
    if (input.conditionType !== undefined) {
      sets.push(`condition_type = $${idx++}`);
      params.push(input.conditionType);
    }
    if (input.threshold !== undefined) {
      sets.push(`threshold = $${idx++}`);
      params.push(input.threshold);
    }
    if (input.windowSeconds !== undefined) {
      sets.push(`window_seconds = $${idx++}`);
      params.push(input.windowSeconds);
    }
    if (input.cooldownSeconds !== undefined) {
      sets.push(`cooldown_seconds = $${idx++}`);
      params.push(input.cooldownSeconds);
    }
    if (input.severity !== undefined) {
      sets.push(`severity = $${idx++}`);
      params.push(input.severity);
    }
    if (input.enabled !== undefined) {
      sets.push(`enabled = $${idx++}`);
      params.push(input.enabled);
    }
    if (input.notificationChannels !== undefined) {
      sets.push(`notification_channels = $${idx++}::jsonb`);
      params.push(JSON.stringify(input.notificationChannels));
    }
    if (input.projectId !== undefined) {
      sets.push(`project_id = $${idx++}`);
      params.push(input.projectId);
    }
    const { rows } = await this.pool.query(
      `
      UPDATE alerts.rules
      SET ${sets.join(', ')}
      WHERE organization_id = $1 AND id = $2
      RETURNING ${RULE_COLUMNS}
      `,
      params,
    );
    const row = rows[0];
    return row ? mapRuleRow(row as Record<string, unknown>) : null;
  }

  async deleteRule(organizationId: string, ruleId: string): Promise<boolean> {
    if (!this.pool) return false;
    const result = await this.pool.query(
      `DELETE FROM alerts.rules WHERE organization_id = $1 AND id = $2`,
      [organizationId, ruleId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getState(ruleId: string): Promise<AlertStateRecord | null> {
    if (!this.pool) return null;
    const { rows } = await this.pool.query(
      `
      SELECT rule_id, state, last_evaluated_at, last_transition_at, firing_count
      FROM alerts.states
      WHERE rule_id = $1
      LIMIT 1
      `,
      [ruleId],
    );
    const row = rows[0];
    return row ? mapStateRow(row as Record<string, unknown>) : null;
  }

  async upsertState(state: AlertStateRecord): Promise<AlertStateRecord> {
    if (!this.pool) {
      throw new Error('Database unavailable');
    }
    const normalized = normalizeAlertState(state.state) as AlertState;
    const { rows } = await this.pool.query(
      `
      INSERT INTO alerts.states (
        rule_id, state, last_evaluated_at, last_transition_at, firing_count
      ) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (rule_id) DO UPDATE SET
        state = EXCLUDED.state,
        last_evaluated_at = EXCLUDED.last_evaluated_at,
        last_transition_at = EXCLUDED.last_transition_at,
        firing_count = EXCLUDED.firing_count
      RETURNING rule_id, state, last_evaluated_at, last_transition_at, firing_count
      `,
      [
        state.ruleId,
        normalized,
        state.lastEvaluatedAt ?? null,
        state.lastTransitionAt ?? null,
        state.firingCount,
      ],
    );
    return mapStateRow(rows[0] as Record<string, unknown>);
  }
}
