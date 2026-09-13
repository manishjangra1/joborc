/**
 * @joborc/domain-schedules — Events
 * Strictly per /docs/04-backend/scheduler/events.md §13, §23
 */

export const SCHEDULE_EVENT_TYPES = {
  SCHEDULE_CREATED: 'joborc.schedules.schedule.created.v1',
  SCHEDULE_UPDATED: 'joborc.schedules.schedule.updated.v1',
  SCHEDULE_PAUSED: 'joborc.schedules.schedule.paused.v1',
  SCHEDULE_RESUMED: 'joborc.schedules.schedule.resumed.v1',
  SCHEDULE_FIRED: 'joborc.schedules.schedule.fired.v1',
  SCHEDULE_CATCH_UP: 'joborc.schedules.schedule.catch_up.v1',
} as const;

export interface ScheduleCreatedEventData {
  scheduleId: string;
  name: string;
  kind: 'cron' | 'one_shot';
  cronExpression?: string;
  timezone: string;
  queue: string;
  jobType: string;
  nextRunAt?: string | null;
}

export interface ScheduleUpdatedEventData {
  scheduleId: string;
  patch: Record<string, unknown>;
  updatedAt: string;
}

export interface SchedulePausedEventData {
  scheduleId: string;
  pausedAt: string;
}

export interface ScheduleResumedEventData {
  scheduleId: string;
  resumedAt: string;
  nextRunAt?: string | null;
}

export interface ScheduleFiredEventData {
  scheduleId: string;
  fireBucket: string;
  jobId?: string | null;
  enqueueResult: 'created' | 'idempotent_hit' | 'failed';
  catchUp: boolean;
  firedAt: string;
}

export interface ScheduleCatchUpEventData {
  scheduleId: string;
  policy: 'skip' | 'fire_once' | 'fire_all_capped';
  plannedBuckets: number;
  enqueued: number;
  skipped: number;
}
