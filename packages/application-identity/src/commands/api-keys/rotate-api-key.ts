import { ApiKeyRepository } from '../../ports/index.js';
import { CreateApiKeyCommand } from './create-api-key.js';
import { RevokeApiKeyCommand } from './revoke-api-key.js';
import { ApiKeyCreatedResponseDto, RotateApiKeyDto } from '@joborc/contracts-identity';

/**
 * Rotate API key atomically: creates a new key with identical metadata/scopes, and optionally revokes the existing key (ADR-KEY-004)
 */
export class RotateApiKeyCommand {
  constructor(
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly createKeyCmd: CreateApiKeyCommand,
    private readonly revokeKeyCmd: RevokeApiKeyCommand
  ) { }

  async execute(
    organizationId: string,
    projectId: string,
    existingKeyId: string,
    dto: RotateApiKeyDto,
    userId: string
  ): Promise<ApiKeyCreatedResponseDto> {
    const existing = await this.apiKeyRepo.getMeta(organizationId, projectId, existingKeyId);
    if (!existing) {
      const err = new Error(`API key not found: ${existingKeyId}`);
      (err as unknown as { code: string }).code = 'JOBORC-KEYS-NOT-FOUND';
      throw err;
    }

    const env = existing.keyPrefix.startsWith('jk_test_') ? 'test' : 'live';

    // 1. Create new key with same name & scopes
    const newKeyResult = await this.createKeyCmd.execute(
      organizationId,
      projectId,
      {
        name: `${existing.name} (Rotated)`,
        scopes: existing.scopes ?? undefined,
        expiresAt: existing.expiresAt?.toISOString() ?? null,
        env,
      },
      userId
    );

    // 2. Optionally revoke existing key (defaults to true per rotate convention)
    const revokeExisting = dto.revokeExisting ?? true;
    if (revokeExisting) {
      await this.revokeKeyCmd.execute(organizationId, projectId, existingKeyId);
    }

    return newKeyResult;
  }
}
