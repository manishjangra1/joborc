/**
 * @joborc/application-schedules — Clock Port
 * Strictly per /docs/04-backend/scheduler/README.md §11
 */

export interface ClockPort {
  now(): Date;
}

export class SystemClock implements ClockPort {
  now(): Date {
    return new Date();
  }
}

export class FakeClock implements ClockPort {
  private currentTime: Date;

  constructor(initialTime?: Date | string | number) {
    this.currentTime = initialTime ? new Date(initialTime) : new Date('2026-09-10T00:00:00.000Z');
  }

  now(): Date {
    return new Date(this.currentTime.getTime());
  }

  advance(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }

  advanceTo(date: Date | string | number): void {
    this.currentTime = new Date(date);
  }

  setTime(date: Date | string | number): void {
    this.currentTime = new Date(date);
  }
}
