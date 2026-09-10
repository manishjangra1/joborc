import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bell,
  CalendarClock,
  CreditCard,
  FileSearch,
  GitBranch,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListTodo,
  Puzzle,
  ScrollText,
  Server,
  Settings,
  Users,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  section?: 'primary' | 'observe' | 'manage';
}

/** Single source of truth for authenticated app navigation (under /app). */
export const APP_NAV: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/app',
    icon: LayoutDashboard,
    section: 'primary',
  },
  {
    id: 'jobs',
    label: 'Jobs',
    href: '/app/jobs',
    icon: ListTodo,
    section: 'primary',
  },
  {
    id: 'queues',
    label: 'Queues',
    href: '/app/queues',
    icon: Layers,
    section: 'primary',
  },
  {
    id: 'workers',
    label: 'Workers',
    href: '/app/workers',
    icon: Server,
    section: 'primary',
  },
  {
    id: 'metrics',
    label: 'Metrics',
    href: '/app/metrics',
    icon: Activity,
    section: 'observe',
  },
  {
    id: 'schedules',
    label: 'Scheduler',
    href: '/app/schedules',
    icon: CalendarClock,
    section: 'observe',
  },
  {
    id: 'workflows',
    label: 'Workflows',
    href: '/app/workflows',
    icon: GitBranch,
    section: 'observe',
  },
  {
    id: 'logs',
    label: 'Logs',
    href: '/app/logs',
    icon: ScrollText,
    section: 'observe',
  },
  {
    id: 'alerts',
    label: 'Alerts',
    href: '/app/alerts',
    icon: Bell,
    section: 'observe',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    href: '/app/integrations',
    icon: Puzzle,
    section: 'manage',
  },
  {
    id: 'api-keys',
    label: 'API keys',
    href: '/app/settings/api-keys',
    icon: KeyRound,
    section: 'manage',
  },
  {
    id: 'org',
    label: 'Team',
    href: '/app/organizations',
    icon: Users,
    section: 'manage',
  },
  {
    id: 'billing',
    label: 'Billing',
    href: '/app/settings/billing',
    icon: CreditCard,
    section: 'manage',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/app/settings',
    icon: Settings,
    section: 'manage',
  },
  {
    id: 'audit',
    label: 'Audit log',
    href: '/app/audit',
    icon: FileSearch,
    section: 'manage',
  },
];

export const NAV_SECTIONS: { id: NavItem['section']; label: string }[] = [
  { id: 'primary', label: 'Operate' },
  { id: 'observe', label: 'Observe' },
  { id: 'manage', label: 'Manage' },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/app') return pathname === '/app';
  return pathname === href || pathname.startsWith(`${href}/`);
}
