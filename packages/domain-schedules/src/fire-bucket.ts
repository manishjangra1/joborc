/**
 * @joborc/domain-schedules — Fire Bucket & Idempotency Key
 * Strictly per /docs/04-backend/scheduler/README.md §5.4 and /docs/03-database/05-schedules-workflows-schema.md §10.3
 */

export function toFireBucket(nominalUtc: Date): string {
  // Truncate to second in UTC ISO 8601 format: YYYY-MM-DDTHH:mm:ssZ
  const iso = nominalUtc.toISOString();
  return iso.replace(/\.\d{3}Z$/, 'Z');
}

export function buildScheduleFireIdempotencyKey(scheduleId: string, fireBucket: string): string {
  return `sched:${scheduleId}:fire:${fireBucket}`;
}
