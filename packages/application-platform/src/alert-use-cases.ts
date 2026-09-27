import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import { PLATFORM_EVENT_TYPES } from '@joborc/contracts-platform';
import type { AlertRepositoryPort, AlertRuleRecord, AlertStateRecord } from './ports.js';
import {
  assertAlertTransition,
  isAlertConditionType,
  isAlertSeverity,
  normalizeAlertState,
  parseNotificationChannels,
  type AlertConditionType,
  type AlertSeverity,
  type AlertState,
} from './alert-definition.js';
import { sanitizePlatformPayload } from './integration-event-mapper.js';

export interface AlertMetricsProbe {
  countFailures(
    organizationId: string,
    projectId: string | null,
    windowSeconds: number,
  ): Promise<number>;
  countExecutions(
    organizationId: string,
    projectId: string | null,
    windowSeconds: number,
  ): Promise<number>;
  countDeadLetters(organizationId: string, projectId: string | null): Promise<number>;
}

export type AlertNotifyCallback = (input: {
  rule: AlertRuleRecord;
  state: AlertState;
  value: number;
  reason?: string;
}) => Promise<void>;

export type AlertAuditRecorder = (input: {
  organizationId: string;
  projectId?: string | null;
  action: string;
  resource?: { type: string; id: string };
  metadata?: Record<string, unknown>;
}) => Promise<void>;

export type AlertRealtimePublisher = (
  organizationId: string,
  event: PlatformEventEnvelope,
) => Promise<void>;

export class AlertUseCases {
  constructor(
    private readonly repository: AlertRepositoryPort,
    private readonly metrics: AlertMetricsProbe,
    private readonly notify?: AlertNotifyCallback,
    private readonly audit?: AlertAuditRecorder,
    private readonly realtime?: AlertRealtimePublisher,
  ) {}

  async createRule(input: {
    id: string;
    organizationId: string;
    projectId?: string | null;
    name: string;
    description?: string | null;
    conditionType: string;
    threshold: number;
    windowSeconds: number;
    cooldownSeconds?: number;
    severity?: string;
    enabled?: boolean;
    notificationChannels?: unknown;
  }): Promise<AlertRuleRecord> {
    this.assertRuleFields(input.conditionType, input.severity);
    const rule = await this.repository.createRule({
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId ?? null,
      name: input.name.trim(),
      description: input.description ?? null,
      conditionType: input.conditionType as AlertConditionType,
      threshold: input.threshold,
      windowSeconds: input.windowSeconds,
      cooldownSeconds: input.cooldownSeconds ?? 300,
      severity: (input.severity ?? 'warning') as AlertSeverity,
      enabled: input.enabled ?? true,
      notificationChannels: parseNotificationChannels(input.notificationChannels),
    });
    await this.repository.upsertState({
      ruleId: rule.id,
      state: 'normal',
      firingCount: 0,
    });
    return rule;
  }

  async updateRule(input: {
    organizationId: string;
    ruleId: string;
    name?: string;
    description?: string | null;
    conditionType?: string;
    threshold?: number;
    windowSeconds?: number;
    cooldownSeconds?: number;
    severity?: string;
    enabled?: boolean;
    notificationChannels?: unknown;
    projectId?: string | null;
  }): Promise<AlertRuleRecord | null> {
    if (input.conditionType !== undefined) {
      this.assertRuleFields(input.conditionType, input.severity);
    }
    return this.repository.updateRule({
      organizationId: input.organizationId,
      ruleId: input.ruleId,
      name: input.name?.trim(),
      description: input.description,
      conditionType: input.conditionType as AlertConditionType | undefined,
      threshold: input.threshold,
      windowSeconds: input.windowSeconds,
      cooldownSeconds: input.cooldownSeconds,
      severity: input.severity as AlertSeverity | undefined,
      enabled: input.enabled,
      notificationChannels:
        input.notificationChannels !== undefined
          ? parseNotificationChannels(input.notificationChannels)
          : undefined,
      projectId: input.projectId,
    });
  }

  async setEnabled(
    organizationId: string,
    ruleId: string,
    enabled: boolean,
  ): Promise<AlertRuleRecord | null> {
    return this.repository.updateRule({ organizationId, ruleId, enabled });
  }

  async deleteRule(organizationId: string, ruleId: string): Promise<boolean> {
    return this.repository.deleteRule(organizationId, ruleId);
  }

  listRules(organizationId: string, projectId?: string | null): Promise<AlertRuleRecord[]> {
    return this.repository.listRules(organizationId, projectId);
  }

  async getRule(
    organizationId: string,
    ruleId: string,
  ): Promise<(AlertRuleRecord & { state: AlertStateRecord }) | null> {
    const rule = await this.repository.getRule(organizationId, ruleId);
    if (!rule) return null;
    const state =
      (await this.repository.getState(ruleId)) ??
      ({
        ruleId,
        state: 'normal' as AlertState,
        firingCount: 0,
      } satisfies AlertStateRecord);
    return { ...rule, state };
  }

  async evaluateAll(limit: number): Promise<number> {
    const rules = await this.repository.listEnabledRules(limit);
    let evaluated = 0;
    for (const rule of rules) {
      await this.evaluateRule(rule);
      evaluated += 1;
    }
    return evaluated;
  }

  private async evaluateRule(rule: AlertRuleRecord): Promise<void> {
    const value = await this.probeMetric(rule);
    const firing = value >= rule.threshold;
    const now = new Date();
    const current =
      (await this.repository.getState(rule.id)) ??
      ({
        ruleId: rule.id,
        state: 'normal' as AlertState,
        firingCount: 0,
      } satisfies AlertStateRecord);

    const normalized = normalizeAlertState(current.state);

    if (firing) {
      if (normalized === 'firing') {
        const withinCooldown =
          current.lastTransitionAt != null &&
          now.getTime() - current.lastTransitionAt.getTime() <
            rule.cooldownSeconds * 1000;
        await this.repository.upsertState({
          ...current,
          state: 'firing',
          lastEvaluatedAt: now,
        });
        if (withinCooldown) return;
      }

      const next: AlertState = normalized === 'resolved' ? 'firing' : 'firing';
      assertAlertTransition(normalized, next);
      const updated = await this.repository.upsertState({
        ruleId: rule.id,
        state: next,
        lastEvaluatedAt: now,
        lastTransitionAt: now,
        firingCount: current.firingCount + (normalized === 'firing' ? 0 : 1),
      });
      await this.onTransition(rule, updated, value, 'threshold exceeded');
      return;
    }

    if (normalized === 'firing' || normalized === 'pending') {
      assertAlertTransition(normalized, 'resolved');
      const updated = await this.repository.upsertState({
        ruleId: rule.id,
        state: 'resolved',
        lastEvaluatedAt: now,
        lastTransitionAt: now,
        firingCount: current.firingCount,
      });
      await this.onTransition(rule, updated, value, 'condition cleared');
      return;
    }

    await this.repository.upsertState({
      ...current,
      state: normalized === 'resolved' ? 'normal' : normalized,
      lastEvaluatedAt: now,
    });
  }

  private async probeMetric(rule: AlertRuleRecord): Promise<number> {
    const projectId = rule.projectId;
    switch (rule.conditionType) {
      case 'job_failures':
        return this.metrics.countFailures(rule.organizationId, projectId, rule.windowSeconds);
      case 'job_executions':
        return this.metrics.countExecutions(rule.organizationId, projectId, rule.windowSeconds);
      case 'dlq_depth':
        return this.metrics.countDeadLetters(rule.organizationId, projectId);
      default:
        return 0;
    }
  }

  private async onTransition(
    rule: AlertRuleRecord,
    state: AlertStateRecord,
    value: number,
    reason: string,
  ): Promise<void> {
    const normalized = normalizeAlertState(state.state);
    if (normalized !== 'firing' && normalized !== 'resolved') return;

    if (this.notify) {
      await this.notify({ rule, state: normalized, value, reason });
    }

    const payload = sanitizePlatformPayload({
      ruleId: rule.id,
      severity: rule.severity,
      state: normalized,
      conditionType: rule.conditionType,
      reason,
    });

    if (this.audit) {
      await this.audit({
        organizationId: rule.organizationId,
        projectId: rule.projectId,
        action: normalized === 'firing' ? 'alert.firing' : 'alert.resolved',
        resource: { type: 'alert_rule', id: rule.id },
        metadata: payload,
      });
    }

    if (this.realtime) {
      await this.realtime(rule.organizationId, {
        eventId: crypto.randomUUID(),
        eventType: PLATFORM_EVENT_TYPES.ALERT_LIFECYCLE,
        occurredAt: new Date().toISOString(),
        organizationId: rule.organizationId,
        projectId: rule.projectId ?? undefined,
        payload,
        schemaVersion: 1,
      });
    }
  }

  private assertRuleFields(conditionType: string, severity?: string): void {
    if (!isAlertConditionType(conditionType)) {
      const err = new Error(`Invalid alert condition type: ${conditionType}`);
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-INVALID-CONDITION';
      throw err;
    }
    if (severity !== undefined && !isAlertSeverity(severity)) {
      const err = new Error(`Invalid alert severity: ${severity}`);
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-INVALID-SEVERITY';
      throw err;
    }
  }
}
