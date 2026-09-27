import type {
  AlertRepositoryPort,
  AlertRuleRecord,
  AlertStateRecord,
  AuditEventRecord,
  AuditListFilters,
  AuditListResult,
  AuditRepositoryPort,
  RealtimeHubPort,
  RealtimeReplayResult,
  RealtimeSubscription,
  WorkflowDefinitionRecord,
  WorkflowExecutionRecord,
  WorkflowRepositoryPort,
} from './ports.js';
import type {
  AlertConditionType,
  AlertSeverity,
} from './alert-definition.js';
import type {
  WorkflowDefinitionBody,
  WorkflowExecutionStatus,
  WorkflowStatus,
  WorkflowStepResult,
  WorkflowTriggerKind,
} from './workflow-definition.js';
import { rememberRealtimeEvent, replayRealtimeBacklog } from './ports.js';
import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

export class FakeAuditRepository implements AuditRepositoryPort {
  public records: AuditEventRecord[] = [];

  async record(entry: AuditEventRecord): Promise<void> {
    this.records.push({ ...entry });
  }

  async list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult> {
    let rows = this.records.filter((r) => r.organizationId === organizationId);
    if (filters.action) {
      rows = rows.filter((r) => r.action === filters.action);
    }
    if (filters.actorId) {
      rows = rows.filter((r) => r.actorId === filters.actorId);
    }
    if (filters.resourceType) {
      rows = rows.filter((r) => r.resourceType === filters.resourceType);
    }
    if (filters.resourceId) {
      rows = rows.filter((r) => r.resourceId === filters.resourceId);
    }
    if (filters.projectId) {
      rows = rows.filter((r) => r.projectId === filters.projectId);
    }
    if (filters.from) {
      rows = rows.filter((r) => r.occurredAt >= filters.from!);
    }
    if (filters.to) {
      rows = rows.filter((r) => r.occurredAt <= filters.to!);
    }
    rows.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
    const limit = Math.min(filters.limit ?? 50, 200);
    const slice = rows.slice(0, limit);
    return { events: slice, nextCursor: rows.length > limit ? 'more' : null };
  }

  async deleteOlderThan(before: Date, limit: number): Promise<number> {
    const batch = Math.min(Math.max(limit, 1), 5000);
    const toDelete = this.records
      .filter((r) => r.occurredAt < before)
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())
      .slice(0, batch);
    const ids = new Set(toDelete.map((r) => r.id));
    const beforeLen = this.records.length;
    this.records = this.records.filter((r) => !ids.has(r.id));
    return beforeLen - this.records.length;
  }
}

export class InMemoryRealtimeHub implements RealtimeHubPort {
  private readonly handlers = new Map<string, Set<(event: PlatformEventEnvelope) => void>>();
  private readonly backlog = new Map<string, PlatformEventEnvelope[]>();

  async publish(channel: string, event: PlatformEventEnvelope): Promise<void> {
    rememberRealtimeEvent(this.backlog, channel, event);
    const set = this.handlers.get(channel);
    if (!set) return;
    for (const handler of set) {
      handler(event);
    }
  }

  async replaySince(channel: string, lastEventId: string): Promise<RealtimeReplayResult> {
    return replayRealtimeBacklog(this.backlog, channel, lastEventId);
  }

  subscribe(channel: string, handler: (event: PlatformEventEnvelope) => void): RealtimeSubscription {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
    }
    set.add(handler);
    return () => {
      set!.delete(handler);
      if (set!.size === 0) {
        this.handlers.delete(channel);
      }
    };
  }
}

export class InMemoryWorkflowRepository implements WorkflowRepositoryPort {
  private definitions = new Map<string, WorkflowDefinitionRecord>();
  private executions = new Map<string, WorkflowExecutionRecord>();

  private defKey(orgId: string, projectId: string, id: string): string {
    return `${orgId}:${projectId}:${id}`;
  }

  private execKey(orgId: string, projectId: string, id: string): string {
    return `${orgId}:${projectId}:${id}`;
  }

  async listDefinitions(
    organizationId: string,
    projectId: string,
  ): Promise<WorkflowDefinitionRecord[]> {
    return [...this.definitions.values()].filter(
      (d) => d.organizationId === organizationId && d.projectId === projectId,
    );
  }

  async getDefinition(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null> {
    return this.definitions.get(this.defKey(organizationId, projectId, definitionId)) ?? null;
  }

  async createDefinition(
    input: Omit<WorkflowDefinitionRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<WorkflowDefinitionRecord> {
    const now = input.createdAt ?? new Date();
    const record: WorkflowDefinitionRecord = {
      ...input,
      createdAt: now,
      updatedAt: input.updatedAt ?? now,
    };
    this.definitions.set(this.defKey(input.organizationId, input.projectId, input.id), record);
    return record;
  }

  async updateDefinition(input: {
    organizationId: string;
    projectId: string;
    definitionId: string;
    name?: string;
    definition?: WorkflowDefinitionBody;
    status?: WorkflowStatus;
    triggerKind?: WorkflowTriggerKind;
    enabled?: boolean;
    version?: number;
  }): Promise<WorkflowDefinitionRecord | null> {
    const key = this.defKey(input.organizationId, input.projectId, input.definitionId);
    const current = this.definitions.get(key);
    if (!current) return null;
    const updated: WorkflowDefinitionRecord = {
      ...current,
      name: input.name ?? current.name,
      definition: input.definition ?? current.definition,
      status: input.status ?? current.status,
      triggerKind: input.triggerKind ?? current.triggerKind,
      enabled: input.enabled ?? current.enabled,
      version: input.version ?? current.version,
      updatedAt: new Date(),
    };
    this.definitions.set(key, updated);
    return updated;
  }

  async listExecutions(
    organizationId: string,
    projectId: string,
    opts?: { definitionId?: string; limit?: number },
  ): Promise<WorkflowExecutionRecord[]> {
    let rows = [...this.executions.values()].filter(
      (e) => e.organizationId === organizationId && e.projectId === projectId,
    );
    if (opts?.definitionId) {
      rows = rows.filter((e) => e.definitionId === opts.definitionId);
    }
    rows.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 200);
    return rows.slice(0, limit);
  }

  async getExecution(
    organizationId: string,
    projectId: string,
    executionId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    return this.executions.get(this.execKey(organizationId, projectId, executionId)) ?? null;
  }

  async createExecution(
    input: Omit<WorkflowExecutionRecord, 'startedAt' | 'finishedAt'> & {
      startedAt?: Date;
      finishedAt?: Date | null;
    },
  ): Promise<WorkflowExecutionRecord> {
    if (input.idempotencyKey) {
      const existing = [...this.executions.values()].find(
        (e) =>
          e.organizationId === input.organizationId &&
          e.projectId === input.projectId &&
          e.idempotencyKey === input.idempotencyKey,
      );
      if (existing) return existing;
    }
    const startedAt = input.startedAt ?? new Date();
    const record: WorkflowExecutionRecord = {
      ...input,
      startedAt,
      finishedAt: input.finishedAt ?? null,
    };
    this.executions.set(this.execKey(input.organizationId, input.projectId, input.id), record);
    return record;
  }

  async updateExecution(input: {
    organizationId: string;
    projectId: string;
    executionId: string;
    status?: WorkflowExecutionStatus;
    currentStep?: number;
    attempt?: number;
    stepResults?: WorkflowStepResult[];
    finishedAt?: Date | null;
    errorSummary?: string | null;
  }): Promise<WorkflowExecutionRecord | null> {
    const key = this.execKey(input.organizationId, input.projectId, input.executionId);
    const current = this.executions.get(key);
    if (!current) return null;
    const updated: WorkflowExecutionRecord = {
      ...current,
      status: input.status ?? current.status,
      currentStep: input.currentStep ?? current.currentStep,
      attempt: input.attempt ?? current.attempt,
      stepResults: input.stepResults ?? current.stepResults,
      finishedAt: input.finishedAt !== undefined ? input.finishedAt : current.finishedAt,
      errorSummary: input.errorSummary !== undefined ? input.errorSummary : current.errorSummary,
    };
    this.executions.set(key, updated);
    return updated;
  }

  async countActiveExecutions(organizationId: string, projectId: string): Promise<number> {
    return [...this.executions.values()].filter(
      (e) =>
        e.organizationId === organizationId &&
        e.projectId === projectId &&
        (e.status === 'queued' || e.status === 'running'),
    ).length;
  }

  async findExecutionByJobId(
    organizationId: string,
    projectId: string,
    jobId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    return (
      [...this.executions.values()].find(
        (e) =>
          e.organizationId === organizationId &&
          e.projectId === projectId &&
          e.stepResults.some((s) => s.jobId === jobId),
      ) ?? null
    );
  }
}

export class InMemoryAlertRepository implements AlertRepositoryPort {
  private rules = new Map<string, AlertRuleRecord>();
  private states = new Map<string, AlertStateRecord>();

  async listRules(organizationId: string, projectId?: string | null): Promise<AlertRuleRecord[]> {
    return [...this.rules.values()].filter((r) => {
      if (r.organizationId !== organizationId) return false;
      if (projectId === undefined) return true;
      return r.projectId === projectId;
    });
  }

  async listEnabledRules(limit: number): Promise<AlertRuleRecord[]> {
    const cap = Math.min(Math.max(limit, 1), 1000);
    return [...this.rules.values()].filter((r) => r.enabled).slice(0, cap);
  }

  async getRule(organizationId: string, ruleId: string): Promise<AlertRuleRecord | null> {
    const rule = this.rules.get(ruleId);
    if (!rule || rule.organizationId !== organizationId) return null;
    return rule;
  }

  async createRule(
    input: Omit<AlertRuleRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<AlertRuleRecord> {
    const now = input.createdAt ?? new Date();
    const record: AlertRuleRecord = {
      ...input,
      createdAt: now,
      updatedAt: input.updatedAt ?? now,
    };
    this.rules.set(record.id, record);
    return record;
  }

  async updateRule(input: {
    organizationId: string;
    ruleId: string;
    name?: string;
    description?: string | null;
    conditionType?: AlertConditionType;
    threshold?: number;
    windowSeconds?: number;
    cooldownSeconds?: number;
    severity?: AlertSeverity;
    enabled?: boolean;
    notificationChannels?: string[];
    projectId?: string | null;
  }): Promise<AlertRuleRecord | null> {
    const current = this.rules.get(input.ruleId);
    if (!current || current.organizationId !== input.organizationId) return null;
    const updated: AlertRuleRecord = {
      ...current,
      name: input.name ?? current.name,
      description: input.description !== undefined ? input.description : current.description,
      conditionType: input.conditionType ?? current.conditionType,
      threshold: input.threshold ?? current.threshold,
      windowSeconds: input.windowSeconds ?? current.windowSeconds,
      cooldownSeconds: input.cooldownSeconds ?? current.cooldownSeconds,
      severity: input.severity ?? current.severity,
      enabled: input.enabled ?? current.enabled,
      notificationChannels: input.notificationChannels ?? current.notificationChannels,
      projectId: input.projectId !== undefined ? input.projectId : current.projectId,
      updatedAt: new Date(),
    };
    this.rules.set(input.ruleId, updated);
    return updated;
  }

  async deleteRule(organizationId: string, ruleId: string): Promise<boolean> {
    const rule = this.rules.get(ruleId);
    if (!rule || rule.organizationId !== organizationId) return false;
    this.rules.delete(ruleId);
    this.states.delete(ruleId);
    return true;
  }

  async getState(ruleId: string): Promise<AlertStateRecord | null> {
    return this.states.get(ruleId) ?? null;
  }

  async upsertState(state: AlertStateRecord): Promise<AlertStateRecord> {
    this.states.set(state.ruleId, { ...state });
    return state;
  }
}
