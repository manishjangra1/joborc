/**
 * @joborc/domain-schedules — Domain Errors
 * Strictly per /docs/01-engineering/06-error-handling-standards.md and /docs/04-backend/scheduler/api.md §12
 */

export class ScheduleDomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details: Record<string, unknown> = {}
  ) {
    super(message);
    this.name = 'ScheduleDomainError';
  }
}

export class InvalidCronExpressionError extends ScheduleDomainError {
  constructor(expression: string, reason?: string) {
    super(
      'JOBORC-VALIDATION-CRON',
      `Invalid cron expression "${expression}"${reason ? `: ${reason}` : ''}`,
      { expression, reason }
    );
    this.name = 'InvalidCronExpressionError';
  }
}

export class InvalidTimezoneError extends ScheduleDomainError {
  constructor(timezone: string) {
    super(
      'JOBORC-VALIDATION-TIMEZONE',
      `Invalid or unsupported IANA timezone "${timezone}"`,
      { timezone }
    );
    this.name = 'InvalidTimezoneError';
  }
}

export class ScheduleValidationError extends ScheduleDomainError {
  constructor(message: string, details: Record<string, unknown> = {}) {
    super('JOBORC-VALIDATION-FAILED', message, details);
    this.name = 'ScheduleValidationError';
  }
}

export class ScheduleNotFoundError extends ScheduleDomainError {
  constructor(scheduleId: string) {
    super('JOBORC-NOT_FOUND-SCHEDULE', `Schedule "${scheduleId}" not found`, { scheduleId });
    this.name = 'ScheduleNotFoundError';
  }
}

export class ScheduleConflictError extends ScheduleDomainError {
  constructor(message: string, details: Record<string, unknown> = {}) {
    super('JOBORC-CONFLICT-NAME', message, details);
    this.name = 'ScheduleConflictError';
  }
}

export class ScheduleStateError extends ScheduleDomainError {
  constructor(message: string, details: Record<string, unknown> = {}) {
    super('JOBORC-CONFLICT-STATE', message, details);
    this.name = 'ScheduleStateError';
  }
}
