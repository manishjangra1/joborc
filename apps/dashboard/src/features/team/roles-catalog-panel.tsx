'use client';

import { useQuery } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { orgsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { TABLE_CONFIG } from '@/config/table';

interface RolesCatalogPanelProps {
  orgId: string;
}

export function RolesCatalogPanel({ orgId }: RolesCatalogPanelProps) {
  const rolesQuery = useQuery({
    queryKey: queryKeys.team.roles(orgId),
    enabled: Boolean(orgId),
    staleTime: TABLE_CONFIG.billingCatalogStaleTimeMs,
    queryFn: () => orgsApi.listRoles(orgId),
  });

  if (rolesQuery.isLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (rolesQuery.isError) {
    return (
      <ErrorState error={rolesQuery.error} onRetry={() => void rolesQuery.refetch()} compact />
    );
  }

  const roles = rolesQuery.data ?? [];

  return (
    <section className="rounded-md border border-border bg-surface">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Shield className="h-4 w-4 text-fg-muted" aria-hidden />
        <h2 className="text-sm font-semibold text-fg">Enterprise roles</h2>
      </div>
      <div className="divide-y divide-border">
        {roles.map((role) => (
          <div key={role.name} className="px-4 py-3">
            <p className="text-sm font-medium capitalize text-fg">{role.name}</p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-fg-muted">
              {role.permissions.join(' · ')}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
