/**
 * Event emitter port for Storage integration events.
 */

export interface StorageEventEnvelope<T = unknown> {
  readonly type: string;
  readonly organizationId?: string;
  readonly projectId?: string;
  readonly data: T;
  readonly occurredAt?: Date;
}

export interface StorageEventEmitterPort {
  emit<T>(event: StorageEventEnvelope<T>): Promise<void>;
}

export class InMemoryStorageEventEmitter implements StorageEventEmitterPort {
  readonly emitted: StorageEventEnvelope[] = [];

  async emit<T>(event: StorageEventEnvelope<T>): Promise<void> {
    this.emitted.push({
      ...event,
      occurredAt: event.occurredAt ?? new Date(),
    });
  }

  clear(): void {
    this.emitted.length = 0;
  }
}
