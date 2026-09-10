import type { LucideIcon } from 'lucide-react';
import { CreditCard, KeyRound, Users, Webhook } from 'lucide-react';
import { pageCopy } from '@/config/copy';

export interface SettingsRelatedLink {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Deep links from the settings hub — titles/descriptions from page copy, not page-local strings. */
export const SETTINGS_RELATED_LINKS: SettingsRelatedLink[] = [
  {
    href: '/app/settings/api-keys',
    title: pageCopy.apiKeys.title,
    description: pageCopy.apiKeys.description,
    icon: KeyRound,
  },
  {
    href: '/app/settings/billing',
    title: pageCopy.billing.title,
    description: pageCopy.billing.description,
    icon: CreditCard,
  },
  {
    href: '/app/organizations',
    title: pageCopy.organizations.title,
    description: pageCopy.organizations.description,
    icon: Users,
  },
  {
    href: '/app/webhooks',
    title: pageCopy.webhooks.title,
    description: pageCopy.webhooks.description,
    icon: Webhook,
  },
];

export const SETTINGS_THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;

export const settingsCopy = {
  profile: {
    title: 'Profile',
    description: 'Signed-in account details for this session.',
  },
  security: {
    title: 'Security',
    description: 'Update your password for this account.',
    currentPassword: 'Current password',
    newPassword: 'New password',
    submit: 'Update password',
  },
  appearance: {
    title: 'Appearance',
    description: 'Choose light, dark, or follow the system preference.',
    themeLabel: 'Theme',
  },
  related: {
    title: 'Configuration',
    description: 'Open project and organization settings from here.',
  },
  sessions: {
    title: 'Sessions',
    description: 'Active sessions for your account.',
    revokeAll: 'Revoke all',
    revoke: 'Revoke',
    emptyTitle: 'No sessions',
    emptyDescription: 'No active sessions were returned by the API.',
    revokeAllConfirm: 'Revoke all sessions? You may need to sign in again.',
  },
} as const;
