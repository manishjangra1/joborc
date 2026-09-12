export interface ApiKeyRow {
  id: string;
  organizationId?: string;
  projectId?: string;
  name: string;
  keyPrefix?: string;
  prefix?: string;
  createdAt?: string;
  lastUsedAt?: string | null;
  scopes?: string[] | null;
  revokedAt?: string | null;
  createdByUserId?: string;
  expiresAt?: string | null;
}

export type ApiKeyEnvironment = 'live' | 'test';

export interface ApiKeyScopeDef {
  id: string;
  label: string;
  description: string;
  category: 'Jobs' | 'Queues' | 'Workers' | 'Schedules';
}

export interface ScopeCategoryGroup {
  category: 'Jobs' | 'Queues' | 'Workers' | 'Schedules';
  description: string;
  scopes: ApiKeyScopeDef[];
}

export interface CreateApiKeyFormState {
  name: string;
  env: ApiKeyEnvironment;
  scopes: string[];
}
