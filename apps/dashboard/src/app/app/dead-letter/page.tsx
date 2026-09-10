'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button, buttonVariants } from '@/components/ui/button';
import { operateCopy } from '@/config/operate';
import { deadLetterApi, jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime, truncateId } from '@/lib/format';
import { errorMessage, mapDeadLetterJob } from '@/lib/mappers';
import { cn } from '@/lib/utils';

export default function DeadLetterPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const dlqQuery = useQuery({
    queryKey: ['dead-letter', orgId, projectId],
    queryFn: async () => {
      const list = await deadLetterApi.list({
        orgId: orgId!,
        projectId: projectId!,
        limit: 50,
      });
      return list.map(mapDeadLetterJob);
    },
    enabled,
  });

  const replayMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.replay(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dead-letter', orgId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.cancel(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dead-letter', orgId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
    },
  });

  const busyId =
    replayMutation.isPending
      ? replayMutation.variables
      : cancelMutation.isPending
        ? cancelMutation.variables
        : undefined;

  const actionError = replayMutation.error || cancelMutation.error;

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  const rows = dlqQuery.data ?? [];

  return (
    <PageFrame
      title={operateCopy.deadLetter.title}
      description={operateCopy.deadLetter.description}
      breadcrumbs={[
        { label: operateCopy.common.home, href: '/app' },
        { label: operateCopy.deadLetter.title },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void dlqQuery.refetch()}
          disabled={dlqQuery.isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${dlqQuery.isFetching ? 'animate-spin' : ''}`} />
          {operateCopy.common.refresh}
        </Button>
      }
    >
      {dlqQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-2 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      ) : dlqQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">{errorMessage(dlqQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void dlqQuery.refetch()}>
              {operateCopy.common.retry}
            </Button>
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Trash2 className="h-8 w-8" />}
          title={operateCopy.deadLetter.emptyTitle}
          description={operateCopy.deadLetter.emptyDescription}
        />
      ) : (
        <Card>
          <CardContent className="space-y-2 p-0 pt-0">
            {actionError ? (
              <p className="px-5 pt-3 text-sm text-danger">{errorMessage(actionError)}</p>
            ) : null}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{operateCopy.deadLetter.columns.job}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.type}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.reason}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.attempts}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.deadLettered}</TableHead>
                  <TableHead className="text-right">
                    {operateCopy.deadLetter.columns.actions}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => {
                  const busy = busyId === item.jobId;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link
                          href={`/app/jobs/${encodeURIComponent(item.jobId)}`}
                          className="font-mono text-xs text-fg hover:underline"
                        >
                          {truncateId(item.jobId)}
                        </Link>
                      </TableCell>
                      <TableCell className="font-medium text-fg">{item.jobType ?? '—'}</TableCell>
                      <TableCell>
                        <p className="text-sm text-fg">{item.reasonCode}</p>
                        {item.reasonDetail ? (
                          <p className="text-xs text-fg-muted">{item.reasonDetail}</p>
                        ) : null}
                      </TableCell>
                      <TableCell>{item.attemptCount ?? '—'}</TableCell>
                      <TableCell className="text-fg-muted">
                        {item.deadLetteredAt ? formatRelativeTime(item.deadLetteredAt) : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/app/jobs/${encodeURIComponent(item.jobId)}`}
                            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
                          >
                            {operateCopy.common.open}
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => replayMutation.mutate(item.jobId)}
                          >
                            {busy && replayMutation.variables === item.jobId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              operateCopy.common.replay
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger"
                            disabled={busy}
                            onClick={() => cancelMutation.mutate(item.jobId)}
                          >
                            {busy && cancelMutation.variables === item.jobId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              operateCopy.common.cancel
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}
