/**
 * Storage Integration Events per JOBINN-P4-STORAGE-EVENTS.
 * Normative naming: jobinn.storage.<entity>.<event>.vN.
 * Note: Payload bodies are NEVER placed on the event bus (SE-R02).
 */

export interface StorageBlobStoredEventV1 {
  readonly organization_id: string;
  readonly job_id: string;
  readonly blob_key_id: string;
  readonly size: number;
  readonly hash: string;
}

export interface StorageBlobDeletedEventV1 {
  readonly blob_key_id: string;
  readonly reason: 'retention' | 'orphan' | 'operator';
}

export interface StorageOrphanSweepCompletedEventV1 {
  readonly deleted_count: number;
  readonly batch_id: string;
}

export interface StorageBlobMissingEventV1 {
  readonly job_id: string;
  readonly blob_key_id: string;
}

export const STORAGE_EVENT_TYPES = {
  BLOB_STORED_V1: 'jobinn.storage.blob.stored.v1',
  BLOB_DELETED_V1: 'jobinn.storage.blob.deleted.v1',
  ORPHAN_SWEEP_COMPLETED_V1: 'jobinn.storage.orphan_sweep.completed.v1',
  BLOB_MISSING_V1: 'jobinn.storage.blob.missing.v1',
} as const;
