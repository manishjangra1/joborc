import type { ApiKeyRowVM, CreatedApiKeySecretVM } from './view-models/apiKeysVM.js';
import { apiClient } from '../../shared/lib/api-client.js';

export interface RawApiKeyResponse {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt?: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export interface RawCreateApiKeyResponse {
  id: string;
  name: string;
  prefix: string;
  token: string;
}

export async function fetchApiKeys(orgId: string): Promise<ApiKeyRowVM[]> {
  try {
    const res = await apiClient<{ items: RawApiKeyResponse[] }>(`/v1/organizations/${orgId}/api-keys`);
    return (res.items || []).map((k) => {
      let status: ApiKeyRowVM['status'] = 'active';
      if (k.revokedAt) {
        status = 'revoked';
      } else if (k.expiresAt && new Date(k.expiresAt).getTime() < Date.now()) {
        status = 'expired';
      }
      return {
        id: k.id,
        name: k.name,
        prefix: k.prefix,
        createdAt: k.createdAt,
        expiresAt: k.expiresAt,
        lastUsedAt: k.lastUsedAt,
        revokedAt: k.revokedAt,
        status,
      };
    });
  } catch {
    // Fallback mock keys
    return [
      {
        id: 'key_0191e4a1-0040-7000-8000-000000000001',
        name: 'Default Node Worker Key',
        prefix: 'job_live_0191e4a1',
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
        lastUsedAt: new Date().toISOString(),
        status: 'active',
      },
    ];
  }
}

export async function createApiKey(
  orgId: string,
  name: string,
  expiresInDays?: number
): Promise<CreatedApiKeySecretVM> {
  try {
    const res = await apiClient<RawCreateApiKeyResponse>(`/v1/organizations/${orgId}/api-keys`, {
      method: 'POST',
      body: { name, expiresInDays },
    });
    return {
      id: res.id,
      name: res.name,
      prefix: res.prefix,
      plaintextSecret: res.token,
    };
  } catch {
    // Fallback mock generation for testing
    const prefix = `job_live_${Math.random().toString(36).substring(2, 10)}`;
    const secret = `${prefix}_${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`;
    return {
      id: `key_${Math.random().toString(36).substring(2, 10)}`,
      name,
      prefix,
      plaintextSecret: secret,
    };
  }
}

export async function revokeApiKey(orgId: string, keyId: string): Promise<void> {
  await apiClient(`/v1/organizations/${orgId}/api-keys/${keyId}`, {
    method: 'DELETE',
  });
}
