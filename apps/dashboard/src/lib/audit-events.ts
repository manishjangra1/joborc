export interface AuditEventView {
  id: string;
  action: string;
  actorId: string;
  occurredAt: string;
  eventType: string;
  organizationId: string;
  result: string;
}

export interface AuditListView {
  events: AuditEventView[];
  nextCursor: string | null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** Maps the audit list contract `{ events, nextCursor }` without using generic asList(). */
export function mapAuditEvents(raw: unknown): AuditListView {
  const root = asRecord(raw);
  const eventsRaw = Array.isArray(root.events) ? root.events : [];
  const nextCursor =
    typeof root.nextCursor === 'string' && root.nextCursor.length > 0 ? root.nextCursor : null;
  return {
    events: eventsRaw.map((item) => {
      const event = asRecord(item);
      return {
        id: String(event.id ?? ''),
        action: String(event.action ?? event.type ?? ''),
        actorId: String(event.actorId ?? event.userId ?? ''),
        occurredAt: String(event.occurredAt ?? event.createdAt ?? ''),
        eventType: String(event.eventType ?? ''),
        organizationId: String(event.organizationId ?? ''),
        result: String(event.result ?? 'success'),
      };
    }),
    nextCursor,
  };
}
