/**
 * ApiKeyFactory — tenant-safe factory for ApiKey aggregates
 * Strictly per /docs/09-testing/02-unit-testing.md and PC-07
 */

import { ApiKey, ApiKeyProps, ApiKeyScope } from '@joborc/domain-identity';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';
import { createHash } from 'node:crypto';

export interface ApiKeyBuildOverrides {
  id?: string;
  organizationId?: string;
  projectId?: string;
  name?: string;
  keyPrefix?: string;
  rawKey?: string;
  keyHash?: string;
  scopes?: ApiKeyScope[] | null;
  expiresAt?: Date | null;
  createdByUserId?: string;
  createdAt?: Date;
}

export class ApiKeyFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid ApiKey aggregate with synthetic safe defaults
   */
  public static create(overrides: ApiKeyBuildOverrides = {}): ApiKey {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const organizationId = overrides.organizationId ?? this.idGen.nextUuidv7();
    const projectId = overrides.projectId ?? this.idGen.nextUuidv7();
    const keyPrefix = overrides.keyPrefix ?? `jb_live_${id.slice(0, 8)}`;
    const rawSecret = overrides.rawKey ?? `test_secret_${id}`;
    const keyHash = overrides.keyHash ?? createHash('sha256').update(`${keyPrefix}.${rawSecret}`).digest('hex');
    const createdByUserId = overrides.createdByUserId ?? this.idGen.nextUuidv7();
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');

    const props: ApiKeyProps = {
      id,
      organizationId,
      projectId,
      name: overrides.name ?? `Test API Key ${id.slice(-6)}`,
      keyPrefix,
      keyHash,
      scopes: overrides.scopes ?? ['jobs:enqueue', 'jobs:read'],
      createdAt: now,
      expiresAt: overrides.expiresAt ?? null,
      lastUsedAt: null,
      revokedAt: null,
      createdByUserId,
    };

    return new ApiKey(props);
  }

  /**
   * Build plain DTO/Props
   */
  public static createProps(overrides: ApiKeyBuildOverrides = {}): ApiKeyProps {
    return this.create(overrides).toJSON();
  }
}
