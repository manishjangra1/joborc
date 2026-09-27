'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, RefreshCw, Search, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { useTenant } from '@/components/providers/tenant-provider';
import { auditCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { auditApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function AuditPage() {
  const enabledFlag = useFeatureGate('audit');
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const [actionFilter, setActionFilter] = React.useState('');
  const [cursor, setCursor] = React.useState<string | undefined>();

  const auditQuery = useQuery({
    queryKey: queryKeys.audit.list(orgId ?? '', { action: actionFilter, cursor }),
    enabled: enabledFlag && Boolean(orgId),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: async () => {
      const q: Record<string, string> = {};
      if (actionFilter.trim()) q.action = actionFilter.trim();
      if (cursor) q.cursor = cursor;
      return auditApi.list(orgId!, q);
    },
  });

  if (!enabledFlag) return null;
  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }
  if (!orgId) return <NoOrganizationState />;

  const page = auditQuery.data;
  const events = page?.events ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={auditCopy.page.title}
        description={auditCopy.page.description}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void auditQuery.refetch()}
            disabled={auditQuery.isFetching}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn(
                'h-3 w-3',
                auditQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted',
              )}
            />
            <span>{auditQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>
        }
      />

      <FilterBar>
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
          <input
            type="search"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setCursor(undefined);
            }}
            placeholder={auditCopy.filters.actionPlaceholder}
            aria-label={auditCopy.filters.action}
            className={cn(
              controlSurfaceClass,
              'h-8 w-full pl-8 pr-8 text-xs text-fg placeholder:text-fg-muted font-mono',
            )}
          />
          {actionFilter ? (
            <button
              type="button"
              onClick={() => {
                setActionFilter('');
                setCursor(undefined);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
              aria-label="Clear filter"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </FilterBar>

      {auditQuery.isError ? (
        <ErrorState error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
      ) : auditQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title={auditCopy.empty.title}
          description={auditCopy.empty.description}
        />
      ) : (
        <div className="rounded-lg border border-border bg-surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {auditCopy.columns.action}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {auditCopy.columns.actor}
                </TableHead>
                <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                  {auditCopy.columns.time}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((row) => (
                <TableRow key={row.id || row.occurredAt} className="border-b border-border/50">
                  <TableCell className="py-2 font-mono text-xs text-fg">{row.action || '—'}</TableCell>
                  <TableCell className="py-2 font-mono text-xs text-fg-secondary">
                    {row.actorId || '—'}
                  </TableCell>
                  <TableCell className="py-2 text-right font-mono text-xs text-fg-muted">
                    {row.occurredAt ? formatRelativeTime(row.occurredAt) : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {page?.nextCursor ? (
            <div className="border-t border-border px-4 py-2.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-mono"
                onClick={() => setCursor(page.nextCursor ?? undefined)}
              >
                {auditCopy.actions.nextPage}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
