/**
 * @joborc/contracts-platform — cross-cutting platform integration events.
 *
 * Payload conventions: never include secrets (passwords, API keys, tokens, raw credentials,
 * webhook signing secrets, session material, or encryption keys). Prefer opaque IDs and hashes.
 */

export const PLATFORM_EVENT_TYPES = {
  JOB_LIFECYCLE: 'joborc.platform.job.lifecycle.v1',
  QUEUE_LIFECYCLE: 'joborc.platform.queue.lifecycle.v1',
  AUDIT_RECORDED: 'joborc.platform.audit.recorded.v1',
  WORKFLOW_LIFECYCLE: 'joborc.platform.workflow.lifecycle.v1',
  ALERT_LIFECYCLE: 'joborc.platform.alert.lifecycle.v1',
  /** Tells the dashboard to refetch; the stream dropped or cannot replay events. */
  REALTIME_GAP: 'joborc.platform.realtime.gap.v1',
} as const;

export type PlatformEventType =
  (typeof PLATFORM_EVENT_TYPES)[keyof typeof PLATFORM_EVENT_TYPES];

export interface PlatformEventEnvelope {
  eventId: string;
  eventType: string;
  occurredAt: string;
  organizationId: string;
  projectId?: string;
  actor?: { type: string; id: string };
  correlationId?: string;
  causationId?: string;
  resource?: { type: string; id: string };
  payload: Record<string, unknown>;
  schemaVersion: number;
}
