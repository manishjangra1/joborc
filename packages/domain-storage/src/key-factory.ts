import { type KeyFactoryPort, type CreatePayloadKeyParams } from './ports/key-factory.port.js';
import { TenantObjectKey } from './value-objects/tenant-object-key.js';

/**
 * Standard implementation of KeyFactoryPort.
 */
export class StandardKeyFactory implements KeyFactoryPort {
  createPayloadKey(params: CreatePayloadKeyParams): string {
    const key = TenantObjectKey.create({
      organizationId: params.organizationId,
      projectId: params.projectId,
      jobId: params.jobId,
      generation: params.generation ?? 0,
    });
    return key.rawKey;
  }

  isKeyScopedToTenant(key: string, organizationId: string, projectId: string): boolean {
    try {
      const parsed = TenantObjectKey.parse(key);
      return parsed.matchesTenant(organizationId, projectId);
    } catch {
      return false;
    }
  }
}
