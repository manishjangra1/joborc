'use client';

import { PageHeader } from '@/components/ui/page-header';
import { ApiKeysPanel } from '@/features/api-keys/api-keys-panel';
import { pageCopy } from '@/config/copy';
import { useTenant } from '@/components/providers/tenant-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { KeyRound, Loader2 } from 'lucide-react';

export default function ApiKeysPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!activeOrg || !activeProject) {
    return (
      <EmptyState
        icon={<KeyRound className="h-8 w-8" />}
        title={!activeOrg ? 'Select an organization' : 'Select a project'}
        description="API keys require both an organization and a project."
      />
    );
  }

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
      <ApiKeysPanel />
    </>
  );
}
