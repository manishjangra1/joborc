'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { auditApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';

export default function AuditPage() {
  const enabledFlag = useFeatureGate('audit');
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const [actionFilter, setActionFilter] = React.useState('');

  const auditQuery = useQuery({
    queryKey: queryKeys.audit.list(orgId ?? '', { action: actionFilter }),
    enabled: enabledFlag && Boolean(orgId),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: async () => {
      const q = actionFilter.trim() ? { action: actionFilter.trim() } : undefined;
      return auditApi.list(orgId!, q);
    },
  });

  if (!enabledFlag) return null;
  if (tenantLoading) {
    return <Skeleton className="h-48 w-full" />;
  }
  if (!orgId) {
    return <NoOrganizationState />;
  }

  const events = auditQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Organization-scoped activity and compliance events."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void auditQuery.refetch()}
            disabled={auditQuery.isFetching}
          >
            <RefreshCw className={auditQuery.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </Button>
        }
      />

      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-fg-muted">
          Action
          <input
            type="search"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action…"
            className="rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          />
        </label>
      </FilterBar>

      {auditQuery.isError ? (
        <ErrorState error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
      ) : auditQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : events.length === 0 ? (
        <EmptyState
          title="No audit events"
          description="Events appear here once audit export is enabled for your organization."
        />
      ) : (
        <div className="overflow-hidden rounded-md border border-border">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Action</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Actor</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-bg">
              {events.map((row, i) => {
                const r = row as Record<string, unknown>;
                return (
                  <tr key={String(r.id ?? i)}>
                    <td className="px-4 py-2 font-mono text-xs">{String(r.action ?? r.type ?? '—')}</td>
                    <td className="px-4 py-2">{String(r.actorId ?? r.userId ?? '—')}</td>
                    <td className="px-4 py-2 text-fg-muted">{String(r.occurredAt ?? r.createdAt ?? '—')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
