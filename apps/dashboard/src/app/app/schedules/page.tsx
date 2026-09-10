'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { pageCopy } from '@/config/copy';
import { schedulesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/empty-state';
import { CalendarClock, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Schedule } from '@/types/models';

export default function SchedulesPage() {
  const { activeOrg, activeProject, projects, isLoading: tenantLoading } = useTenant();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedules = useCallback(async () => {
    if (!activeOrg?.id) {
      setSchedules([]);
      return;
    }

    const targetProjectIds = activeProject ? [activeProject.id] : projects.map((p) => p.id);
    if (targetProjectIds.length === 0) {
      setSchedules([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const fetchPromises = targetProjectIds.map((projectId) =>
        schedulesApi.list({
          orgId: activeOrg.id,
          projectId,
        }).catch(() => [])
      );

      const results = await Promise.all(fetchPromises);
      const items = results.flatMap((res) => (Array.isArray(res) ? res : (res as any)?.items || []));

      const mapped: Schedule[] = items.map((s: any) => ({
        id: s.id || s.scheduleId,
        name: s.name || s.id,
        cron: s.cron || s.cronExpression || '0 * * * *',
        queue: s.queue || s.queueName || 'default',
        jobType: s.jobType || s.type || 'scheduled.job',
        enabled: s.enabled !== false,
        nextRunAt: s.nextRunAt || new Date().toISOString(),
        lastRunStatus: s.lastRunStatus || 'succeeded',
      }));
      setSchedules(mapped);
    } catch (err: any) {
      setError(err?.message || 'Failed to load schedules');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject, projects]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleToggle = async (schedule: Schedule) => {
    if (!activeOrg?.id || !activeProject?.id) return;
    try {
      await schedulesApi.toggle(schedule.id, !schedule.enabled, {
        orgId: activeOrg.id,
        projectId: activeProject.id,
      });
      await fetchSchedules();
    } catch (err: any) {
      alert(`Toggle failed: ${err?.message || 'Error'}`);
    }
  };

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
        title={pageCopy.schedules.title}
        description={pageCopy.schedules.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Scheduler' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSchedules}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />
      {isLoading && schedules.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-danger">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchSchedules} className="mt-3">
            Try again
          </Button>
        </div>
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" />}
          title="No schedules"
          description="Create a cron schedule to enqueue recurring jobs."
        />
      ) : (
        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Cron</TableHead>
                  <TableHead>Queue</TableHead>
                  <TableHead>Job type</TableHead>
                  <TableHead>Next run</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="font-mono text-xs">{s.cron}</TableCell>
                    <TableCell>{s.queue}</TableCell>
                    <TableCell className="font-mono text-xs">{s.jobType}</TableCell>
                    <TableCell className="text-fg-muted">
                      {formatRelativeTime(s.nextRunAt)}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => handleToggle(s)}
                        className="cursor-pointer"
                      >
                        <Badge variant={s.enabled ? 'success' : 'muted'}>
                          {s.enabled ? 'enabled' : 'disabled'}
                        </Badge>
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
