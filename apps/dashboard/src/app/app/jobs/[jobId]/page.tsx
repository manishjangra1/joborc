import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { JobDetailView } from '@/features/jobs/job-detail-view';
import { pageCopy } from '@/config/copy';
import { getJobById, mockJobAttempts } from '@/lib/mock-data';
import { truncateId } from '@/lib/format';

type Props = { params: Promise<{ jobId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jobId } = await params;
  return {
    title: `${pageCopy.jobDetail.title} · ${truncateId(jobId)}`,
    description: pageCopy.jobDetail.description,
  };
}

export default async function JobDetailPage({ params }: Props) {
  const { jobId } = await params;
  const job = getJobById(jobId);
  if (!job) notFound();

  const attempts = mockJobAttempts[job.id] ?? [];

  return (
    <>
      <PageHeader
        title={job.jobType}
        description={pageCopy.jobDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Jobs', href: '/app/jobs' },
          { label: truncateId(job.id) },
        ]}
      />
      <JobDetailView job={job} attempts={attempts} />
    </>
  );
}
