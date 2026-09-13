/**
 * @joborc/domain-schedules — Cron Expression & Timezone Parser
 * Strictly per /docs/04-backend/scheduler/README.md §25 and /docs/02-architecture/07-scheduler.md §5.7
 */

import { InvalidCronExpressionError, InvalidTimezoneError } from './errors.js';

export interface CronFieldMatcher {
  matches(value: number): boolean;
}

class NumberMatcher implements CronFieldMatcher {
  constructor(private value: number) { }
  matches(value: number): boolean {
    return this.value === value;
  }
}

class RangeMatcher implements CronFieldMatcher {
  constructor(private min: number, private max: number) { }
  matches(value: number): boolean {
    return value >= this.min && value <= this.max;
  }
}

class StepMatcher implements CronFieldMatcher {
  constructor(private base: CronFieldMatcher, private step: number, private min: number, private max: number) { }
  matches(value: number): boolean {
    if (!this.base.matches(value)) return false;
    return (value - this.min) % this.step === 0;
  }
}

class AnyMatcher implements CronFieldMatcher {
  matches(_value: number): boolean {
    return true;
  }
}

class CompositeMatcher implements CronFieldMatcher {
  constructor(private matchers: CronFieldMatcher[]) { }
  matches(value: number): boolean {
    return this.matchers.some((m) => m.matches(value));
  }
}

export class CronExpression {
  private readonly minuteMatcher: CronFieldMatcher;
  private readonly hourMatcher: CronFieldMatcher;
  private readonly dayOfMonthMatcher: CronFieldMatcher;
  private readonly monthMatcher: CronFieldMatcher;
  private readonly dayOfWeekMatcher: CronFieldMatcher;

  constructor(
    public readonly expression: string,
    public readonly timezone: string = 'UTC'
  ) {
    CronExpression.validateTimezone(timezone);
    const parts = expression.trim().split(/\s+/);
    if (parts.length !== 5) {
      throw new InvalidCronExpressionError(
        expression,
        `Expected exactly 5 fields (minute, hour, day-of-month, month, day-of-week), got ${parts.length}`
      );
    }

    this.minuteMatcher = CronExpression.parseField(parts[0]!, 0, 59, 'minute', expression);
    this.hourMatcher = CronExpression.parseField(parts[1]!, 0, 23, 'hour', expression);
    this.dayOfMonthMatcher = CronExpression.parseField(parts[2]!, 1, 31, 'day of month', expression);
    this.monthMatcher = CronExpression.parseField(parts[3]!, 1, 12, 'month', expression);
    this.dayOfWeekMatcher = CronExpression.parseDayOfWeekField(parts[4]!, expression);
  }

  static validateTimezone(timezone: string): void {
    if (!timezone || typeof timezone !== 'string') {
      throw new InvalidTimezoneError(timezone);
    }
    try {
      Intl.DateTimeFormat(undefined, { timeZone: timezone });
    } catch {
      throw new InvalidTimezoneError(timezone);
    }
  }

  static parseField(
    fieldStr: string,
    min: number,
    max: number,
    fieldName: string,
    rawExpr: string
  ): CronFieldMatcher {
    if (fieldStr === '*') {
      return new AnyMatcher();
    }

    const commaParts = fieldStr.split(',');
    if (commaParts.length > 1) {
      const matchers = commaParts.map((p) =>
        CronExpression.parseField(p, min, max, fieldName, rawExpr)
      );
      return new CompositeMatcher(matchers);
    }

    if (fieldStr.includes('/')) {
      const [baseStr, stepStr] = fieldStr.split('/');
      if (!stepStr || isNaN(Number(stepStr)) || Number(stepStr) <= 0) {
        throw new InvalidCronExpressionError(rawExpr, `Invalid step value in ${fieldName}: "${fieldStr}"`);
      }
      const step = Number(stepStr);
      const base = baseStr === '*' || baseStr === ''
        ? new RangeMatcher(min, max)
        : CronExpression.parseField(baseStr!, min, max, fieldName, rawExpr);
      return new StepMatcher(base, step, min, max);
    }

    if (fieldStr.includes('-')) {
      const [minStr, maxStr] = fieldStr.split('-');
      const rangeMin = Number(minStr);
      const rangeMax = Number(maxStr);
      if (isNaN(rangeMin) || isNaN(rangeMax) || rangeMin < min || rangeMax > max || rangeMin > rangeMax) {
        throw new InvalidCronExpressionError(rawExpr, `Invalid range in ${fieldName}: "${fieldStr}"`);
      }
      return new RangeMatcher(rangeMin, rangeMax);
    }

    const num = Number(fieldStr);
    if (isNaN(num) || num < min || num > max) {
      throw new InvalidCronExpressionError(rawExpr, `Value out of range for ${fieldName} (${min}-${max}): "${fieldStr}"`);
    }
    return new NumberMatcher(num);
  }

  static parseDayOfWeekField(fieldStr: string, rawExpr: string): CronFieldMatcher {
    // 0 or 7 is Sunday. 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    if (fieldStr === '*') {
      return new AnyMatcher();
    }

    const commaParts = fieldStr.split(',');
    if (commaParts.length > 1) {
      const matchers = commaParts.map((p) =>
        CronExpression.parseDayOfWeekField(p, rawExpr)
      );
      return new CompositeMatcher(matchers);
    }

    if (fieldStr.includes('/')) {
      const [baseStr, stepStr] = fieldStr.split('/');
      if (!stepStr || isNaN(Number(stepStr)) || Number(stepStr) <= 0) {
        throw new InvalidCronExpressionError(rawExpr, `Invalid step value in day of week: "${fieldStr}"`);
      }
      const step = Number(stepStr);
      const base = baseStr === '*' || baseStr === ''
        ? new RangeMatcher(0, 7)
        : CronExpression.parseDayOfWeekField(baseStr!, rawExpr);
      return new StepMatcher(base, step, 0, 7);
    }

    if (fieldStr.includes('-')) {
      const [minStr, maxStr] = fieldStr.split('-');
      const rangeMin = Number(minStr);
      const rangeMax = Number(maxStr);
      if (isNaN(rangeMin) || isNaN(rangeMax) || rangeMin < 0 || rangeMax > 7 || rangeMin > rangeMax) {
        throw new InvalidCronExpressionError(rawExpr, `Invalid range in day of week: "${fieldStr}"`);
      }
      return {
        matches(val: number) {
          const normalized = val === 7 ? 0 : val;
          for (let d = rangeMin; d <= rangeMax; d++) {
            const matchNorm = d === 7 ? 0 : d;
            if (normalized === matchNorm) return true;
          }
          return false;
        }
      };
    }

    const num = Number(fieldStr);
    if (isNaN(num) || num < 0 || num > 7) {
      throw new InvalidCronExpressionError(rawExpr, `Value out of range for day of week (0-7): "${fieldStr}"`);
    }
    const targetNorm = num === 7 ? 0 : num;
    return {
      matches(val: number) {
        const normalized = val === 7 ? 0 : val;
        return normalized === targetNorm;
      }
    };
  }

  /**
   * Evaluates if a given date (in target timezone) matches the cron fields.
   */
  matches(date: Date): boolean {
    const parts = this.getZonedParts(date);
    return (
      this.minuteMatcher.matches(parts.minute) &&
      this.hourMatcher.matches(parts.hour) &&
      this.dayOfMonthMatcher.matches(parts.dayOfMonth) &&
      this.monthMatcher.matches(parts.month) &&
      this.dayOfWeekMatcher.matches(parts.dayOfWeek)
    );
  }

  /**
   * Computes the next occurrence strictly after `after`.
   * Iterates minute by minute up to 5 years (limit 5*366*1440 steps max).
   */
  getNextRun(after: Date): Date {
    // Truncate seconds/millis, advance to next full minute
    const startMs = Math.floor(after.getTime() / 60000) * 60000 + 60000;
    let current = new Date(startMs);
    const maxSteps = 5 * 366 * 1440; // 5 years limit

    for (let step = 0; step < maxSteps; step++) {
      if (this.matches(current)) {
        return current;
      }
      current = new Date(current.getTime() + 60000);
    }

    throw new InvalidCronExpressionError(
      this.expression,
      'Could not find next matching execution time within 5 years'
    );
  }

  /**
   * Computes all missed execution buckets between `since` and `until`.
   */
  getMissedRuns(since: Date, until: Date, maxLimit = 100): Date[] {
    const results: Date[] = [];
    let current = since;

    while (results.length < maxLimit) {
      try {
        const next = this.getNextRun(current);
        if (next.getTime() <= until.getTime()) {
          results.push(next);
          current = next;
        } else {
          break;
        }
      } catch {
        break;
      }
    }

    return results;
  }

  private getZonedParts(date: Date): {
    minute: number;
    hour: number;
    dayOfMonth: number;
    month: number;
    dayOfWeek: number;
  } {
    // Format in IANA timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'narrow',
      hour12: false
    });

    const parts = formatter.formatToParts(date);
    let minute = 0;
    let hour = 0;
    let dayOfMonth = 1;
    let month = 1;

    for (const part of parts) {
      if (part.type === 'minute') minute = parseInt(part.value, 10);
      else if (part.type === 'hour') {
        const h = parseInt(part.value, 10);
        hour = h === 24 ? 0 : h;
      }
      else if (part.type === 'day') dayOfMonth = parseInt(part.value, 10);
      else if (part.type === 'month') month = parseInt(part.value, 10);
    }

    // Get dayOfWeek in timezone: format as numeric weekday
    const dayOfWeekFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timezone,
      weekday: 'short'
    });
    const weekdayShort = dayOfWeekFormatter.format(date);
    const dayOfWeekMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6
    };
    const dayOfWeek = dayOfWeekMap[weekdayShort] ?? 0;

    return { minute, hour, dayOfMonth, month, dayOfWeek };
  }
}
