import { generateUuidV7, ApiKeyScope, validateApiKeyScopes } from '@joborc/domain-identity';
import {
  ApiKeyRepository,
  ApiKeyHasher,
  OutboxPort,
  Clock,
  ProjectRepository,
} from '../../ports/index.js';
import {
  CreateApiKeyDto,
  ApiKeyCreatedResponseDto,
  IDENTITY_EVENT_TYPES,
} from '@joborc/contracts-identity';
import { randomBytes } from 'node:crypto';

export class CreateApiKeyCommand {
  constructor(
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly projectRepo: ProjectRepository,
    private readonly apiKeyHasher: ApiKeyHasher,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(
    organizationId: string,
    projectId: string,
    dto: CreateApiKeyDto,
    createdByUserId: string
  ): Promise<ApiKeyCreatedResponseDto> {
    const project = await this.projectRepo.getActive(organizationId, projectId);
    if (!project) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-PROJECT-NOT-FOUND';
      throw err;
    }

    if (dto.scopes) {
      const val = validateApiKeyScopes(dto.scopes);
      if (!val.valid) {
        const err = new Error(`Invalid API key scope: '${val.invalidScope}'`);
        (err as unknown as { code: string }).code = 'JOBORC-KEYS-INVALID-SCOPE';
        throw err;
      }
    }

    const env = dto.env ?? 'live';
    const publicPrefix = randomBytes(8).toString('hex'); // 16 hex chars
    const secretPart = randomBytes(24).toString('base64url'); // ~32 chars
    const keyPrefix = `jk_${env}_${publicPrefix}`;
    const plaintextKey = `${keyPrefix}_${secretPart}`;

    const keyHash = await this.apiKeyHasher.hash(secretPart);
    const keyId = generateUuidV7();
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;

    const meta = await this.apiKeyRepo.create({
      id: keyId,
      organizationId,
      projectId,
      name: dto.name.trim(),
      keyPrefix,
      keyHash,
      scopes: (dto.scopes as ApiKeyScope[]) ?? null,
      expiresAt,
      createdByUserId,
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.API_KEY_CREATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: keyId,
      datacontenttype: 'application/json',
      data: {
        apiKeyId: keyId,
        organizationId,
        projectId,
        keyPrefix,
        scopes: meta.scopes,
        actorUserId: createdByUserId,
      },
      joborc: { organizationId, projectId },
    });

    return {
      meta: {
        id: meta.id,
        organizationId: meta.organizationId,
        projectId: meta.projectId,
        name: meta.name,
        keyPrefix: meta.keyPrefix,
        scopes: meta.scopes,
        createdAt: meta.createdAt.toISOString(),
        expiresAt: meta.expiresAt?.toISOString() ?? null,
        lastUsedAt: meta.lastUsedAt?.toISOString() ?? null,
        revokedAt: meta.revokedAt?.toISOString() ?? null,
        createdByUserId: meta.createdByUserId,
      },
      plaintextKey,
    };
  }
}
