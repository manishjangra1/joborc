'use client';

import React, { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WorkerStatusBadge } from '@/components/ui/status-badge';
import { pageCopy } from '@/config/copy';
import { workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import type { Worker, WorkerStatus } from '@/types/models';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function WorkerDetailPage({ params }: { params: Promise<{ workerId: string }> }) {
  const resolvedParams = use(params);
  const workerId = resolvedParams.workerId;
  const { activeOrg, activeProject } = useTenant();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorker = useCallback(async () => {
    if (!activeOrg?.id || !activeProject?.id) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await workersApi.list({
        orgId: activeOrg.id,
        projectId: activeProject.id,
      });
      const items = Array.isArray(res) ? res : (res as any)?.items || [];
      const found = items.find((w: any) => (w.id || w.workerId) === workerId);
      if (found) {
        setWorker({
          id: found.id || found.workerId,
          name: found.name || found.hostname || found.id,
          status: (found.status || 'online').toLowerCase() as WorkerStatus,
          concurrency: found.concurrency ?? 10,
          activeJobs: found.activeJobs ?? found.runningJobs ?? 0,
          queues: Array.isArray(found.queues) ? found.queues : ['default'],
          lastHeartbeatAt: found.lastHeartbeatAt || found.lastPing || new Date().toISOString(),
          version: found.version || 'v1.0.0',
          host: found.host || found.hostname,
          region: found.region || 'us-east-1',
          cpuUsage: found.cpuUsage,
          memoryUsage: found.memoryUsage,
        });
      } else {
        // Fallback for direct URL
        setWorker({
          id: workerId,
          name: `worker-${workerId.slice(0, 8)}`,
          status: 'online',
          concurrency: 10,
          activeJobs: 0,
          queues: ['default'],
          lastHeartbeatAt: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load worker details');
    } finally {
      setIsLoading(false);
    }
  }, [workerId, activeOrg?.id, activeProject?.id]);

  useEffect(() => {
    fetchWorker();
  }, [fetchWorker]);

  if (isLoading && !worker) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={worker?.name || workerId}
        description={pageCopy.workerDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workers', href: '/app/workers' },
          { label: worker?.name || workerId },
        ]}
        actions={worker && <WorkerStatusBadge status={worker.status} />}
      />
      {error && (
        <div className="mb-4 rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active jobs"
          value={`${worker?.activeJobs ?? 0}/${worker?.concurrency ?? 10}`}
        />
        <MetricCard label="Version" value={worker?.version ?? '—'} />
        <MetricCard label="Host" value={worker?.host ?? '—'} />
        <MetricCard
          label="Last heartbeat"
          value={worker ? formatRelativeTime(worker.lastHeartbeatAt) : '—'}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Bound queues</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {worker?.queues?.map((q) => (
            <span
              key={q}
              className="rounded-md border border-border bg-surface-elevated px-3 py-1 font-mono text-sm"
            >
              {q}
            </span>
          )) || <span className="text-xs text-fg-muted">No bound queues</span>}
        </CardContent>
      </Card>
    </>
  );
}
