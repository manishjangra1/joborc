import {
  type PayloadRouterPort,
  type RouteDecision,
  type StorageConfigPort,
  type KeyFactoryPort,
  PayloadBytes,
  PayloadTooLargeError,
  BlobRef,
} from '@joborc/domain-storage';
import { type PutExternalizedUseCase } from '../use-cases/put-externalized.use-case.js';

export interface RouteAndPersistParams {
  readonly organizationId: string;
  readonly projectId: string;
  readonly jobId: string;
  readonly payload: unknown;
  readonly generation?: number;
  readonly contentType?: string;
}

export interface RouteAndPersistResult {
  readonly storage: 'inline' | 'object';
  readonly inlineText?: string;
  readonly inlineBytes?: Uint8Array;
  readonly ref?: BlobRef;
  readonly hash: string;
  readonly size: number;
}

/**
 * Single decision point service for routing payloads between inline Postgres and object store
 * per JOBORC-P4-STORAGE §12.2 and JOBORC-P2-12.
 */
export class PayloadRouterService implements PayloadRouterPort {
  constructor(
    private readonly config: StorageConfigPort,
    private readonly putExternalizedUseCase?: PutExternalizedUseCase,
    private readonly keyFactory?: KeyFactoryPort,
  ) { }

  validateSize(payloadBytes: Uint8Array): void {
    if (payloadBytes.byteLength > this.config.payloadMaxBytes) {
      throw new PayloadTooLargeError(payloadBytes.byteLength, this.config.payloadMaxBytes);
    }
  }

  shouldExternalize(payloadBytes: Uint8Array): boolean {
    return payloadBytes.byteLength > this.config.payloadInlineThresholdBytes;
  }

  decide(payloadBytes: Uint8Array): RouteDecision {
    this.validateSize(payloadBytes);
    const payload = PayloadBytes.fromBytes(payloadBytes);
    const mode = this.shouldExternalize(payloadBytes) ? 'object' : 'inline';

    return {
      mode,
      size: payload.byteLength,
      hash: payload.sha256Hex(),
    };
  }

  /**
   * Routes and executes externalization if payload exceeds inline threshold.
   * Put-then-PG contract: returns either inline fields or BlobRef pointer for Postgres commit.
   */
  async routeAndPersist(params: RouteAndPersistParams): Promise<RouteAndPersistResult> {
    const payloadBytesObj =
      params.payload instanceof Uint8Array
        ? PayloadBytes.fromBytes(params.payload)
        : typeof params.payload === 'string'
          ? PayloadBytes.fromString(params.payload)
          : PayloadBytes.fromJson(params.payload);

    const rawBytes = payloadBytesObj.asBytes();
    this.validateSize(rawBytes);

    const hash = payloadBytesObj.sha256Hex();
    const size = payloadBytesObj.byteLength;

    if (!this.shouldExternalize(rawBytes)) {
      // Store inline
      return {
        storage: 'inline',
        inlineText: payloadBytesObj.asUtf8(),
        inlineBytes: rawBytes,
        hash,
        size,
      };
    }

    if (!this.putExternalizedUseCase) {
      throw new Error('PutExternalizedUseCase is required when payload exceeds inline threshold');
    }

    // Externalize to S3/MinIO via BlobStore
    const ref = await this.putExternalizedUseCase.execute({
      organizationId: params.organizationId,
      projectId: params.projectId,
      jobId: params.jobId,
      payload: payloadBytesObj,
      generation: params.generation,
      contentType: params.contentType,
    });

    return {
      storage: 'object',
      ref,
      hash,
      size,
    };
  }
}
