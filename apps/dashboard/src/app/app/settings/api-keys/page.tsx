'use client';

import { ApiKeysPanel } from '@/features/api-keys/api-keys-panel';
import { useTenant } from '@/components/providers/tenant-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { apiKeysCopy } from '@/config/observe-manage';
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
        title={!activeOrg ? apiKeysCopy.gate.orgTitle : apiKeysCopy.gate.projectTitle}
        description={apiKeysCopy.gate.description}
      />
    );
  }

  return <ApiKeysPanel />;
}
