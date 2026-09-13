export interface TotpEngine {
  generateSecret(): string;
  verify(secret: string, code: string): boolean;
  otpauthUrl(secret: string, accountName: string, issuer?: string): string;
}
