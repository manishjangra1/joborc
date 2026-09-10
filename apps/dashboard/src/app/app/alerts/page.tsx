'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { pageCopy } from '@/config/copy';
import { queuesApi, workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/empty-state';
import { Bell, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AlertItem } from '@/types/models';

export default function AlertsPage() {
  const { activeOrg, activeProject } = useTenant();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    if (!activeOrg?.id || !activeProject?.id) return;
    try {
      setIsLoading(true);
      const tenant = { orgId: activeOrg.id, projectId: activeProject.id };
      const [queuesRes, workersRes] = await Promise.all([
        queuesApi.list(tenant).catch(() => []),
        workersApi.list(tenant).catch(() => []),
      ]);

      const queues = Array.isArray(queuesRes) ? queuesRes : [];
      const workers = Array.isArray(workersRes) ? workersRes : [];

      const generatedAlerts: AlertItem[] = [];

      queues.forEach((q: any) => {
        if (q.failed > 0) {
          generatedAlerts.push({
            id: `alt_q_fail_${q.name || q.queueName}`,
            severity: q.failed > 5 ? 'danger' : 'warning',
            category: 'queue',
            title: `Queue '${q.name || q.queueName}' failure threshold`,
            message: `${q.failed} job(s) in dead-letter / failed state on this queue.`,
            createdAt: new Date().toISOString(),
          });
        }
        if (q.isPaused || q.paused) {
          generatedAlerts.push({
            id: `alt_q_pause_${q.name || q.queueName}`,
            severity: 'info',
            category: 'queue',
            title: `Queue '${q.name || q.queueName}' is paused`,
            message: `Execution is temporarily suspended for this queue.`,
            createdAt: new Date().toISOString(),
          });
        }
      });

      const offlineWorkers = workers.filter((w: any) => w.status === 'offline');
      if (offlineWorkers.length > 0) {
        generatedAlerts.push({
          id: 'alt_workers_offline',
          severity: 'warning',
          category: 'worker',
          title: 'Unreachable Workers Detected',
          message: `${offlineWorkers.length} worker node(s) missed their last heartbeat interval.`,
          createdAt: new Date().toISOString(),
        });
      }

      setAlerts(generatedAlerts);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject?.id]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return (
    <>
      <PageHeader
        title={pageCopy.alerts.title}
        description={pageCopy.alerts.description}
        breadcrumbs={[{ label: 'Home', href: '/app' }, { label: 'Alerts' }]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAlerts}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />
      {isLoading && alerts.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-8 w-8" />}
          title="All systems operational"
          description="No active alerts or anomalous queue thresholds detected."
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">{a.title}</CardTitle>
                <Badge
                  variant={
                    a.severity === 'danger'
                      ? 'danger'
                      : a.severity === 'warning'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {a.severity}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-fg-secondary">{a.message}</p>
                <p className="mt-2 text-xs text-fg-muted">
                  {formatRelativeTime(a.createdAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
