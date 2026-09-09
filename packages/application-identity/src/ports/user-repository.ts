export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string | null;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateUserInput {
  id: string;
  email: string;
  passwordHash: string | null;
  name?: string | null;
}

export interface UserRepository {
  create(input: CreateUserInput): Promise<UserRecord>;
  findActiveByEmail(email: string): Promise<UserRecord | null>;
  findActiveById(id: string): Promise<UserRecord | null>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
  softDelete(userId: string): Promise<void>;
}
