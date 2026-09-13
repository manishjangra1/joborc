import {
  type StorageAdminUseCases,
  type OrphanGcUseCase,
} from '@joborc/application-storage';
import {
  type OrphanCandidateDto,
  type OrphanSweepRequestDto,
  type OrphanSweepResponseDto,
  type BlobObjectMetadataDto,
} from '@joborc/contracts-storage';

export interface OperatorContext {
  readonly organizationId: string;
  readonly projectId: string;
  readonly isOperator?: boolean;
}

/**
 * Thin HTTP Controller for internal storage operations per JOBORC-P4-STORAGE-API.
 * Zero business rules in controller (INV-04) — performs DTO mapping and calls application use-cases.
 */
export class StorageAdminController {
  constructor(
    private readonly adminUseCases: StorageAdminUseCases,
    private readonly orphanGcUseCase: OrphanGcUseCase,
  ) { }

  /**
   * GET /v1/internal/storage/orphans
   */
  async listOrphans(query: Record<string, string | undefined>): Promise<readonly OrphanCandidateDto[]> {
    const limit = query['limit'] ? Number.parseInt(query['limit'], 10) : 50;
    const olderThan = query['older_than'] ? new Date(query['older_than']) : new Date();

    return this.adminUseCases.listOrphanCandidates(olderThan, Number.isNaN(limit) ? 50 : limit);
  }

  /**
   * POST /v1/internal/storage/orphans/sweep
   */
  async sweepOrphans(body?: OrphanSweepRequestDto): Promise<OrphanSweepResponseDto> {
    const limit = body?.limit ?? 100;
    const dryRun = body?.dry_run ?? false;

    const result = await this.orphanGcUseCase.sweep({
      limit,
      dryRun,
    });

    return {
      batch_id: result.batchId,
      evaluated_count: result.evaluatedCount,
      deleted_count: result.deletedCount,
      dry_run: result.dryRun,
    };
  }

  /**
   * GET /v1/internal/storage/objects/{key}
   */
  async getObjectMetadata(key: string, context: OperatorContext): Promise<BlobObjectMetadataDto> {
    return this.adminUseCases.getObjectMetadata(
      key,
      context.organizationId,
      context.projectId,
    );
  }

  /**
   * DELETE /v1/internal/storage/objects/{key}
   */
  async operatorDeleteObject(key: string, context: OperatorContext): Promise<void> {
    await this.adminUseCases.operatorDeleteObject(
      key,
      context.organizationId,
      context.projectId,
    );
  }
}
