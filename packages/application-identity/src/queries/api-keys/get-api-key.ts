import { ApiKeyRepository } from '../../ports/index.js';
import { ApiKeyMetaDto } from '@joborc/contracts-identity';

export class GetApiKeyQuery {
  constructor(private readonly apiKeyRepo: ApiKeyRepository) { }

  async execute(organizationId: string, projectId: string, apiKeyId: string): Promise<ApiKeyMetaDto> {
    const key = await this.apiKeyRepo.getMeta(organizationId, projectId, apiKeyId);
    if (!key) {
      const err = new Error(`API key not found: ${apiKeyId}`);
      (err as unknown as { code: string }).code = 'JOBORC-KEYS-NOT-FOUND';
      throw err;
    }

    return {
      id: key.id,
      organizationId: key.organizationId,
      projectId: key.projectId,
      name: key.name,
      keyPrefix: key.keyPrefix,
      scopes: key.scopes,
      createdAt: key.createdAt.toISOString(),
      expiresAt: key.expiresAt?.toISOString() ?? null,
      lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
      revokedAt: key.revokedAt?.toISOString() ?? null,
      createdByUserId: key.createdByUserId,
    };
  }
}
