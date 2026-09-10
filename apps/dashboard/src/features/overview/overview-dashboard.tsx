'use client';

import * as React from 'react';
import { OperationalHeader } from './components/operational-header';
import { HealthHero } from './components/health-hero';
import { SystemHealthGrid } from './components/system-health-grid';
import { LiveActivityStream } from './components/live-activity-stream';
import { QueueAnalytics } from './components/queue-analytics';
import { QueueOverviewTable } from './components/queue-overview-table';
import { WorkflowHealth } from './components/workflow-health';
import { AlertTimeline } from './components/alert-timeline';
import { RecentFailures } from './components/recent-failures';
import { DeploymentCard } from './components/deployment-card';
import { ApiUsageCard } from './components/api-usage-card';
import { QuickCommands } from './components/quick-commands';
import { OperationsSidebar } from './components/operations-sidebar';

import type {
  AlertItem,
  ApiUsageMetric,
  Deployment,
  Job,
  MetricPoint,
  OverviewMetrics,
  Queue,
  Schedule,
  Worker,
  Workflow,
} from '@/types/models';

interface OverviewDashboardProps {
  metrics: OverviewMetrics;
  jobs: Job[];
  queues: Queue[];
  workers: Worker[];
  series: MetricPoint[];
  alerts: AlertItem[];
  workflows: Workflow[];
  deployment: Deployment;
  apiUsage: ApiUsageMetric[];
  schedules: Schedule[];
}

export function OverviewDashboard({
  metrics,
  jobs,
  queues,
  workers,
  series,
  alerts,
  workflows,
  deployment,
  apiUsage,
  schedules,
}: OverviewDashboardProps) {
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const failedJobs = jobs.filter((j) => j.status === 'failed' || j.status === 'retrying');

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 800);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Top Operations Context Bar */}
      <OperationalHeader
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
      />

      {/* 2. Intelligent Operational Summary (Hero Visual Anchor) */}
      <HealthHero metrics={metrics} queues={queues} />

      {/* 3. Section 1: Live System Health Telemetry Grid */}
      <SystemHealthGrid
        metrics={metrics}
        queues={queues}
        workers={workers}
      />

      {/* Main 12-Column Operations Console Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Workload Column (9 Cols on Large Screens) */}
        <div className="space-y-6 xl:col-span-9">
          {/* 4. Section 2: Live Activity (Live Job Stream + Worker Fleet) */}
          <LiveActivityStream
            initialJobs={jobs}
            workers={workers}
          />

          {/* 5. Section 3: Queue & Execution Analytics Charts */}
          <QueueAnalytics
            data={series}
            title="Queue & Workload Telemetry"
          />

          {/* 6. Section 4: Queue Overview Table */}
          <QueueOverviewTable
            initialQueues={queues}
          />

          {/* 7. Section 5: Workflow DAG Health Cards */}
          <WorkflowHealth
            workflows={workflows}
          />

          {/* 8. Section 6: Active Alerts & Incident Timeline */}
          <AlertTimeline
            initialAlerts={alerts}
          />

          {/* 9. Section 7: Recent Failures & Dead Letter Queue */}
          <RecentFailures
            failedJobs={failedJobs}
          />

          {/* 10. Section 8 & 9: Deployments & Ingest Protocol API Usage */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <DeploymentCard deployment={deployment} />
            <ApiUsageCard metrics={apiUsage} />
          </div>

          {/* 11. Section 10: Operational Quick Commands */}
          <QuickCommands />
        </div>

        {/* Right Intelligence Sidebar / Operations Dock (3 Cols on Large Screens) */}
        <div className="space-y-4 xl:col-span-3">
          <div className="sticky top-20">
            <OperationsSidebar
              alerts={alerts}
              schedules={schedules}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
