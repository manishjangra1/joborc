import { generateUuidV7 } from '@joborc/domain-identity';
import { ApiKeyRepository, ApiKeyCache, OutboxPort, Clock } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class RevokeApiKeyCommand {
  constructor(
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly apiKeyCache: ApiKeyCache,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(
    organizationId: string,
    projectId: string,
    apiKeyId: string,
    actorUserId?: string,
  ): Promise<void> {
    const meta = await this.apiKeyRepo.getMeta(organizationId, projectId, apiKeyId);
    if (!meta) {
      const err = new Error(`API key not found: ${apiKeyId}`);
      (err as unknown as { code: string }).code = 'JOBORC-KEYS-NOT-FOUND';
      throw err;
    }

    const now = this.clock.now();
    await this.apiKeyRepo.revoke(organizationId, projectId, apiKeyId, now);

    // Prompt cache invalidation (KEY-G4)
    await this.apiKeyCache.delete(meta.keyPrefix);
    await this.apiKeyCache.delete(meta.id);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.API_KEY_REVOKED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: now.toISOString(),
      subject: apiKeyId,
      datacontenttype: 'application/json',
      data: {
        apiKeyId,
        organizationId,
        projectId,
        ...(actorUserId ? { actorUserId } : {}),
      },
      joborc: { organizationId, projectId },
    });
  }
}
