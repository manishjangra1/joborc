'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Trash2 } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';
import { deadLetterApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime, truncateId } from '@/lib/format';
import { errorMessage, mapDeadLetterJob } from '@/lib/mappers';

export default function DeadLetterPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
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

  return (
    <PageFrame
      title={pageCopy.deadLetter.title}
      description={pageCopy.deadLetter.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Dead letter' },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void dlqQuery.refetch()}
          disabled={dlqQuery.isFetching}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${dlqQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <Card>
        <CardContent className="p-0 pt-0">
          {dlqQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : dlqQuery.isError ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-danger">{errorMessage(dlqQuery.error)}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void dlqQuery.refetch()}
                className="mt-3"
              >
                Retry
              </Button>
            </div>
          ) : (dlqQuery.data?.length ?? 0) === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Trash2 className="h-8 w-8" />}
                title="Dead letter queue is empty"
                description="Failed jobs that exhaust retries will appear here."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Dead-lettered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dlqQuery.data!.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/app/jobs/${encodeURIComponent(item.jobId)}`}
                        className="font-mono text-xs text-fg hover:underline"
                      >
                        {truncateId(item.jobId)}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium">{item.jobType ?? '—'}</TableCell>
                    <TableCell>
                      <p className="text-sm text-fg">{item.reasonCode}</p>
                      {item.reasonDetail ? (
                        <p className="text-xs text-fg-muted">{item.reasonDetail}</p>
                      ) : null}
                    </TableCell>
                    <TableCell>{item.attemptCount ?? '—'}</TableCell>
                    <TableCell className="text-fg-muted">
                      {item.deadLetteredAt
                        ? formatRelativeTime(item.deadLetteredAt)
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </PageFrame>
  );
}
