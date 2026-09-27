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
import { jobsApi, asList } from '@/lib/api';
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
      return asList(res);
    },
  });

  if (!enabledFlag) return null;
  if (tenantLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const lines = logsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs explorer"
        description="Fetch structured logs for a job by ID."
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
          Load logs
        </Button>
      </FilterBar>

      {!submittedJobId ? (
        <EmptyState
          title="Enter a job ID"
          description="Logs are loaded from the existing jobs API for the active project."
        />
      ) : logsQuery.isError ? (
        <ErrorState error={logsQuery.error} onRetry={() => void logsQuery.refetch()} />
      ) : logsQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : lines.length === 0 ? (
        <EmptyState title="No log lines" description="This job has no log entries yet." />
      ) : (
        <pre className="max-h-[32rem] overflow-auto rounded-md border border-border bg-surface p-4 font-mono text-xs leading-relaxed text-fg">
          {lines.map((line, i) => {
            const entry = line as Record<string, unknown>;
            const text =
              typeof line === 'string'
                ? line
                : String(entry.message ?? entry.text ?? JSON.stringify(entry));
            return (
              <div key={i} className="whitespace-pre-wrap border-b border-border/40 py-1 last:border-0">
                {text}
              </div>
            );
          })}
        </pre>
      )}
    </div>
  );
}
