import { InvalidBlobKeyError } from '../errors/storage-errors.js';

/**
 * Value object representing a server-constructed tenant-scoped opaque object key.
 * Schema: org/{organizationId}/proj/{projectId}/payloads/{jobId}/{generation}
 */
export class TenantObjectKey {
  readonly organizationId: string;
  readonly projectId: string;
  readonly jobId: string;
  readonly generation: number;
  readonly rawKey: string;

  private constructor(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
    generation: number;
    rawKey: string;
  }) {
    this.organizationId = params.organizationId;
    this.projectId = params.projectId;
    this.jobId = params.jobId;
    this.generation = params.generation;
    this.rawKey = params.rawKey;
  }

  static create(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
    generation?: number;
  }): TenantObjectKey {
    const orgId = params.organizationId.trim();
    const projId = params.projectId.trim();
    const jobId = params.jobId.trim();
    const generation = params.generation ?? 0;

    if (!orgId || !projId || !jobId) {
      throw new InvalidBlobKeyError(
        `org/${orgId}/proj/${projId}/payloads/${jobId}/${generation}`,
        'organizationId, projectId, and jobId must be non-empty strings',
      );
    }

    if (generation < 0 || !Number.isInteger(generation)) {
      throw new InvalidBlobKeyError(
        `org/${orgId}/proj/${projId}/payloads/${jobId}/${generation}`,
        'generation must be a non-negative integer',
      );
    }

    const rawKey = `org/${orgId}/proj/${projId}/payloads/${jobId}/${generation}`;
    return new TenantObjectKey({
      organizationId: orgId,
      projectId: projId,
      jobId,
      generation,
      rawKey,
    });
  }

  static parse(key: string): TenantObjectKey {
    const trimmed = key.trim();
    const parts = trimmed.split('/');
    // Expected: ["org", "<orgId>", "proj", "<projId>", "payloads", "<jobId>", "<generation>"]
    if (parts.length !== 7 || parts[0] !== 'org' || parts[2] !== 'proj' || parts[4] !== 'payloads') {
      throw new InvalidBlobKeyError(trimmed, 'Key does not match standard tenant key pattern org/{orgId}/proj/{projId}/payloads/{jobId}/{generation}');
    }

    const organizationId = parts[1]!;
    const projectId = parts[3]!;
    const jobId = parts[5]!;
    const generation = Number.parseInt(parts[6]!, 10);

    if (Number.isNaN(generation) || generation < 0) {
      throw new InvalidBlobKeyError(trimmed, 'Generation component must be a valid non-negative integer');
    }

    return new TenantObjectKey({
      organizationId,
      projectId,
      jobId,
      generation,
      rawKey: trimmed,
    });
  }

  matchesTenant(organizationId: string, projectId: string): boolean {
    return this.organizationId === organizationId && this.projectId === projectId;
  }

  toString(): string {
    return this.rawKey;
  }
}
