import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { ThroughputChart } from '@/components/charts/throughput-chart';
import { pageCopy } from '@/config/copy';
import { mockOverviewMetrics, mockThroughput } from '@/lib/mock-data';
import { formatDurationMs, formatNumber } from '@/lib/format';

export const metadata: Metadata = {
  title: pageCopy.metrics.title,
  description: pageCopy.metrics.description,
};

export default function MetricsPage() {
  const m = mockOverviewMetrics;
  return (
    <>
      <PageHeader
        title={pageCopy.metrics.title}
        description={pageCopy.metrics.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Metrics' },
        ]}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Jobs / min" value={formatNumber(m.jobsPerMin)} />
        <MetricCard
          label="Failures"
          value={formatNumber(m.failures)}
          tone="danger"
        />
        <MetricCard
          label="Workers online"
          value={formatNumber(m.workersOnline)}
          tone="success"
        />
        <MetricCard label="Avg runtime" value={formatDurationMs(m.avgRuntimeMs)} />
      </div>
      <ThroughputChart data={mockThroughput} title="Jobs & failures (24h)" />
    </>
  );
}
