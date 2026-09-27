import type { LucideIcon } from 'lucide-react';
import {
  User,
  Lock,
  Palette,
  Laptop,
  Trash2,
  KeyRound,
  Users,
  CreditCard,
  Webhook,
  Terminal,
  Shield,
} from 'lucide-react';
import { pageCopy } from '@/config/copy';
import type { FeatureFlagId } from '@/config/feature-flags';

export type SettingsSectionId =
  | 'profile'
  | 'security'
  | 'appearance'
  | 'sessions'
  | 'roles'
  | 'developer'
  | 'danger';

export interface SettingsNavItem {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  danger?: boolean;
  /** When set, item is shown only when this feature flag is enabled. */
  featureId?: FeatureFlagId;
}

export interface SettingsNavGroup {
  id: 'account' | 'preferences' | 'security' | 'developer' | 'danger';
  label: string;
  items: SettingsNavItem[];
}

export const SETTINGS_NAV_GROUPS: SettingsNavGroup[] = [
  {
    id: 'account',
    label: 'Account & Identity',
    items: [
      {
        id: 'profile',
        label: 'Profile',
        description: 'Personal details & authentication identity',
        icon: User,
      },
    ],
  },
  {
    id: 'security',
    label: 'Security & Access',
    items: [
      {
        id: 'security',
        label: 'Security & 2FA',
        description: 'Password, two-factor auth & credentials',
        icon: Lock,
      },
      {
        id: 'sessions',
        label: 'Active sessions',
        description: 'Signed-in devices and browser clients',
        icon: Laptop,
      },
      {
        id: 'roles',
        label: 'Roles & permissions',
        description: 'What each organization role can do',
        icon: Shield,
        featureId: 'enterpriseRbac',
      },
    ],
  },
  {
    id: 'preferences',
    label: 'Preferences',
    items: [
      {
        id: 'appearance',
        label: 'Appearance & Display',
        description: 'Theme customization and interface controls',
        icon: Palette,
      },
    ],
  },
  {
    id: 'developer',
    label: 'Developer Toolchain',
    items: [
      {
        id: 'developer',
        label: 'CLI & Quick Links',
        description: 'CLI credentials and related workspaces',
        icon: Terminal,
      },
    ],
  },
  {
    id: 'danger',
    label: 'Danger Zone',
    items: [
      {
        id: 'danger',
        label: 'Delete account',
        description: 'Permanently remove your personal account',
        icon: Trash2,
        danger: true,
      },
    ],
  },
];

export function isSettingsSectionId(value: string | null | undefined): value is SettingsSectionId {
  return (
    value === 'profile' ||
    value === 'security' ||
    value === 'appearance' ||
    value === 'sessions' ||
    value === 'roles' ||
    value === 'developer' ||
    value === 'danger'
  );
}

export const SETTINGS_THEME_OPTIONS = [
  {
    value: 'dark',
    label: 'Dark theme',
    badge: 'Default',
    description: 'High-contrast dark mode tailored for low-light developer workflows.',
  },
  {
    value: 'light',
    label: 'Light theme',
    description: 'Crisp, high-readability daylight interface with crisp borders.',
  },
  {
    value: 'system',
    label: 'System preference',
    description: 'Automatically synchronizes with your operating system theme.',
  },
] as const;

export const SETTINGS_RELATED_LINKS = [
  {
    title: 'API Keys',
    description: 'Manage secret keys, publishable tokens, and SDK credentials.',
    href: '/app/settings/api-keys',
    icon: KeyRound,
  },
  {
    title: 'Team & Organization',
    description: 'Invite members, grant RBAC privileges, and manage workspaces.',
    href: '/app/organizations',
    icon: Users,
  },
  {
    title: 'Billing & Plan',
    description: 'Review concurrency quotas, spend limits, and invoices.',
    href: '/app/billing',
    icon: CreditCard,
  },
  {
    title: 'Webhooks & Notifications',
    description: 'Configure endpoint delivery, retry policies, and alerts.',
    href: '/app/webhooks',
    icon: Webhook,
  },
] as const;

export const settingsCopy = {
  page: {
    title: pageCopy.settings.title,
    description: 'Manage personal profile, security authentication, display preferences, active sessions, and developer toolchain.',
  },
  summary: {
    userSubtitle: 'Personal Account',
    statusProtected: 'Security Protected',
    copyIdSuccess: 'User ID copied to clipboard',
    exportData: 'Export Info',
  },
  profile: {
    title: 'Profile & Identity',
    description: 'Personal information and developer identity associated with your JobOrc account.',
    nameLabel: 'Full name',
    namePlaceholder: 'e.g. Alex Morgan',
    emailLabel: 'Email address',
    emailHint: 'Used for security notifications and billing. Verify ownership before changing paid plans.',
    emailVerifiedBadge: 'Verified',
    emailUnverifiedBadge: 'Unverified',
    emailUnverifiedHint: 'Check your inbox for a verification link, or resend one below.',
    resendVerification: 'Resend verification email',
    resendVerificationSending: 'Sending…',
    resendVerificationSent: 'Verification email sent. Check your inbox.',
    userIdLabel: 'User ID',
    roleLabel: 'Account Role',
    orgRoleLabel: 'Workspace role',
    timezoneLabel: 'Preferred Timezone',
    timezoneHint: 'Timestamps across queue graphs and run timelines will format to this zone.',
    dateFormatLabel: 'Date & Time Format',
    saveChanges: 'Save profile changes',
    saved: 'Profile updated successfully',
    saving: 'Saving changes…',
  },
  security: {
    title: 'Security & Authentication',
    description: 'Update your password, manage two-factor authentication, and review credential status.',
    currentPassword: 'Current password',
    currentPasswordPlaceholder: 'Enter existing password',
    newPassword: 'New password',
    newPasswordPlaceholder: 'Enter new password (min. 8 characters)',
    confirmPassword: 'Confirm new password',
    confirmPasswordPlaceholder: 'Repeat new password',
    passwordRequirements: 'Password must be at least 8 characters with a mix of uppercase, lowercase, and numbers.',
    passwordMismatch: 'New passwords do not match.',
    submit: 'Update password',
    updating: 'Updating password…',
    success: 'Password updated successfully.',
    twoFactor: {
      title: 'Two-Factor Authentication (2FA)',
      description: 'Add an extra layer of security using an authenticator app (TOTP).',
      statusEnabled: 'Enabled',
      statusDisabled: 'Not configured',
      enableButton: 'Configure 2FA',
      disableButton: 'Disable 2FA',
    },
    securityStatus: {
      title: 'Security Health Checklist',
      passwordStatus: 'Password authentication active',
      sessionStatus: 'Secure session encrypted with HTTPS & HttpOnly cookies',
      mfaStatus: 'Multi-factor authentication recommended for production accounts',
    },
  },
  appearance: {
    title: 'Appearance & Display Preferences',
    description: 'Customize the visual theme, typography density, and editor contrast across the console.',
    themeLabel: 'Interface theme',
    themeDescription: 'Choose how JobOrc displays on your current screen or synchronize with OS settings.',
    editorOptionsTitle: 'Developer Interface Preferences',
    editorOptionsDescription: 'Fine-tune code viewers, JSON payload inspector, and log displays.',
    lineNumbersLabel: 'Show line numbers in payload & JSON viewers',
    compactDensityLabel: 'High-density table rows for maximum data throughput',
    highContrastLabel: 'Accentuate borders for enhanced screen contrast',
  },
  sessions: {
    title: 'Active Sessions',
    description: 'Manage active devices, browsers, and client tokens signed into your account.',
    currentSessionBadge: 'Current session',
    activeNow: 'Active now',
    revokeAll: 'Revoke all other sessions',
    revokingAll: 'Revoking…',
    revoke: 'Revoke',
    revoking: 'Revoking…',
    emptyTitle: 'No other active sessions',
    emptyDescription: "You're signed in only on this device.",
    revokeAllConfirm: 'Are you sure you want to revoke all other active sessions? Other logged-in devices will immediately be signed out.',
    headers: {
      device: 'Device & Client',
      ip: 'IP Address',
      lastSeen: 'Last Active',
      created: 'Signed In',
      action: 'Action',
    },
  },
  roles: {
    title: 'Roles & permissions',
    description: 'What each organization role can do. Assign roles when inviting members from Team.',
  },
  developer: {
    title: 'Developer Toolchain & CLI',
    description: 'Authenticate your local terminal and quickly jump to workspace resources.',
    cliTitle: 'Command Line Interface (CLI)',
    cliDescription: 'Authenticate your terminal with your JobOrc account to enqueue jobs and inspect queues locally.',
    cliSnippet: 'joborc auth login',
    cliCopied: 'CLI command copied!',
    relatedTitle: 'Related Workspace Settings',
    relatedDescription: 'Manage API keys, team access, billing quotas, and webhooks.',
  },
  danger: {
    title: 'Delete Account',
    description: 'Permanently remove your personal account, revoke credentials, and purge associated data.',
    warning: 'Account deletion is irreversible. If you are the sole owner of any organization, you must transfer ownership or delete those organizations first.',
    deleteButton: 'Delete account…',
    dialog: {
      title: 'Delete personal account?',
      description: 'This will permanently destroy your user account, revoke all API keys issued under your user, and end all sessions. This action cannot be undone.',
      confirmPrompt: 'To confirm deletion, please type your email address below:',
      cancel: 'Cancel',
      confirm: 'Permanently delete account',
      deleting: 'Deleting account…',
    },
  },
  related: {
    title: 'Related Workspace Settings',
    description: 'Quickly access workspace-level settings, team permissions, and billing plans.',
  },
} as const;
