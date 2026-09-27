/**
 * Alert rule conditions backed by real JobOrc metrics/usage data.
 * No arbitrary expressions or SQL.
 */

export const ALERT_CONDITION_TYPES = [
  'job_failures',
  'job_executions',
  'dlq_depth',
] as const;
export type AlertConditionType = (typeof ALERT_CONDITION_TYPES)[number];

export const ALERT_SEVERITIES = ['info', 'warning', 'critical'] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

/** Persisted states. `ok` is the historical alias for `normal`. */
export const ALERT_STATES = ['ok', 'normal', 'pending', 'firing', 'resolved', 'silenced'] as const;
export type AlertState = (typeof ALERT_STATES)[number];

export function isAlertConditionType(value: string): value is AlertConditionType {
  return (ALERT_CONDITION_TYPES as readonly string[]).includes(value);
}

export function isAlertSeverity(value: string): value is AlertSeverity {
  return (ALERT_SEVERITIES as readonly string[]).includes(value);
}

export function normalizeAlertState(state: string): AlertState {
  if (state === 'ok') return 'normal';
  if ((ALERT_STATES as readonly string[]).includes(state)) return state as AlertState;
  return 'normal';
}

export function assertAlertTransition(fromRaw: string, to: AlertState): void {
  const from = normalizeAlertState(fromRaw);
  const allowed: Record<AlertState, readonly AlertState[]> = {
    ok: ['pending', 'firing', 'silenced'],
    normal: ['pending', 'firing', 'silenced'],
    pending: ['firing', 'resolved', 'normal', 'silenced'],
    firing: ['resolved', 'silenced', 'pending'],
    resolved: ['pending', 'firing', 'normal', 'silenced'],
    silenced: ['normal', 'pending', 'firing'],
  };
  if (!allowed[from].includes(to) && from !== to) {
    const err = new Error(`Invalid alert state transition ${from} → ${to}`);
    (err as unknown as { code: string }).code = 'JOBORC-ALERT-INVALID-TRANSITION';
    throw err;
  }
}

export function parseNotificationChannels(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim())
    .slice(0, 20);
}
