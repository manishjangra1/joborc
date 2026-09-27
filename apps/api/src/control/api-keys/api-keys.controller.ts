import {
  CreateApiKeyCommand,
  RevokeApiKeyCommand,
  RotateApiKeyCommand,
  ListApiKeysQuery,
  GetApiKeyQuery,
  AuthorizePort,
} from '@joborc/application-identity';
import {
  CreateApiKeyDto,
  RotateApiKeyDto,
  ApiKeyMetaDto,
  ApiKeyCreatedResponseDto,
  Principal,
} from '@joborc/contracts-identity';

/**
 * ApiKeysController — Thin controller for machine API key lifecycle.
 * Show-once plaintext return on create/rotate; never on list/get.
 * Cited from /docs/04-backend/api-keys/api.md.
 */
export class ApiKeysController {
  constructor(
    private readonly createKeyCmd: CreateApiKeyCommand,
    private readonly revokeKeyCmd: RevokeApiKeyCommand,
    private readonly rotateKeyCmd: RotateApiKeyCommand,
    private readonly listKeysQuery: ListApiKeysQuery,
    private readonly getKeyQuery: GetApiKeyQuery,
    private readonly authz: AuthorizePort
  ) { }

  async create(
    orgId: string,
    projectId: string,
    body: CreateApiKeyDto,
    principal: Principal
  ): Promise<ApiKeyCreatedResponseDto> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required for API key creation');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    await this.authz.requirePermission(principal, 'keys:manage', { organizationId: orgId, projectId });
    return this.createKeyCmd.execute(orgId, projectId, body, principal.userId);
  }

  async list(orgId: string, projectId: string, principal: Principal): Promise<ApiKeyMetaDto[]> {
    await this.authz.requirePermission(principal, 'keys:manage', { organizationId: orgId, projectId });
    return this.listKeysQuery.execute(orgId, projectId);
  }

  async get(orgId: string, projectId: string, keyId: string, principal: Principal): Promise<ApiKeyMetaDto> {
    await this.authz.requirePermission(principal, 'keys:manage', { organizationId: orgId, projectId });
    return this.getKeyQuery.execute(orgId, projectId, keyId);
  }

  async revoke(orgId: string, projectId: string, keyId: string, principal: Principal): Promise<void> {
    await this.authz.requirePermission(principal, 'keys:manage', { organizationId: orgId, projectId });
    return this.revokeKeyCmd.execute(
      orgId,
      projectId,
      keyId,
      principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined,
    );
  }

  async rotate(
    orgId: string,
    projectId: string,
    keyId: string,
    body: RotateApiKeyDto,
    principal: Principal
  ): Promise<ApiKeyCreatedResponseDto> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required for API key rotation');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    await this.authz.requirePermission(principal, 'keys:manage', { organizationId: orgId, projectId });
    return this.rotateKeyCmd.execute(orgId, projectId, keyId, body, principal.userId);
  }
}
