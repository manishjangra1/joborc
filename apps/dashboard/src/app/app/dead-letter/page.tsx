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
import { operateCopy } from '@/config/operate';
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
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{operateCopy.deadLetter.columns.job}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.type}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.reason}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.attempts}</TableHead>
                  <TableHead>{operateCopy.deadLetter.columns.deadLettered}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => (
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}
