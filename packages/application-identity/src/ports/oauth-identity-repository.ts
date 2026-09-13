export interface OAuthIdentityRecord {
  id: string;
  userId: string;
  provider: string;
  providerSubject: string;
  email: string | null;
  rawProfile: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpsertOAuthIdentityInput {
  id: string;
  userId: string;
  provider: string;
  providerSubject: string;
  email?: string | null;
  rawProfile?: Record<string, unknown>;
}

export interface OAuthIdentityRepository {
  upsert(input: UpsertOAuthIdentityInput): Promise<OAuthIdentityRecord>;
  findByProviderSubject(
    provider: string,
    providerSubject: string,
  ): Promise<OAuthIdentityRecord | null>;
}
