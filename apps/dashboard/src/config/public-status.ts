/**
 * Operator-editable public status. Update this file (or inject via
 * NEXT_PUBLIC_STATUS_JSON at build time) when components degrade.
 * See ops/runbooks/support-and-status.md.
 */

export type StatusLevel = 'operational' | 'degraded' | 'outage' | 'maintenance';

export interface StatusComponent {
  id: string;
  name: string;
  description: string;
  status: StatusLevel;
}

export interface PublicStatusConfig {
  updatedAt: string;
  overall: StatusLevel;
  summary: string;
  supportUrl: string;
  components: StatusComponent[];
}

export const PUBLIC_STATUS: PublicStatusConfig = {
  updatedAt: '2026-09-13T12:00:00.000Z',
  overall: 'operational',
  summary: 'All systems operational.',
  supportUrl: '/contact',
  components: [
    {
      id: 'api',
      name: 'API',
      description: 'Enqueue, claim, and control-plane HTTP API',
      status: 'operational',
    },
    {
      id: 'workers',
      name: 'Workers',
      description: 'Lease reclaim, schedules, webhooks, metrics',
      status: 'operational',
    },
    {
      id: 'dashboard',
      name: 'Dashboard',
      description: 'Console and marketing surfaces',
      status: 'operational',
    },
    {
      id: 'billing',
      name: 'Billing (Paddle sandbox)',
      description: 'Checkout and subscription webhooks',
      status: 'operational',
    },
    {
      id: 'email',
      name: 'Transactional email',
      description: 'Verification and magic-link delivery',
      status: 'operational',
    },
  ],
};

export function statusLabel(level: StatusLevel): string {
  switch (level) {
    case 'operational':
      return 'Operational';
    case 'degraded':
      return 'Degraded';
    case 'outage':
      return 'Outage';
    case 'maintenance':
      return 'Maintenance';
  }
}

export function statusDotClass(level: StatusLevel): string {
  switch (level) {
    case 'operational':
      return 'bg-emerald-500';
    case 'degraded':
      return 'bg-amber-500';
    case 'outage':
      return 'bg-red-500';
    case 'maintenance':
      return 'bg-sky-500';
  }
}
