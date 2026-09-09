export interface ApiKeyMetaRecord {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  scopes: string[] | null;
  createdAt: Date;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdByUserId: string;
}

export interface ApiKeyRecord extends ApiKeyMetaRecord {
  keyHash: string;
}

export interface CreateApiKeyInput {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[] | null;
  expiresAt?: Date | null;
  createdByUserId: string;
}

export interface ApiKeyRepository {
  create(input: CreateApiKeyInput): Promise<ApiKeyMetaRecord>;
  getMeta(organizationId: string, projectId: string, keyId: string): Promise<ApiKeyMetaRecord | null>;
  list(organizationId: string, projectId: string): Promise<ApiKeyMetaRecord[]>;
  findActiveByPrefix(keyPrefix: string): Promise<ApiKeyRecord | null>;
  revoke(organizationId: string, projectId: string, keyId: string, at: Date): Promise<void>;
  touchLastUsed(keyId: string, at: Date): Promise<void>;
  revokeAllForProject(organizationId: string, projectId: string, at: Date): Promise<number>;
  revokeAllForOrg(organizationId: string, at: Date): Promise<number>;
}
