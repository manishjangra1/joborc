import { createHmac, createHash } from 'node:crypto';
import {
  type BlobStorePort,
  type BlobPutOptions,
  type BlobPutResult,
  type BlobGetResult,
  type BlobDeleteManyResult,
  type PresignOptions,
  PayloadBytes,
  StorageUnavailableError,
  StorageForbiddenError,
} from '@jobinn/domain-storage';

export interface S3BlobStoreConfig {
  readonly bucket: string;
  readonly region?: string;
  readonly endpoint?: string;
  readonly accessKeyId?: string;
  readonly secretAccessKey?: string;
  readonly sessionToken?: string;
  readonly forcePathStyle?: boolean;
}

/**
 * AWS S3 BlobStore Adapter implementing BlobStorePort via REST API with SigV4.
 */
export class S3BlobStore implements BlobStorePort {
  private readonly bucket: string;
  private readonly region: string;
  private readonly endpoint: string;
  private readonly accessKeyId?: string;
  private readonly secretAccessKey?: string;
  private readonly sessionToken?: string;
  private readonly forcePathStyle: boolean;

  constructor(config: S3BlobStoreConfig) {
    this.bucket = config.bucket;
    this.region = config.region ?? 'us-east-1';
    this.endpoint = config.endpoint ?? `https://s3.${this.region}.amazonaws.com`;
    this.accessKeyId = config.accessKeyId;
    this.secretAccessKey = config.secretAccessKey;
    this.sessionToken = config.sessionToken;
    this.forcePathStyle = config.forcePathStyle ?? false;
  }

  private buildUrl(key: string): URL {
    const cleanEndpoint = this.endpoint.replace(/\/+$/, '');
    const cleanKey = key.startsWith('/') ? key.slice(1) : key;

    if (this.forcePathStyle) {
      return new URL(`${cleanEndpoint}/${this.bucket}/${cleanKey}`);
    }

    const endpointUrl = new URL(cleanEndpoint);
    // If endpoint already contains bucket or is standard AWS S3
    if (endpointUrl.hostname.startsWith(`${this.bucket}.`)) {
      return new URL(`${cleanEndpoint}/${cleanKey}`);
    }
    return new URL(`${endpointUrl.protocol}//${this.bucket}.${endpointUrl.host}/${cleanKey}`);
  }

  private signRequest(
    method: string,
    url: URL,
    headers: Record<string, string>,
    payloadHash: string,
  ): Record<string, string> {
    if (!this.accessKeyId || !this.secretAccessKey) {
      return headers;
    }

    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);

    const signedHeadersList = ['host', 'x-amz-date', 'x-amz-content-sha256'];
    if (this.sessionToken) {
      signedHeadersList.push('x-amz-security-token');
    }

    const host = url.host;
    const reqHeaders: Record<string, string> = {
      ...headers,
      host,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
    };

    if (this.sessionToken) {
      reqHeaders['x-amz-security-token'] = this.sessionToken;
    }

    // Canonical headers
    const canonicalHeaders = signedHeadersList
      .sort()
      .map((h) => `${h}:${reqHeaders[h]?.trim()}\n`)
      .join('');
    const signedHeadersStr = signedHeadersList.sort().join(';');

    // Canonical Request
    const canonicalUri = url.pathname || '/';
    const canonicalQuery = url.searchParams.toString();
    const canonicalRequest = [
      method,
      canonicalUri,
      canonicalQuery,
      canonicalHeaders,
      signedHeadersStr,
      payloadHash,
    ].join('\n');

    // String to Sign
    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      createHash('sha256').update(canonicalRequest).digest('hex'),
    ].join('\n');

    // Signing Key
    const kDate = createHmac('sha256', `AWS4${this.secretAccessKey}`).update(dateStamp).digest();
    const kRegion = createHmac('sha256', kDate).update(this.region).digest();
    const kService = createHmac('sha256', kRegion).update('s3').digest();
    const kSigning = createHmac('sha256', kService).update('aws4_request').digest();

    const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');
    const authHeader = `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeadersStr}, Signature=${signature}`;

    reqHeaders['Authorization'] = authHeader;
    return reqHeaders;
  }

  async put(key: string, bytes: Uint8Array, opts?: BlobPutOptions): Promise<BlobPutResult> {
    const payload = PayloadBytes.fromBytes(bytes);
    const hash = payload.sha256Hex();
    const size = payload.byteLength;
    const url = this.buildUrl(key);

    const initialHeaders: Record<string, string> = {
      'content-type': opts?.contentType ?? 'application/octet-stream',
      'content-length': size.toString(),
    };

    if (opts?.metadata) {
      for (const [k, v] of Object.entries(opts.metadata)) {
        initialHeaders[`x-amz-meta-${k.toLowerCase()}`] = v;
      }
    }

    const headers = this.signRequest('PUT', url, initialHeaders, hash);

    try {
      const response = await fetch(url.toString(), {
        method: 'PUT',
        headers,
        body: payload.asBytes(),
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new StorageForbiddenError(`S3 PutObject denied for key: ${key}`);
        }
        const errText = await response.text().catch(() => '');
        throw new StorageUnavailableError(`S3 PutObject failed with HTTP ${response.status}: ${errText}`);
      }

      const etag = response.headers.get('etag')?.replace(/"/g, '') ?? hash;
      return {
        etag,
        hash,
        size,
      };
    } catch (err: unknown) {
      if (err instanceof StorageForbiddenError || err instanceof StorageUnavailableError) {
        throw err;
      }
      throw new StorageUnavailableError(`S3 connection failure during PutObject: ${(err as Error).message}`, err);
    }
  }

  async get(key: string): Promise<BlobGetResult | null> {
    const url = this.buildUrl(key);
    const emptyHash = createHash('sha256').update('').digest('hex');
    const headers = this.signRequest('GET', url, {}, emptyHash);

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers,
      });

      if (response.status === 404 || response.status === 403) {
        // Missing or unauthorized read path returns null to fail soft
        if (response.status === 404) {
          return null;
        }
        throw new StorageForbiddenError(`S3 GetObject denied for key: ${key}`);
      }

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new StorageUnavailableError(`S3 GetObject failed with HTTP ${response.status}: ${errText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const payload = PayloadBytes.fromBytes(bytes);
      const contentType = response.headers.get('content-type') ?? undefined;

      return {
        bytes: payload.asBytes(),
        contentType,
        size: payload.byteLength,
        hash: payload.sha256Hex(),
      };
    } catch (err: unknown) {
      if (err instanceof StorageForbiddenError || err instanceof StorageUnavailableError) {
        throw err;
      }
      throw new StorageUnavailableError(`S3 connection failure during GetObject: ${(err as Error).message}`, err);
    }
  }

  async delete(key: string): Promise<void> {
    const url = this.buildUrl(key);
    const emptyHash = createHash('sha256').update('').digest('hex');
    const headers = this.signRequest('DELETE', url, {}, emptyHash);

    try {
      const response = await fetch(url.toString(), {
        method: 'DELETE',
        headers,
      });

      // S3 delete is idempotent: 204 or 404 are both considered success
      if (!response.ok && response.status !== 404 && response.status !== 204) {
        if (response.status === 403) {
          throw new StorageForbiddenError(`S3 DeleteObject denied for key: ${key}`);
        }
        const errText = await response.text().catch(() => '');
        throw new StorageUnavailableError(`S3 DeleteObject failed with HTTP ${response.status}: ${errText}`);
      }
    } catch (err: unknown) {
      if (err instanceof StorageForbiddenError || err instanceof StorageUnavailableError) {
        throw err;
      }
      throw new StorageUnavailableError(`S3 connection failure during DeleteObject: ${(err as Error).message}`, err);
    }
  }

  async deleteMany(keys: readonly string[]): Promise<BlobDeleteManyResult> {
    if (keys.length === 0) {
      return { deletedCount: 0 };
    }

    let deletedCount = 0;
    // Execute deletions (idempotent)
    for (const key of keys) {
      await this.delete(key);
      deletedCount++;
    }

    return { deletedCount };
  }

  async exists(key: string): Promise<boolean> {
    const url = this.buildUrl(key);
    const emptyHash = createHash('sha256').update('').digest('hex');
    const headers = this.signRequest('HEAD', url, {}, emptyHash);

    try {
      const response = await fetch(url.toString(), {
        method: 'HEAD',
        headers,
      });

      if (response.status === 404) {
        return false;
      }
      if (response.status === 403) {
        throw new StorageForbiddenError(`S3 HeadObject denied for key: ${key}`);
      }
      return response.ok;
    } catch (err: unknown) {
      if (err instanceof StorageForbiddenError) {
        throw err;
      }
      return false;
    }
  }

  async presignGet(key: string, opts?: PresignOptions): Promise<string> {
    const url = this.buildUrl(key);
    const expiresIn = opts?.expiresInSeconds ?? 900;
    url.searchParams.set('X-Amz-Expires', expiresIn.toString());
    return url.toString();
  }

  async presignPut(key: string, opts?: PresignOptions): Promise<string> {
    const url = this.buildUrl(key);
    const expiresIn = opts?.expiresInSeconds ?? 900;
    url.searchParams.set('X-Amz-Expires', expiresIn.toString());
    return url.toString();
  }
}
