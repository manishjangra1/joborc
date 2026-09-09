import { ApiKeyScope, validateApiKeyScopes } from './api-key-scopes.js';

/**
 * ApiKey aggregate
 * Cited from /docs/04-backend/api-keys/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface ApiKeyProps {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: ApiKeyScope[] | null;
  createdAt: Date;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdByUserId: string;
}

export class ApiKey {
  private props: ApiKeyProps;

  constructor(props: ApiKeyProps) {
    this.validatePrefix(props.keyPrefix);
    const scopeVal = validateApiKeyScopes(props.scopes);
    if (!scopeVal.valid) {
      throw new Error(`Invalid API key scope: '${scopeVal.invalidScope}'`);
    }
    this.props = { ...props };
  }

  static create(input: {
    id: string;
    organizationId: string;
    projectId: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes?: ApiKeyScope[] | null;
    expiresAt?: Date | null;
    createdByUserId: string;
    now?: Date;
  }): ApiKey {
    const now = input.now ?? new Date();
    return new ApiKey({
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name.trim(),
      keyPrefix: input.keyPrefix,
      keyHash: input.keyHash,
      scopes: input.scopes ?? null,
      createdAt: now,
      expiresAt: input.expiresAt ?? null,
      lastUsedAt: null,
      revokedAt: null,
      createdByUserId: input.createdByUserId,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get projectId(): string {
    return this.props.projectId;
  }

  get name(): string {
    return this.props.name;
  }

  get keyPrefix(): string {
    return this.props.keyPrefix;
  }

  get keyHash(): string {
    return this.props.keyHash;
  }

  get scopes(): ApiKeyScope[] | null {
    return this.props.scopes;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get expiresAt(): Date | null {
    return this.props.expiresAt;
  }

  get lastUsedAt(): Date | null {
    return this.props.lastUsedAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get createdByUserId(): string {
    return this.props.createdByUserId;
  }

  isValid(now = new Date()): boolean {
    if (this.props.revokedAt !== null) {
      return false;
    }
    if (this.props.expiresAt !== null && this.props.expiresAt.getTime() <= now.getTime()) {
      return false;
    }
    return true;
  }

  revoke(now = new Date()): void {
    if (this.props.revokedAt === null) {
      this.props.revokedAt = now;
    }
  }

  touchLastUsed(now = new Date()): void {
    this.props.lastUsedAt = now;
  }

  private validatePrefix(prefix: string): void {
    if (!prefix || prefix.length < 8 || prefix.length > 64) {
      throw new Error(`Invalid API key prefix: '${prefix}'`);
    }
  }

  toJSON(): ApiKeyProps {
    return { ...this.props };
  }
}
