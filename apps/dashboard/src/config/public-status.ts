/**
 * Operator-editable public status. Update this file (or inject via
 * NEXT_PUBLIC_STATUS_JSON at build time) when components degrade.
 * See ops/runbooks/support-and-status.md.
 *
 * This is an editorial status board — not live health probes.
 * Do not fabricate uptime percentages or incidents.
 */

import { PUBLIC_ROUTES } from './public-routes';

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
  updatedAt: '2026-09-27T12:00:00.000Z',
  overall: 'operational',
  summary: 'All systems operational',
  supportUrl: PUBLIC_ROUTES.contact,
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
      description: 'Lease reclaim, schedules, and platform loops',
      status: 'operational',
    },
    {
      id: 'queues',
      name: 'Queues',
      description: 'Durable job storage and dispatch',
      status: 'operational',
    },
    {
      id: 'dashboard',
      name: 'Dashboard',
      description: 'Console and public website',
      status: 'operational',
    },
    {
      id: 'webhooks',
      name: 'Webhooks',
      description: 'Signed outbound event delivery',
      status: 'operational',
    },
    {
      id: 'billing',
      name: 'Billing',
      description: 'Paddle checkout and subscription webhooks',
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
      return 'bg-success';
    case 'degraded':
      return 'bg-warning';
    case 'outage':
      return 'bg-error';
    case 'maintenance':
      return 'bg-info';
  }
}
