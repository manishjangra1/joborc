'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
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
import { logsCopy } from '@/config/observe-manage';
import { jobsApi } from '@/lib/api';
import { mapLogRefs } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { useFeatureGate } from '@/lib/feature-gate';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function LogsExplorerPage() {
  const enabledFlag = useFeatureGate('logsExplorer');
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const [jobId, setJobId] = React.useState('');
  const [submittedJobId, setSubmittedJobId] = React.useState('');

  const logsQuery = useQuery({
    queryKey: queryKeys.logs.explorer(orgId ?? '', projectId ?? '', submittedJobId),
    enabled: enabledFlag && Boolean(tenant) && Boolean(submittedJobId),
    queryFn: async () => {
      const res = await jobsApi.logs(submittedJobId, tenant!);
      return mapLogRefs(res);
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
  if (!projectId) return <SelectProjectState />;

  const refs = logsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title={logsCopy.page.title} description={logsCopy.page.description} />

      <FilterBar>
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <label htmlFor="logs-job-id" className="sr-only">
            {logsCopy.filters.jobId}
          </label>
          <input
            id="logs-job-id"
            type="search"
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && jobId.trim()) setSubmittedJobId(jobId.trim());
            }}
            placeholder={logsCopy.filters.jobIdPlaceholder}
            className={cn(
              controlSurfaceClass,
              'h-8 w-full px-3 text-xs text-fg placeholder:text-fg-muted font-mono',
            )}
          />
        </div>
        <Button
          variant="primary"
          size="sm"
          className="h-8 gap-1.5 px-3 text-xs font-medium"
          disabled={!jobId.trim()}
          onClick={() => setSubmittedJobId(jobId.trim())}
        >
          <Search className="h-3.5 w-3.5" />
          <span>{logsCopy.actions.load}</span>
        </Button>
      </FilterBar>

      {!submittedJobId ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title={logsCopy.empty.promptTitle}
          description={logsCopy.empty.promptDescription}
        />
      ) : logsQuery.isError ? (
        <ErrorState error={logsQuery.error} onRetry={() => void logsQuery.refetch()} />
      ) : logsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : refs.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title={logsCopy.empty.title}
          description={logsCopy.empty.description}
        />
      ) : (
        <div className="rounded-lg border border-border bg-surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {logsCopy.columns.objectKey}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {logsCopy.columns.type}
                </TableHead>
                <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                  {logsCopy.columns.bytes}
                </TableHead>
                <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                  {logsCopy.columns.created}
                </TableHead>
                <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                  {logsCopy.columns.access}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {refs.map((ref) => (
                <TableRow key={ref.id || ref.blobKey} className="border-b border-border/50">
                  <TableCell className="py-2 font-mono text-xs text-fg">{ref.blobKey || '—'}</TableCell>
                  <TableCell className="py-2 text-xs text-fg-secondary">{ref.contentType || '—'}</TableCell>
                  <TableCell className="py-2 text-right font-mono text-xs text-fg">
                    {formatNumber(ref.byteSize)}
                  </TableCell>
                  <TableCell className="py-2 text-right font-mono text-xs text-fg-muted">
                    {ref.createdAt ? formatRelativeTime(ref.createdAt) : '—'}
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[11px] font-mono"
                      onClick={() => {
                        void jobsApi
                          .logAccess(submittedJobId, ref.id, tenant!)
                          .then((access) => {
                            if (access.downloadUrl) {
                              window.open(access.downloadUrl, '_blank', 'noopener,noreferrer');
                            }
                          })
                          .catch(() => {
                            /* signed URL unavailable without blob store */
                          });
                      }}
                    >
                      {logsCopy.access}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
