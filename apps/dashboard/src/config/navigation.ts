import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bell,
  CalendarClock,
  ClipboardList,
  CreditCard,
  GitBranch,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListTodo,
  ScrollText,
  Server,
  Settings,
  Shield,
  Trash2,
  Users,
  Webhook,
} from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { FEATURE_FLAGS, type FeatureFlagId } from '@/config/feature-flags';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  section?: 'primary' | 'observe' | 'manage';
  featureId?: FeatureFlagId;
}

/** Authenticated app navigation — only routes backed by live /v1 APIs (or flagged deferred surfaces). */
export const APP_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', href: ROUTES.app, icon: LayoutDashboard, section: 'primary' },
  { id: 'jobs', label: 'Jobs', href: ROUTES.jobs, icon: ListTodo, section: 'primary' },
  { id: 'queues', label: 'Queues', href: ROUTES.queues, icon: Layers, section: 'primary' },
  { id: 'workers', label: 'Workers', href: ROUTES.workers, icon: Server, section: 'primary' },
  { id: 'dead-letter', label: 'Dead letter', href: ROUTES.deadLetter, icon: Trash2, section: 'primary' },
  { id: 'metrics', label: 'Metrics', href: ROUTES.metrics, icon: Activity, section: 'observe' },
  {
    id: 'schedules',
    label: 'Scheduler',
    href: ROUTES.schedules,
    icon: CalendarClock,
    section: 'observe',
    featureId: 'schedules',
  },
  {
    id: 'audit',
    label: 'Audit log',
    href: ROUTES.audit,
    icon: ClipboardList,
    section: 'observe',
    featureId: 'audit',
  },
  {
    id: 'workflows',
    label: 'Workflows',
    href: ROUTES.workflows,
    icon: GitBranch,
    section: 'observe',
    featureId: 'workflows',
  },
  {
    id: 'alerts',
    label: 'Alerts',
    href: ROUTES.alerts,
    icon: Bell,
    section: 'observe',
    featureId: 'alerts',
  },
  {
    id: 'logs',
    label: 'Logs',
    href: ROUTES.logs,
    icon: ScrollText,
    section: 'observe',
    featureId: 'logsExplorer',
  },
  { id: 'webhooks', label: 'Webhooks', href: ROUTES.webhooks, icon: Webhook, section: 'manage' },
  { id: 'api-keys', label: 'API keys', href: ROUTES.apiKeys, icon: KeyRound, section: 'manage' },
  { id: 'org', label: 'Team', href: ROUTES.organizations, icon: Users, section: 'manage' },
  {
    id: 'roles',
    label: 'Roles',
    href: ROUTES.roles,
    icon: Shield,
    section: 'manage',
    featureId: 'enterpriseRbac',
  },
  { id: 'billing', label: 'Billing', href: ROUTES.billing, icon: CreditCard, section: 'manage' },
  { id: 'settings', label: 'Settings', href: ROUTES.settings, icon: Settings, section: 'manage' },
];

export const NAV_SECTIONS: { id: NavItem['section']; label: string }[] = [
  { id: 'primary', label: 'Operate' },
  { id: 'observe', label: 'Observe' },
  { id: 'manage', label: 'Manage' },
];

export function getAppNav(flags: typeof FEATURE_FLAGS = FEATURE_FLAGS): NavItem[] {
  return APP_NAV.filter((item) => !item.featureId || flags[item.featureId]);
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === ROUTES.app) return pathname === ROUTES.app;
  if (
    href === ROUTES.billing &&
    (pathname === ROUTES.billing || pathname.startsWith(ROUTES.settingsBilling))
  ) {
    return true;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
