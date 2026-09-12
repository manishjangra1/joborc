import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  CalendarClock,
  CreditCard,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListTodo,
  Server,
  Settings,
  Trash2,
  Users,
  Webhook,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  section?: 'primary' | 'observe' | 'manage';
}

/** Authenticated app navigation — only routes backed by live /v1 APIs. */
export const APP_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', href: '/app', icon: LayoutDashboard, section: 'primary' },
  { id: 'jobs', label: 'Jobs', href: '/app/jobs', icon: ListTodo, section: 'primary' },
  { id: 'queues', label: 'Queues', href: '/app/queues', icon: Layers, section: 'primary' },
  { id: 'workers', label: 'Workers', href: '/app/workers', icon: Server, section: 'primary' },
  { id: 'dead-letter', label: 'Dead letter', href: '/app/dead-letter', icon: Trash2, section: 'primary' },
  { id: 'metrics', label: 'Metrics', href: '/app/metrics', icon: Activity, section: 'observe' },
  { id: 'schedules', label: 'Scheduler', href: '/app/schedules', icon: CalendarClock, section: 'observe' },
  { id: 'webhooks', label: 'Webhooks', href: '/app/webhooks', icon: Webhook, section: 'manage' },
  { id: 'api-keys', label: 'API keys', href: '/app/settings/api-keys', icon: KeyRound, section: 'manage' },
  { id: 'org', label: 'Team', href: '/app/organizations', icon: Users, section: 'manage' },
  { id: 'billing', label: 'Billing', href: '/app/billing', icon: CreditCard, section: 'manage' },
  { id: 'settings', label: 'Settings', href: '/app/settings', icon: Settings, section: 'manage' },
];

export const NAV_SECTIONS: { id: NavItem['section']; label: string }[] = [
  { id: 'primary', label: 'Operate' },
  { id: 'observe', label: 'Observe' },
  { id: 'manage', label: 'Manage' },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/app') return pathname === '/app';
  if (href === '/app/billing' && (pathname === '/app/billing' || pathname.startsWith('/app/settings/billing'))) {
    return true;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
