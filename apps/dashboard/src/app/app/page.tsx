import type { Metadata } from 'next';
import { OverviewDashboard } from '@/features/overview/overview-dashboard';
import { pageCopy } from '@/config/copy';
import {
  mockAlerts,
  mockApiUsage,
  mockDeployment,
  mockJobs,
  mockOverviewMetrics,
  mockQueues,
  mockSchedules,
  mockThroughput,
  mockWorkers,
  mockWorkflows,
} from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Operations Console | Jobinn',
  description: 'Real-time telemetry, queue health, worker fleet, and distributed execution operations console.',
};

export default function OverviewPage() {
  return (
    <OverviewDashboard
      metrics={mockOverviewMetrics}
      jobs={mockJobs}
      queues={mockQueues}
      workers={mockWorkers}
      series={mockThroughput}
      alerts={mockAlerts}
      workflows={mockWorkflows}
      deployment={mockDeployment}
      apiUsage={mockApiUsage}
      schedules={mockSchedules}
    />
  );
}

