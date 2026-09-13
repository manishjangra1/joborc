import { ApiKeyRepository } from '../../ports/index.js';
import { ApiKeyMetaDto } from '@joborc/contracts-identity';

export class ListApiKeysQuery {
  constructor(private readonly apiKeyRepo: ApiKeyRepository) { }

  async execute(organizationId: string, projectId: string): Promise<ApiKeyMetaDto[]> {
    const keys = await this.apiKeyRepo.list(organizationId, projectId);
    return keys.map((k) => ({
      id: k.id,
      organizationId: k.organizationId,
      projectId: k.projectId,
      name: k.name,
      keyPrefix: k.keyPrefix,
      scopes: k.scopes,
      createdAt: k.createdAt.toISOString(),
      expiresAt: k.expiresAt?.toISOString() ?? null,
      lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
      revokedAt: k.revokedAt?.toISOString() ?? null,
      createdByUserId: k.createdByUserId,
    }));
  }
}
