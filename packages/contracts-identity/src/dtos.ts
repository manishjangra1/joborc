/**
 * Wire DTOs for Identity HTTP contracts (Auth, Organizations, API Keys)
 * Cited from /docs/04-backend/auth/api.md, /docs/04-backend/organizations/api.md, and /docs/04-backend/api-keys/api.md
 */

// Auth DTOs
export interface SignupRequestDto {
  email: string;
  password?: string;
  name?: string;
  orgName?: string;
  orgSlug?: string;
}

export interface SignupResponseDto {
  user: {
    id: string;
    email: string;
    name?: string;
    createdAt: string;
    emailVerified?: boolean;
  };
  organization?: {
    id: string;
    name: string;
    slug: string;
  };
  project?: {
    id: string;
    name: string;
    slug: string;
  };
  sessionToken?: string;
}

export interface LoginRequestDto {
  email: string;
  password?: string;
}

export interface LoginResponseDto {
  user?: {
    id: string;
    email: string;
    name?: string;
    emailVerified?: boolean;
  };
  sessionToken?: string;
  expiresAt?: string;
  requiresTotp?: boolean;
  pendingToken?: string;
}

export interface VerifyEmailRequestDto {
  token: string;
}

export interface VerifyEmailResponseDto {
  success: boolean;
  email: string;
}

export interface TotpEnrollResponseDto {
  secret: string;
  otpauthUrl: string;
}

export interface TotpConfirmRequestDto {
  code: string;
}

export interface TotpConfirmResponseDto {
  enabled: boolean;
  recoveryCodes: string[];
}

export interface TotpDisableRequestDto {
  code: string;
}

export interface TotpVerifyLoginRequestDto {
  pendingToken: string;
  code: string;
}

export interface MagicLinkRequestDto {
  email: string;
}

export interface RedeemMagicLinkRequestDto {
  token: string;
}

export interface PasswordForgotRequestDto {
  email: string;
}

export interface PasswordForgotResponseDto {
  success: boolean;
}

export interface PasswordResetRequestDto {
  token: string;
  newPassword: string;
}

export interface PasswordResetResponseDto {
  success: boolean;
}

export interface SessionMetaDto {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  lastSeenAt?: string;
  userAgent?: string;
  ipInet?: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  name?: string;
  emailVerified?: boolean;
  totpEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Organizations DTOs
export interface CreateOrganizationDto {
  name: string;
  slug?: string;
}

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateOrganizationDto {
  name?: string;
  slug?: string;
}

export interface CreateProjectDto {
  name: string;
  slug?: string;
}

export interface ProjectDto {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProjectDto {
  name?: string;
  slug?: string;
}

export type OrganizationRoleName =
  | 'owner'
  | 'admin'
  | 'developer'
  | 'member'
  | 'viewer'
  | 'billing';

export interface MembershipDto {
  id: string;
  organizationId: string;
  userId: string;
  role: OrganizationRoleName;
  createdAt: string;
  updatedAt: string;
  user?: {
    email: string;
    name?: string;
  };
}

export interface InviteMemberDto {
  email: string;
  role: OrganizationRoleName;
}

export interface InvitationDto {
  id: string;
  organizationId: string;
  email: string;
  role: OrganizationRoleName;
  invitedByUserId: string;
  expiresAt: string;
  createdAt: string;
}

export interface AcceptInvitationDto {
  token: string;
}

// API Keys DTOs
export interface CreateApiKeyDto {
  name: string;
  scopes?: string[] | null;
  expiresAt?: string | null;
  env?: 'live' | 'test';
}

export interface ApiKeyMetaDto {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  scopes: string[] | null;
  createdAt: string;
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  createdByUserId: string;
}

export interface ApiKeyCreatedResponseDto {
  meta: ApiKeyMetaDto;
  plaintextKey: string;
}

export interface RotateApiKeyDto {
  revokeExisting?: boolean;
}
