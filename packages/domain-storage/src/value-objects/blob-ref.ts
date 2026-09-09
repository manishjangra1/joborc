import { TenantObjectKey } from './tenant-object-key.js';

/**
 * Value object representing an externalized blob reference (stored on the job row in Postgres).
 */
export interface BlobRefProps {
  readonly key: TenantObjectKey | string;
  readonly hash: string;
  readonly size: number;
  readonly contentType?: string;
  readonly createdAt?: Date;
}

export class BlobRef {
  readonly key: string;
  readonly hash: string;
  readonly size: number;
  readonly contentType?: string;
  readonly createdAt: Date;

  constructor(props: BlobRefProps) {
    this.key = typeof props.key === 'string' ? props.key : props.key.rawKey;
    this.hash = props.hash;
    this.size = props.size;
    this.contentType = props.contentType;
    this.createdAt = props.createdAt ?? new Date();
  }

  toObjectKey(): TenantObjectKey {
    return TenantObjectKey.parse(this.key);
  }

  toJSON(): Record<string, unknown> {
    return {
      key: this.key,
      hash: this.hash,
      size: this.size,
      contentType: this.contentType,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
