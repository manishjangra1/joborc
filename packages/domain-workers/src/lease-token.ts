/**
 * @joborc/domain-workers — Lease Token
 * Strictly per /docs/04-backend/worker-runtime/README.md §25 and ADR-WR-P4-002
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { WorkerLeaseInvalidError } from './errors.js';

export interface LeaseTokenClaims {
  readonly v: number;
  readonly jobId: string;
  readonly projectId: string;
  readonly workerId: string;
  readonly fence: number;
  readonly exp: number; // Unix timestamp in seconds
}

export class LeaseToken {
  private constructor(
    readonly raw: string,
    readonly claims: LeaseTokenClaims
  ) { }

  static create(
    claims: {
      jobId: string;
      projectId: string;
      workerId: string;
      fence: number;
      visibilityTimeoutSeconds: number;
    },
    secret: string,
    nowSeconds: number = Math.floor(Date.now() / 1000)
  ): LeaseToken {
    const payload: LeaseTokenClaims = {
      v: 1,
      jobId: claims.jobId,
      projectId: claims.projectId,
      workerId: claims.workerId,
      fence: claims.fence,
      exp: nowSeconds + claims.visibilityTimeoutSeconds,
    };

    const jsonStr = JSON.stringify(payload);
    const bodyBase64 = Buffer.from(jsonStr, 'utf8').toString('base64url');
    const hmac = createHmac('sha256', secret).update(bodyBase64).digest('base64url');
    const raw = `${bodyBase64}.${hmac}`;

    return new LeaseToken(raw, payload);
  }

  static parse(raw: string, secret: string): LeaseToken {
    if (!raw || typeof raw !== 'string') {
      throw new WorkerLeaseInvalidError('Invalid lease token: empty or not a string');
    }

    const parts = raw.split('.');
    if (parts.length !== 2) {
      throw new WorkerLeaseInvalidError('Invalid lease token format: expected header.signature');
    }

    const [bodyBase64, providedSig] = parts;
    if (!bodyBase64 || !providedSig) {
      throw new WorkerLeaseInvalidError('Invalid lease token parts');
    }

    const expectedSig = createHmac('sha256', secret).update(bodyBase64).digest('base64url');

    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    const providedBuf = Buffer.from(providedSig, 'utf8');

    if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
      throw new WorkerLeaseInvalidError('Invalid lease token signature');
    }

    let claims: LeaseTokenClaims;
    try {
      const decodedJson = Buffer.from(bodyBase64, 'base64url').toString('utf8');
      claims = JSON.parse(decodedJson);
    } catch {
      throw new WorkerLeaseInvalidError('Invalid lease token payload: corrupt JSON');
    }

    if (
      typeof claims.v !== 'number' ||
      typeof claims.jobId !== 'string' ||
      typeof claims.projectId !== 'string' ||
      typeof claims.workerId !== 'string' ||
      typeof claims.fence !== 'number' ||
      typeof claims.exp !== 'number'
    ) {
      throw new WorkerLeaseInvalidError('Invalid lease token payload: missing required claims');
    }

    return new LeaseToken(raw, claims);
  }

  isExpired(nowSeconds: number = Math.floor(Date.now() / 1000)): boolean {
    return this.claims.exp <= nowSeconds;
  }
}
