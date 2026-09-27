export const REALTIME_GAP_EVENT = 'joborc.platform.realtime.gap.v1';

export type RealtimeInvalidation =
  | 'jobs'
  | 'queues'
  | 'workers'
  | 'deadLetter'
  | 'audit'
  | 'team'
  | 'workflows'
  | 'alerts';

/**
 * Decides which queries to refetch from a dashboard SSE message.
 * The stream uses unnamed `message` events; `eventType` on the JSON envelope
 * is the typed discriminator.
 */
export function invalidationsForRealtimeEvent(raw: string): RealtimeInvalidation[] {
  const data = raw.trim();
  if (!data || data === 'heartbeat' || data.startsWith(':')) return [];
  let eventType = '';
  try {
    const parsed = JSON.parse(data) as { eventType?: unknown };
    eventType = typeof parsed.eventType === 'string' ? parsed.eventType : '';
  } catch {
    return ['jobs', 'queues', 'workers', 'deadLetter'];
  }
  if (!eventType) return [];
  if (eventType === REALTIME_GAP_EVENT) {
    return ['jobs', 'queues', 'workers', 'deadLetter', 'audit', 'team', 'workflows', 'alerts'];
  }
  if (eventType.includes('workflow')) return ['workflows'];
  if (eventType.includes('alert')) return ['alerts'];
  if (eventType.includes('queue')) return ['queues'];
  if (eventType.includes('membership') || eventType.includes('invitation') || eventType.includes('audit')) {
    return ['audit', 'team'];
  }
  return ['jobs', 'queues', 'workers', 'deadLetter'];
}
