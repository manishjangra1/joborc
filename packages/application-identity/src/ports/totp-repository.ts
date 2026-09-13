export interface TotpSecretRecord {
  userId: string;
  secretCiphertext: string;
  enabledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TotpRepository {
  saveSecret(userId: string, secretCiphertext: string): Promise<TotpSecretRecord>;
  get(userId: string): Promise<TotpSecretRecord | null>;
  enable(userId: string, at: Date): Promise<void>;
  disable(userId: string): Promise<void>;
  isEnabled(userId: string): Promise<boolean>;
}
