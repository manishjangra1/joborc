export interface ApiKeyHasher {
  hash(secret: string): Promise<string>;
  verify(secret: string, keyHash: string): Promise<boolean>;
}
