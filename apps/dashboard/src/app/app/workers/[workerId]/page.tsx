import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WorkerStatusBadge } from '@/components/ui/status-badge';
import { pageCopy } from '@/config/copy';
import { getWorkerById } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';

type Props = { params: Promise<{ workerId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { workerId } = await params;
  const worker = getWorkerById(workerId);
  return {
    title: worker
      ? `${pageCopy.workerDetail.title} · ${worker.name}`
      : pageCopy.workerDetail.title,
    description: pageCopy.workerDetail.description,
  };
}

export default async function WorkerDetailPage({ params }: Props) {
  const { workerId } = await params;
  const worker = getWorkerById(workerId);
  if (!worker) notFound();

  return (
    <>
      <PageHeader
        title={worker.name}
        description={pageCopy.workerDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workers', href: '/app/workers' },
          { label: worker.name },
        ]}
        actions={<WorkerStatusBadge status={worker.status} />}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active jobs"
          value={`${worker.activeJobs}/${worker.concurrency}`}
        />
        <MetricCard label="Version" value={worker.version ?? '—'} />
        <MetricCard label="Host" value={worker.host ?? '—'} />
        <MetricCard
          label="Last heartbeat"
          value={formatRelativeTime(worker.lastHeartbeatAt)}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Bound queues</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {worker.queues.map((q) => (
            <span
              key={q}
              className="rounded-md border border-border bg-surface-elevated px-3 py-1 font-mono text-sm"
            >
              {q}
            </span>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
