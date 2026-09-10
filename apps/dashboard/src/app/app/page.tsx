import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { buttonVariants } from '@/components/ui/button';
import { OverviewDashboard } from '@/features/overview/overview-dashboard';
import { pageCopy } from '@/config/copy';
import {
  mockAlerts,
  mockJobs,
  mockOverviewMetrics,
  mockQueues,
  mockThroughput,
} from '@/lib/mock-data';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: pageCopy.overview.title,
  description: pageCopy.overview.description,
};

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.overview.title}
        description={pageCopy.overview.description}
        breadcrumbs={[{ label: 'Home', href: '/app' }, { label: 'Overview' }]}
        actions={
          <>
            <Link
              href="/app/jobs"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
            >
              View all jobs
            </Link>
            <Link
              href="/app/settings/api-keys"
              className={cn(buttonVariants({ variant: 'accent', size: 'sm' }))}
            >
              Create API key
            </Link>
          </>
        }
      />
      <OverviewDashboard
        metrics={mockOverviewMetrics}
        jobs={mockJobs}
        queues={mockQueues}
        series={mockThroughput}
        alerts={mockAlerts}
      />
    </>
  );
}
