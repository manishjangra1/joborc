'use client';

import { useQuery } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { orgsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { TABLE_CONFIG } from '@/config/table';
import { cn } from '@/lib/utils';

interface RolesCatalogPanelProps {
  orgId: string;
  /** When true, omit outer card chrome for use inside Settings panels. */
  embedded?: boolean;
}

/** Plain-language summaries for org roles. */
const ROLE_SUMMARIES: Record<string, string> = {
  owner:
    'Full control of the organization, including billing, membership, and deletion.',
  admin:
    'Manage members, projects, and day-to-day operations. Cannot manage billing or delete the organization.',
  developer: 'Build and run jobs, queues, schedules, and workflows.',
  member: 'Enqueue and manage jobs with standard operational access.',
  viewer: 'Read-only access to jobs, metrics, logs, and audit surfaces.',
  billing: 'Manage subscription, spend limits, and billing settings only.',
};

function summaryForRole(name: string): string {
  return ROLE_SUMMARIES[name] ?? 'Custom organization role from the server catalog.';
}

export function RolesCatalogPanel({ orgId, embedded = false }: RolesCatalogPanelProps) {
  const rolesQuery = useQuery({
    queryKey: queryKeys.team.roles(orgId),
    enabled: Boolean(orgId),
    staleTime: TABLE_CONFIG.billingCatalogStaleTimeMs,
    queryFn: () => orgsApi.listRoles(orgId),
  });

  if (rolesQuery.isLoading) {
    return <Skeleton className={cn('w-full', embedded ? 'h-32 m-4' : 'h-40')} />;
  }

  if (rolesQuery.isError) {
    return (
      <div className={embedded ? 'p-4' : undefined}>
        <ErrorState error={rolesQuery.error} onRetry={() => void rolesQuery.refetch()} compact />
      </div>
    );
  }

  const roles = rolesQuery.data ?? [];

  const body = (
    <div className="divide-y divide-border">
      {roles.length === 0 ? (
        <p className="px-4 py-6 text-sm text-fg-muted">No roles returned from the server catalog.</p>
      ) : (
        roles.map((role) => (
          <div key={role.name} className="px-4 py-3">
            <p className="text-sm font-medium capitalize text-fg">{role.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
              {summaryForRole(role.name)}
            </p>
          </div>
        ))
      )}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <section className="rounded-md border border-border bg-surface">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Shield className="h-4 w-4 text-fg-muted" aria-hidden />
        <h2 className="text-sm font-semibold text-fg">Organization roles</h2>
      </div>
      {body}
    </section>
  );
}
