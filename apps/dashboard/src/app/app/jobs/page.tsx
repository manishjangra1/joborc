import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { JobsTable } from '@/features/jobs/jobs-table';
import { pageCopy } from '@/config/copy';
import { mockJobs } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: pageCopy.jobs.title,
  description: pageCopy.jobs.description,
};

export default function JobsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.jobs.title}
        description={pageCopy.jobs.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Jobs' },
        ]}
      />
      <Card>
        <CardContent className="p-0 pt-0">
          <JobsTable jobs={mockJobs} />
        </CardContent>
      </Card>
    </>
  );
}
