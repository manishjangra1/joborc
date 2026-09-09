import { createHash } from 'node:crypto';

/**
 * Value object representing canonical payload bytes.
 * Handles exact UTF-8 byte encoding and SHA-256 calculation.
 */
export class PayloadBytes {
  private readonly _bytes: Uint8Array;
  private _hash: string | null = null;

  private constructor(bytes: Uint8Array) {
    this._bytes = bytes;
  }

  static fromBytes(bytes: Uint8Array): PayloadBytes {
    return new PayloadBytes(bytes);
  }

  static fromString(text: string): PayloadBytes {
    const encoder = new TextEncoder();
    return new PayloadBytes(encoder.encode(text));
  }

  static fromJson(obj: unknown): PayloadBytes {
    const jsonString = JSON.stringify(obj ?? null);
    return PayloadBytes.fromString(jsonString);
  }

  get byteLength(): number {
    return this._bytes.byteLength;
  }

  asBytes(): Uint8Array {
    return new Uint8Array(this._bytes);
  }

  asUtf8(): string {
    const decoder = new TextDecoder('utf-8');
    return decoder.decode(this._bytes);
  }

  asJson<T = unknown>(): T {
    const text = this.asUtf8();
    return JSON.parse(text) as T;
  }

  sha256Hex(): string {
    if (!this._hash) {
      this._hash = createHash('sha256').update(this._bytes).digest('hex');
    }
    return this._hash;
  }

  equals(other: PayloadBytes): boolean {
    if (this.byteLength !== other.byteLength) {
      return false;
    }
    return this.sha256Hex() === other.sha256Hex();
  }
}
