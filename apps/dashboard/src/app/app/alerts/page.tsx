'use client';

import { useQuery } from '@tanstack/react-query';
import { Bell, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { alertsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';

export default function AlertsPage() {
  const enabledFlag = useFeatureGate('alerts');
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  const alertsQuery = useQuery({
    queryKey: queryKeys.alerts.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => alertsApi.list(tenant!),
  });

  if (!enabledFlag) return null;
  if (tenantLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const items = alertsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        description="Stored alert rules for this project. Rules are not evaluated and do not send notifications yet."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void alertsQuery.refetch()}
            disabled={alertsQuery.isFetching}
          >
            <RefreshCw className={alertsQuery.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </Button>
        }
      />

      {alertsQuery.isError ? (
        <ErrorState error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
      ) : alertsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No alert rules"
          description="No alert rules are stored for this project. Evaluation and notifications are not available yet."
          icon={<Bell className="h-10 w-10" />}
        />
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {items.map((row, i) => {
            const r = row as Record<string, unknown>;
            return (
              <li key={String(r.id ?? i)} className="px-4 py-3 text-sm">
                {String(r.name ?? r.id ?? 'Alert')}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
