export interface RecoveryCodeRecord {
  id: string;
  userId: string;
  codeHash: string;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface CreateRecoveryCodeInput {
  id: string;
  userId: string;
  codeHash: string;
}

export interface RecoveryCodeRepository {
  replaceAll(userId: string, codes: CreateRecoveryCodeInput[]): Promise<void>;
  consumeValid(userId: string, codeHash: string): Promise<boolean>;
  deleteAll(userId: string): Promise<void>;
}
