/**
 * KeyFactoryPort interface per JOBINN-P4-STORAGE §5.6 and ADR-STO-004.
 * Generates server-side tenant-isolated opaque object keys.
 */

export interface CreatePayloadKeyParams {
  readonly organizationId: string;
  readonly projectId: string;
  readonly jobId: string;
  readonly generation?: number;
}

export interface KeyFactoryPort {
  /**
   * Constructs tenant-scoped key:
   * org/{orgId}/proj/{projectId}/payloads/{jobId}/{generation}
   */
  createPayloadKey(params: CreatePayloadKeyParams): string;

  /**
   * Validates and verifies that the key belongs to the expected tenant.
   */
  isKeyScopedToTenant(key: string, organizationId: string, projectId: string): boolean;
}
