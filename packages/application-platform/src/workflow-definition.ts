/**
 * Validated workflow definition shape stored in workflows.definitions.definition.
 * Arbitrary executable code is rejected. Steps map to existing JobOrc jobs.
 */

export const WORKFLOW_STATUSES = ['draft', 'active', 'paused'] as const;
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const WORKFLOW_TRIGGER_KINDS = ['manual', 'schedule'] as const;
export type WorkflowTriggerKind = (typeof WORKFLOW_TRIGGER_KINDS)[number];

export const WORKFLOW_EXECUTION_STATUSES = [
  'queued',
  'running',
  'waiting',
  'succeeded',
  'failed',
  'cancelled',
] as const;
export type WorkflowExecutionStatus = (typeof WORKFLOW_EXECUTION_STATUSES)[number];

export interface WorkflowStepDefinition {
  id: string;
  jobType: string;
  queueName?: string;
  payload?: Record<string, unknown>;
  maxAttempts?: number;
  timeoutSeconds?: number;
  /** Step ids that must succeed before this step may start. */
  dependsOn?: string[];
}

export interface WorkflowDefinitionBody {
  steps: WorkflowStepDefinition[];
  concurrencyPolicy?: 'forbid' | 'allow';
}

export interface WorkflowStepResult {
  stepId: string;
  jobId?: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'cancelled';
  error?: string;
}

const STEP_ID = /^[a-zA-Z0-9_.:-]{1,64}$/;
const JOB_TYPE = /^[a-zA-Z0-9_.:-]{1,128}$/;

export function isWorkflowStatus(value: string): value is WorkflowStatus {
  return (WORKFLOW_STATUSES as readonly string[]).includes(value);
}

export function isWorkflowExecutionStatus(value: string): value is WorkflowExecutionStatus {
  return (WORKFLOW_EXECUTION_STATUSES as readonly string[]).includes(value);
}

export function assertWorkflowTransition(
  from: WorkflowExecutionStatus,
  to: WorkflowExecutionStatus,
): void {
  const allowed: Record<WorkflowExecutionStatus, readonly WorkflowExecutionStatus[]> = {
    queued: ['running', 'cancelled', 'failed'],
    running: ['waiting', 'succeeded', 'failed', 'cancelled'],
    waiting: ['running', 'succeeded', 'failed', 'cancelled'],
    succeeded: [],
    failed: [],
    cancelled: [],
  };
  if (!allowed[from].includes(to)) {
    const err = new Error(`Invalid workflow execution transition ${from} → ${to}`);
    (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-TRANSITION';
    throw err;
  }
}

export function parseWorkflowDefinitionBody(
  raw: unknown,
  maxSteps: number,
): WorkflowDefinitionBody {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    const err = new Error('Workflow definition must be an object');
    (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
    throw err;
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.steps) || obj.steps.length === 0) {
    const err = new Error('Workflow definition requires at least one step');
    (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
    throw err;
  }
  if (obj.steps.length > maxSteps) {
    const err = new Error(`Workflow may have at most ${maxSteps} steps`);
    (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
    throw err;
  }

  const steps: WorkflowStepDefinition[] = [];
  const ids = new Set<string>();
  for (const item of obj.steps) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      const err = new Error('Each workflow step must be an object');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
      throw err;
    }
    const step = item as Record<string, unknown>;
    const id = typeof step.id === 'string' ? step.id.trim() : '';
    const jobType = typeof step.jobType === 'string' ? step.jobType.trim() : '';
    if (!STEP_ID.test(id) || !JOB_TYPE.test(jobType)) {
      const err = new Error('Workflow step id and jobType are required and must be safe identifiers');
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
      throw err;
    }
    if (ids.has(id)) {
      const err = new Error(`Duplicate workflow step id: ${id}`);
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
      throw err;
    }
    ids.add(id);
    const dependsOn = Array.isArray(step.dependsOn)
      ? step.dependsOn.filter((d): d is string => typeof d === 'string')
      : undefined;
    if (dependsOn?.some((d) => d === id)) {
      const err = new Error(`Step ${id} cannot depend on itself`);
      (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
      throw err;
    }
    const payload =
      step.payload && typeof step.payload === 'object' && !Array.isArray(step.payload)
        ? (step.payload as Record<string, unknown>)
        : undefined;
    if (payload) {
      for (const key of Object.keys(payload)) {
        if (/password|secret|token|api[_-]?key|credential/i.test(key)) {
          const err = new Error(`Workflow step payload must not include secret field: ${key}`);
          (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
          throw err;
        }
      }
    }
    steps.push({
      id,
      jobType,
      queueName: typeof step.queueName === 'string' ? step.queueName : undefined,
      payload,
      maxAttempts:
        typeof step.maxAttempts === 'number' && step.maxAttempts > 0
          ? Math.min(step.maxAttempts, 20)
          : undefined,
      timeoutSeconds:
        typeof step.timeoutSeconds === 'number' && step.timeoutSeconds > 0
          ? Math.min(step.timeoutSeconds, 86_400)
          : undefined,
      dependsOn,
    });
  }

  for (const step of steps) {
    for (const dep of step.dependsOn ?? []) {
      if (!ids.has(dep)) {
        const err = new Error(`Step ${step.id} depends on unknown step ${dep}`);
        (err as unknown as { code: string }).code = 'JOBORC-WORKFLOW-INVALID-DEFINITION';
        throw err;
      }
    }
  }

  const concurrencyPolicy =
    obj.concurrencyPolicy === 'allow' || obj.concurrencyPolicy === 'forbid'
      ? obj.concurrencyPolicy
      : 'forbid';

  return { steps, concurrencyPolicy };
}

export function readySteps(
  body: WorkflowDefinitionBody,
  results: WorkflowStepResult[],
): WorkflowStepDefinition[] {
  const byId = new Map(results.map((r) => [r.stepId, r]));
  return body.steps.filter((step) => {
    const current = byId.get(step.id);
    if (current && current.status !== 'pending') return false;
    return (step.dependsOn ?? []).every((dep) => byId.get(dep)?.status === 'succeeded');
  });
}
