import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QueueHealthBadge } from '@/components/ui/status-badge';
import { JobsTable } from '@/features/jobs/jobs-table';
import { pageCopy } from '@/config/copy';
import { getQueueByName, mockJobs } from '@/lib/mock-data';
import { formatNumber } from '@/lib/format';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = { params: Promise<{ queueName: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { queueName } = await params;
  return {
    title: `${pageCopy.queueDetail.title} · ${queueName}`,
    description: pageCopy.queueDetail.description,
  };
}

export default async function QueueDetailPage({ params }: Props) {
  const { queueName } = await params;
  const queue = getQueueByName(queueName);
  if (!queue) notFound();

  const jobs = mockJobs.filter((j) => j.queue === queue.name);

  return (
    <>
      <PageHeader
        title={queue.name}
        description={queue.description ?? pageCopy.queueDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Queues', href: '/app/queues' },
          { label: queue.name },
        ]}
        actions={
          <>
            <QueueHealthBadge health={queue.health} />
            <Link
              href="/app/jobs"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
            >
              View jobs
            </Link>
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Depth" value={formatNumber(queue.depth)} />
        <MetricCard label="Processing" value={formatNumber(queue.processing)} />
        <MetricCard
          label="Failed"
          value={formatNumber(queue.failed)}
          tone="danger"
        />
        <MetricCard
          label="Throughput"
          value={`${formatNumber(queue.throughputPerMin)}/min`}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Jobs in queue</CardTitle>
        </CardHeader>
        <CardContent>
          <JobsTable jobs={jobs} />
        </CardContent>
      </Card>
    </>
  );
}
