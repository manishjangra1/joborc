import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

/**
 * Realtime payloads are an explicit allowlist of operational scalars.
 * Job bodies, credentials, and nested objects are never forwarded.
 */
const REALTIME_PAYLOAD_KEYS = [
  'jobId',
  'queueId',
  'queueName',
  'jobType',
  'status',
  'name',
  'action',
  'resourceType',
  'resourceId',
  'workflowId',
  'executionId',
  'stepId',
  'ruleId',
  'severity',
  'state',
  'conditionType',
  'reason',
] as const;

export function sanitizePlatformPayload(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of REALTIME_PAYLOAD_KEYS) {
    const value = data[key];
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    }
  }
  return out;
}

export function integrationEventToPlatformEnvelope(event: {
  eventId: string;
  eventType: string;
  organizationId: string;
  projectId?: string | null;
  occurredAt?: Date;
  data: Record<string, unknown>;
}): PlatformEventEnvelope {
  return {
    eventId: event.eventId,
    eventType: event.eventType,
    occurredAt: (event.occurredAt ?? new Date()).toISOString(),
    organizationId: event.organizationId,
    projectId: event.projectId ?? undefined,
    payload: sanitizePlatformPayload(event.data),
    schemaVersion: 1,
  };
}
