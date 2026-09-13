export interface TotpPendingLoginRecord {
  userId: string;
  expiresAt: Date;
}

/**
 * Short-lived store for password-login challenges that still require a TOTP code.
 */
export interface TotpPendingLoginStore {
  put(tokenHash: string, userId: string, expiresAt: Date): Promise<void>;
  consumeValid(tokenHash: string): Promise<TotpPendingLoginRecord | null>;
}
