import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { ApiKeysPanel } from '@/features/api-keys/api-keys-panel';
import { pageCopy } from '@/config/copy';
import { mockApiKeys } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: pageCopy.apiKeys.title,
  description: pageCopy.apiKeys.description,
};

export default function ApiKeysPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.apiKeys.title}
        description={pageCopy.apiKeys.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Settings', href: '/app/settings' },
          { label: 'API keys' },
        ]}
      />
      <ApiKeysPanel keys={mockApiKeys} />
    </>
  );
}
