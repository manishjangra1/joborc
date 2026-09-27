import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

const SECRET_KEY_PATTERN =
  /password|secret|token|api[_-]?key|key_hash|password_hash|credential|authorization/i;

export function sanitizePlatformPayload(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (SECRET_KEY_PATTERN.test(key)) {
      continue;
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = sanitizePlatformPayload(value as Record<string, unknown>);
    } else {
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
