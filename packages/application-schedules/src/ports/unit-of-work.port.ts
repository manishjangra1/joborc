/**
 * @joborc/application-schedules — Unit of Work Port
 */

export interface UnitOfWork {
  readonly transactionId: string;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

export interface UnitOfWorkFactory {
  create(): Promise<UnitOfWork>;
}
