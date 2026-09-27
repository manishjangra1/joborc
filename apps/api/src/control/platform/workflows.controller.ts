import { randomUUID } from 'node:crypto';
import type { AuthorizePort } from '@joborc/application-identity';
import type { WorkflowUseCases } from '@joborc/application-platform';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

function serializeDefinition(record: Awaited<ReturnType<WorkflowUseCases['getDefinition']>>) {
  if (!record) return null;
  return {
    id: record.id,
    organizationId: record.organizationId,
    projectId: record.projectId,
    name: record.name,
    version: record.version,
    definition: record.definition,
    status: record.status,
    triggerKind: record.triggerKind,
    enabled: record.enabled,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function serializeExecution(record: Awaited<ReturnType<WorkflowUseCases['getExecution']>>) {
  if (!record) return null;
  return {
    id: record.id,
    organizationId: record.organizationId,
    projectId: record.projectId,
    definitionId: record.definitionId,
    status: record.status,
    correlationId: record.correlationId ?? null,
    idempotencyKey: record.idempotencyKey ?? null,
    triggerKind: record.triggerKind,
    currentStep: record.currentStep,
    attempt: record.attempt,
    stepResults: record.stepResults,
    startedAt: record.startedAt.toISOString(),
    finishedAt: record.finishedAt ? record.finishedAt.toISOString() : null,
    errorSummary: record.errorSummary ?? null,
  };
}

export class WorkflowsController {
  constructor(
    private readonly useCases: WorkflowUseCases,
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
    await requireProjectPermission(this.authz, principal, 'workflows:read', projectId, organizationId);
    const data = await this.useCases.listDefinitions(organizationId, projectId);
    return { data: data.map((d) => serializeDefinition(d)) };
  }

  async get(projectId: string, organizationId: string, workflowId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:read', projectId, organizationId);
    const record = await this.useCases.getDefinition(organizationId, projectId, workflowId);
    if (!record) {
      const err = new Error('Workflow not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeDefinition(record);
  }

  async create(
    projectId: string,
    organizationId: string,
    body: Record<string, unknown>,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    const name = typeof body.name === 'string' ? body.name : '';
    if (!name.trim()) {
      const err = new Error('name is required');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-NAME';
      throw err;
    }
    const record = await this.useCases.createDefinition({
      id: randomUUID(),
      organizationId,
      projectId,
      name,
      definition: body.definition,
      triggerKind: body.triggerKind === 'schedule' ? 'schedule' : 'manual',
    });
    return serializeDefinition(record);
  }

  async update(
    projectId: string,
    organizationId: string,
    workflowId: string,
    body: Record<string, unknown>,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    const updated = await this.useCases.updateDefinition({
      organizationId,
      projectId,
      definitionId: workflowId,
      name: typeof body.name === 'string' ? body.name : undefined,
      definition: body.definition,
      triggerKind: body.triggerKind === 'schedule' || body.triggerKind === 'manual' ? body.triggerKind : undefined,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    });
    if (!updated) {
      const err = new Error('Workflow not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeDefinition(updated);
  }

  async publish(projectId: string, organizationId: string, workflowId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    const updated = await this.useCases.publish(organizationId, projectId, workflowId);
    if (!updated) {
      const err = new Error('Workflow not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeDefinition(updated);
  }

  async pause(projectId: string, organizationId: string, workflowId: string, principal: Principal) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    const updated = await this.useCases.pause(organizationId, projectId, workflowId);
    if (!updated) {
      const err = new Error('Workflow not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeDefinition(updated);
  }

  async trigger(
    projectId: string,
    organizationId: string,
    workflowId: string,
    idempotencyKey: string,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    if (!idempotencyKey?.trim()) {
      const err = new Error('Idempotency-Key is required');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-IDEMPOTENCY_KEY';
      throw err;
    }
    const execution = await this.useCases.trigger({
      organizationId,
      projectId,
      definitionId: workflowId,
      idempotencyKey: idempotencyKey.trim(),
    });
    return serializeExecution(execution);
  }

  async listExecutions(
    projectId: string,
    organizationId: string,
    workflowId: string,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:read', projectId, organizationId);
    const data = await this.useCases.listExecutions(organizationId, projectId, {
      definitionId: workflowId,
    });
    return { data: data.map((e) => serializeExecution(e)) };
  }

  async getExecution(
    projectId: string,
    organizationId: string,
    executionId: string,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:read', projectId, organizationId);
    const record = await this.useCases.getExecution(organizationId, projectId, executionId);
    if (!record) {
      const err = new Error('Workflow execution not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-EXECUTION-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeExecution(record);
  }

  async cancelExecution(
    projectId: string,
    organizationId: string,
    executionId: string,
    principal: Principal,
  ) {
    this.checkFeatureFlag();
    await requireProjectPermission(this.authz, principal, 'workflows:write', projectId, organizationId);
    const record = await this.useCases.cancelExecution(organizationId, projectId, executionId);
    if (!record) {
      const err = new Error('Workflow execution not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-EXECUTION-NOT-FOUND';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return serializeExecution(record);
  }
}
