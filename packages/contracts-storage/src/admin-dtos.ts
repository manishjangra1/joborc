/**
 * Admin HTTP DTOs for Storage per JOBINN-P4-STORAGE-API.
 */

export interface OrphanCandidateDto {
  readonly key: string;
  readonly organization_id: string;
  readonly project_id: string;
  readonly job_id: string | null;
  readonly hash: string;
  readonly size: number;
  readonly created_at: string;
  readonly linked_at: string | null;
}

export interface OrphanSweepRequestDto {
  readonly limit?: number;
  readonly dry_run?: boolean;
}

export interface OrphanSweepResponseDto {
  readonly batch_id: string;
  readonly evaluated_count: number;
  readonly deleted_count: number;
  readonly dry_run: boolean;
}

export interface BlobObjectMetadataDto {
  readonly key: string;
  readonly size: number;
  readonly hash?: string;
  readonly created_at?: string;
  readonly content_type?: string;
}
