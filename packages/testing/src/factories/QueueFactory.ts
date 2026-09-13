/**
 * QueueFactory — tenant-safe factory for Queue aggregates
 * Strictly per /docs/09-testing/02-unit-testing.md and PC-07
 */

import { Queue, QueueProps } from '@joborc/domain-jobs';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface QueueBuildOverrides {
  id?: string;
  organizationId?: string;
  projectId?: string;
  name?: string;
  description?: string | null;
  concurrencyLimit?: number;
  defaultPriority?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  isPaused?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export class QueueFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid Queue aggregate with synthetic safe defaults
   */
  public static create(overrides: QueueBuildOverrides = {}): Queue {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const organizationId = overrides.organizationId ?? this.idGen.nextUuidv7();
    const projectId = overrides.projectId ?? this.idGen.nextUuidv7();
    const name = overrides.name ?? `queue-${id.slice(-6)}`;
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');

    return Queue.create({
      id,
      organizationId,
      projectId,
      name,
      description: overrides.description ?? 'Test Synthetic Queue',
      concurrencyLimit: overrides.concurrencyLimit ?? 10,
      defaultPriority: overrides.defaultPriority ?? 0,
      visibilityTimeoutSeconds: overrides.visibilityTimeoutSeconds ?? 30,
      rateLimitPerSecond: overrides.rateLimitPerSecond ?? null,
      isPaused: overrides.isPaused ?? false,
      createdAt: now,
      updatedAt: overrides.updatedAt ?? now,
      deletedAt: overrides.deletedAt ?? null,
    });
  }

  /**
   * Build plain DTO/Props
   */
  public static createProps(overrides: QueueBuildOverrides = {}): QueueProps {
    const queue = this.create(overrides);
    return {
      id: queue.id,
      organizationId: queue.organizationId,
      projectId: queue.projectId,
      name: queue.name,
      description: queue.description ?? null,
      concurrencyLimit: queue.concurrencyLimit,
      defaultPriority: queue.defaultPriority,
      visibilityTimeoutSeconds: queue.visibilityTimeoutSeconds,
      rateLimitPerSecond: queue.rateLimitPerSecond ?? null,
      isPaused: queue.isPaused,
      createdAt: queue.createdAt,
      updatedAt: queue.updatedAt,
      deletedAt: queue.deletedAt ?? null,
    };
  }
}
