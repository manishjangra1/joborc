/**
 * @joborc/domain-jobs — Queue Aggregate
 * Strictly per /docs/04-backend/queue-service/README.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { ValidationError } from '../errors/job-errors.js';

export interface QueueProps {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class Queue {
  private props: QueueProps;
  private constructor(props: QueueProps) {
    this.props = { ...props };
  }

  public static create(props: {
    id: string;
    organizationId: string;
    projectId: string;
    name: string;
    description?: string | null;
    concurrencyLimit: number;
    defaultPriority?: number;
    visibilityTimeoutSeconds: number;
    rateLimitPerSecond?: number | null;
    isPaused?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
  }): Queue {
    Queue.validateName(props.name);

    if (props.concurrencyLimit <= 0) {
      throw new ValidationError('concurrencyLimit must be greater than 0');
    }
    if (props.visibilityTimeoutSeconds <= 0) {
      throw new ValidationError('visibilityTimeoutSeconds must be greater than 0');
    }
    if (props.rateLimitPerSecond !== undefined && props.rateLimitPerSecond !== null && props.rateLimitPerSecond <= 0) {
      throw new ValidationError('rateLimitPerSecond must be greater than 0 if specified');
    }

    const now = props.createdAt ?? new Date();
    return new Queue({
      ...props,
      defaultPriority: props.defaultPriority ?? 0,
      description: props.description ?? null,
      isPaused: props.isPaused ?? false,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
      deletedAt: props.deletedAt ?? null,
    });
  }

  public static reconstitute(props: QueueProps): Queue {
    return new Queue({ ...props });
  }

  public static validateName(name: string): void {
    const queueNameRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    if (!name || !queueNameRegex.test(name) || name.length > 128) {
      throw new ValidationError(
        `Queue name '${name}' is invalid. Must match regex ^[a-z0-9]+(-[a-z0-9]+)*$ and be <= 128 characters`,
        'JOBORC-VALIDATION-QUEUE_NAME'
      );
    }
  }

  public update(patch: {
    description?: string | null;
    concurrencyLimit?: number;
    defaultPriority?: number;
    visibilityTimeoutSeconds?: number;
    rateLimitPerSecond?: number | null;
    isPaused?: boolean;
  }, now = new Date()): void {
    if (patch.concurrencyLimit !== undefined && patch.concurrencyLimit <= 0) {
      throw new ValidationError('concurrencyLimit must be greater than 0');
    }
    if (patch.visibilityTimeoutSeconds !== undefined && patch.visibilityTimeoutSeconds <= 0) {
      throw new ValidationError('visibilityTimeoutSeconds must be greater than 0');
    }
    if (patch.rateLimitPerSecond !== undefined && patch.rateLimitPerSecond !== null && patch.rateLimitPerSecond <= 0) {
      throw new ValidationError('rateLimitPerSecond must be greater than 0 if specified');
    }

    if (patch.description !== undefined) this.props.description = patch.description;
    if (patch.concurrencyLimit !== undefined) this.props.concurrencyLimit = patch.concurrencyLimit;
    if (patch.defaultPriority !== undefined) this.props.defaultPriority = patch.defaultPriority;
    if (patch.visibilityTimeoutSeconds !== undefined) this.props.visibilityTimeoutSeconds = patch.visibilityTimeoutSeconds;
    if (patch.rateLimitPerSecond !== undefined) this.props.rateLimitPerSecond = patch.rateLimitPerSecond;
    if (patch.isPaused !== undefined) this.props.isPaused = patch.isPaused;

    this.props.updatedAt = now;
  }

  public pause(now = new Date()): void {
    this.props.isPaused = true;
    this.props.updatedAt = now;
  }

  public resume(now = new Date()): void {
    this.props.isPaused = false;
    this.props.updatedAt = now;
  }

  // Getters
  get id(): string { return this.props.id; }
  get organizationId(): string { return this.props.organizationId; }
  get projectId(): string { return this.props.projectId; }
  get name(): string { return this.props.name; }
  get description(): string | null | undefined { return this.props.description; }
  get concurrencyLimit(): number { return this.props.concurrencyLimit; }
  get defaultPriority(): number { return this.props.defaultPriority; }
  get visibilityTimeoutSeconds(): number { return this.props.visibilityTimeoutSeconds; }
  get rateLimitPerSecond(): number | null | undefined { return this.props.rateLimitPerSecond; }
  get isPaused(): boolean { return this.props.isPaused; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
  get deletedAt(): Date | null | undefined { return this.props.deletedAt; }
}
