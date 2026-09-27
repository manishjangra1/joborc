'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { jobsApi } from '@/lib/api';
import { mapLogRefs } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { useFeatureGate } from '@/lib/feature-gate';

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
  if (tenantLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const refs = logsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job log references"
        description="Object references for a single job, plus short-lived signed download URLs when blob storage is configured. Not a global log search index."
      />

      <FilterBar>
        <label className="flex min-w-[280px] flex-1 flex-col gap-1 text-xs text-fg-muted">
          Job ID
          <input
            type="search"
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            placeholder="job_…"
            className="rounded-md border border-border bg-bg px-3 py-1.5 font-mono text-sm text-fg"
          />
        </label>
        <Button
          size="sm"
          className="self-end"
          disabled={!jobId.trim()}
          onClick={() => setSubmittedJobId(jobId.trim())}
        >
          <Search className="h-4 w-4" />
          Load references
        </Button>
      </FilterBar>

      {!submittedJobId ? (
        <EmptyState
          title="Enter a job ID"
          description="References are loaded from the job logs API for the active project."
        />
      ) : logsQuery.isError ? (
        <ErrorState error={logsQuery.error} onRetry={() => void logsQuery.refetch()} />
      ) : logsQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : refs.length === 0 ? (
        <EmptyState
          title="No log references"
          description="This job has no stored log object references in the active project."
        />
      ) : (
        <div className="overflow-hidden rounded-md border border-border">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Object key</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Type</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Bytes</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Created</th>
                <th className="px-4 py-2 text-left font-medium text-fg-muted">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-bg">
              {refs.map((ref) => (
                <tr key={ref.id || ref.blobKey}>
                  <td className="px-4 py-2 font-mono text-xs">{ref.blobKey || '—'}</td>
                  <td className="px-4 py-2">{ref.contentType || '—'}</td>
                  <td className="px-4 py-2">{ref.byteSize}</td>
                  <td className="px-4 py-2 text-fg-muted">{ref.createdAt || '—'}</td>
                  <td className="px-4 py-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        void jobsApi
                          .logAccess(submittedJobId, ref.id, tenant!)
                          .then((access) => {
                            if (access.downloadUrl) {
                              window.open(access.downloadUrl, '_blank', 'noopener,noreferrer');
                            }
                          })
                          .catch(() => {
                            /* access may be unavailable without blob store */
                          });
                      }}
                    >
                      Signed URL
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
