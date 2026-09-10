'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { WorkersTable } from '@/features/workers/workers-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { pageCopy } from '@/config/copy';
import { workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { Worker, WorkerStatus } from '@/types/models';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function WorkersPage() {
  const { activeOrg, activeProject, projects, isLoading: tenantLoading } = useTenant();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkers = useCallback(async () => {
    if (!activeOrg?.id) {
      setWorkers([]);
      return;
    }

    const targetProjectIds = activeProject ? [activeProject.id] : projects.map((p) => p.id);
    if (targetProjectIds.length === 0) {
      setWorkers([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const fetchPromises = targetProjectIds.map((projectId) =>
        workersApi.list({
          orgId: activeOrg.id,
          projectId,
        }).catch(() => [])
      );

      const results = await Promise.all(fetchPromises);
      const items = results.flatMap((res) => (Array.isArray(res) ? res : (res as any)?.items || []));

      const mapped: Worker[] = items.map((w: any) => ({
        id: w.id || w.workerId,
        name: w.name || w.hostname || w.id || 'worker-node',
        status: (w.status || 'online').toLowerCase() as WorkerStatus,
        concurrency: w.concurrency ?? 10,
        activeJobs: w.activeJobs ?? w.runningJobs ?? 0,
        queues: Array.isArray(w.queues) ? w.queues : ['default'],
        lastHeartbeatAt: w.lastHeartbeatAt || w.lastPing || new Date().toISOString(),
        version: w.version || 'v1.0.0',
        host: w.host || w.hostname,
        region: w.region || 'us-east-1',
        cpuUsage: w.cpuUsage,
        memoryUsage: w.memoryUsage,
      }));
      setWorkers(mapped);
    } catch (err: any) {
      setError(err?.message || 'Failed to load workers');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject, projects]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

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
        title={pageCopy.workers.title}
        description={pageCopy.workers.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workers' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchWorkers}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0 pt-0">
          {isLoading && workers.length === 0 ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-danger">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchWorkers} className="mt-3">
                Try again
              </Button>
            </div>
          ) : (
            <WorkersTable workers={workers} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
