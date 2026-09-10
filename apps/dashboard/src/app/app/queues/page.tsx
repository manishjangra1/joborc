import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { QueueCards } from '@/features/queues/queue-cards';
import { pageCopy } from '@/config/copy';
import { mockQueues } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: pageCopy.queues.title,
  description: pageCopy.queues.description,
};

export default function QueuesPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.queues.title}
        description={pageCopy.queues.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Queues' },
        ]}
      />
      <QueueCards queues={mockQueues} />
    </>
  );
}
