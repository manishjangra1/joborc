import { randomUUID } from 'node:crypto';
import type { AuthorizePort } from '@joborc/application-identity';
import type { AlertRuleRecord, AlertStateRecord, AlertUseCases } from '@joborc/application-platform';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

function serializeRule(rule: AlertRuleRecord, state?: AlertStateRecord | null) {
  return {
    id: rule.id,
    organizationId: rule.organizationId,
    projectId: rule.projectId,
    name: rule.name,
    description: rule.description ?? null,
    conditionType: rule.conditionType,
    threshold: rule.threshold,
    windowSeconds: rule.windowSeconds,
    cooldownSeconds: rule.cooldownSeconds,
    severity: rule.severity,
    enabled: rule.enabled,
    notificationChannels: rule.notificationChannels,
    createdAt: rule.createdAt.toISOString(),
    updatedAt: rule.updatedAt.toISOString(),
    state: state
      ? {
          state: state.state,
          lastEvaluatedAt: state.lastEvaluatedAt?.toISOString() ?? null,
          lastTransitionAt: state.lastTransitionAt?.toISOString() ?? null,
          firingCount: state.firingCount,
        }
      : null,
  };
}

export class AlertsController {
  constructor(
    private readonly useCases: AlertUseCases,
    public readonly featureFlagEnabled: boolean,
    private readonly authz: AuthorizePort,
  ) {}

  private checkFeatureFlag(): void {
    if (!this.featureFlagEnabled) {
      const err = new Error('Feature disabled');
      (err as unknown as { code: string }).code = 'JOBORC-FEATURE-DISABLED';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
  }

  async list(projectId: string, organizationId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:read', projectId, organizationId);
    const rules = await this.useCases.listRules(organizationId, projectId);
    const data = [];
    for (const rule of rules) {
      const detail = await this.useCases.getRule(organizationId, rule.id);
      data.push(serializeRule(rule, detail?.state ?? null));
    }
    return { data };
  }

  async get(projectId: string, organizationId: string, alertId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:read', projectId, organizationId);
    const detail = await this.useCases.getRule(organizationId, alertId);
    if (!detail) {
      const err = new Error('Alert rule not found');
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    const { state, ...rule } = detail;
    return serializeRule(rule, state);
  }

  async create(
    projectId: string,
    organizationId: string,
    body: Record<string, unknown>,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:write', projectId, organizationId);
    const name = typeof body.name === 'string' ? body.name : '';
    const conditionType = typeof body.conditionType === 'string' ? body.conditionType : '';
    const threshold = typeof body.threshold === 'number' ? body.threshold : Number(body.threshold);
    if (!name.trim() || !conditionType || !Number.isFinite(threshold)) {
      const err = new Error('name, conditionType, and threshold are required');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-ALERT';
      throw err;
    }
    const rule = await this.useCases.createRule({
      id: randomUUID(),
      organizationId,
      projectId,
      name,
      description: typeof body.description === 'string' ? body.description : null,
      conditionType,
      threshold,
      windowSeconds:
        typeof body.windowSeconds === 'number' ? body.windowSeconds : Number(body.windowSeconds ?? 300),
      cooldownSeconds:
        typeof body.cooldownSeconds === 'number'
          ? body.cooldownSeconds
          : Number(body.cooldownSeconds ?? 300),
      severity: typeof body.severity === 'string' ? body.severity : 'warning',
      notificationChannels: body.notificationChannels,
    });
    return serializeRule(rule, null);
  }

  async update(
    projectId: string,
    organizationId: string,
    alertId: string,
    body: Record<string, unknown>,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:write', projectId, organizationId);
    const updated = await this.useCases.updateRule({
      organizationId,
      ruleId: alertId,
      name: typeof body.name === 'string' ? body.name : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      conditionType: typeof body.conditionType === 'string' ? body.conditionType : undefined,
      threshold: typeof body.threshold === 'number' ? body.threshold : undefined,
      windowSeconds: typeof body.windowSeconds === 'number' ? body.windowSeconds : undefined,
      cooldownSeconds: typeof body.cooldownSeconds === 'number' ? body.cooldownSeconds : undefined,
      severity: typeof body.severity === 'string' ? body.severity : undefined,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
      notificationChannels: body.notificationChannels,
    });
    if (!updated) {
      const err = new Error('Alert rule not found');
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeRule(updated, null);
  }

  async setEnabled(
    projectId: string,
    organizationId: string,
    alertId: string,
    enabled: boolean,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:write', projectId, organizationId);
    const updated = await this.useCases.setEnabled(organizationId, alertId, enabled);
    if (!updated) {
      const err = new Error('Alert rule not found');
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeRule(updated, null);
  }

  async remove(projectId: string, organizationId: string, alertId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'alerts:write', projectId, organizationId);
    const ok = await this.useCases.deleteRule(organizationId, alertId);
    if (!ok) {
      const err = new Error('Alert rule not found');
      (err as unknown as { code: string }).code = 'JOBORC-ALERT-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return { ok: true };
  }
}
