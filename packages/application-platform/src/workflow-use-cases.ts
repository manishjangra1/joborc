import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import { PLATFORM_EVENT_TYPES } from '@joborc/contracts-platform';
import type {
  WorkflowDefinitionRecord,
  WorkflowExecutionRecord,
  WorkflowRepositoryPort,
} from './ports.js';
import {
  assertWorkflowTransition,
  parseWorkflowDefinitionBody,
  readySteps,
  type WorkflowDefinitionBody,
  type WorkflowExecutionStatus,
  type WorkflowStepResult,
  type WorkflowTriggerKind,
} from './workflow-definition.js';
import { sanitizePlatformPayload } from './integration-event-mapper.js';

export interface WorkflowJobEnqueuePort {
  enqueue(input: {
    organizationId: string;
    projectId: string;
    queueName?: string;
    jobType: string;
    payload: Record<string, unknown>;
    maxAttempts?: number;
    timeoutSeconds?: number;
    idempotencyKey: string;
  }): Promise<{ jobId: string }>;
}

export interface WorkflowJobTerminalEvent {
  organizationId: string;
  projectId: string;
  jobId: string;
  status: 'succeeded' | 'failed' | 'cancelled';
  error?: string;
}

export type WorkflowAuditRecorder = (input: {
  organizationId: string;
  projectId: string;
  action: string;
  resource?: { type: string; id: string };
  metadata?: Record<string, unknown>;
}) => Promise<void>;

export type WorkflowRealtimePublisher = (
  organizationId: string,
  event: PlatformEventEnvelope,
) => Promise<void>;

export interface WorkflowUseCasesOptions {
  maxSteps: number;
  maxConcurrent: number;
}

export class WorkflowUseCases {
  constructor(
    private readonly repository: WorkflowRepositoryPort,
    private readonly jobEnqueue: WorkflowJobEnqueuePort,
    private readonly options: WorkflowUseCasesOptions,
    private readonly audit?: WorkflowAuditRecorder,
    private readonly realtime?: WorkflowRealtimePublisher,
  ) {}

  async createDefinition(input: {
    id: string;
    organizationId: string;
    projectId: string;
    name: string;
    definition: unknown;
    triggerKind?: WorkflowTriggerKind;
    enabled?: boolean;
    version?: number;
  }): Promise<WorkflowDefinitionRecord> {
    const body = parseWorkflowDefinitionBody(input.definition, this.options.maxSteps);
    const record = await this.repository.createDefinition({
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name.trim(),
      version: input.version ?? 1,
      definition: body,
      status: 'draft',
      triggerKind: input.triggerKind ?? 'manual',
      enabled: input.enabled ?? true,
    });
    await this.emitLifecycle(input.organizationId, input.projectId, 'workflow.created', {
      workflowId: record.id,
      name: record.name,
      status: record.status,
    });
    return record;
  }

  async updateDefinition(input: {
    organizationId: string;
    projectId: string;
    definitionId: string;
    name?: string;
    definition?: unknown;
    triggerKind?: WorkflowTriggerKind;
    enabled?: boolean;
  }): Promise<WorkflowDefinitionRecord | null> {
    const parsed =
      input.definition !== undefined
        ? parseWorkflowDefinitionBody(input.definition, this.options.maxSteps)
        : undefined;
    const updated = await this.repository.updateDefinition({
      organizationId: input.organizationId,
      projectId: input.projectId,
      definitionId: input.definitionId,
      name: input.name?.trim(),
      definition: parsed,
      triggerKind: input.triggerKind,
      enabled: input.enabled,
    });
    if (updated) {
      await this.emitLifecycle(input.organizationId, input.projectId, 'workflow.updated', {
        workflowId: updated.id,
        status: updated.status,
      });
    }
    return updated;
  }

  async publish(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null> {
    const current = await this.repository.getDefinition(organizationId, projectId, definitionId);
    if (!current) return null;
    if (current.status === 'active') return current;
    const updated = await this.repository.updateDefinition({
      organizationId,
      projectId,
      definitionId,
      status: 'active',
    });
    if (updated) {
      await this.emitLifecycle(organizationId, projectId, 'workflow.published', {
        workflowId: definitionId,
        status: 'active',
      });
    }
    return updated;
  }

  async pause(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null> {
    const updated = await this.repository.updateDefinition({
      organizationId,
      projectId,
      definitionId,
      status: 'paused',
    });
    if (updated) {
      await this.emitLifecycle(organizationId, projectId, 'workflow.paused', {
        workflowId: definitionId,
        status: 'paused',
      });
    }
    return updated;
  }

  listDefinitions(
    organizationId: string,
    projectId: string,
  ): Promise<WorkflowDefinitionRecord[]> {
    return this.repository.listDefinitions(organizationId, projectId);
  }

  getDefinition(
    organizationId: string,
    projectId: string,
    definitionId: string,
  ): Promise<WorkflowDefinitionRecord | null> {
    return this.repository.getDefinition(organizationId, projectId, definitionId);
  }

  async trigger(input: {
    organizationId: string;
    projectId: string;
    definitionId: string;
    idempotencyKey?: string;
    correlationId?: string;
  }): Promise<WorkflowExecutionRecord> {
    const definition = await this.repository.getDefinition(
      input.organizationId,
      input.projectId,
      input.definitionId,
    );
    if (!definition) {
      const err = new Error('Workflow definition not found');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-FOUND';
      throw err;
    }
    if (definition.status !== 'active') {
      const err = new Error('Workflow definition is not active');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-NOT-ACTIVE';
      throw err;
    }

    const activeCount = await this.repository.countActiveExecutions(
      input.organizationId,
      input.projectId,
    );
    if (activeCount >= this.options.maxConcurrent) {
      const err = new Error('Project workflow concurrency limit reached');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-CONCURRENCY-LIMIT';
      throw err;
    }
    if (
      definition.definition.concurrencyPolicy === 'forbid' &&
      activeCount > 0
    ) {
      const err = new Error('Workflow forbids concurrent executions');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-CONCURRENCY-FORBID';
      throw err;
    }

    const executionId = crypto.randomUUID();
    const stepResults: WorkflowStepResult[] = definition.definition.steps.map((step) => ({
      stepId: step.id,
      status: 'pending' as const,
    }));

    const execution = await this.repository.createExecution({
      id: executionId,
      organizationId: input.organizationId,
      projectId: input.projectId,
      definitionId: input.definitionId,
      status: 'queued',
      correlationId: input.correlationId ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      triggerKind: 'manual',
      currentStep: 0,
      attempt: 0,
      stepResults,
    });

    if (this.isExistingIdempotentExecution(execution, executionId)) {
      return execution;
    }

    await this.enqueueReadySteps(definition, execution);
    const refreshed = await this.repository.getExecution(
      input.organizationId,
      input.projectId,
      execution.id,
    );
    const result = refreshed ?? execution;
    await this.emitLifecycle(input.organizationId, input.projectId, 'workflow.execution.started', {
      workflowId: definition.id,
      executionId: result.id,
      status: result.status,
    });
    return result;
  }

  private isExistingIdempotentExecution(
    execution: WorkflowExecutionRecord,
    requestedId: string,
  ): boolean {
    if (execution.id !== requestedId) return true;
    return execution.stepResults.some((s) => s.jobId != null || s.status !== 'pending');
  }

  listExecutions(
    organizationId: string,
    projectId: string,
    opts?: { definitionId?: string; limit?: number },
  ): Promise<WorkflowExecutionRecord[]> {
    return this.repository.listExecutions(organizationId, projectId, opts);
  }

  getExecution(
    organizationId: string,
    projectId: string,
    executionId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    return this.repository.getExecution(organizationId, projectId, executionId);
  }

  async cancelExecution(
    organizationId: string,
    projectId: string,
    executionId: string,
  ): Promise<WorkflowExecutionRecord | null> {
    const execution = await this.repository.getExecution(
      organizationId,
      projectId,
      executionId,
    );
    if (!execution) return null;
    assertWorkflowTransition(execution.status, 'cancelled');
    const stepResults = execution.stepResults.map((s) =>
      s.status === 'pending' || s.status === 'running'
        ? { ...s, status: 'cancelled' as const }
        : s,
    );
    const updated = await this.repository.updateExecution({
      organizationId,
      projectId,
      executionId,
      status: 'cancelled',
      stepResults,
      finishedAt: new Date(),
    });
    if (updated) {
      await this.emitLifecycle(organizationId, projectId, 'workflow.execution.cancelled', {
        workflowId: execution.definitionId,
        executionId,
        status: 'cancelled',
      });
    }
    return updated;
  }

  async onJobTerminal(event: WorkflowJobTerminalEvent): Promise<void> {
    const execution = await this.repository.findExecutionByJobId(
      event.organizationId,
      event.projectId,
      event.jobId,
    );
    if (!execution) return;

    const definition = await this.repository.getDefinition(
      event.organizationId,
      event.projectId,
      execution.definitionId,
    );
    if (!definition) return;

    const stepIndex = execution.stepResults.findIndex((s) => s.jobId === event.jobId);
    if (stepIndex < 0) return;

    const stepResults = [...execution.stepResults];
    const prior = stepResults[stepIndex]!;
    if (event.status === 'succeeded') {
      stepResults[stepIndex] = { ...prior, status: 'succeeded' };
    } else if (event.status === 'cancelled') {
      stepResults[stepIndex] = { ...prior, status: 'cancelled' };
    } else {
      stepResults[stepIndex] = {
        ...prior,
        status: 'failed',
        error: event.error ?? 'Job failed',
      };
    }

    if (event.status === 'failed' || event.status === 'cancelled') {
      const terminalStatus = event.status === 'cancelled' ? 'cancelled' : 'failed';
      assertWorkflowTransition(execution.status, terminalStatus);
      await this.repository.updateExecution({
        organizationId: event.organizationId,
        projectId: event.projectId,
        executionId: execution.id,
        status: terminalStatus,
        stepResults,
        finishedAt: new Date(),
        errorSummary: event.error ?? `Step ${prior.stepId} ${event.status}`,
      });
      await this.emitLifecycle(
        event.organizationId,
        event.projectId,
        terminalStatus === 'cancelled'
          ? 'workflow.execution.cancelled'
          : 'workflow.execution.failed',
        {
          workflowId: execution.definitionId,
          executionId: execution.id,
          stepId: prior.stepId,
          status: terminalStatus,
          reason: event.error,
        },
      );
      return;
    }

    const allSucceeded = definition.definition.steps.every(
      (step) => stepResults.find((r) => r.stepId === step.id)?.status === 'succeeded',
    );
    if (allSucceeded) {
      assertWorkflowTransition(execution.status, 'succeeded');
      await this.repository.updateExecution({
        organizationId: event.organizationId,
        projectId: event.projectId,
        executionId: execution.id,
        status: 'succeeded',
        stepResults,
        finishedAt: new Date(),
      });
      await this.emitLifecycle(
        event.organizationId,
        event.projectId,
        'workflow.execution.succeeded',
        {
          workflowId: execution.definitionId,
          executionId: execution.id,
          status: 'succeeded',
        },
      );
      return;
    }

    let working = execution;
    await this.repository.updateExecution({
      organizationId: event.organizationId,
      projectId: event.projectId,
      executionId: execution.id,
      status: execution.status === 'queued' ? 'running' : execution.status,
      stepResults,
    });
    working = (await this.repository.getExecution(
      event.organizationId,
      event.projectId,
      execution.id,
    )) ?? { ...execution, stepResults };

    await this.enqueueReadySteps(definition, working);
  }

  private async enqueueReadySteps(
    definition: WorkflowDefinitionRecord,
    execution: WorkflowExecutionRecord,
  ): Promise<void> {
    const toRun = readySteps(definition.definition, execution.stepResults);
    if (toRun.length === 0) {
      if (execution.status === 'queued') {
        assertWorkflowTransition('queued', 'running');
        await this.repository.updateExecution({
          organizationId: execution.organizationId,
          projectId: execution.projectId,
          executionId: execution.id,
          status: 'running',
        });
      }
      return;
    }

    let stepResults = [...execution.stepResults];
    let status: WorkflowExecutionStatus = execution.status === 'queued' ? 'running' : execution.status;
    if (execution.status === 'queued') {
      assertWorkflowTransition('queued', 'running');
    }

    for (const step of toRun) {
      const payload = {
        __workflow: {
          executionId: execution.id,
          definitionId: definition.id,
          stepId: step.id,
        },
        ...(step.payload ?? {}),
      };
      const idempotencyKey = `wf:${execution.id}:${step.id}`;
      const { jobId } = await this.jobEnqueue.enqueue({
        organizationId: execution.organizationId,
        projectId: execution.projectId,
        queueName: step.queueName,
        jobType: step.jobType,
        payload,
        maxAttempts: step.maxAttempts,
        timeoutSeconds: step.timeoutSeconds,
        idempotencyKey,
      });
      stepResults = stepResults.map((r) =>
        r.stepId === step.id ? { ...r, jobId, status: 'running' as const } : r,
      );
    }

    await this.repository.updateExecution({
      organizationId: execution.organizationId,
      projectId: execution.projectId,
      executionId: execution.id,
      status,
      stepResults,
      currentStep: stepResults.filter((s) => s.status === 'running' || s.status === 'succeeded').length,
    });
  }

  private async emitLifecycle(
    organizationId: string,
    projectId: string,
    action: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    if (this.audit) {
      await this.audit({
        organizationId,
        projectId,
        action,
        resource: data.workflowId
          ? { type: 'workflow', id: String(data.workflowId) }
          : undefined,
        metadata: sanitizePlatformPayload(data),
      });
    }
    if (this.realtime) {
      await this.realtime(organizationId, {
        eventId: crypto.randomUUID(),
        eventType: PLATFORM_EVENT_TYPES.WORKFLOW_LIFECYCLE,
        occurredAt: new Date().toISOString(),
        organizationId,
        projectId,
        payload: sanitizePlatformPayload(data),
        schemaVersion: 1,
      });
    }
  }
}
