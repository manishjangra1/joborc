'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { QueueCards } from '@/features/queues/queue-cards';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { pageCopy } from '@/config/copy';
import { queuesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { Queue, QueueHealth } from '@/types/models';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function QueuesPage() {
  const { activeOrg, activeProject, projects, isLoading: tenantLoading } = useTenant();
  const [queues, setQueues] = useState<Queue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQueues = useCallback(async () => {
    if (!activeOrg?.id) {
      setQueues([]);
      return;
    }

    const targetProjectIds = activeProject ? [activeProject.id] : projects.map((p) => p.id);
    if (targetProjectIds.length === 0) {
      setQueues([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const fetchPromises = targetProjectIds.map((projectId) =>
        queuesApi.list({
          orgId: activeOrg.id,
          projectId,
        }).catch(() => [])
      );

      const results = await Promise.all(fetchPromises);
      const items = results.flatMap((res) => (Array.isArray(res) ? res : (res as any)?.items || []));

      const mapped: Queue[] = items.map((q: any) => ({
        name: q.name || q.queueName || 'default',
        health: (q.health || (q.isPaused || q.paused ? 'paused' : 'healthy')) as QueueHealth,
        depth: q.depth ?? q.waiting ?? 0,
        processing: q.processing ?? q.active ?? 0,
        delayed: q.delayed ?? 0,
        failed: q.failed ?? 0,
        retrying: q.retrying ?? 0,
        workersCount: q.workersCount ?? 0,
        avgRuntimeMs: q.avgRuntimeMs,
        throughputPerMin: q.throughputPerMin ?? q.ratePerMin ?? 0,
        paused: Boolean(q.isPaused ?? q.paused),
        description: q.description,
      }));
      setQueues(mapped);
    } catch (err: any) {
      setError(err?.message || 'Failed to load queues');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject, projects]);

  useEffect(() => {
    fetchQueues();
  }, [fetchQueues]);

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  return (
    <>
      <PageHeader
        title={pageCopy.queues.title}
        description={pageCopy.queues.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Queues' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchQueues}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />
      {isLoading && queues.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-danger">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchQueues} className="mt-3">
            Try again
          </Button>
        </div>
      ) : (
        <QueueCards queues={queues} />
      )}
    </>
  );
}
