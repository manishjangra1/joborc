export type ApiKeyStatus = 'active' | 'revoked' | 'expired';

export interface ApiKeyRowVM {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt?: string;
  lastUsedAt?: string;
  revokedAt?: string;
  status: ApiKeyStatus;
}

export interface CreatedApiKeySecretVM {
  id: string;
  name: string;
  prefix: string;
  plaintextSecret: string;
}

export interface ApiKeysListVM {
  keys: ApiKeyRowVM[];
  isLoading: boolean;
  error?: string;
}
