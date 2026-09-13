export interface UserProfileData {
  id: string;
  email: string;
  displayName: string;
  role?: string;
  createdAt?: string;
  emailVerified?: boolean;
}

export interface SessionRow {
  id: string;
  userId?: string;
  userAgent?: string;
  ipInet?: string;
  lastSeenAt?: string;
  createdAt?: string;
}

export interface SecurityStatusInfo {
  hasPassword: boolean;
  twoFactorEnabled: boolean;
  lastPasswordChange?: string;
  activeSessionsCount: number;
}

export interface UserPreferences {
  theme: 'dark' | 'light' | 'system';
  timezone: string;
  dateFormat: string;
  lineNumbers: boolean;
  compactDensity: boolean;
  highContrast: boolean;
}
