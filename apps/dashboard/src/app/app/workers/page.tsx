import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { WorkersTable } from '@/features/workers/workers-table';
import { pageCopy } from '@/config/copy';
import { mockWorkers } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: pageCopy.workers.title,
  description: pageCopy.workers.description,
};

export default function WorkersPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.workers.title}
        description={pageCopy.workers.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workers' },
        ]}
      />
      <Card>
        <CardContent className="p-0 pt-0">
          <WorkersTable workers={mockWorkers} />
        </CardContent>
      </Card>
    </>
  );
}
