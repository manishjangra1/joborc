import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import type {
  WorkflowDefinitionBody,
  WorkflowExecutionStatus,
  WorkflowStatus,
  WorkflowStepResult,
  WorkflowTriggerKind,
} from './workflow-definition.js';
import type { AlertConditionType, AlertSeverity, AlertState } from './alert-definition.js';

export interface AuditEventRecord {
  id: string;
  eventType: string;
  occurredAt: Date;
  organizationId: string;
  projectId?: string | null;
  actorType: string;
  actorId: string;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  result?: string;
  requestId?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AuditListFilters {
  limit?: number;
  cursor?: string;
  action?: string;
  actorId?: string;
  resourceType?: string;
  resourceId?: string;
  projectId?: string;
  from?: Date;
  to?: Date;
}

export interface AuditListResult {
  events: AuditEventRecord[];
  nextCursor?: string | null;
}

export interface AuditRepositoryPort {
  record(entry: AuditEventRecord): Promise<void>;
  list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult>;
  /** Deletes up to `limit` rows older than `before`. Returns deleted count. */
  deleteOlderThan(before: Date, limit: number): Promise<number>;
}

export type RealtimeSubscription = () => void;

/** Bounded reconnect backlog. Older ids are reported as a gap so clients refetch. */
export const REALTIME_BACKLOG_LIMIT = 64;

export interface RealtimeReplayResult {
  events: PlatformEventEnvelope[];
  gap: boolean;
}

export interface RealtimeHubPort {
  publish(channel: string, event: PlatformEventEnvelope): Promise<void>;
  subscribe(
    channel: string,
    handler: (event: PlatformEventEnvelope) => void,
  ): RealtimeSubscription;
  replaySince(channel: string, lastEventId: string): Promise<RealtimeReplayResult>;
}

export function rememberRealtimeEvent(
  backlog: Map<string, PlatformEventEnvelope[]>,
  channel: string,
  event: PlatformEventEnvelope,
  limit = REALTIME_BACKLOG_LIMIT,
): void {
  const list = backlog.get(channel) ?? [];
  list.push(event);
  if (list.length > limit) {
    list.splice(0, list.length - limit);
  }
  backlog.set(channel, list);
}

export function replayRealtimeBacklog(
  backlog: Map<string, PlatformEventEnvelope[]>,
  channel: string,
  lastEventId: string,
): RealtimeReplayResult {
  const list = backlog.get(channel) ?? [];
  const index = list.findIndex((event) => event.eventId === lastEventId);
  if (index === -1) {
    return { events: [], gap: true };
  }
  return { events: list.slice(index + 1), gap: false };
}

export function orgRealtimeChannel(organizationId: string): string {
  return `joborc:rt:org:${organizationId}`;
}

export interface WorkflowDefinitionRecord {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  version: number;
  definition: WorkflowDefinitionBody;
  status: WorkflowStatus;
  triggerKind: WorkflowTriggerKind;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowExecutionRecord {
  id: string;
  organizationId: string;
  projectId: string;
  definitionId: string;
  status: WorkflowExecutionStatus;
  correlationId?: string | null;
  idempotencyKey?: string | null;
  triggerKind: WorkflowTriggerKind;
  currentStep: number;
  attempt: number;
  stepResults: WorkflowStepResult[];
  startedAt: Date;
  finishedAt?: Date | null;
  errorSummary?: string | null;
}

export interface WorkflowRepositoryPort {
  listDefinitions(organizationId: string, projectId: string): Promise<WorkflowDefinitionRecord[]>;
  getDefinition(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null>;
  createDefinition(
    input: Omit<WorkflowDefinitionRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<WorkflowDefinitionRecord>;
  updateDefinition(input: {
    organizationId: string;
    projectId: string;
    definitionId: string;
    name?: string;
    definition?: WorkflowDefinitionBody;
    status?: WorkflowStatus;
    triggerKind?: WorkflowTriggerKind;
    enabled?: boolean;
    version?: number;
  }): Promise<WorkflowDefinitionRecord | null>;
  listExecutions(
    organizationId: string,
    projectId: string,
    opts?: { definitionId?: string; limit?: number },
  ): Promise<WorkflowExecutionRecord[]>;
  getExecution(
    organizationId: string,
    projectId: string,
    executionId: string,
  ): Promise<WorkflowExecutionRecord | null>;
  createExecution(
    input: Omit<WorkflowExecutionRecord, 'startedAt' | 'finishedAt'> & {
      startedAt?: Date;
      finishedAt?: Date | null;
    },
  ): Promise<WorkflowExecutionRecord>;
  updateExecution(input: {
    organizationId: string;
    projectId: string;
    executionId: string;
    status?: WorkflowExecutionStatus;
    currentStep?: number;
    attempt?: number;
    stepResults?: WorkflowStepResult[];
    finishedAt?: Date | null;
    errorSummary?: string | null;
  }): Promise<WorkflowExecutionRecord | null>;
  countActiveExecutions(organizationId: string, projectId: string): Promise<number>;
  findExecutionByJobId(
    organizationId: string,
    projectId: string,
    jobId: string,
  ): Promise<WorkflowExecutionRecord | null>;
}

export interface AlertRuleRecord {
  id: string;
  organizationId: string;
  projectId: string | null;
  name: string;
  description?: string | null;
  conditionType: AlertConditionType;
  threshold: number;
  windowSeconds: number;
  cooldownSeconds: number;
  severity: AlertSeverity;
  enabled: boolean;
  notificationChannels: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AlertStateRecord {
  ruleId: string;
  state: AlertState;
  lastEvaluatedAt?: Date | null;
  lastTransitionAt?: Date | null;
  firingCount: number;
}

export interface AlertRepositoryPort {
  listRules(organizationId: string, projectId?: string | null): Promise<AlertRuleRecord[]>;
  listEnabledRules(limit: number): Promise<AlertRuleRecord[]>;
  getRule(organizationId: string, ruleId: string): Promise<AlertRuleRecord | null>;
  createRule(
    input: Omit<AlertRuleRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: Date;
      updatedAt?: Date;
    },
  ): Promise<AlertRuleRecord>;
  updateRule(input: {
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
  }): Promise<AlertRuleRecord | null>;
  deleteRule(organizationId: string, ruleId: string): Promise<boolean>;
  getState(ruleId: string): Promise<AlertStateRecord | null>;
  upsertState(state: AlertStateRecord): Promise<AlertStateRecord>;
}
